// Genera "Cómo funciona todo" (.docx). Con PARA_PDF=1 usa fuentes DejaVu para convertirlo a PDF en la VM.
// Uso: node guia/explicacion/generar-explicacion.js
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, Header, Footer, PageNumber, LevelFormat, PageBreak, ImageRun
} = require(path.join(__dirname, "..", "node_modules", "docx"));
const { BLOQUES } = require("./contenido");

const PARA_PDF = process.env.PARA_PDF === "1";
const FUENTE = PARA_PDF ? "DejaVu Sans" : "Calibri";
const MONO = PARA_PDF ? "DejaVu Sans Mono" : "Consolas";
const C = { azul: "2563EB", navy: "0F172A", texto: "1F2937", suave: "6B7280", borde: "CBD5E1",
  ambar: "B45309", ambarClaro: "FFFBEB", verde: "15803D", verdeClaro: "F0FDF4", codigo: "F1F5F9" };
const ANCHO = 9360;

// Texto con **negritas**
function runs(t, o) {
  const base = Object.assign({ font: FUENTE, size: 21, color: C.texto }, o || {});
  return t.split("**").map(function (trozo, i) {
    return new TextRun(Object.assign({}, base, { text: trozo, bold: base.bold || i % 2 === 1 }));
  });
}

function recuadro(etiqueta, texto, borde, fondo, cursiva) {
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, color: "auto", fill: fondo },
    border: { left: { style: BorderStyle.SINGLE, size: 20, color: borde, space: 8 } },
    indent: { left: 160, right: 120 }, spacing: { before: 80, after: 160, line: 276 },
    children: [new TextRun({ text: etiqueta + "  ", bold: true, font: FUENTE, size: 19, color: borde })]
      .concat(runs(texto, { size: 20, italics: !!cursiva }))
  });
}

function tamanoPng(archivo) {
  const b = fs.readFileSync(archivo);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

function celda(t, ancho, o) {
  return new TableCell({
    width: { size: ancho, type: WidthType.DXA },
    shading: o.fondo ? { type: ShadingType.CLEAR, color: "auto", fill: o.fondo } : undefined,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    children: [new Paragraph({ children: runs(t, { size: 18, bold: !!o.negrita, color: o.color || C.texto }) })]
  });
}

function tabla(b) {
  const borde = { style: BorderStyle.SINGLE, size: 4, color: C.borde };
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA }, columnWidths: b.anchos,
    borders: { top: borde, bottom: borde, left: borde, right: borde, insideHorizontal: borde, insideVertical: borde },
    rows: [new TableRow({ tableHeader: true, children: b.enc.map(function (e, i) {
      return celda(e, b.anchos[i], { fondo: C.navy, color: "FFFFFF", negrita: true });
    }) })].concat(b.filas.map(function (f, n) {
      return new TableRow({ cantSplit: true, children: f.map(function (v, i) {
        return celda(v, b.anchos[i], { fondo: n % 2 ? "FFFFFF" : "F8FAFC", negrita: i === 0 });
      }) });
    }))
  });
}

