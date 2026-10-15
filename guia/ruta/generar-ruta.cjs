// Ruta rápida de la demostración: solo título y qué hace cada paso, en orden.
// Los comandos completos están en la Guía Paso a Paso (mismo número de paso).
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'e2e', 'node_modules', 'playwright'));

const FASES = [
  ['Encender y conectar', 'Windows', [
    ['Encender la VM dev-lab', 'Hyper-V → dev-lab → Iniciar. Arranca el Ubuntu donde vive todo el proyecto.'],
    ['Abrir la consola (CMD)', 'Windows + R → cmd. Desde aquí se controla todo.'],
    ['Conectarse por SSH', 'Abre una conexión cifrada con la VM (ssh dev-lab).'],
    ['Entrar a la carpeta del proyecto', 'Te ubica en crm-pymes, donde se ejecuta todo lo demás.'],
    ['Verificar Docker', 'Confirma que Docker y Docker Compose están instalados.']
  ]],
  ['Levantar los servicios', 'VM', [
    ['Levantar CRM, Prometheus y Grafana', 'Compila la app y enciende los 3 contenedores; espera a que el CRM esté listo.'],
    ['Comprobar los contenedores', 'Muestra que los 3 están arriba y el CRM en estado healthy.'],
    ['Ver el arranque de la app', 'Muestra el puerto 8080 y dónde se guarda el registro de auditoría.'],
    ['Ver el encendido en la auditoría', 'Aparece el evento APP_INICIADA con la hora exacta.'],
    ['Probar que responde', 'La API contesta {"estado":"ok"} y entrega métricas para Prometheus.']
  ]],
  ['Abrir el navegador', 'Windows', [
    ['Abrir el túnel SSH (2.ª ventana CMD)', 'Trae los puertos 8080, 3000 y 9090 a tu PC. Esa ventana queda quieta: no cerrarla.'],
    ['Entrar al CRM como admin', 'localhost:8080 → admin / marcos123 → pestaña Monitoreo en tiempo real (dejarla visible).'],
    ['Abrir Grafana y Prometheus', 'localhost:3000 (tablero en vivo) y localhost:9090/alerts (reglas de alerta).']
  ]],
  ['Ingresar datos', 'VM', [
    ['Iniciar sesión y guardar el token', 'Login por la API; el token se guarda para usarlo en los siguientes pasos.'],
    ['Registrar un cliente', 'Crea un cliente nuevo (201). Aparece también en el navegador.'],
    ['Repetir el mismo correo', 'Se rechaza (400): no se permiten clientes duplicados.'],
    ['Consultar los clientes', 'Lista los clientes guardados.']
  ]],
  ['Manejo de datos: inventario', 'VM', [
    ['Ver el inventario', 'Muestra los productos: el teclado tiene 6 unidades.'],
    ['Vender 8 teclados (hay 6)', 'Se rechaza con 409 y el stock sigue en 6. Caso clave de manejo de datos.'],
    ['Vender 2 teclados', 'Venta válida (201): total $170.000 y el stock baja a 4.']
  ]],
  ['Seguridad', 'VM', [
    ['Login con contraseña incorrecta', 'No deja entrar (401). En el panel aparece LOGIN_FALLIDO.'],
    ['Consultar sin iniciar sesión', 'Sin token responde 401: nadie lee datos sin autenticarse.'],
    ['Vendedor intenta eliminar', 'Entra, pero no tiene permiso (403) y queda ACCESO_DENEGADO.']
  ]],
  ['Simulación de ataques y monitoreo', 'VM y web', [
    ['Ejecutar la simulación de ataques', 'Fuerza bruta, lectura de /etc/passwd, token falso, escalada de privilegios y venta sin stock.'],
    ['Ver el panel del administrador', 'Los eventos críticos aparecen solos en rojo; filtro Críticos para ver solo ataques.'],
    ['Ver Grafana y alertas de Prometheus', 'Tras ~30 s: pico en Grafana y 3 alertas pasan a FIRING.'],
    ['Leer la auditoría en consola', 'Muestra los eventos guardados, incluido FUERZA_BRUTA.'],
    ['Reiniciar y comprobar persistencia', 'Tras reiniciar el CRM, el historial sigue: APP_DETENIDA y un nuevo APP_INICIADA.']
  ]]
];
const CIERRE = [
  ['Correr las pruebas automáticas', 'JUnit + cobertura, Newman y Playwright: 121 · 42 · 17 en verde.'],
  ['Inyectar un defecto', 'Rompe el stock a propósito → 5 fallan → se restaura → todo en verde.'],
  ['Apagar todo', 'docker compose down, exit y Ctrl + C en la ventana del túnel.']
];

let n = 0;
const fila = (p) => { n++; return `<div class="p"><div class="n">${n}</div><div><b>${p[0]}</b><span>${p[1]}</span></div></div>`; };
const cuerpo = FASES.map((f, i) => `<section><h2><i>${i + 1}</i>${f[0]}<em>${f[1]}</em></h2>${f[2].map(fila).join('')}</section>`).join('')
  + `<section class="cierre"><h2><i>+</i>Para cerrar (opcional)<em>VM</em></h2>${CIERRE.map(fila).join('')}</section>`;
const html = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8').replace('{{CUERPO}}', cuerpo).replace('{{TOTAL}}', n);
fs.writeFileSync(path.join(__dirname, 'ruta.html'), html);

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  await pagina.goto('file://' + path.join(__dirname, 'ruta.html'));
  await pagina.pdf({ path: path.join(__dirname, 'Ruta-Rapida-Demostracion-CRM-PyMEs.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true });
  await navegador.close();
  console.log('PDF generado: ' + n + ' pasos');
})();
