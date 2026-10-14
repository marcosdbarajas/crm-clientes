// Sistema de diseño de la presentación: colores, tipografía y componentes reutilizables.
const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const RAIZ = path.resolve(__dirname, "..", "..");

// PARA_PDF=1 usa fuentes instaladas en la VM (DejaVu) para que el PDF se vea igual en cualquier equipo
const PARA_PDF = process.env.PARA_PDF === "1";
const FUENTE = PARA_PDF ? "DejaVu Sans" : "Segoe UI";
const CODIGO = PARA_PDF ? "DejaVu Sans Mono" : "Consolas";
// DejaVu es más ancha que Segoe UI/Consolas: en el PDF se reduce un poco el tamaño
const AJUSTE_TITULO = PARA_PDF ? 0.86 : 1;
const AJUSTE_CODIGO = PARA_PDF ? 0.84 : 1;

const C = {
  navy: "0F172A", azul: "2563EB", azulClaro: "DBEAFE", texto: "1F2937", suave: "6B7280",
  borde: "E5E7EB", fondo: "F8FAFC", verde: "15803D", verdeClaro: "DCFCE7", rojo: "B91C1C",
  rojoClaro: "FEE2E2", ambar: "B45309", ambarClaro: "FEF3C7", blanco: "FFFFFF", violeta: "6D28D9", violetaClaro: "EDE9FE"
};

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 pulgadas
pptx.author = "Marcos Guzman";
pptx.title = "Etapa 4: Pruebas - CRM PyMEs";

let numero = 0;

// Tamaño real de un PNG (ancho y alto están en los bytes 16 a 24 del archivo)
function tamanoPng(relativo) {
  const cabecera = Buffer.alloc(24);
  const fd = fs.openSync(path.join(RAIZ, relativo), "r");
  fs.readSync(fd, cabecera, 0, 24, 0);
  fs.closeSync(fd);
  return [cabecera.readUInt32BE(16), cabecera.readUInt32BE(20)];
}

// Inserta una imagen dentro de una caja conservando su proporción; alinea arriba o al centro
function imagen(slide, relativo, x, y, w, h, opciones) {
  const o = opciones || {};
  const dim = tamanoPng(relativo);
  const escala = Math.min(w / dim[0], h / dim[1]);
  const iw = dim[0] * escala;
  const ih = dim[1] * escala;
  const ix = x + (w - iw) / 2;
  const iy = o.arriba ? y : y + (h - ih) / 2;
  if (o.borde !== false) {
    slide.addShape(pptx.ShapeType.rect, { x: ix - 0.03, y: iy - 0.03, w: iw + 0.06, h: ih + 0.06,
      fill: { color: C.blanco }, line: { color: C.borde, width: 1 },
      shadow: { type: "outer", blur: 6, offset: 2, angle: 90, opacity: 0.18, color: "000000" } });
  }
  slide.addImage({ path: path.join(RAIZ, relativo), x: ix, y: iy, w: iw, h: ih });
  return { x: ix, y: iy, w: iw, h: ih };
}

// Diapositiva de contenido con título, etiqueta de sección y número de página
function contenido(titulo, seccion) {
  numero += 1;
  const s = pptx.addSlide();
  s.background = { color: C.blanco };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.12, fill: { color: C.azul }, line: { color: C.azul } });
  s.addText(seccion.toUpperCase(), { x: 0.6, y: 0.35, w: 9, h: 0.3, fontFace: FUENTE, fontSize: 11, bold: true, color: C.azul, charSpacing: 2 });
  s.addText(titulo, { x: 0.6, y: 0.62, w: 12.1, h: 0.75, fontFace: FUENTE, fontSize: Math.round(28 * AJUSTE_TITULO), bold: true, color: C.navy });
  s.addText("CRM PyMEs · Etapa 4: Pruebas", { x: 0.6, y: 7.0, w: 6, h: 0.3, fontFace: FUENTE, fontSize: 10, color: C.suave });
  s.addText(String(numero + 1), { x: 12.1, y: 7.0, w: 0.6, h: 0.3, fontFace: FUENTE, fontSize: 10, color: C.suave, align: "right" });
  return s;
}

// Diapositiva oscura (portada y cierre)
function oscura() {
  numero += 1;
  const s = pptx.addSlide();
  s.background = { color: C.navy };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: C.azul }, line: { color: C.azul } });
  return s;
}