const cuerpo = [];
let pregunta = 0;
BLOQUES.forEach(function (b) {
  if (b.tipo === "salto") cuerpo.push(new Paragraph({ children: [new PageBreak()] }));
  if (b.tipo === "h1") cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 320, after: 140 }, children: runs(b.t, { size: 32, bold: true, color: C.azul }) }));
  if (b.tipo === "h2") cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 220, after: 80 }, children: runs(b.t, { size: 25, bold: true, color: C.navy }) }));
  if (b.tipo === "p") cuerpo.push(new Paragraph({ spacing: { after: 120, line: 290 }, children: runs(b.t) }));
  if (b.tipo === "lista") b.items.forEach(function (it) {
    cuerpo.push(new Paragraph({ numbering: { reference: "vinetas", level: 0 }, spacing: { after: 80, line: 280 },
      children: Array.isArray(it) ? runs(it[0], { bold: true, color: C.navy }).concat(runs(it[1])) : runs(it) }));
  });
  if (b.tipo === "tabla") { cuerpo.push(tabla(b)); cuerpo.push(new Paragraph({ spacing: { after: 120 }, children: [] })); }
  if (b.tipo === "codigo") b.lineas.forEach(function (l, i) {
    cuerpo.push(new Paragraph({ keepNext: i < b.lineas.length - 1,
      shading: { type: ShadingType.CLEAR, color: "auto", fill: C.codigo },
      border: { left: { style: BorderStyle.SINGLE, size: 18, color: C.azul, space: 8 } }, indent: { left: 160, right: 120 },
      spacing: { before: i === 0 ? 80 : 0, after: i === b.lineas.length - 1 ? 160 : 0, line: 250 },
      children: [new TextRun({ text: l, font: MONO, size: 17, color: C.texto })] }));
  });
  if (b.tipo === "imagen") {
    const archivo = path.join(__dirname, b.archivo);
    const dim = tamanoPng(archivo);
    // Ocupa el ancho útil (624 pt = 6,5 pulgadas) sin pasar del alto máximo indicado
    const escala = Math.min(624 / dim[0], (b.alto || 9999) / dim[1]);
    cuerpo.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 160 }, children: [
      new ImageRun({ type: "png", data: fs.readFileSync(archivo), transformation: { width: Math.round(dim[0] * escala), height: Math.round(dim[1] * escala) } })] }));
  }
  if (b.tipo === "analogia") cuerpo.push(recuadro("ANALOGÍA", b.t, C.ambar, C.ambarClaro, true));
  if (b.tipo === "pregunta") {
    pregunta += 1;
    cuerpo.push(new Paragraph({ keepNext: true, spacing: { before: 160, after: 40 }, children: runs("P" + pregunta + ". " + b.q, { bold: true, color: C.navy, size: 22 }) }));
    cuerpo.push(recuadro("RESPUESTA", b.a, C.verde, C.verdeClaro));
  }
});

// Portada con índice
const secciones = BLOQUES.filter(function (b) { return b.tipo === "h1"; }).map(function (b) { return b.t; });
const portada = [
  new Paragraph({ spacing: { before: 1500, after: 120 }, children: runs("NUEVAS TECNOLOGÍAS · DOCUMENTO DE ESTUDIO", { bold: true, color: C.azul, size: 22 }) }),
  new Paragraph({ spacing: { after: 160 }, children: runs("Cómo funciona todo", { bold: true, size: 56, color: C.navy }) }),
  new Paragraph({ spacing: { after: 300 }, children: runs("Explicación del proyecto CRM PyMEs: la aplicación, la seguridad, las pruebas, el monitoreo y Docker, para entenderlo de principio a fin.", { size: 26, color: C.suave }) }),
  new Paragraph({ spacing: { after: 500 }, children: runs("**Marcos Guzman**  ·  Octubre de 2026", { color: C.suave }) }),
  new Paragraph({ spacing: { after: 120 }, children: runs("Contenido", { bold: true, size: 26, color: C.navy }) })
].concat(secciones.map(function (s) {
  return new Paragraph({ spacing: { after: 60 }, indent: { left: 200 }, children: runs(s, { size: 21 }) });
})).concat([new Paragraph({ children: [new PageBreak()] })]);

const documento = new Document({
  creator: "Marcos Guzman", title: "Cómo funciona todo - CRM PyMEs",
  numbering: { config: [{ reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "■", alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 400, hanging: 260 } }, run: { color: C.azul, size: 16 } } }] }] },
  styles: { default: { document: { run: { font: FUENTE, size: 21 } } }, paragraphStyles: [
    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 32, bold: true, color: C.azul }, paragraph: { outlineLevel: 0 } },
    { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 25, bold: true, color: C.navy }, paragraph: { outlineLevel: 1 } }] },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: runs("CRM PyMEs · Cómo funciona todo", { size: 17, color: C.suave }) })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ font: FUENTE, size: 17, color: C.suave, children: ["Página ", PageNumber.CURRENT, " de ", PageNumber.TOTAL_PAGES] })] })] }) },
    children: portada.concat(cuerpo)
  }]
});

const destino = PARA_PDF ? "/tmp/Como-Funciona-Todo-CRM-PyMEs.docx" : path.join(__dirname, "Como-Funciona-Todo-CRM-PyMEs.docx");
Packer.toBuffer(documento).then(function (buffer) {
  fs.writeFileSync(destino, buffer);
  console.log("Documento generado: " + destino);
});
