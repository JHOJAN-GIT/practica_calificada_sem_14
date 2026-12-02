# =============================================================================
# STAGE 1 — builder
# Instala dependencias Python en un entorno aislado.
# Separar este stage del runtime reduce el tamaño final de la imagen porque
# las herramientas de compilación (gcc, headers) no se copian al contenedor
# de producción.
# =============================================================================
FROM python:3.11-slim AS builder

WORKDIR /build

# Copiar SOLO requirements primero → aprovecha la caché de capas de Docker:
# si requirements.txt no cambia, esta capa no se reconstruye.
COPY requirements.txt .

RUN pip install --upgrade pip --no-cache-dir \
    && pip install --no-cache-dir --prefix=/install -r requirements.txt


# =============================================================================
# STAGE 2 — runtime
# Imagen final ligera: solo Python + paquetes instalados + código fuente.
# =============================================================================
FROM python:3.11-slim AS runtime

# --- usuario no-root (prohibido usar root como usuario final) ----------------
# IA: necesitaba crear usuario sin home ni shell innecesario →
# Solución manual: useradd -r crea cuenta de sistema sin directorio personal
RUN groupadd --system appgroup \
    && useradd --system --no-create-home --gid appgroup appuser

WORKDIR /app

# Copiar dependencias compiladas desde el stage builder
COPY --from=builder /install /usr/local

# Copiar código fuente (el .dockerignore excluye venv, __pycache__, .git, etc.)
COPY . .

# Recoger archivos estáticos (necesita SECRET_KEY dummy para que Django no falle)
RUN DJANGO_SECRET_KEY=build-time-only python manage.py collectstatic --noinput

# Cambiar propietario de los archivos al usuario no-root
RUN chown -R appuser:appgroup /app

# Cambiar al usuario no-root antes de exponer el puerto
USER appuser

# Puerto que escucha Gunicorn dentro del contenedor
EXPOSE 8000

# Health check a nivel de contenedor: llama al endpoint /health/ cada 30 s.
# --fail hace que curl devuelva código de error si el HTTP status no es 2xx.
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health/')" || exit 1

# Gunicorn en lugar de runserver (runserver no debe usarse en contenedor)
CMD ["gunicorn", "config.wsgi:application", \
     "--bind", "0.0.0.0:8000", \
     "--workers", "2", \
     "--timeout", "60", \
     "--access-logfile", "-", \
     "--error-logfile", "-"]