// Lista con viñetas; cada elemento puede ser texto o [negrita, resto]
function vinetas(slide, items, x, y, w, h, tam, color) {
  const runs = [];
  items.forEach(function (it, i) {
    const ultimo = i === items.length - 1;
    const base = { fontFace: FUENTE, fontSize: tam || 16, color: color || C.texto };
    if (Array.isArray(it)) {
      runs.push({ text: it[0], options: Object.assign({}, base, { bold: true, bullet: { code: "25A0" }, color: color || C.navy }) });
      runs.push({ text: it[1], options: Object.assign({}, base, { breakLine: !ultimo }) });
    } else {
      runs.push({ text: it, options: Object.assign({}, base, { bullet: { code: "25A0" }, breakLine: !ultimo }) });
    }
  });
  slide.addText(runs, { x: x, y: y, w: w, h: h, valign: "top", paraSpaceAfter: 8, margin: 0 });
}

// Bloque de código con fondo oscuro; lineas es un arreglo de strings
function codigo(slide, lineas, x, y, w, h, titulo, tam) {
  slide.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: C.navy }, line: { color: C.navy }, rectRadius: 0.08 });
  if (titulo) {
    slide.addText(titulo, { x: x + 0.2, y: y + 0.08, w: w - 0.4, h: 0.3, fontFace: CODIGO, fontSize: 10, color: "94A3B8" });
  }
  const runs = lineas.map(function (l, i) {
    let color = "E2E8F0";
    if (/^ *(\/\/|<!--|#)/.test(l)) color = "94A3B8";
    else if (/@Test|@Parameterized|@ValueSource|@CsvSource|@DisplayName|@Nested|@BeforeEach|pm[.]test/.test(l)) color = "FBBF24";
    else if (/<artifactId>|<groupId>|assert|expect/.test(l)) color = "93C5FD";
    return { text: l.length ? l : " ", options: { fontFace: CODIGO, fontSize: Math.round((tam || 12) * AJUSTE_CODIGO * 2) / 2, color: color, breakLine: i < lineas.length - 1 } };
  });
  slide.addText(runs, { x: x + 0.2, y: y + (titulo ? 0.42 : 0.18), w: w - 0.4, h: h - (titulo ? 0.55 : 0.3), valign: "top", margin: 0, paraSpaceAfter: 0 });
}

// Tarjeta con número grande (indicador)
function kpi(slide, valor, etiqueta, x, y, w, color, fondo, alto) {
  const h = alto || 1.25;
  slide.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: fondo }, line: { color: fondo }, rectRadius: 0.1 });
  slide.addText(valor, { x: x, y: y + 0.08, w: w, h: h * 0.52, fontFace: FUENTE, fontSize: 28, bold: true, color: color, align: "center", valign: "middle" });
  slide.addText(etiqueta, { x: x + 0.1, y: y + h * 0.56, w: w - 0.2, h: h * 0.4, fontFace: FUENTE, fontSize: 12, color: C.texto, align: "center", valign: "top" });
}

// Tarjeta con título y texto, con una franja de color a la izquierda
function tarjeta(slide, titulo, texto, x, y, w, h, color, fondo) {
  slide.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: fondo || C.fondo }, line: { color: fondo || C.borde }, rectRadius: 0.1 });
  slide.addShape(pptx.ShapeType.rect, { x: x, y: y + 0.2, w: 0.08, h: h - 0.4, fill: { color: color || C.azul }, line: { color: color || C.azul } });
  slide.addText(titulo, { x: x + 0.3, y: y + 0.15, w: w - 0.5, h: 0.45, fontFace: FUENTE, fontSize: 16, bold: true, color: color || C.navy });
  slide.addText(texto, { x: x + 0.3, y: y + 0.62, w: w - 0.5, h: h - 0.75, fontFace: FUENTE, fontSize: 13, color: C.texto, valign: "top" });
}

// Pie de imagen centrado
function leyenda(slide, texto, x, y, w) {
  slide.addText(texto, { x: x, y: y, w: w, h: 0.3, fontFace: FUENTE, fontSize: 11, color: C.suave, align: "center" });
}

// Notas del orador: se guardan y se agregan al final, en orden
const notas = [];
function nota(slide, texto) {
  notas.push([slide, texto]);
}

function guardar(nombreArchivo) {
  notas.forEach(function (n) { n[0].addNotes(n[1]); });
  const destino = PARA_PDF ? path.join("/tmp", nombreArchivo) : path.join(__dirname, "..", nombreArchivo);
  return pptx.writeFile({ fileName: destino });
}

module.exports = { pptx, C, FUENTE, CODIGO, PARA_PDF, contenido, oscura, imagen, vinetas, codigo, kpi, tarjeta, leyenda, nota, guardar };
