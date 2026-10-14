# CRM PyMEs · Ciclo de vida del software con énfasis en **Pruebas**

Plataforma web de gestión de clientes, inventario y ventas para pequeñas y medianas empresas,
con monitoreo de seguridad en tiempo real.
Proyecto académico de **Nuevas Tecnologías** que aplica las 8 etapas del ciclo de vida del software
(modelo DevOps) con herramientas open source, profundizando en la **Etapa 4: Pruebas (Test)**.

- Tablero del proyecto (Trello): https://trello.com/b/jA0Wg09k/mi-tablero-de-trello
- Entorno: máquina virtual **dev-lab** (Ubuntu 26.04 en Hyper-V), trabajada con VS Code Remote-SSH

## ¿Qué hace el CRM y qué se prueba?

| Módulo | Regla que se prueba |
|---|---|
| 🔐 **Autenticación** | Con usuario o contraseña incorrectos **no deja entrar** (mismo mensaje para ambos: no revela qué usuarios existen). Contraseñas cifradas con PBKDF2 + sal. Bloqueo temporal (15 min) tras 5 intentos fallidos. La sesión (token) expira a los 30 min. |
| 🛡️ **Autorización** | Sin token no hay acceso a los datos (401). El **vendedor no puede eliminar** clientes; solo el administrador (403). |
| 📦 **Inventario y ventas** | **No se puede vender más de lo que hay en bodega** (vender 8 con 6 → rechazado, 409): el stock nunca queda negativo, ni siquiera con ventas simultáneas. Cantidades 0 o negativas → rechazadas. |
| 📡 **Monitoreo** | El administrador ve en tiempo real cómo corre la app desde que se enciende y cada evento de seguridad (fuerza bruta, cuentas bloqueadas, recorrido de rutas, accesos sin permiso). Registro de auditoría persistente. Prometheus + Grafana en Docker con alertas. |
| 👥 **Clientes** | Nombre de 3+ letras, correo válido y único, celular `3xx` o fijo `60x` de 10 dígitos, valor ≥ 0. |

Usuarios del CRM: `admin` / `marcos123` (administrador) y `vendedor` / `marcos123` (vendedor).

## Resultados de la etapa de Pruebas

| Nivel | Herramienta | Cantidad | Resultado |
|---|---|---|---|
| Unitarias | JUnit 5 | 86 | ✅ 86 / 86 |
| Integración (API REST real) | JUnit 5 + HttpClient | 35 | ✅ 35 / 35 |
| API desde Postman | Postman + Newman | 21 peticiones · 42 validaciones | ✅ 0 fallos |
| End-to-end (navegador) | Playwright | 17 | ✅ 17 / 17 |
| Cobertura de código | JaCoCo | — | ✅ 93,4 % de líneas (mínimo 70 %) |

```
              /\
             /E2E\          17 · Playwright (Chromium)
            /------\
           /  API   \       35 JUnit + 21 Postman/Newman
          /----------\
         /  Unitarias \    86 · JUnit 5
        /--------------\
```

Si una prueba falla o la cobertura baja del 70 %, **el build falla** (`mvn verify`).
Las pruebas E2E encontraron un error real: el CSS anulaba el atributo `hidden` y el panel del CRM se veía antes del login (corregido).

## Estructura

```
crm-pymes/
├── pom.xml                       # Etapa 3: Maven (+ JUnit 5, JaCoCo, Surefire)
├── src/main/java/com/pymes/crm/
│   ├── App.java / Aplicacion.java  # Punto de entrada y armado de componentes
│   ├── seguridad/                # Login, contraseñas, sesiones y roles
│   ├── monitoreo/                # Registro de auditoría, detección de ataques y métricas
│   ├── servicio/                 # Reglas de negocio: clientes e inventario
│   ├── modelo/ · repositorio/    # Datos (en memoria)
│   └── web/                      # API REST y archivos estáticos
├── src/main/resources/public/    # Interfaz web (HTML, CSS, JS)
├── src/test/java/com/pymes/crm/  # Etapa 4: pruebas unitarias y de integración (JUnit 5)
├── postman/                      # Etapa 4: colección de Postman + Newman
├── monitoreo/                    # Etapa 8: Prometheus (reglas de alerta) y Grafana (tablero)
├── Dockerfile · docker-compose.yml  # Etapas 6-8: CRM + Prometheus + Grafana en contenedores
├── e2e/                          # Etapa 4: pruebas end-to-end (Playwright)
├── evidencias/                   # e2e/ (pantallas), capturas/ (reportes), logs/
├── scripts/                      # ejecucion-oficial.sh, inyectar-defecto.sh, simular-ataques.sh...
├── docs/                         # Plan de pruebas y ciclo de vida
├── presentacion/                 # Diapositivas .pptx / .pdf y su generador
└── .github/workflows/ci.yml      # Etapa 5: integración continua (GitHub Actions)
```

