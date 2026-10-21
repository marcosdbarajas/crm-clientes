// Convierte instalacion.html en PDF con el Chromium de Playwright (e2e/node_modules).
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'e2e', 'node_modules', 'playwright'));
(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  await pagina.goto('file://' + path.join(__dirname, 'instalacion.html'));
  await pagina.pdf({ path: path.join(__dirname, 'Instalacion-Herramientas-CRM-PyMEs.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true });
  await navegador.close();
  console.log('PDF generado');
})();
