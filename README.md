# Product Service — Práctica Semana 14

Aplicación Django REST Framework para administrar productos, contenedorizada con Docker y Docker Compose.

---

## Funcionalidades

- CRUD de productos: crear, listar, consultar, actualizar y eliminar.
- Campos: nombre, precio, stock y categoría (electronics, office, home, other).
- Interfaz web de inventario con búsqueda, métricas y formulario modal.
- Endpoint `/health/` que verifica la conexión real con la base de datos.
- PostgreSQL 15 en contenedor separado con volumen persistente.
- Multi-stage Dockerfile con usuario no-root y Gunicorn.

---

## Requisitos

- Docker Desktop con Docker Compose v2
- Python 3.11+ (solo para desarrollo local sin Docker)

---

## Despliegue con Docker Compose (recomendado)

### 1. Configurar variables de entorno

```bash
# El archivo .env ya existe en el proyecto con valores de desarrollo.
# Para producción, copia .env.example y cambia los valores:
cp .env.example .env
```

### 2. Construir y levantar los servicios

```bash
docker compose up --build
```

Esto:
1. Construye la imagen Django (multi-stage build).
2. Levanta PostgreSQL 15 y espera a que esté healthy.
3. Ejecuta `migrate` automáticamente.
4. Inicia Gunicorn en el puerto 8000.

### 3. Verificar que todo funciona

```bash
# Ver estado de los contenedores
docker compose ps

# Ver logs del servicio web
docker compose logs web

# Ver logs de la base de datos
docker compose logs db

# Monitorear uso de recursos en tiempo real
docker stats
```

### 4. Probar los endpoints

Abrir en el navegador o Postman:

| Método | URL | Descripción |
|--------|-----|-------------|
| GET | `http://localhost:8000/health/` | Health check — verifica DB |
| GET | `http://localhost:8000/api/products/` | Lista paginada de productos |
| POST | `http://localhost:8000/api/products/` | Crear producto |
| GET | `http://localhost:8000/api/products/{id}/` | Consultar producto |
| PUT/PATCH | `http://localhost:8000/api/products/{id}/` | Actualizar producto |
| DELETE | `http://localhost:8000/api/products/{id}/` | Eliminar producto |
| GET | `http://localhost:8000/admin/` | Administración Django |
| GET | `http://localhost:8000/` | Dashboard web |

Respuesta esperada de `/health/` cuando la DB responde:
```json
{"status": "ok", "database": "connected"}
```

### 5. Escalar el servicio web

```bash
# Levantar 2 réplicas del servicio web
docker compose up --scale web=2
```

> Para escalar correctamente en producción se recomienda agregar un load balancer (nginx o Traefik) frente a los workers.

### 6. Detener los servicios

```bash
# Detener y eliminar contenedores (conserva los volúmenes de datos)
docker compose down

# Detener y eliminar también los volúmenes (borra la DB)
docker compose down -v
```

---

## Arquitectura de servicios

```
┌─────────────────────────────────────────────────────┐
│                    Red: backend_net                  │
│                                                      │
│  ┌──────────────────────┐   ┌────────────────────┐  │
│  │  web (Django+Gunicorn)│   │  db (PostgreSQL 15) │  │
│  │  puerto host: 8000   │──▶│  puerto interno:    │  │
│  │  workers: 2          │   │  5432 (NO expuesto  │  │
│  │  usuario: appuser    │   │  al host)           │  │
│  └──────────────────────┘   └────────────────────┘  │
│                                       │              │
│                              ┌────────▼───────┐      │
│                              │ postgres_data  │      │
│                              │ (volumen       │      │
│                              │  persistente)  │      │
│                              └────────────────┘      │
└─────────────────────────────────────────────────────┘
         ▲
   Navegador / Postman
   http://localhost:8000
```

---

## Decisiones técnicas

| Decisión | Razón |
|----------|-------|
| Multi-stage build (builder + runtime) | Reduce el tamaño de la imagen final: las herramientas de compilación no llegan al contenedor de producción |
| `python:3.11-slim` como base | Balance entre tamaño reducido y compatibilidad con psycopg |
| Usuario no-root (`appuser`) | Principio de mínimo privilegio: si el contenedor es comprometido, el atacante no tiene acceso root al host |
| `--no-cache-dir` en pip | Evita almacenar caché de paquetes dentro de la imagen, reduciendo su tamaño |
| `depends_on: condition: service_healthy` | Garantiza que Django no intente conectarse a PostgreSQL antes de que esté listo |
| Migraciones en `command` del servicio | Se ejecutan en cada arranque, asegurando que el esquema esté actualizado sin intervención manual |
| Puerto de PostgreSQL no expuesto al host | La DB solo es accesible desde la red interna `backend_net`, no desde el exterior |
| Gunicorn en lugar de `runserver` | `runserver` es de un solo hilo y no apto para producción; Gunicorn gestiona workers concurrentes |
| Volumen `postgres_data` nombrado | Los datos persisten aunque el contenedor `db` sea recreado o actualizado |
| Variables de entorno en `.env` | Ninguna credencial hardcodeada en YAML o código fuente |

---

## Ejecución local sin Docker (desarrollo)

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

> Sin `POSTGRES_HOST` definido, Django usa SQLite automáticamente. No usar SQLite en producción.

---

## Estructura del proyecto

```
practica_calificada_sem_14/
├── .env                    # Variables locales (NO commitear)
├── .env.example            # Plantilla de variables
├── .dockerignore           # Archivos excluidos del build
├── .gitignore
├── docker-compose.yml      # Orquestación: web + db
├── Dockerfile              # Multi-stage build, usuario no-root
├── requirements.txt        # Dependencias Python
├── manage.py
├── config/
│   ├── settings.py         # Configurado para DB externa via env vars
│   ├── urls.py
│   └── wsgi.py
└── api/
    ├── models.py           # Modelo Product
    ├── serializers.py      # ProductSerializer
    ├── views.py            # ProductViewSet + health_check
    └── urls.py             # Router DRF
```

---

## Registro de uso de IA

Según la guía de práctica, cada uso de IA para resolver errores de contenedorización lleva el comentario `# IA: [problema] → Solución manual: [explicación técnica]`. Los comentarios están presentes en el Dockerfile.

---

## Archivos que NO se deben commitear

- `.env` — contiene credenciales reales
- `db.sqlite3` — base de datos local de desarrollo
- `__pycache__/` — bytecode generado automáticamente
- `.venv/` / `venv/` — entorno virtual local
- `staticfiles/` — generado por `collectstatic`
