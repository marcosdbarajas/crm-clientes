// Pasos de la demostración con DÓNDE se pega cada comando.
// ¬ = barra invertida (se reemplaza al generar). Líneas de máximo ~95 caracteres para que
// al copiar desde el PDF la continuación con barra invertida mantenga el comando completo.
// Ventanas: W = Windows · V1 = ventana 1 (conectada a la VM) · V2 = túnel · V3 = CMD para abrir páginas · NAV = navegador
const T = 'Authorization: Bearer $TOKEN';
module.exports = [
 ['Encender y conectar', [
  ['W', 'Encender la VM dev-lab', 'Hyper-V → dev-lab → Iniciar. Espera ~1 minuto a que arranque Ubuntu.', []],
  ['W', 'Abrir la ventana 1 (CMD)', 'Windows + R → escribe cmd → Enter.', []],
  ['V1', 'Conectarse a la VM por SSH', 'Desde aquí la ventana 1 queda dentro de la VM. Si pregunta, escribe yes.', ['ssh dev-lab'], 'marcos@dev-lab:~$'],
  ['V1', 'Entrar a la carpeta del proyecto', 'Todos los comandos siguientes se ejecutan desde aquí.', ['cd ~/proyectos/nuevas-tecnologias/crm-pymes', 'ls']],
  ['V1', 'Verificar Docker', 'Muestra las versiones instaladas.', ['docker --version', 'docker compose version'], 'Docker version 29.1.3 · Docker Compose version 2.40.3']
 ]],
 ['Levantar los servicios', [
  ['V1', 'Levantar CRM, Prometheus y Grafana', 'Compila y enciende los 3 contenedores; espera a que estén listos.', ['docker compose up -d --build --wait'], 'Container crm-pymes Healthy (y los otros dos)'],
  ['V1', 'Comprobar los contenedores', 'El CRM debe decir (healthy).', ['docker compose ps']],
  ['V1', 'Ver el arranque de la app', 'Puerto y archivo de auditoría.', ['docker compose logs crm'], 'CRM PyMEs escuchando en http://localhost:8080'],
  ['V1', 'Ver el encendido en la auditoría', 'Evento APP_INICIADA con la hora exacta.', ['docker exec crm-pymes grep APP_ /datos/logs/auditoria.jsonl']],
  ['V1', 'Probar que responde', 'Estado del servicio y una métrica de Prometheus.', ['curl -s localhost:8080/api/salud', 'curl -s localhost:8080/metrics | grep crm_tiempo_activo'], '{"estado":"ok"}']
 ]],
 ['Abrir las páginas', [
  ['V2', 'Abrir el túnel (ventana 2)', 'Abre OTRA ventana: Windows + R → cmd. Pega el comando; la ventana queda quieta, no la cierres.',
    ['ssh -N -L 8080:localhost:8080 -L 8081:localhost:8081 -L 3000:localhost:3000 -L 9090:localhost:9090 dev-lab'], '(no muestra nada: el túnel está abierto)'],
  ['V3', 'Abrir el CRM (ventana 3)', 'Abre una tercera ventana CMD y pega. Entra con admin / marcos123 y abre la pestaña Monitoreo en tiempo real.', ['start http://localhost:8080']],
  ['V3', 'Abrir Grafana y Prometheus', 'En la misma ventana 3. Grafana: admin / marcos123.', ['start http://localhost:3000', 'start http://localhost:9090/alerts']]
 ]],
 ['Ingresar datos (vuelve a la ventana 1)', [
  ['V1', 'Iniciar sesión y guardar el token', 'El token queda en la variable TOKEN para los siguientes pasos.',
    ['TOKEN=$(curl -s -d "usuario=admin&contrasena=marcos123" localhost:8080/api/login ¬', '  | sed -n \'s/.*"token":"¬([^"]*¬)".*/¬1/p\')', 'echo $TOKEN'], 'un texto aleatorio (el token)'],
  ['V1', 'Registrar un cliente', 'Crea el cliente (201). Aparece también en el navegador.',
    ['curl -s -H "' + T + '" ¬', '  --data-urlencode "nombre=Carlos Ruiz" --data-urlencode "email=carlos@ferreteria.co" ¬', '  -d "telefono=3159876543" --data-urlencode "empresa=Ferreteria El Tornillo" ¬', '  -d "valorOportunidad=1200000" localhost:8080/api/clientes'], '{"id":1,"nombre":"Carlos Ruiz",...}'],
  ['V1', 'Repetir el mismo correo', 'Se rechaza (400): no se permiten duplicados.',
    ['curl -s -H "' + T + '" ¬', '  --data-urlencode "nombre=Carlos R" --data-urlencode "email=CARLOS@ferreteria.co" ¬', '  -d "telefono=3159876543" --data-urlencode "empresa=Otra" ¬', '  -d "valorOportunidad=1000" localhost:8080/api/clientes'], '{"error":"Ya existe un cliente con el correo ..."}'],
  ['V1', 'Consultar los clientes', 'Lista los clientes guardados.', ['curl -s -H "' + T + '" localhost:8080/api/clientes']]
 ]],
 ['Manejo de datos: inventario', [
  ['V1', 'Ver el inventario', 'El teclado tiene 6 unidades.', ['curl -s -H "' + T + '" localhost:8080/api/productos'], '"Teclado inalámbrico",...,"stock":6'],
  ['V1', 'Vender 8 teclados (hay 6)', 'Se rechaza con 409 y el stock no cambia. Caso clave de manejo de datos.',
    ['curl -s -w " [HTTP %{http_code}]" -H "' + T + '" ¬', '  -d "productoId=1&cantidad=8" localhost:8080/api/ventas'], 'Stock insuficiente ... solicitadas 8, disponibles 6 [HTTP 409]'],
  ['V1', 'Vender 2 teclados', 'Venta válida (201); el stock baja de 6 a 4.',
    ['curl -s -H "' + T + '" -d "productoId=1&cantidad=2" localhost:8080/api/ventas', 'curl -s -H "' + T + '" localhost:8080/api/productos'], '"total":170000 · luego "stock":4']
 ]],
 ['Seguridad', [
  ['V1', 'Login con contraseña incorrecta', 'No deja entrar (401). En el panel aparece LOGIN_FALLIDO.',
    ['curl -s -w " [HTTP %{http_code}]" -d "usuario=admin&contrasena=hola123" localhost:8080/api/login'], 'Usuario o contraseña incorrectos [HTTP 401]'],
  ['V1', 'Consultar sin iniciar sesión', 'Sin token responde 401.', ['curl -s -w " [HTTP %{http_code}]" localhost:8080/api/clientes'], 'Debe iniciar sesión [HTTP 401]'],
  ['V1', 'El vendedor intenta eliminar', 'Entra, pero no tiene permiso: 403 y queda ACCESO_DENEGADO.',
    ['TV=$(curl -s -d "usuario=vendedor&contrasena=marcos123" localhost:8080/api/login ¬', '  | sed -n \'s/.*"token":"¬([^"]*¬)".*/¬1/p\')',
     'curl -s -w " [HTTP %{http_code}]" -X DELETE -H "Authorization: Bearer $TV" ¬', '  localhost:8080/api/clientes/1'], 'No tiene permisos para esta acción [HTTP 403]']
 ]],
 ['Simulación de ataques y monitoreo', [
  ['V1', 'Ejecutar la simulación de ataques', 'Fuerza bruta, lectura de /etc/passwd, token falso, escalada de privilegios y venta sin stock. Mira el panel mientras corre.',
    ['./scripts/simular-ataques.sh'], 'intento 1..6 -> 401 · /../../etc/passwd -> 400 · DELETE -> 403 · vender 8 -> 409'],
  ['NAV', 'Ver el panel del administrador', 'En el navegador: los eventos críticos salen solos en rojo (filtro Críticos). El mismo resumen por consola en la ventana 1:',
    ['curl -s -H "' + T + '" localhost:8080/api/monitoreo/resumen']],
  ['V1', 'Ver las alertas de Prometheus', 'Espera ~30 s. Las alertas pasan a firing (también en Grafana y en localhost:9090/alerts).',
    ['curl -s localhost:9090/api/v1/alerts | python3 -m json.tool | grep -E \'"alertname"|"state"\''], '"AtaqueFuerzaBruta" ... "firing"'],
  ['V1', 'Leer la auditoría en consola', 'Últimos eventos y luego solo los críticos.',
    ['docker exec crm-pymes tail -n 5 /datos/logs/auditoria.jsonl', 'docker exec crm-pymes grep CRITICO /datos/logs/auditoria.jsonl'], '"nivel":"CRITICO","tipo":"FUERZA_BRUTA"'],
  ['V1', 'Reiniciar y comprobar que se conserva', 'El historial sigue: APP_DETENIDA y un nuevo APP_INICIADA. Después vuelve a iniciar sesión (el token anterior ya no sirve).',
    ['docker compose restart crm', 'docker compose up -d --wait', 'docker exec crm-pymes grep APP_ /datos/logs/auditoria.jsonl']]
 ]],
 ['Para cerrar (opcional)', [
  ['V1', 'Correr las pruebas automáticas', 'JUnit + cobertura, Newman y Playwright (~1 min, puertos propios).', ['./scripts/ejecutar-pruebas.sh'], 'Tests run: 121, Failures: 0 · 42 validaciones · 17 passed'],
  ['V1', 'Inyectar un defecto', 'Rompe el stock a propósito: fallan 5, se restaura y todo vuelve a verde.', ['./scripts/inyectar-defecto.sh inventario'], 'Failures: 5 · BUILD FAILURE → Failures: 0 · BUILD SUCCESS'],
  ['V1', 'Apagar todo', 'Apaga los contenedores (los datos se conservan) y sale de la VM. En la ventana 2 cierra el túnel con Ctrl + C.', ['docker compose down', 'exit']]
 ]]
];
