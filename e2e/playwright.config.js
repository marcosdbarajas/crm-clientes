// Configuración de Playwright - Etapa 4: Pruebas end-to-end (E2E)
const { defineConfig } = require("@playwright/test");

const PUERTO = 8085;

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30000,
  retries: 0,
  workers: 1, // un solo navegador a la vez: la VM tiene poca RAM
  reporter: [
    ["list"],
    ["html", { outputFolder: "reportes/playwright", open: "never" }],
    ["junit", { outputFile: "reportes/junit-e2e.xml" }]
  ],
  outputDir: "reportes/artefactos",
  use: {
    baseURL: "http://localhost:" + PUERTO,
    headless: true,
    viewport: { width: 1280, height: 800 },
    screenshot: "on",   // captura al final de cada prueba
    video: "on",        // video de cada prueba (evidencia)
    trace: "retain-on-failure"
  },
  // Playwright levanta el CRM real antes de las pruebas y lo apaga al terminar
  webServer: {
    command: "java -jar ../target/crm-pymes-1.0.0.jar " + PUERTO,
    url: "http://localhost:" + PUERTO + "/api/salud",
    env: { CRM_MODO_PRUEBAS: "1" }, // habilita el reinicio de datos entre pruebas
    reuseExistingServer: false,
    timeout: 30000
  }
});
