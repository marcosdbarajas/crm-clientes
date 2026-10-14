// Toma capturas de los reportes de pruebas para usarlas como evidencia en la exposición.
// Uso: node scripts/capturar-reportes.js   (desde la raíz del proyecto)
const path = require("path");
const fs = require("fs");
const { chromium } = require(path.resolve("e2e/node_modules/playwright-core"));

const RAIZ = process.cwd();
const SALIDA = path.join(RAIZ, "evidencias", "capturas");
fs.mkdirSync(SALIDA, { recursive: true });

function escapar(t) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function colorear(linea) {
  const l = escapar(linea);
  if (/BUILD SUCCESS|passed|✓/.test(linea)) return "<span class=ok>" + l + "</span>";
  if (/BUILD FAILURE|FAIL|ERROR|AssertionFailed/.test(linea)) return "<span class=err>" + l + "</span>";
  if (/^>>|^=+|Etapa/.test(linea)) return "<span class=tit>" + l + "</span>";
  return l;
}

function terminal(titulo, lineas) {
  return "<html><head><meta charset=utf-8><style>" +
    "body{margin:0;background:#0f172a;font-family:'DejaVu Sans Mono',monospace;}" +
    ".bar{background:#1e293b;color:#cbd5e1;padding:10px 16px;font:14px sans-serif}" +
    ".bar b{color:#f87171}.bar i{color:#fbbf24}.bar u{color:#4ade80;text-decoration:none}" +
    "pre{color:#e2e8f0;font-size:15px;line-height:1.5;padding:18px 22px;margin:0;white-space:pre-wrap}" +
    ".ok{color:#4ade80;font-weight:bold}.err{color:#f87171;font-weight:bold}.tit{color:#93c5fd}" +
    "</style></head><body><div id=t style=\"width:1180px\"><div class=bar><b>●</b> <i>●</i> <u>●</u> &nbsp; marcos@dev-lab: " + escapar(titulo) +
    "</div><pre>" + lineas.map(colorear).join("<br>") + "</pre></div></body></html>";
}

function leer(archivo) {
  return fs.readFileSync(path.join(RAIZ, archivo), "utf8").split("\n");
}

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });

  async function capturar(url, archivo, selector) {
    await pagina.goto(url);
    await pagina.waitForTimeout(800);
    const destino = { path: path.join(SALIDA, archivo) };
    if (typeof selector === "string") { await pagina.locator(selector).first().screenshot(destino); }
    else { await pagina.screenshot(Object.assign(destino, selector ? { clip: selector } : {})); }
    console.log("captura: " + archivo);
  }

  async function capturarHtml(html, archivo) {
    await pagina.setContent(html);
    await pagina.locator("#t").screenshot({ path: path.join(SALIDA, archivo) });
    console.log("captura: " + archivo);
  }

  // 1. Reportes HTML generados por las herramientas
  await capturar("file://" + RAIZ + "/target/site/jacoco/index.html", "jacoco-cobertura.png", "table.coverage");
  await capturar("file://" + RAIZ + "/target/reports/surefire.html", "junit-surefire.png", "table.table-striped");
  await capturar("file://" + RAIZ + "/e2e/reportes/playwright/index.html", "playwright-reporte.png", { x: 140, y: 0, width: 1000, height: 470 });

  // 2. Terminal: ejecución exitosa de JUnit
  const junit = leer("evidencias/logs/log-junit.txt").filter(function (l) {
    return /Tests run|BUILD|jacoco|surefire/.test(l) && !/argLine/.test(l);
  });
  await capturarHtml(terminal("mvn verify", ["$ mvn verify"].concat(junit)), "terminal-junit.png");

  // 3. Terminal: pruebas E2E
  const e2e = leer("evidencias/logs/log-e2e.txt").filter(function (l) { return l.trim() && !/show-report|To open/.test(l); });
  await capturarHtml(terminal("npx playwright test", ["$ npx playwright test"].concat(e2e)), "terminal-e2e.png");

  // 4. Terminal: defecto detectado y luego corregido (ambas ejecuciones son reales)
  function resumen(archivo) {
    return leer(archivo).filter(function (l) {
      return /<<< FAIL|AssertionFailed|Tests run: 42|BUILD/.test(l) && !/Time elapsed: [0-9.]+ s -- in/.test(l);
    });
  }
  await capturarHtml(terminal("./scripts/demo-falla.sh", ["$ ./scripts/demo-falla.sh",
    ">> 1. Se introduce el defecto: se elimina la validación de correo duplicado",
    ">> 2. Se ejecutan las pruebas con el defecto (deben FALLAR)"]
    .concat(resumen("evidencias/logs/log-falla-detectada.txt"))
    .concat(["", ">> 3. Se corrige el código y se vuelven a ejecutar las pruebas (deben PASAR)"])
    .concat(resumen("evidencias/logs/log-falla-corregida.txt"))), "terminal-falla.png");

  await navegador.close();
})();
