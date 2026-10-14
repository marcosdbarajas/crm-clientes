# Ciclo de vida del software aplicado al CRM PyMEs

Modelo DevOps de 8 etapas (Plan → Code → Build → Test → Release → Deploy → Operate → Monitor),
documentado también en el tablero de Trello del proyecto.

| # | Etapa | Qué se hizo en este proyecto | Herramientas |
|---|---|---|---|
| 1 | **Planificación** | Objetivos, alcance y requisitos del CRM; backlog en tarjetas | Trello, OpenProject |
| 2 | **Código** | Java 21 (clientes, seguridad, inventario, API) + interfaz HTML/CSS/JS, versionado con Git | VS Code (Remote-SSH), Git |
| 3 | **Construir** | `pom.xml` compila y empaqueta `crm-pymes-1.0.0.jar` | Apache Maven |
| 4 | **Pruebas** ⭐ | 86 unitarias + 35 de integración + 21 peticiones Postman + 17 E2E, cobertura 93,4 %; énfasis en seguridad e inventario | **JUnit 5, Postman + Newman, Playwright, JaCoCo** |
| 5 | **Lanzamiento** | Pipeline CI que compila y prueba en cada cambio | GitHub Actions (`.github/workflows/ci.yml`) |
| 6 | **Desplegar** | Imagen Docker del CRM (compilación en 2 etapas, corre sin root) y `docker compose up -d --build` | Docker, Docker Compose |
| 7 | **Operar** | Contenedores con reinicio automático y chequeo de salud; registro de auditoría en volumen persistente | Docker (healthcheck, volúmenes) |
| 8 | **Monitorear** | Panel del administrador en tiempo real, detección de ataques, `/metrics`, alertas y tablero | Panel propio, Prometheus, Grafana |

## ¿Por qué la etapa de Pruebas es clave?
- Detecta errores **antes** de que lleguen al cliente (más barato que corregir en producción).
- Funciona como **red de seguridad**: si alguien cambia el código y rompe algo, las pruebas fallan.
- Es **automática**: se repite en segundos, en cada cambio y en el pipeline de CI.
- Deja **evidencia**: reportes HTML, cobertura, capturas y videos.

## Entrada y salida de la etapa de Pruebas
- **Entra:** el `.jar` construido en la etapa 3 y los requisitos de la etapa 1.
- **Sale:** reporte con 100 % de pruebas aprobadas y cobertura ≥ 70 %, que autoriza pasar a Lanzamiento.

## Lo más importante que se prueba
- **Seguridad:** con usuario o contraseña incorrectos no se entra; sin token no hay datos; el vendedor no puede eliminar.
- **Manejo de datos:** vender 8 productos cuando hay 6 en bodega no se realiza; el stock nunca queda negativo.
