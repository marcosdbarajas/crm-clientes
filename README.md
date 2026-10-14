# CRM PyMEs · Ciclo de vida del software con énfasis en **Pruebas**

Plataforma web de gestión de clientes (CRM) para pequeñas y medianas empresas.
Proyecto académico de **Nuevas Tecnologías** que aplica las 8 etapas del ciclo de vida
del software (modelo DevOps) con herramientas open source, profundizando en la
**Etapa 4: Pruebas (Test)**.

- Tablero del proyecto (Trello): https://trello.com/b/jA0Wg09k/mi-tablero-de-trello
- Entorno: máquina virtual **dev-lab** (Ubuntu 26.04, Hyper-V)

## ¿Qué hace el CRM?

| Función | Regla de negocio |
|---|---|
| Registrar clientes | Nombre ≥ 3 letras, correo válido, celular `3xx` o fijo `60x` de 10 dígitos, empresa obligatoria, valor ≥ 0 |
| Evitar duplicados | No se permiten dos clientes con el mismo correo (sin importar mayúsculas) |
| Buscar | Por nombre del contacto o por empresa |
| Resumen | Cantidad de clientes y total de oportunidades de venta (COP) |
| Eliminar | Quita un cliente existente |

## Pirámide de pruebas implementada

```
            /\
           /E2E\        6 pruebas  · Playwright (navegador Chromium)
          /------\
         / Integr.\     8 pruebas  · JUnit 5 + HttpClient (API REST real)
        /----------\
       /  Unitarias \   34 pruebas · JUnit 5 (validador y servicio)
      /--------------\
```

- **42 pruebas JUnit** (unitarias + integración) y **6 pruebas E2E**.
- **Cobertura de código: 87 %** de líneas (JaCoCo), con un mínimo exigido del 70 %.
- Si una prueba falla o la cobertura baja del 70 %, **el build falla** (`mvn verify`).

## Estructura

```
crm-pymes/
├── pom.xml                       # Etapa 3: construcción con Maven (+ JUnit, JaCoCo, Surefire)
├── src/main/java/com/pymes/crm/
│   ├── App.java                  # Punto de entrada (servidor en el puerto 8080)
│   ├── modelo/Cliente.java
│   ├── repositorio/ClienteRepositorio.java
│   ├── servicio/                 # Reglas de negocio (lo que más se prueba)
│   └── web/                      # API REST y archivos estáticos
├── src/main/resources/public/    # Interfaz web (HTML, CSS, JS)
├── src/test/java/...             # Etapa 4: pruebas unitarias e integración (JUnit 5)
├── e2e/                          # Etapa 4: pruebas end-to-end (Playwright)
├── scripts/                      # ejecutar-pruebas.sh, demo-falla.sh
├── docs/                         # Plan de pruebas y ciclo de vida
└── .github/workflows/ci.yml      # Etapa 5: integración continua (GitHub Actions)
```

## Cómo ejecutarlo en la VM

```bash
cd ~/proyectos/nuevas-tecnologias/crm-pymes
source scripts/entorno.sh          # Maven y Node instalados sin sudo

./scripts/ejecutar-pruebas.sh      # corre TODA la etapa de pruebas y guarda evidencias
./scripts/demo-falla.sh            # introduce un error a propósito y muestra cómo lo detectan

mvn -q package -DskipTests && java -jar target/crm-pymes-1.0.0.jar   # levanta el CRM
```

La aplicación queda en `http://localhost:8080` (desde Windows: `http://dev-lab.mshome.net:8080`).

## Reportes (evidencia)

| Reporte | Ubicación |
|---|---|
| Resultados JUnit (HTML) | `target/reports/surefire.html` |
| Cobertura JaCoCo | `target/site/jacoco/index.html` |
| Reporte Playwright | `e2e/reportes/playwright/index.html` |
| Capturas de pantalla E2E | `e2e/evidencias/*.png` |
| Videos de cada prueba E2E | `e2e/reportes/artefactos/**/video.webm` |
| Logs de ejecución | `evidencias/*.txt` |

## Documentación

- [Plan de pruebas](docs/plan-de-pruebas.md)
- [Ciclo de vida aplicado al proyecto](docs/ciclo-de-vida.md)

## Presentación

- `presentacion/Etapa4-Pruebas-CRM-PyMEs.pptx` (y su versión `.pdf`): 16 diapositivas con las evidencias reales.
- Se regenera con `cd presentacion && node generar.js` después de `./scripts/ejecutar-pruebas.sh` y `node scripts/capturar-reportes.js`.
