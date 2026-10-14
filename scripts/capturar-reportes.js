// Toma capturas de los reportes de pruebas y de la terminal para usarlas como evidencia.
// Uso (desde la raíz, después de ejecutar-pruebas.sh y inyectar-defecto.sh): node scripts/capturar-reportes.js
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
  if (/BUILD SUCCESS|passed|✓|Failures: 0, Errors: 0/.test(linea)) return "<span class=ok>" + l + "</span>";
  if (/BUILD FAILURE|FAIL|ERROR|AssertionFailed|✗|failed [1-9]/.test(linea)) return "<span class=err>" + l + "</span>";
  if (/^>>|^\$ |❏/.test(linea)) return "<span class=tit>" + l + "</span>";
  return l;
}

// Página con aspecto de terminal; se captura solo el recuadro #t
function terminal(titulo, lineas) {
  return "<html><head><meta charset=utf-8><style>" +
    "body{margin:0;background:#0f172a;font-family:'DejaVu Sans Mono',monospace;}" +
    ".bar{background:#1e293b;color:#cbd5e1;padding:10px 16px;font:14px sans-serif}" +
    ".bar b{color:#f87171}.bar i{color:#fbbf24}.bar u{color:#4ade80;text-decoration:none}" +
    "pre{color:#e2e8f0;font-size:15px;line-height:1.5;padding:18px 22px;margin:0;white-space:pre-wrap}" +
    ".ok{color:#4ade80;font-weight:bold}.err{color:#f87171;font-weight:bold}.tit{color:#93c5fd}" +
    "</style></head><body><div id=t style='width:1180px'><div class=bar><b>●</b> <i>●</i> <u>●</u> &nbsp; marcos@dev-lab: " +
    escapar(titulo) + "</div><pre>" + lineas.map(colorear).join("<br>") + "</pre></div></body></html>";
}

function leer(archivo) {
  return fs.readFileSync(path.join(RAIZ, archivo), "utf8").split("\n");
}

