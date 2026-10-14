# CRM PyMEs · Ciclo de vida del software con énfasis en **Pruebas**

Plataforma web de gestión de clientes (CRM) para pequeñas y medianas empresas.
Proyecto académico de **Nuevas Tecnologías** que aplica las 8 etapas del ciclo de vida
del software (modelo DevOps) con herramientas open source, profundizando en la
**Etapa 4: Pruebas (Test)**.

- Tablero del proyecto (Trello): https://trello.com/b/jA0Wg09k/mi-tablero-de-trello
- Entorno: máquina virtual **dev-lab** (Ubuntu 26.04 en Hyper-V), trabajada con VS Code Remote-SSH

## ¿Qué hace el CRM?

| Función | Regla de negocio que se prueba |
|---|---|
| Registrar clientes | Nombre de 3+ letras, correo válido, celular `3xx` o fijo `60x` de 10 dígitos, empresa obligatoria, valor ≥ 0 |
| Evitar duplicados | No se permiten dos clientes con el mismo correo (sin importar mayúsculas) |
| Buscar | Por nombre del contacto o por empresa |
| Resumen | Cantidad de clientes y total de oportunidades de venta (COP) |
| Eliminar | Quita un cliente existente |

## Resultados de la etapa de Pruebas

| Nivel | Herramienta | Pruebas | Resultado |
|---|---|---|---|
| Unitarias | JUnit 5 | 34 | ✅ 34 / 34 |
| Integración (API REST) | JUnit 5 + HttpClient | 8 | ✅ 8 / 8 |
| End-to-end (navegador) | Playwright | 6 | ✅ 6 / 6 |
| Cobertura de código | JaCoCo | — | ✅ 87 % de líneas (mínimo 70 %) |

```
            /\
           /E2E\        6  · Playwright (Chromium)
          /------\
         / Integr.\     8  · JUnit 5 + API real
        /----------\
       /  Unitarias \   34 · JUnit 5
      /--------------\
```

Si una prueba falla o la cobertura baja del 70 %, **el build falla** (`mvn verify`).

## Estructura

```
crm-pymes/
├── pom.xml                       # Etapa 3: construcción con Maven (+ JUnit 5, JaCoCo, Surefire)
├── src/main/java/com/pymes/crm/
│   ├── App.java                  # Punto de entrada (servidor en el puerto 8080)
│   ├── modelo/                   # Cliente
│   ├── repositorio/              # Almacenamiento en memoria
│   ├── servicio/                 # Reglas de negocio (lo que más se prueba)
│   └── web/                      # API REST y archivos estáticos
├── src/main/resources/public/    # Interfaz web (HTML, CSS, JS)
├── src/test/java/com/pymes/crm/  # Etapa 4: pruebas unitarias y de integración (JUnit 5)
├── e2e/                          # Etapa 4: pruebas end-to-end (Playwright)
├── evidencias/
│   ├── e2e/                      # Pantallas capturadas por las pruebas E2E
│   ├── capturas/                 # Reportes y terminal (para la presentación)
│   └── logs/                     # Salida de cada ejecución
├── scripts/                      # ejecutar-pruebas.sh, demo-falla.sh, capturar-reportes.js
├── docs/                         # Plan de pruebas y ciclo de vida
├── presentacion/                 # Diapositivas .pptx / .pdf y su generador
└── .github/workflows/ci.yml      # Etapa 5: integración continua (GitHub Actions)
```

## Cómo ejecutarlo en la VM

```bash
cd ~/proyectos/nuevas-tecnologias/crm-pymes

./scripts/ejecutar-pruebas.sh      # TODA la etapa de pruebas + evidencias
./scripts/demo-falla.sh            # error a propósito -> falla -> se corrige -> pasa

java -jar target/crm-pymes-1.0.0.jar   # levanta el CRM en http://localhost:8080
```

Para ver el CRM desde Windows, en VS Code abre la pestaña **Puertos** y reenvía el `8080`.

## Reportes (evidencia)

| Reporte | Ubicación |
|---|---|
| Resultados JUnit (HTML) | `target/reports/surefire.html` |
| Cobertura JaCoCo | `target/site/jacoco/index.html` |
| Reporte Playwright | `e2e/reportes/playwright/index.html` |
| Videos de cada prueba E2E | `e2e/reportes/artefactos/**/video.webm` |
| Pantallas de las pruebas E2E | `evidencias/e2e/*.png` |
| Logs de ejecución | `evidencias/logs/*.txt` |

## Documentación y presentación

- [Plan de pruebas](docs/plan-de-pruebas.md)
- [Ciclo de vida aplicado al proyecto](docs/ciclo-de-vida.md)
- `presentacion/Etapa4-Pruebas-CRM-PyMEs.pptx` (y `.pdf`): 16 diapositivas con las evidencias reales.
  Para regenerarla: `source scripts/entorno.sh && ./scripts/ejecutar-pruebas.sh && ./scripts/demo-falla.sh && node scripts/capturar-reportes.js && node presentacion/generar.js`
