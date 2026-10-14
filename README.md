# CRM PyMEs · Ciclo de vida del software con énfasis en **Pruebas**

Plataforma web de gestión de clientes, inventario y ventas para pequeñas y medianas empresas.
Proyecto académico de **Nuevas Tecnologías** que aplica las 8 etapas del ciclo de vida del software
(modelo DevOps) con herramientas open source, profundizando en la **Etapa 4: Pruebas (Test)**.

- Tablero del proyecto (Trello): https://trello.com/b/jA0Wg09k/mi-tablero-de-trello
- Entorno: máquina virtual **dev-lab** (Ubuntu 26.04 en Hyper-V), trabajada con VS Code Remote-SSH

## ¿Qué hace el CRM y qué se prueba?

| Módulo | Regla que se prueba |
|---|---|
| 🔐 **Autenticación** | Con usuario o contraseña incorrectos **no deja entrar** (mismo mensaje para ambos: no revela qué usuarios existen). Contraseñas cifradas con PBKDF2 + sal. Bloqueo tras 5 intentos fallidos. La sesión (token) expira a los 30 min. |
| 🛡️ **Autorización** | Sin token no hay acceso a los datos (401). El **vendedor no puede eliminar** clientes; solo el administrador (403). |
| 📦 **Inventario y ventas** | **No se puede vender más de lo que hay en bodega** (vender 8 con 6 → rechazado, 409): el stock nunca queda negativo, ni siquiera con ventas simultáneas. Cantidades 0 o negativas → rechazadas. |
| 👥 **Clientes** | Nombre de 3+ letras, correo válido y único, celular `3xx` o fijo `60x` de 10 dígitos, valor ≥ 0. |

Usuarios de demostración: `admin` / `Admin2026*` (administrador) y `vendedor` / `Vendedor2026*` (vendedor).

## Resultados de la etapa de Pruebas

| Nivel | Herramienta | Cantidad | Resultado |
|---|---|---|---|
| Unitarias | JUnit 5 | 64 | ✅ 64 / 64 |
| Integración (API REST real) | JUnit 5 + HttpClient | 27 | ✅ 27 / 27 |
| API desde Postman | Postman + Newman | 21 peticiones · 42 validaciones | ✅ 0 fallos |
| End-to-end (navegador) | Playwright | 14 | ✅ 14 / 14 |
| Cobertura de código | JaCoCo | — | ✅ 92,6 % de líneas (mínimo 70 %) |

```
              /\
             /E2E\          14 · Playwright (Chromium)
            /------\
           /  API   \       27 JUnit + 21 Postman/Newman
          /----------\
         /  Unitarias \    64 · JUnit 5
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
│   ├── servicio/                 # Reglas de negocio: clientes e inventario
│   ├── modelo/ · repositorio/    # Datos (en memoria)
│   └── web/                      # API REST y archivos estáticos
├── src/main/resources/public/    # Interfaz web (HTML, CSS, JS)
├── src/test/java/com/pymes/crm/  # Etapa 4: pruebas unitarias y de integración (JUnit 5)
├── postman/                      # Etapa 4: colección de Postman + Newman
├── e2e/                          # Etapa 4: pruebas end-to-end (Playwright)
├── evidencias/                   # e2e/ (pantallas), capturas/ (reportes), logs/
├── scripts/                      # ejecutar-pruebas.sh, ejecutar-postman.sh, inyectar-defecto.sh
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
- `presentacion/Etapa4-Pruebas-CRM-PyMEs.pptx` (y `.pdf`): se genera al final de la ejecución oficial,
  con los números leídos de los reportes de esa ejecución.