// Mismo resumen que muestra scripts/inyectar-defecto.sh
function resumenMaven(archivo, maxFallas) {
  const lineas = leer(archivo);
  const fallas = lineas.filter(function (l) {
    return /<<< FAIL|AssertionFailed/.test(l) && !/Time elapsed: [0-9.]+ s <<< FAILURE! -- in|Suppressed|^\s/.test(l);
  }).slice(0, maxFallas);
  const totales = lineas.filter(function (l) { return /Tests run: \d+, Failures: \d+, Errors: \d+, Skipped: \d+$/.test(l); });
  const build = lineas.filter(function (l) { return /BUILD (SUCCESS|FAILURE)/.test(l); });
  return fallas.concat(totales.slice(-1)).concat(build);
}

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });

  // selector: texto CSS (captura ese elemento) u objeto {x,y,width,height} (recorte de la página)
  async function capturar(url, archivo, selector) {
    await pagina.goto(url);
    await pagina.waitForTimeout(1000);
    const destino = { path: path.join(SALIDA, archivo) };
    if (typeof selector === "string") {
      await pagina.locator(selector).first().screenshot(destino);
    } else {
      await pagina.screenshot(Object.assign(destino, selector ? { clip: selector } : {}));
    }
    console.log("captura: " + archivo);
  }

  async function capturarTerminal(titulo, lineas, archivo) {
    await pagina.setContent(terminal(titulo, lineas));
    await pagina.locator("#t").screenshot({ path: path.join(SALIDA, archivo) });
    console.log("captura: " + archivo);
  }

  // 0. Logo del CRM en PNG con fondo transparente (para la portada de la presentación)
  await pagina.setViewportSize({ width: 900, height: 492 });
  await pagina.goto("file://" + RAIZ + "/src/main/resources/public/logo.svg");
  await pagina.screenshot({ path: path.join(SALIDA, "logo.png"), omitBackground: true });
  await pagina.setViewportSize({ width: 1280, height: 720 });
  console.log("captura: logo.png");

  // 1. Reportes HTML generados por las herramientas
  await capturar("file://" + RAIZ + "/target/site/jacoco/index.html", "jacoco-cobertura.png", "table.coverage");
  await capturar("file://" + RAIZ + "/target/reports/surefire.html", "junit-surefire.png", "table.table-striped");
  await pagina.setViewportSize({ width: 1280, height: 900 });
  await capturar("file://" + RAIZ + "/e2e/reportes/playwright/index.html", "playwright-reporte.png", { x: 140, y: 0, width: 1000, height: 900 });
  await capturar("file://" + RAIZ + "/postman/reportes/newman.html", "newman-reporte.png", { x: 0, y: 392, width: 1280, height: 250 });
  await pagina.setViewportSize({ width: 1280, height: 720 });

  // 2. Terminal: JUnit (un renglón por clase de prueba + total)
  const junit = leer("evidencias/logs/log-junit.txt").filter(function (l) {
    return /Tests run: [1-9]\d*, .* -- in |Tests run: \d+, Failures: \d+, Errors: \d+, Skipped: \d+$|BUILD/.test(l);
  }).map(function (l) { return l.replace(/, Time elapsed: [0-9.]+ s/, ""); });
  await capturarTerminal("mvn verify", ["$ mvn verify"].concat(junit), "terminal-junit.png");

  // 3. Terminal: Playwright
  const e2e = leer("evidencias/logs/log-e2e.txt").filter(function (l) { return l.trim() && !/show-report|To open/.test(l); });
  await capturarTerminal("npx playwright test", ["$ npx playwright test"].concat(e2e), "terminal-e2e.png");

  // 4. Terminal: Newman (solo las carpetas de seguridad e inventario, más el resumen)
  let carpeta = "";
  const postman = leer("evidencias/logs/log-postman.txt").filter(function (l) {
    const t = l.trim();
    if (t.startsWith("❏")) carpeta = t;
    const enCarpeta = /1\. Seguridad|4\. Manejo/.test(carpeta);
    return (enCarpeta && /^❏|^↳|✓|✗/.test(t)) || /^│ +(requests|assertions)/.test(t);
  });
  await capturarTerminal("newman run crm-pymes.postman_collection.json",
    ["$ newman run crm-pymes.postman_collection.json"].concat(postman), "terminal-postman.png");

  // 5. Terminal: demostraciones de falla (ambas ejecuciones son reales)
  const demos = [
    ["inventario", "se elimina el control de stock (se podría vender más de lo que hay en bodega)"],
    ["seguridad", "se elimina la verificación de la contraseña (cualquiera podría entrar)"]
  ];
  for (const d of demos) {
    await capturarTerminal("./scripts/inyectar-defecto.sh " + d[0], ["$ ./scripts/inyectar-defecto.sh " + d[0],
      ">> 1. Se introduce el defecto: " + d[1],
      ">> 2. Se ejecutan las pruebas con el defecto (deben FALLAR)"]
      .concat(resumenMaven("evidencias/logs/defecto-" + d[0] + "-detectada.txt", 4))
      .concat(["", ">> 3. Se corrige el código y se vuelven a ejecutar las pruebas (deben PASAR)"])
      .concat(resumenMaven("evidencias/logs/defecto-" + d[0] + "-corregida.txt", 0)), "terminal-defecto-" + d[0] + ".png");
  }

  // 6. Monitoreo con Docker (solo si Prometheus y Grafana están encendidos: docker compose up -d)
  const disponible = async function (url) {
    try { return (await fetch(url)).ok; } catch (e) { return false; }
  };
  if (await disponible("http://localhost:3000/api/health")) {
    const grafana = await navegador.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.25 });
    await grafana.goto("http://localhost:3000/login");
    await grafana.fill("input[name=user]", "admin");
    await grafana.fill("input[name=password]", "marcos123");
    await grafana.click("button[type=submit]");
    await grafana.waitForURL(function (u) { return !u.pathname.startsWith("/login"); });
    await grafana.goto("http://localhost:3000/d/crm-pymes?orgId=1&from=now-15m&to=now&kiosk");
    await grafana.waitForTimeout(6000); // Grafana termina de dibujar los paneles
    await grafana.screenshot({ path: path.join(SALIDA, "grafana-tablero.png") });
    await grafana.close();
    console.log("captura: grafana-tablero.png");
  } else {
    console.log("Grafana no está encendido: se omite su captura");
  }
  if (await disponible("http://localhost:9090/-/ready")) {
    await pagina.setViewportSize({ width: 1400, height: 900 });
    await pagina.goto("http://localhost:9090/alerts");
    await pagina.waitForTimeout(2500);
    await pagina.screenshot({ path: path.join(SALIDA, "prometheus-alertas.png") });
    console.log("captura: prometheus-alertas.png");
  }

  await navegador.close();
})();
