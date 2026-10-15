// Guía de comandos de la demostración: título, qué hace, DÓNDE se pega y el comando exacto.
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'e2e', 'node_modules', 'playwright'));
const FASES = require('./pasos.cjs');

const VENTANAS = {
  W: ['w', 'Windows'],
  V1: ['v1', 'Ventana 1 · VM'],
  V2: ['v2', 'Ventana 2 · túnel'],
  V3: ['v3', 'Ventana 3 · CMD'],
  NAV: ['nav', 'Navegador + ventana 1']
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const barra = (s) => s.split('¬').join(String.fromCharCode(92));

let n = 0;
const paso = (p) => {
  n++;
  const v = VENTANAS[p[0]];
  const codigo = p[3].length ? `<pre>${p[3].map((c) => esc(barra(c))).join('\n')}</pre>` : '';
  const verás = p[4] ? `<div class="ver">Verás: <code>${esc(p[4])}</code></div>` : '';
  return `<div class="p"><div class="n">${n}</div><div class="c"><div class="t"><b>${p[1]}</b><span class="d ${v[0]}">${v[1]}</span></div>`
    + `<div class="q">${esc(p[2])}</div>${codigo}${verás}</div></div>`;
};
const cuerpo = FASES.map((f, i) => `<section${i === FASES.length - 1 ? ' class="cierre"' : ''}><h2><i>${i === FASES.length - 1 ? '+' : i + 1}</i>${f[0]}</h2>${f[1].map(paso).join('')}</section>`).join('');
const html = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8').replace('{{CUERPO}}', cuerpo).replace('{{TOTAL}}', n);
fs.writeFileSync(path.join(__dirname, 'ruta.html'), html);

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  await pagina.goto('file://' + path.join(__dirname, 'ruta.html'));
  await pagina.pdf({ path: path.join(__dirname, 'Ruta-Rapida-Demostracion-CRM-PyMEs.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:7pt;color:#94a3b8;width:100%;text-align:center;font-family:sans-serif">CRM PyMEs · Guía de comandos · <span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  await navegador.close();
  console.log('PDF generado: ' + n + ' pasos');
})();
