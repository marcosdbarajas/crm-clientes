// Lee los resultados REALES de las pruebas desde los reportes, para que la presentación
// nunca muestre números desactualizados. Si alguna prueba falló, se detiene.
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..", "..");

function leer(relativo) {
  const archivo = path.join(RAIZ, relativo);
  if (!fs.existsSync(archivo)) {
    throw new Error("Falta " + relativo + ": ejecute primero ./scripts/ejecutar-pruebas.sh");
  }
  return fs.readFileSync(archivo, "utf8");
}

function atributo(xml, nombre) {
  const m = new RegExp(nombre + '="([0-9.]+)"').exec(xml);
  return m ? Number(m[1]) : 0;
}

// Surefire: un XML por clase de prueba (las clases anidadas tienen su propio archivo)
function junit() {
  const dir = path.join(RAIZ, "target", "surefire-reports");
  const resultado = { unitarias: 0, integracion: 0, fallos: 0, porPaquete: {}, porClase: {} };
  fs.readdirSync(dir).filter(function (f) { return /^TEST-.*[.]xml$/.test(f); }).forEach(function (f) {
    const xml = fs.readFileSync(path.join(dir, f), "utf8");
    const paquete = f.replace(/^TEST-com[.]pymes[.]crm[.]/, "").split(".")[0];
    const pruebas = atributo(xml, "tests");
    resultado.fallos += atributo(xml, "failures") + atributo(xml, "errors");
    resultado.porPaquete[paquete] = (resultado.porPaquete[paquete] || 0) + pruebas;
    const clase = f.replace(/^TEST-/, "").replace(/[.]xml$/, "").split(".").pop().split("$")[0];
    resultado.porClase[clase] = (resultado.porClase[clase] || 0) + pruebas;
    if (paquete === "web") resultado.integracion += pruebas; else resultado.unitarias += pruebas;
  });
  resultado.total = resultado.unitarias + resultado.integracion;
  return resultado;
}

// JaCoCo: cobertura de líneas total y de instrucciones por paquete
function cobertura() {
  const filas = leer("target/site/jacoco/jacoco.csv").trim().split("\n").slice(1).map(function (l) { return l.split(","); });
  let lineasCubiertas = 0, lineasTotales = 0;
  const paquetes = {};
  filas.forEach(function (c) {
    lineasCubiertas += Number(c[8]);
    lineasTotales += Number(c[7]) + Number(c[8]);
    const p = c[1].replace("com.pymes.crm.", "").replace("com.pymes.crm", "raiz");
    paquetes[p] = paquetes[p] || { cubiertas: 0, totales: 0 };
    paquetes[p].cubiertas += Number(c[4]);
    paquetes[p].totales += Number(c[3]) + Number(c[4]);
  });
  const porcentaje = function (a, b) { return Math.round((1000 * a) / b) / 10; };
  const porPaquete = {};
  Object.keys(paquetes).forEach(function (p) { porPaquete[p] = Math.round((100 * paquetes[p].cubiertas) / paquetes[p].totales); });
  return { lineas: porcentaje(lineasCubiertas, lineasTotales), cubiertas: lineasCubiertas, totales: lineasTotales, porPaquete: porPaquete };
}

// Playwright y Newman exportan JUnit XML
function e2e() {
  const xml = leer("e2e/reportes/junit-e2e.xml");
  const porArchivo = {};
  (xml.match(/<testsuite [^>]*>/g) || []).forEach(function (t) {
    porArchivo[/name="([^"]+)[.]spec[.]js"/.exec(t)[1]] = atributo(t, "tests");
  });
  return { total: atributo(xml, "tests"), fallos: atributo(xml, "failures") + atributo(xml, "errors"), porArchivo: porArchivo };
}

function newman() {
  const xml = leer("postman/reportes/newman-junit.xml");
  // Cada <testsuite> es una petición y cada <testcase> una validación (pm.test)
  // Peticiones por tema según el nombre de la carpeta (Seguridad / Manejo de datos)
  const suites = xml.match(/<testsuite name="[^"]+"/g) || [];
  const contar = function (palabra) { return suites.filter(function (n) { return n.includes(palabra); }).length; };
  return {
    seguridad: contar("Seguridad"),
    inventario: contar("Inventario"),
    peticiones: (xml.match(/<testsuite /g) || []).length,
    validaciones: (xml.match(/<testcase /g) || []).length,
    fallos: (xml.match(/<(failure|error)[ >]/g) || []).length
  };
}

// Datos de la ejecución oficial (los escribe scripts/generar-informe.js)
function ejecucion() {
  const archivo = path.join(RAIZ, "evidencias", "ejecucion.json");
  if (!fs.existsSync(archivo)) {
    throw new Error("Falta evidencias/ejecucion.json: ejecute ./scripts/ejecucion-oficial.sh");
  }
  return JSON.parse(fs.readFileSync(archivo, "utf8"));
}

function metricas(opciones) {
  const m = { junit: junit(), cobertura: cobertura(), e2e: e2e(), newman: newman() };
  if (!(opciones && opciones.sinEjecucion)) m.ejecucion = ejecucion();
  const fallos = m.junit.fallos + m.e2e.fallos + m.newman.fallos;
  if (fallos > 0) {
    throw new Error("Hay " + fallos + " pruebas fallidas: corrija antes de generar la presentación");
  }
  m.coberturaTexto = String(m.cobertura.lineas).replace(".", ",") + " %";
  return m;
}

module.exports = { metricas };
