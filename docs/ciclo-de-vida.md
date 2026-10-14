# Ciclo de vida del software aplicado al CRM PyMEs

Modelo DevOps de 8 etapas (Plan → Code → Build → Test → Release → Deploy → Operate → Monitor),
documentado también en el tablero de Trello del proyecto.

| # | Etapa | Qué se hizo en este proyecto | Herramientas |
|---|---|---|---|
| 1 | **Planificación** | Objetivos, alcance y requisitos del CRM; backlog en tarjetas | Trello, OpenProject |
| 2 | **Código** | Java 21 (modelo, servicio, API) + interfaz HTML/CSS/JS, versionado con Git | VS Code (Remote-SSH), Git |
| 3 | **Construir** | `pom.xml` compila y empaqueta `crm-pymes-1.0.0.jar` | Apache Maven |
| 4 | **Pruebas** ⭐ | 34 unitarias + 8 de integración + 6 E2E, cobertura 87 % | **JUnit 5, Playwright, JaCoCo** |
| 5 | **Lanzamiento** | Pipeline CI que compila y prueba en cada cambio | GitHub Actions (`.github/workflows/ci.yml`) |
| 6 | **Desplegar** | El `.jar` se ejecuta en la VM; empaquetable en contenedor | Java, Docker (propuesto) |
| 7 | **Operar** | Servidor HTTP en el puerto 8080, endpoint `/api/salud` | Servidor HTTP del JDK, Nginx (propuesto) |
| 8 | **Monitorear** | `/api/salud` y `/api/resumen` exponen el estado y métricas del negocio | Prometheus + Grafana (propuesto) |

## ¿Por qué la etapa de Pruebas es clave?
- Detecta errores **antes** de que lleguen al cliente (más barato que corregir en producción).
- Funciona como **red de seguridad**: si alguien cambia el código y rompe algo, las pruebas fallan.
- Es **automática**: se repite en segundos, en cada cambio y en el pipeline de CI.
- Deja **evidencia**: reportes HTML, cobertura, capturas y videos.

## Entrada y salida de la etapa de Pruebas
- **Entra:** el `.jar` construido en la etapa 3 y los requisitos de la etapa 1.
- **Sale:** reporte con 100 % de pruebas aprobadas y cobertura ≥ 70 %, que autoriza pasar a Lanzamiento.
