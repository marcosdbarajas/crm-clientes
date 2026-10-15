// Genera la página interactiva (botón Copiar en cada comando) a partir de pasos.cjs.
const path = require('path');
const fs = require('fs');
const FASES = require('./pasos.cjs');
const B = String.fromCharCode(92);
const datos = FASES.map(([f, ps]) => [f, ps.map(([v, t, q, c, ver]) => [v, t, q, c.map((x) => x.split('¬').join(B)), ver || ''])]);
const json = JSON.stringify(datos).split('<').join(B + 'u003c');
const html = fs.readFileSync(path.join(__dirname, 'pagina.html'), 'utf8').replace('__DATOS__', () => json);
fs.writeFileSync(path.join(__dirname, 'Comandos-Demostracion-CRM-PyMEs.html'), '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + html.replace('<div class="wrap">', '</head><body><div class="wrap">') + '</body></html>');
console.log('Página generada');
