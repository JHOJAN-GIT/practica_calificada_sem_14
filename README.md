# Product Service — Práctica Semana 14

Aplicación Django REST Framework para administrar productos, preparada para ejecutarse localmente y conectarse a PostgreSQL mediante Docker Compose.

## Funcionalidades

- CRUD de productos: crear, listar, consultar, actualizar y eliminar.
- Campos: nombre, precio, stock y categoría.
- Interfaz web de inventario con búsqueda, métricas y formulario modal.
- Endpoint `/health/` que verifica la conexión real con la base de datos.
- Configuración de PostgreSQL mediante variables de entorno.
- Pruebas automatizadas básicas para API y health check.

## Requisitos

- Python 3.11 o superior
- Docker Desktop y Docker Compose v2 para el despliegue contenerizado

## Ejecución local de desarrollo

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
python manage.py makemigrations api
python manage.py migrate
python manage.py runserver
```

Abrir `http://127.0.0.1:8000/`.

> En desarrollo local, si `POSTGRES_HOST` no está definido, Django utiliza SQLite para facilitar la comprobación inicial. En el despliegue Docker se debe definir `POSTGRES_HOST=db`, lo que activa PostgreSQL. No utilizar SQLite en producción.

## Variables de entorno

Copiar `.env.example` a `.env` y configurar valores locales. No subir `.env` al repositorio. En Compose, el host de la base de datos debe ser el nombre del servicio `db`, no `localhost`.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/products/` | Lista paginada de productos |
| POST | `/api/products/` | Registra un producto |
| GET | `/api/products/{id}/` | Consulta un producto |
| PUT/PATCH | `/api/products/{id}/` | Actualiza un producto |
| DELETE | `/api/products/{id}/` | Elimina un producto |
| GET | `/health/` | Comprueba disponibilidad de la base de datos |
| GET | `/admin/` | Administración Django |

## Pruebas

```bash
python manage.py test api
```

Prueba manual:
- Abrir `/` para utilizar el panel.
- Abrir `/api/products/` para consultar la API REST.
- Abrir `/health/`; debe devolver HTTP 200 y `{"status":"ok","database":"connected"}` cuando la base de datos responde.

## Arquitectura prevista para Docker

```mermaid
flowchart LR
    Browser[ navegador / Postman ] -->|HTTP :8000| Web[Django + DRF + Gunicorn]
    Web -->|red interna: db:5432| DB[(PostgreSQL 15)]
    DB --- Volume[(volumen persistente)]
```

## Pendientes de configuración manual de laboratorio

La guía de práctica establece que el Dockerfile, `docker-compose.yml` y la configuración de salud deben ser escritos principalmente por el estudiante. Por ello, este paquete no incluye esos dos archivos. Deben implementarse manualmente siguiendo los requisitos de la guía:

- Dockerfile multi-stage: builder y runtime, base `python:3.11-slim`, usuario no-root, instalar dependencias con `--no-cache-dir`, exponer 8000 y ejecutar Gunicorn.
- Compose: servicios `web` y `db` (PostgreSQL 15), variables desde `.env`, volumen persistente para PostgreSQL y red interna; no publicar el puerto de PostgreSQL al host.
- Añadir `HEALTHCHECK` al Dockerfile y healthcheck de PostgreSQL en Compose según la documentación oficial.
- Validar `docker compose up --build`, `docker compose ps`, `docker compose logs web`, `docker stats`, `/health/` y `GET /api/products/`.
- Para escalar, ejecutar `docker compose up --scale web=2` según el mapeo de puertos que se configure.

## Registro de uso de IA

La guía solicita comentar cada uso de IA que ayude a resolver errores de contenedorización o comunicación entre servicios con el formato:

`# IA: [problema] → Solución manual: [explicación técnica]`

Describe en tu informe los ajustes que realmente realizaste y los resultados observados.