## Cómo ejecutarlo en la VM

```bash
cd ~/proyectos/nuevas-tecnologias/crm-pymes

./scripts/ejecucion-oficial.sh           # EJECUCIÓN OFICIAL: todo + informe + presentación
./scripts/ejecutar-pruebas.sh            # solo las pruebas: JUnit + cobertura + Newman + E2E
./scripts/inyectar-defecto.sh inventario # inyecta un defecto (sin control de stock) y verifica que se detecta
./scripts/inyectar-defecto.sh seguridad  # inyecta un defecto (sin verificación de contraseña)
./scripts/ejecutar-postman.sh            # solo la colección de Postman con Newman

java -jar target/crm-pymes-1.0.0.jar     # levanta el CRM en http://localhost:8080
```

La ejecución oficial exige que el código esté confirmado en Git y deja en
[`evidencias/informe-ejecucion.md`](evidencias/informe-ejecucion.md) el commit evaluado, la fecha,
las versiones de las herramientas, los resultados y la inyección de defectos.

Para ver el CRM desde Windows, en VS Code abre la pestaña **Puertos** y reenvía el `8080`.
La colección `postman/crm-pymes.postman_collection.json` se puede importar en Postman
(con el CRM iniciado con `CRM_MODO_PRUEBAS=1 java -jar target/crm-pymes-1.0.0.jar 8086`).

## Monitoreo en tiempo real

- **Panel del administrador** (pestaña *Monitoreo en tiempo real*, solo rol ADMIN): hora de encendido, tiempo
  activo, peticiones, latencia, errores, sesiones, memoria y el **registro de auditoría en vivo** (cada 2 s),
  con filtros por seguridad y eventos críticos.
- **Detección de ataques**: login fallido, fuerza bruta (5 intentos en 5 min desde una IP), cuenta bloqueada,
  recorrido de rutas (`../` o `%2e%2e`), accesos sin sesión o sin permiso, ventas sin stock y errores 5xx.
- **Registro persistente** en `logs/auditoria.jsonl` (JSON Lines); en Docker, en el volumen `crm-registros`.
  Se conserva entre reinicios (se registran `APP_INICIADA` y `APP_DETENIDA`).
- **Métricas Prometheus** en `GET /metrics`.

## Docker: CRM + Prometheus + Grafana

```bash
docker compose up -d --build              # levanta los 3 contenedores
./scripts/simular-ataques.sh              # genera tráfico y ataques para ver el monitoreo en acción
docker compose logs -f crm                # salida de la app
docker compose down                       # apaga (los volúmenes y el registro se conservan)
```

| Servicio | URL | Acceso |
|---|---|---|
| CRM | http://localhost:8080 | `admin` / `marcos123` |
| Prometheus (alertas) | http://localhost:9090/alerts | — |
| Grafana (tablero) | http://localhost:3000 | `admin` / `marcos123` |

Reglas de alerta: CRM caído, fuerza bruta, recorrido de rutas, muchos accesos denegados y errores 5xx.

## Reportes (evidencia)

| Reporte | Ubicación |
|---|---|
| Resultados JUnit (HTML) | `target/reports/surefire.html` |
| Cobertura JaCoCo | `target/site/jacoco/index.html` |
| Postman / Newman | `postman/reportes/newman.html` |
| Reporte Playwright | `e2e/reportes/playwright/index.html` |
| Videos de cada prueba E2E | `e2e/reportes/artefactos/**/video.webm` |
| Pantallas de las pruebas E2E | `evidencias/e2e/*.png` |
| Logs de ejecución | `evidencias/logs/*.txt` |

## Documentación y presentación

- [Plan de pruebas](docs/plan-de-pruebas.md) · [Ciclo de vida aplicado](docs/ciclo-de-vida.md)
- `guia/Guia-Paso-a-Paso-CRM-PyMEs.docx` (y `.pdf`): guía de demostración desde la consola, paso a paso
  (33 comandos validados en orden). Se regenera con `node guia/generar-guia.js`.
- `presentacion/Etapa4-Pruebas-CRM-PyMEs.pptx` (y `.pdf`): se genera al final de la ejecución oficial,
  con los números leídos de los reportes de esa ejecución.
