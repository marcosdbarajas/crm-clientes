// Genera la guía paso a paso en Word (.docx). Con PARA_PDF=1 usa fuentes DejaVu (para convertir a PDF en la VM).
// Uso: node guia/generar-guia.js
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, Header, Footer, PageNumber, LevelFormat, PageBreak
} = require("docx");
const { PASOS, SERVICIOS, PROBLEMAS } = require("./contenido");

const PARA_PDF = process.env.PARA_PDF === "1";
const FUENTE = PARA_PDF ? "DejaVu Sans" : "Calibri";
const MONO = PARA_PDF ? "DejaVu Sans Mono" : "Consolas";
const BARRA = String.fromCharCode(92);
const C = { azul: "2563EB", navy: "0F172A", texto: "1F2937", suave: "6B7280", borde: "CBD5E1",
  codigo: "F1F5F9", verde: "15803D", verdeClaro: "F0FDF4", ambar: "B45309", ambarClaro: "FFFBEB",
  violeta: "6D28D9", violetaClaro: "F5F3FF" };
const ANCHO = 9360; // ancho útil en carta con márgenes de 1 pulgada (DXA)

function texto(t, o) {
  return new TextRun(Object.assign({ text: t, font: FUENTE, size: 21, color: C.texto }, o || {}));
}

function parrafo(runs, o) {
  return new Paragraph(Object.assign({ children: Array.isArray(runs) ? runs : [texto(runs)], spacing: { after: 100, line: 276 } }, o || {}));
}

// Recuadro con borde izquierdo de color (comando, resultado, nota, qué decir)
function bloque(lineas, o) {
  return lineas.map(function (l, i) {
    return new Paragraph({
      keepNext: i < lineas.length - 1 || o.keepNext,
      shading: { type: ShadingType.CLEAR, color: "auto", fill: o.fondo },
      border: { left: { style: BorderStyle.SINGLE, size: 18, color: o.borde, space: 8 } },
      indent: { left: 160, right: 120 },
      spacing: { before: i === 0 ? 60 : 0, after: i === lineas.length - 1 ? 140 : 0, line: 260 },
      children: (o.etiqueta && i === 0 ? [new TextRun({ text: o.etiqueta + "  ", bold: true, font: FUENTE, size: 18, color: o.borde })] : [])
        .concat([new TextRun({ text: l.split("¬").join(BARRA), font: o.mono ? MONO : FUENTE, size: o.mono ? 18 : 20,
          color: o.color || C.texto, italics: !!o.cursiva })])
    });
  });
}

function celda(t, ancho, o) {
  const op = o || {};
  return new TableCell({
    width: { size: ancho, type: WidthType.DXA },
    shading: op.fondo ? { type: ShadingType.CLEAR, color: "auto", fill: op.fondo } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({ children: [new TextRun({ text: t, font: op.mono ? MONO : FUENTE, size: op.mono ? 18 : 19,
      bold: !!op.negrita, color: op.color || C.texto })] })]
  });
}

function tabla(encabezados, filas, anchos, monoColumna) {
  const borde = { style: BorderStyle.SINGLE, size: 4, color: C.borde };
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: anchos,
    borders: { top: borde, bottom: borde, left: borde, right: borde, insideHorizontal: borde, insideVertical: borde },
    rows: [new TableRow({ tableHeader: true, children: encabezados.map(function (e, i) {
      return celda(e, anchos[i], { fondo: C.navy, color: "FFFFFF", negrita: true });
    }) })].concat(filas.map(function (f, n) {
      return new TableRow({ children: f.map(function (v, i) {
        return celda(v, anchos[i], { fondo: n % 2 ? "FFFFFF" : "F8FAFC", mono: i === monoColumna });
      }) });
    }))
  });
}

// ---------- Portada ----------
const cuerpo = [
  new Paragraph({ spacing: { before: 1800, after: 120 }, children: [texto("NUEVAS TECNOLOGÍAS · ETAPA 4: PRUEBAS", { bold: true, color: C.azul, size: 22 })] }),
  new Paragraph({ spacing: { after: 160 }, children: [texto("Guía paso a paso", { bold: true, size: 56, color: C.navy })] }),
  new Paragraph({ spacing: { after: 400 }, children: [texto("Levantar y demostrar el CRM PyMEs desde la consola: Docker, ingreso de datos, simulación de ataques y monitoreo en tiempo real.", { size: 26, color: C.suave })] }),
  parrafo([texto("Marcos Guzman", { bold: true }), texto("  ·  Docente: Ing. Carlos Pineda  ·  Octubre de 2026", { color: C.suave })], { spacing: { after: 600 } }),
  new Paragraph({ heading: HeadingLevel.HEADING_2, children: [texto("Servicios que se levantan", { bold: true, size: 26, color: C.navy })] }),
  tabla(["Servicio", "Dirección", "Acceso"], SERVICIOS, [3200, 3060, 3100], 1),
  parrafo(""),
  new Paragraph({ heading: HeadingLevel.HEADING_2, children: [texto("Cómo leer esta guía", { bold: true, size: 26, color: C.navy })] })
].concat(bloque(["comando que se escribe en la consola (cópialo tal cual)"], { fondo: C.codigo, borde: C.azul, mono: true, etiqueta: "COMANDO" }))
  .concat(bloque(["lo que debe aparecer en pantalla"], { fondo: C.verdeClaro, borde: C.verde, mono: true, etiqueta: "RESULTADO", color: C.suave }))
  .concat(bloque(["frase sugerida para explicar el paso en la exposición"], { fondo: C.violetaClaro, borde: C.violeta, cursiva: true, etiqueta: "QUÉ DECIR" }))
  .concat([parrafo([texto("Se usan dos ventanas de CMD: la ", { size: 20 }), texto("ventana 1", { bold: true, size: 20 }),
    texto(" queda conectada a la VM (todos los comandos), y la ", { size: 20 }), texto("ventana 2", { bold: true, size: 20 }),
    texto(" mantiene el túnel para ver las páginas en el navegador (paso 11).", { size: 20 })])]);

