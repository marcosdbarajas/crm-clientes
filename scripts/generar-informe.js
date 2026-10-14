// Informe de la ejecución oficial: entorno, commit, resultados de cada herramienta y defectos inyectados.
// Lo llama scripts/ejecucion-oficial.sh; escribe evidencias/ejecucion.json y evidencias/informe-ejecucion.md
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { metricas } = require("../presentacion/lib/metricas");

const RAIZ = path.resolve(__dirname, "..");

function comando(c) {
  return execSync(c + " 2>&1", { encoding: "utf8" }).split("\n")[0].trim();
}

function sistema() {
  const linea = fs.readFileSync("/etc/os-release", "utf8").split("\n").find(function (l) { return l.startsWith("PRETTY_NAME="); });
  return linea ? linea.split("=")[1].replace(/"/g, "") : "Linux";
}

function version(paquete, carpeta) {
  return JSON.parse(fs.readFileSync(path.join(RAIZ, carpeta, "node_modules", paquete, "package.json"), "utf8")).version;
}

const segundos = Number(process.env.EJECUCION_DURACION || 0);
const ejecucion = {
  fecha: process.env.EJECUCION_FECHA || comando("date '+%Y-%m-%d %H:%M:%S'"),
  commit: process.env.EJECUCION_COMMIT || comando("git rev-parse --short HEAD"),
  sistema: sistema(),
  java: comando("java -version").replace(/^openjdk version "([^"]+)".*/, "OpenJDK $1"),
  maven: comando("mvn -v").replace(/^Apache Maven ([0-9.]+).*/, "$1"),
  node: comando("node -v"),
  playwright: version("@playwright/test", "e2e"),
  newman: version("newman", "postman"),
  duracion: Math.floor(segundos / 60) + " min " + (segundos % 60) + " s"
};
fs.writeFileSync(path.join(RAIZ, "evidencias", "ejecucion.json"), JSON.stringify(ejecucion, null, 2) + "\n");

// Pruebas que fallaron con cada defecto inyectado (último resumen de Maven)
function defecto(nombre) {
  const log = fs.readFileSync(path.join(RAIZ, "evidencias", "logs", "defecto-" + nombre + "-detectada.txt"), "utf8");
  const totales = log.match(/Tests run: \d+, Failures: \d+, Errors: \d+, Skipped: \d+$/gm) || [];
  const m = /Failures: (\d+), Errors: (\d+)/.exec(totales[totales.length - 1] || "");
  const corregida = fs.readFileSync(path.join(RAIZ, "evidencias", "logs", "defecto-" + nombre + "-corregida.txt"), "utf8");
  return { fallas: m ? Number(m[1]) + Number(m[2]) : 0, restaurado: /BUILD SUCCESS/.test(corregida) };
}

const M = metricas();
const archivoAlertas = path.join(RAIZ, "evidencias", "logs", "prometheus-alertas.json");
const alertas = fs.existsSync(archivoAlertas) ? JSON.parse(fs.readFileSync(archivoAlertas, "utf8")).data.alerts : null;
const J = M.junit;
const inv = defecto("inventario");
const seg = defecto("seguridad");
const ok = function (b) { return b ? "✅" : "❌"; };

// Sección de monitoreo: alertas que disparó Prometheus durante la simulación de ataques
const seccionMonitoreo = [
  "## Monitoreo (Docker: CRM + Prometheus + Grafana)",
  "",
  alertas === null
    ? "Docker no estaba encendido durante esta ejecución."
    : "Tras simular los ataques (`evidencias/logs/simulacion-ataques.txt`), Prometheus disparó estas alertas:",
  ""
].concat(alertas === null ? [] : ["| Alerta | Estado | Descripción |", "|---|---|---|"].concat(alertas.map(function (a) {
  return "| " + a.labels.alertname + " | " + a.state.toUpperCase() + " | " + a.annotations.resumen + " |";
}))).concat(["", "Pruebas del monitoreo: " + (J.porClase.MonitorTest + J.porClase.RegistroEventosTest) + " unitarias + "
  + J.porClase.MonitoreoApiTest + " de API + " + M.e2e.porArchivo.monitoreo
  + " E2E (el panel muestra en vivo un ataque mientras el administrador lo mira)."]).join(String.fromCharCode(10));

