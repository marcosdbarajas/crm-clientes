// Convierte cada página del PDF en PNG (vista-previa/pNN.png) para revisar el diseño sin abrir PowerPoint.
// Uso: node presentacion/vista-previa.mjs   (requiere: npm install --no-save pdfjs-dist@4.10.38)
import path from "path";
import fs from "fs";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const dir = path.dirname(fileURLToPath(import.meta.url));
const PDF = process.argv[2] ? path.resolve(process.argv[2]) : path.join(dir, "Etapa4-Pruebas-CRM-PyMEs.pdf");
const SALIDA = process.argv[3] ? path.resolve(process.argv[3]) : path.join(dir, "vista-previa");
const { chromium } = require(path.resolve(dir, "../e2e/node_modules/playwright-core"));
const salida = SALIDA;
fs.rmSync(salida, { recursive: true, force: true });
fs.mkdirSync(salida, { recursive: true });

const pagina = path.join(salida, "render.html");
fs.writeFileSync(pagina, "<html><body style='margin:0'><canvas id=c></canvas><script type=module>" +
  "import * as pdfjs from 'file://" + dir + "/node_modules/pdfjs-dist/build/pdf.mjs';" +
  "pdfjs.GlobalWorkerOptions.workerSrc='file://" + dir + "/node_modules/pdfjs-dist/build/pdf.worker.mjs';" +
  "window.render=async function(n){const doc=await pdfjs.getDocument('file://" + PDF + "').promise;" +
  "const p=await doc.getPage(n);const v=p.getViewport({scale:1.2});const c=document.getElementById('c');c.width=v.width;c.height=v.height;" +
  "await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return doc.numPages;};window.listo=true;</script></body></html>");

const navegador = await chromium.launch({ args: ["--allow-file-access-from-files"] });
const pg = await navegador.newPage({ viewport: { width: 1200, height: 700 } });
await pg.goto("file://" + pagina);
await pg.waitForFunction(() => window.listo);
const total = await pg.evaluate(() => window.render(1));
for (let i = 1; i <= total; i++) {
  if (i > 1) await pg.evaluate((n) => window.render(n), i);
  await pg.locator("#c").screenshot({ path: path.join(salida, "p" + String(i).padStart(2, "0") + ".png") });
}
await navegador.close();
console.log("Vista previa: " + total + " páginas en " + salida);
