---
name: endpoint-fastapi
description: Crea un endpoint FastAPI completo (router, esquemas Pydantic, servicio, dependencia de auth y pruebas con httpx). Úsalo cuando pida "crea el endpoint / ruta / API de X" en un proyecto Python.
disable-model-invocation: true
---

# Endpoint FastAPI de punta a punta

Entrada: método y ruta, datos de entrada y salida, quién puede llamarlo y efectos (BD, LLM, servicio externo).

1. Lee `app/main.py`, un router existente y `pyproject.toml` / `requirements.txt` para copiar la estructura.
2. Esquemas en `app/schemas/<dominio>.py`: `<X>Create`, `<X>Read` (Pydantic v2, con ejemplos y restricciones).
3. Lógica en `app/services/<dominio>.py`: funciones async puras y tipadas; el router no lleva lógica de negocio.
4. Router en `app/api/routes/<dominio>.py` con `response_model`, códigos de estado correctos,
   dependencias con `Annotated[..., Depends()]` y autenticación si aplica. Inclúyelo en `main.py`.
5. Llamadas externas (LLM, Meta Graph, HTTP): `httpx.AsyncClient` del `lifespan`, timeout, reintentos con backoff
   y errores convertidos en `HTTPException` claras.
6. Pruebas en `tests/test_<dominio>.py` con `httpx.ASGITransport`: caso feliz, 422 por validación, 401/403 si hay auth
   y fallo controlado del servicio externo (mock).
7. Verifica y muestra la salida: `.venv/bin/ruff check . && .venv/bin/ruff format --check . && .venv/bin/pytest -q`.
8. Cierra con archivos tocados, resultado de las pruebas y un `curl` de ejemplo para probarlo en la VM.