// ---------- Pasos ----------
PASOS.forEach(function (p, i) {
  if (p.seccion) {
    cuerpo.push(new Paragraph({ children: [new PageBreak()] }));
    cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 200 },
      children: [texto(p.seccion, { bold: true, size: 34, color: C.azul })] }));
  }
  cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 260, after: 80 },
    children: [texto("Paso " + (i + 1) + ".  ", { bold: true, size: 26, color: C.azul }), texto(p.titulo, { bold: true, size: 26, color: C.navy })] }));
  cuerpo.push(parrafo([texto(p.que)], { keepNext: p.comandos.length > 0 }));
  if (p.comandos.length) cuerpo.push.apply(cuerpo, bloque(p.comandos, { fondo: C.codigo, borde: C.azul, mono: true, etiqueta: "COMANDO", keepNext: !!p.resultado }));
  if (p.resultado) cuerpo.push.apply(cuerpo, bloque(p.resultado, { fondo: C.verdeClaro, borde: C.verde, mono: true, etiqueta: "RESULTADO", color: C.suave }));
  if (p.nota) cuerpo.push.apply(cuerpo, bloque([p.nota], { fondo: C.ambarClaro, borde: C.ambar, etiqueta: "NOTA" }));
  if (p.decir) cuerpo.push.apply(cuerpo, bloque(["“" + p.decir + "”"], { fondo: C.violetaClaro, borde: C.violeta, cursiva: true, etiqueta: "QUÉ DECIR" }));
});

// ---------- Problemas frecuentes ----------
cuerpo.push(new Paragraph({ children: [new PageBreak()] }));
cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 200 }, children: [texto("10. Si algo falla", { bold: true, size: 34, color: C.azul })] }));
cuerpo.push(tabla(["Mensaje o síntoma", "Solución"], PROBLEMAS, [3900, 5460]));

// ---------- Resumen de comandos ----------
cuerpo.push(new Paragraph({ children: [new PageBreak()] }));
cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 120 }, children: [texto("11. Resumen: todos los comandos en orden", { bold: true, size: 34, color: C.azul })] }));
cuerpo.push(parrafo([texto("Para tener a mano durante la exposición. El número indica el paso de la guía.", { color: C.suave, size: 20 })]));
PASOS.forEach(function (p, i) {
  if (!p.comandos.length) return;
  cuerpo.push(parrafo([texto("Paso " + (i + 1) + " · " + p.titulo, { bold: true, size: 19, color: C.navy })], { keepNext: true, spacing: { before: 120, after: 20 } }));
  cuerpo.push.apply(cuerpo, bloque(p.comandos, { fondo: C.codigo, borde: C.azul, mono: true }));
});

const documento = new Document({
  creator: "Marcos Guzman",
  title: "Guía paso a paso - CRM PyMEs",
  styles: {
    default: { document: { run: { font: FUENTE, size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 34, bold: true, color: C.azul }, paragraph: { outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 26, bold: true, color: C.navy }, paragraph: { outlineLevel: 1 } }
    ]
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1300, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
      children: [texto("CRM PyMEs · Guía de demostración desde la consola", { size: 17, color: C.suave })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ font: FUENTE, size: 17, color: C.suave, children: ["Página ", PageNumber.CURRENT, " de ", PageNumber.TOTAL_PAGES] })] })] }) },
    children: cuerpo
  }]
});

const destino = PARA_PDF ? "/tmp/Guia-Paso-a-Paso-CRM-PyMEs.docx" : path.join(__dirname, "Guia-Paso-a-Paso-CRM-PyMEs.docx");
Packer.toBuffer(documento).then(function (buffer) {
  fs.writeFileSync(destino, buffer);
  console.log("Guía generada: " + destino + " (" + PASOS.length + " pasos)");
});
