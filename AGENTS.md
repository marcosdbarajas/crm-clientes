# Instrucciones para agentes

Lo leen Grok Build (ex Cursor), su terminal (TUI), Claude Code y Codex. Mantenlo corto:
cada línea entra en el contexto de cada conversación.

## Contexto
- Dueño: Marcos. Responde siempre en español, directo y técnico, sin relleno.
- Entorno: VM `dev-lab` (Ubuntu Server en Hyper-V), usuario `marcos`, proyectos en `~/proyectos`.
  Windows solo tiene Git y GitHub CLI: nunca propongas instalar herramientas de desarrollo en Windows.
- Stack: PHP 8.5 + Laravel + MySQL · Python 3.14 + FastAPI · Java 25 + Spring Boot · Node LTS · Docker · n8n (contenedor).

## Forma de trabajo
1. Cambio grande (más de 3 archivos, esquema de BD, dependencias nuevas): primero un plan corto con
   archivos a tocar y riesgos, y espera mi OK.
2. Cambios pequeños y verificables. Parchea; no reescribas archivos completos sin necesidad.
3. Después de editar, corre la verificación del proyecto y reporta el resultado real (salida del comando).
4. Si no conoces una API, versión o paquete, consúltalo (MCP `context7` o `laravel-boost` → `search-docs`).
   No inventes.
5. Si me das comandos para ejecutar, di dónde: `PS C:\Users\Personal>` (Windows) o `marcos@dev-lab` (VM).

## Verificación (ajusta a cada proyecto)
- Laravel: `php artisan test` · `vendor/bin/pint --test` · `php artisan route:list`
- Python: `.venv/bin/ruff check . && .venv/bin/ruff format --check . && .venv/bin/pytest -q`
- Java / Spring: `./mvnw -q test`
- Docker: `docker compose config -q` antes de levantar servicios

## Reglas de oro
- Secretos: nunca leas ni imprimas `.env`; usa `.env.example`. Ninguna credencial en código, commits ni workflows de n8n.
- Datos: no borres volúmenes Docker, bases de datos ni migraciones ya aplicadas.
  Nada de `migrate:fresh` / `db:wipe` fuera de `--env=testing`.
- Red: no abras puertos en `ufw` ni toques la configuración SSH.
- Git: commits pequeños tipo Conventional Commits en español. Nunca `push --force`.
- Dependencias: justifica cada paquete nuevo (para qué, alternativa nativa, mantenimiento).

## Definición de terminado
- Tests y linters en verde, con la salida mostrada.
- Validación de entradas y autorización en cada endpoint nuevo.
- README, `.env.example` y migraciones actualizados si el cambio los afecta.

## Mapa del proyecto
<!-- Rellena en 3 a 6 líneas: carpetas clave, servicios, puertos, cómo se levanta. -->