const informe = `# Informe de ejecución · Etapa 4: Pruebas

| Dato | Valor |
|---|---|
| Fecha | ${ejecucion.fecha} |
| Commit evaluado | \`${ejecucion.commit}\` |
| Sistema | ${ejecucion.sistema} (VM dev-lab, Hyper-V) |
| Java / Maven | ${ejecucion.java} / Maven ${ejecucion.maven} |
| Node.js / Playwright / Newman | ${ejecucion.node} / ${ejecucion.playwright} / ${ejecucion.newman} |
| Duración total | ${ejecucion.duracion} |

## Resultados

| Nivel | Herramienta | Resultado | Estado |
|---|---|---|---|
| Unitarias | JUnit 5 | ${J.unitarias} pruebas | ${ok(J.fallos === 0)} |
| Integración (API real) | JUnit 5 + HttpClient | ${J.integracion} pruebas | ${ok(J.fallos === 0)} |
| API (colección) | Postman + Newman | ${M.newman.peticiones} peticiones · ${M.newman.validaciones} validaciones · ${M.newman.fallos} fallos | ${ok(M.newman.fallos === 0)} |
| End-to-end | Playwright (Chromium) | ${M.e2e.total} pruebas | ${ok(M.e2e.fallos === 0)} |
| Cobertura | JaCoCo | ${M.coberturaTexto} de líneas (${M.cobertura.cubiertas}/${M.cobertura.totales}); mínimo 70 % | ${ok(M.cobertura.lineas >= 70)} |

Pruebas por tema: seguridad ${J.porClase.AuthServiceTest + J.porClase.HashContrasenaTest} unitarias + ${J.porClase.SeguridadApiTest} de API + ${M.newman.seguridad} peticiones Postman + ${M.e2e.porArchivo.seguridad} E2E ·
inventario ${J.porClase.InventarioServiceTest} unitarias + ${J.porClase.InventarioApiTest} de API + ${M.newman.inventario} peticiones Postman + ${M.e2e.porArchivo.inventario} E2E.

## Inyección de defectos (eficacia de las pruebas)

| Defecto inyectado | Pruebas que lo detectaron | Código restaurado y pruebas en verde |
|---|---|---|
| Sin control de stock (se podría vender 8 con 6 en bodega) | ${inv.fallas} | ${ok(inv.restaurado)} |
| Sin verificación de contraseña (cualquiera podría entrar) | ${seg.fallas} | ${ok(seg.restaurado)} |

${seccionMonitoreo}

## Evidencias de esta ejecución

| Evidencia | Ubicación |
|---|---|
| Salida completa de la ejecución | \`evidencias/logs/ejecucion-oficial.txt\` |
| Reporte JUnit (HTML) | \`target/reports/surefire.html\` |
| Cobertura JaCoCo | \`target/site/jacoco/index.html\` |
| Reporte Postman / Newman | \`postman/reportes/newman.html\` |
| Registro de auditoría (Docker) | volumen \`crm-registros\` → \`/datos/logs/auditoria.jsonl\` |
| Tablero Grafana / alertas | \`evidencias/capturas/grafana-tablero.png\` · \`prometheus-alertas.png\` |
| Reporte Playwright y videos | \`e2e/reportes/playwright/index.html\` · \`e2e/reportes/artefactos/\` |
| Pantallas de las pruebas E2E | \`evidencias/e2e/\` |
| Capturas para la presentación | \`evidencias/capturas/\` |
`;
fs.writeFileSync(path.join(RAIZ, "evidencias", "informe-ejecucion.md"), informe);
console.log("Informe generado: evidencias/informe-ejecucion.md (commit " + ejecucion.commit + ")");
