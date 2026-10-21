// Convierte las salidas de guia/operate/salidas/ en imágenes de terminal y captura producción y Grafana.
const path = require("path");
const fs = require("fs");
const { chromium } = require(path.resolve("e2e/node_modules/playwright-core"));
const DIR = path.resolve("guia/operate");
const SALIDA = path.join(DIR, "imagenes");
fs.mkdirSync(SALIDA, { recursive: true });

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function color(l) {
  const e = esc(l);
  if (/^\$ /.test(l)) return "<span class=cmd>" + e + "</span>";
  if (/healthy|"ok"|OK |Up .*healthy|Restaurado|Respaldo creado|running salud=healthy/.test(l)) return "<span class=ok>" + e + "</span>";
  if (/restarting|unhealthy|kill 1|FALLA|Exited/.test(l)) return "<span class=err>" + e + "</span>";
  if (/^>>/.test(l)) return "<span class=tit>" + e + "</span>";
  return e;
}
function pagina(titulo, lineas) {
  return "<html><head><meta charset=utf-8><style>body{margin:0;background:#0f172a;font-family:'DejaVu Sans Mono',monospace}" +
    ".bar{background:#1e293b;color:#cbd5e1;padding:10px 16px;font:15px sans-serif}.bar b{color:#f87171}.bar i{color:#fbbf24}.bar u{color:#4ade80;text-decoration:none}" +
    "pre{color:#e2e8f0;font-size:16px;line-height:1.5;padding:18px 22px;margin:0;white-space:pre-wrap;word-break:break-all}" +
    ".ok{color:#4ade80;font-weight:bold}.err{color:#f87171;font-weight:bold}.tit{color:#93c5fd}.cmd{color:#fbbf24;font-weight:bold}" +
    "</style></head><body><div id=t style='width:1240px'><div class=bar><b>●</b> <i>●</i> <u>●</u> &nbsp; marcos@dev-lab: ~/crm-pymes · " + esc(titulo) +
    "</div><pre>" + lineas.map(color).join("<br>") + "</pre></div></body></html>";
}
const TERMINALES = [
  ["1-instalacion", "Instalación de Docker"], ["2-configuracion", "docker-compose.produccion.yml"],
  ["3-estado", "operar.sh estado"], ["4-salud", "Healthcheck y política de reinicio"],
  ["5-caida", "Recuperación automática ante una caída"], ["6-respaldo", "Respaldo y restauración"],
  ["7-logs", "Registros y volumen persistente"], ["8-despliegue", "Reinicio controlado e historial"],
];
(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 1.5 });
  for (const [archivo, titulo] of TERMINALES) {
    const lineas = fs.readFileSync(path.join(DIR, "salidas", archivo + ".txt"), "utf8").replace(/\s+$/, "").split("\n")
      .map((l) => (l.length > 150 ? l.slice(0, 147) + "..." : l));
    await p.setContent(pagina(titulo, lineas));
    await p.locator("#t").screenshot({ path: path.join(SALIDA, archivo + ".png") });
    console.log("imagen:", archivo + ".png");
  }
  // Producción funcionando: panel de monitoreo del administrador
  const crm = await nav.newPage({ viewport: { width: 1400, height: 850 }, deviceScaleFactor: 1.25 });
  await crm.goto("http://localhost:8081/");
  await crm.getByTestId("input-usuario").fill("admin");
  await crm.getByTestId("input-contrasena").fill("marcos123");
  await crm.getByTestId("btn-entrar").click();
  await crm.getByTestId("pestana-monitoreo").click();
  await crm.waitForTimeout(3000);
  await crm.screenshot({ path: path.join(SALIDA, "9-produccion-panel.png") });
  console.log("imagen: 9-produccion-panel.png");
  // Grafana: la operación se vigila en el tablero
  const g = await nav.newPage({ viewport: { width: 1600, height: 950 }, deviceScaleFactor: 1.2 });
  await g.goto("http://localhost:3000/login");
  await g.fill("input[name=user]", "admin");
  await g.fill("input[name=password]", "marcos123");
  await g.click("button[type=submit]");
  await g.waitForURL((u) => !u.pathname.startsWith("/login"));
  await g.goto("http://localhost:3000/d/crm-pymes?orgId=1&from=now-30m&to=now&kiosk");
  await g.waitForTimeout(6000);
  await g.screenshot({ path: path.join(SALIDA, "10-grafana.png") });
  console.log("imagen: 10-grafana.png");
  await nav.close();
})();
