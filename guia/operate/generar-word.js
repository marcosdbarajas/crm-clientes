// Genera Operate-Diapositivas-CRM-PyMEs.docx: una página horizontal por diapositiva, para armarla en Canva.
const path = require("path");
const fs = require("fs");
const d = require(path.resolve("guia/node_modules/docx"));
const DIAP = require("./contenido.js");
const IMG = path.join(__dirname, "imagenes");
const AZUL = "1E3A8A", GRIS = "475569";

const txt = (t, o = {}) => new d.TextRun({ text: t, font: "Calibri", size: o.size || 21, bold: o.bold, color: o.color, italics: o.italics });
const par = (t, o = {}) => new d.Paragraph({ children: [txt(t, o)], spacing: { after: o.after ?? 60 } });
const vineta = (t) => new d.Paragraph({ children: [txt(t)], bullet: { level: 0 }, spacing: { after: 40 } });
const etiqueta = (t, color) => new d.Paragraph({ children: [txt(t.toUpperCase(), { bold: true, size: 17, color })], spacing: { before: 120, after: 50 } });
const sinBorde = { top: { style: d.BorderStyle.NONE }, bottom: { style: d.BorderStyle.NONE }, left: { style: d.BorderStyle.NONE }, right: { style: d.BorderStyle.NONE } };

function imagen(nombre, maxW, maxH) {
  const datos = fs.readFileSync(path.join(IMG, nombre));
  const w = datos.readUInt32BE(16), h = datos.readUInt32BE(20);
  const k = Math.min(maxW / w, maxH / h);
  return new d.Paragraph({ children: [new d.ImageRun({ type: "png", data: datos, transformation: { width: Math.round(w * k), height: Math.round(h * k) } })] });
}

function tabla(filas) {
  return new d.Table({ width: { size: 100, type: d.WidthType.PERCENTAGE }, rows: filas.map((f, i) => new d.TableRow({ children: f.map((c) =>
    new d.TableCell({ shading: i === 0 ? { type: d.ShadingType.CLEAR, fill: AZUL } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new d.Paragraph({ children: [txt(c, { size: 19, bold: i === 0, color: i === 0 ? "FFFFFF" : undefined })] })] })) })) });
}

function diapositiva(s, n) {
  const izq = [];
  if (s.enDiapositiva.length) { izq.push(etiqueta("Texto para la diapositiva", AZUL)); s.enDiapositiva.forEach((t) => izq.push(vineta(t))); }
  izq.push(etiqueta("Para explicar (dilo con tus palabras)", "B45309")); s.explicar.forEach((t) => izq.push(vineta(t)));
  const der = [];
  if (s.imagen) { der.push(etiqueta("Imagen: " + s.imagen, "166534")); der.push(imagen(s.imagen, 470, 330)); }
  else if (s.pieImagen) der.push(etiqueta("Imagen", "166534"));
  if (s.pieImagen) der.push(par(s.pieImagen, { italics: true, color: GRIS, size: 18 }));
  const cuerpo = [new d.Paragraph({ children: [txt("Diapositiva " + n, { bold: true, size: 18, color: GRIS })], spacing: { after: 0 } }),
    new d.Paragraph({ children: [txt(s.titulo, { bold: true, size: 36, color: AZUL })], spacing: { after: 120 },
      border: { bottom: { style: d.BorderStyle.SINGLE, size: 12, color: "2563EB", space: 4 } } })];
  if (s.tabla) { cuerpo.push(tabla(s.tabla)); cuerpo.push(par("", { after: 40 })); }
  cuerpo.push(new d.Table({ width: { size: 100, type: d.WidthType.PERCENTAGE }, borders: { ...sinBorde, insideHorizontal: { style: d.BorderStyle.NONE }, insideVertical: { style: d.BorderStyle.NONE } },
    rows: [new d.TableRow({ children: [
      new d.TableCell({ width: { size: s.imagen ? 48 : 70, type: d.WidthType.PERCENTAGE }, borders: sinBorde, children: izq }),
      new d.TableCell({ width: { size: s.imagen ? 52 : 30, type: d.WidthType.PERCENTAGE }, borders: sinBorde, children: der.length ? der : [par("")] })] })] }));
  return cuerpo;
}

const intro = [
  new d.Paragraph({ children: [txt("Operate · CRM PyMEs", { bold: true, size: 48, color: AZUL })], spacing: { after: 80 } }),
  par("Guion de diapositivas para armar la presentación en Canva", { size: 28, color: GRIS, after: 240 }),
  etiqueta("Cómo usar este documento", AZUL),
  vineta("Cada página es una diapositiva: el título, el texto corto que va en la lámina y la imagen que debes subir."),
  vineta("Las imágenes son evidencias reales tomadas en la VM dev-lab y están en la carpeta Operate-Evidencias, con el mismo nombre que aparece aquí."),
  vineta("La sección 'Para explicar' son ideas clave: escríbelas y dilas con tus propias palabras."),
  etiqueta("Lo que pide el profesor y dónde está", AZUL),
  tabla([["Punto pedido", "Diapositivas"], ["Descripción de la herramienta y sus características para la etapa", "2, 3 y 4"],
    ["Cómo se usó e implementó en el ciclo DevOps, paso a paso", "5, 6 y 7"], ["Evidencia práctica de funcionamiento, configuración e instalación", "5, 6 y 8 a 13"],
    ["Análisis de beneficios y limitaciones", "14 y 15"]]),
];

const doc = new d.Document({ creator: "Marcos Guzmán", title: "Operate · CRM PyMEs",
  sections: [{ properties: { page: { size: { orientation: d.PageOrientation.LANDSCAPE, width: 12240, height: 15840 }, margin: { top: 720, bottom: 720, left: 900, right: 900 } } },
    children: intro.concat(...DIAP.map((s, i) => [new d.Paragraph({ children: [new d.PageBreak()] })].concat(diapositiva(s, i + 1)))) }] });
d.Packer.toBuffer(doc).then((b) => { const f = path.join(__dirname, "Operate-Diapositivas-CRM-PyMEs.docx"); fs.writeFileSync(f, b); console.log("Word generado:", f); });
