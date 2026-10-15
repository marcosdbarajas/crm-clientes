// Convierte demostracion.html en PDF con el Chromium de Playwright (e2e/node_modules).
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'e2e', 'node_modules', 'playwright'));
(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  await pagina.goto('file://' + path.join(__dirname, 'demostracion.html'));
  await pagina.pdf({ path: path.join(__dirname, 'Demostracion-Tecnica-CRM-PyMEs.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:7pt;color:#94a3b8;width:100%;text-align:center;font-family:sans-serif">CRM PyMEs · Demostración técnica · <span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  await navegador.close();
  console.log('PDF generado');
})();
