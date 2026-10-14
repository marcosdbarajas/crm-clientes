# Informe de ejecución · Etapa 4: Pruebas

| Dato | Valor |
|---|---|
| Fecha | 2026-10-14 18:32:18 |
| Commit evaluado | `f3b1a24` |
| Sistema | Ubuntu 26.04.1 LTS (VM dev-lab, Hyper-V) |
| Java / Maven | OpenJDK 25.0.4.1 / Maven 3.9.11 |
| Node.js / Playwright / Newman | v22.20.0 / 1.55.1 / 6.2.1 |
| Duración total | 1 min 27 s |

## Resultados

| Nivel | Herramienta | Resultado | Estado |
|---|---|---|---|
| Unitarias | JUnit 5 | 86 pruebas | ✅ |
| Integración (API real) | JUnit 5 + HttpClient | 35 pruebas | ✅ |
| API (colección) | Postman + Newman | 21 peticiones · 42 validaciones · 0 fallos | ✅ |
| End-to-end | Playwright (Chromium) | 17 pruebas | ✅ |
| Cobertura | JaCoCo | 93,4 % de líneas (716/767); mínimo 70 % | ✅ |

Pruebas por tema: seguridad 21 unitarias + 12 de API + 10 peticiones Postman + 5 E2E ·
inventario 10 unitarias + 7 de API + 6 peticiones Postman + 3 E2E.

## Inyección de defectos (eficacia de las pruebas)

| Defecto inyectado | Pruebas que lo detectaron | Código restaurado y pruebas en verde |
|---|---|---|
| Sin control de stock (se podría vender 8 con 6 en bodega) | 5 | ✅ |
| Sin verificación de contraseña (cualquiera podría entrar) | 9 | ✅ |

## Monitoreo (Docker: CRM + Prometheus + Grafana)

Tras simular los ataques (`evidencias/logs/simulacion-ataques.txt`), Prometheus disparó estas alertas:

| Alerta | Estado | Descripción |
|---|---|---|
| AtaqueFuerzaBruta | FIRING | Posible ataque de fuerza bruta |
| RecorridoDeRutas | FIRING | Intento de leer archivos internos |
| MuchosAccesosDenegados | FIRING | Muchos accesos sin permiso |

Pruebas del monitoreo: 21 unitarias + 7 de API + 3 E2E (el panel muestra en vivo un ataque mientras el administrador lo mira).

## Evidencias de esta ejecución

| Evidencia | Ubicación |
|---|---|
| Salida completa de la ejecución | `evidencias/logs/ejecucion-oficial.txt` |
| Reporte JUnit (HTML) | `target/reports/surefire.html` |
| Cobertura JaCoCo | `target/site/jacoco/index.html` |
| Reporte Postman / Newman | `postman/reportes/newman.html` |
| Registro de auditoría (Docker) | volumen `crm-registros` → `/datos/logs/auditoria.jsonl` |
| Tablero Grafana / alertas | `evidencias/capturas/grafana-tablero.png` · `prometheus-alertas.png` |
| Reporte Playwright y videos | `e2e/reportes/playwright/index.html` · `e2e/reportes/artefactos/` |
| Pantallas de las pruebas E2E | `evidencias/e2e/` |
| Capturas para la presentación | `evidencias/capturas/` |
