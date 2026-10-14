// Contenido de la guía paso a paso. En los comandos, el símbolo ¬ representa una barra invertida
// (se reemplaza al generar el documento).
const PASOS = [];
const paso = function (p) { PASOS.push(p); };

const SERVICIOS = [
  ["CRM PyMEs (la aplicación)", "http://localhost:8080", "admin / marcos123 · vendedor / marcos123"],
  ["Prometheus (métricas y alertas)", "http://localhost:9090/alerts", "sin usuario"],
  ["Grafana (tablero en vivo)", "http://localhost:3000", "admin / marcos123"]
];

// ------------------------------------------------------------------ Parte 1: preparación y arranque
paso({
  seccion: "1. Preparación y conexión",
  titulo: "Encender la máquina virtual dev-lab",
  que: "Abre el Administrador de Hyper-V en Windows, selecciona la máquina dev-lab y presiona Iniciar. Espera alrededor de un minuto a que arranque Ubuntu.",
  comandos: [],
  decir: "Todo el proyecto vive en una máquina virtual Ubuntu llamada dev-lab; en Windows no se instaló nada."
});
paso({
  titulo: "Abrir la consola (CMD)",
  que: "Presiona Windows + R, escribe cmd y presiona Enter. Se abre la consola de Windows desde donde se controla todo.",
  comandos: [],
  decir: "Voy a trabajar todo desde la consola, como se hace en un servidor real."
});
paso({
  titulo: "Conectarse a la máquina virtual por SSH",
  que: "Abre una conexión segura con la VM. La primera vez puede preguntar si confías en el equipo: escribe yes. Si pide contraseña, es la de tu usuario de Ubuntu.",
  comandos: ["ssh dev-lab"],
  resultado: ["marcos@dev-lab:~$"],
  decir: "SSH es una conexión cifrada: desde aquí controlo el servidor donde corre la aplicación."
});
paso({
  titulo: "Entrar a la carpeta del proyecto",
  que: "Te ubica en la carpeta del CRM. Todos los comandos siguientes se ejecutan desde aquí.",
  comandos: ["cd ~/proyectos/nuevas-tecnologias/crm-pymes", "ls"],
  resultado: ["Dockerfile  docker-compose.yml  docs  e2e  evidencias  monitoreo  pom.xml  postman  scripts  src ..."]
});
paso({
  titulo: "Verificar que Docker está instalado",
  que: "Muestra la versión de Docker y de Docker Compose (la herramienta que levanta varios contenedores a la vez).",
  comandos: ["docker --version", "docker compose version"],
  resultado: ["Docker version 29.1.3 ...", "Docker Compose version 2.40.3 ..."]
});

paso({
  seccion: "2. Levantar todos los servicios con Docker",
  titulo: "Levantar el CRM, Prometheus y Grafana",
  que: "Construye la imagen del CRM (compila el código con Maven) y enciende los 3 contenedores en segundo plano. Con --wait la consola espera hasta que el CRM esté listo (healthy) antes de devolverte el control. La primera vez tarda unos minutos; después, unos 15 segundos.",
  comandos: ["docker compose up -d --build --wait"],
  resultado: ["Container crm-pymes       Healthy", "Container crm-prometheus  Healthy", "Container crm-grafana     Healthy"],
  decir: "Con un solo comando se levanta toda la infraestructura: la aplicación y su monitoreo, cada uno en su contenedor."
});
paso({
  titulo: "Comprobar que los 3 contenedores están arriba",
  que: "Lista los contenedores y su estado. El CRM debe decir (healthy): Docker comprueba solo que responde.",
  comandos: ["docker compose ps"],
  resultado: ["crm-grafana      Up ...", "crm-prometheus   Up ...", "crm-pymes        Up ... (healthy)"]
});
paso({
  titulo: "Ver el arranque de la aplicación",
  que: "Muestra la salida del contenedor del CRM: el puerto en que escucha y dónde guarda el registro de auditoría.",
  comandos: ["docker compose logs crm"],
  resultado: ["crm-pymes | CRM PyMEs escuchando en http://localhost:8080 · registro: /datos/logs/auditoria.jsonl"]
});
paso({
  titulo: "Ver el encendido en el registro de auditoría",
  que: "Lee las últimas líneas del registro guardado en el volumen de Docker. Aparece el evento APP_INICIADA con la hora exacta en que se encendió.",
  comandos: ["docker exec crm-pymes grep APP_ /datos/logs/auditoria.jsonl"],
  resultado: ["{\"id\":..,\"fecha\":\"2026-10-14T...\",\"nivel\":\"INFO\",\"tipo\":\"APP_INICIADA\",...,\"detalle\":\"CRM PyMEs 1.0.0 encendido en el puerto 8080...\"}"],
  decir: "Desde que la aplicación se enciende, todo queda registrado y guardado de forma persistente."
});
paso({
  titulo: "Probar que la aplicación responde",
  que: "Consulta el estado del servicio y las métricas que lee Prometheus.",
  comandos: ["curl -s localhost:8080/api/salud", "curl -s localhost:8080/metrics | grep crm_tiempo_activo"],
  resultado: ["{\"estado\":\"ok\"}", "crm_tiempo_activo_segundos 42"]
});

// ------------------------------------------------------------------ Parte 2: navegador y datos
paso({
  seccion: "3. Abrir las páginas en el navegador",
  titulo: "Abrir un túnel desde Windows (segunda ventana de CMD)",
  que: "La VM tiene firewall: el túnel SSH lleva los puertos 8080, 3000 y 9090 a tu PC de forma segura. Abre OTRA ventana de CMD (Windows + R, cmd) y escribe el comando. La ventana se queda \"quieta\": es normal, no la cierres mientras presentas.",
  comandos: ["ssh -N -L 8080:localhost:8080 -L 3000:localhost:3000 -L 9090:localhost:9090 dev-lab"],
  resultado: ["(no muestra nada: el túnel queda abierto)"],
  nota: "Si dice \"Address already in use\", ya hay otro túnel abierto: ciérralo o usa ese mismo."
});
paso({
  titulo: "Entrar al CRM como administrador",
  que: "En el navegador abre http://localhost:8080 e inicia sesión con admin / marcos123. Abre la pestaña \"Monitoreo en tiempo real\" y déjala visible: ahí aparecerá en vivo todo lo que hagas desde la consola.",
  comandos: [],
  decir: "Este es el panel del administrador: muestra desde cuándo está encendida la app, las peticiones y cada evento de seguridad, actualizado cada 2 segundos."
});
paso({
  titulo: "Abrir Grafana y Prometheus",
  que: "En otras pestañas del navegador abre http://localhost:3000 (Grafana, usuario admin / marcos123: muestra el tablero \"CRM PyMEs · Monitoreo en tiempo real\") y http://localhost:9090/alerts (las reglas de alerta de Prometheus, por ahora en verde).",
  comandos: []
});

paso({
  seccion: "4. Ingresar datos desde la consola (API REST)",
  titulo: "Iniciar sesión y guardar el token",
  que: "Vuelve a la primera ventana (la conectada a dev-lab). Inicia sesión por la API y guarda el token de sesión en la variable TOKEN para usarlo en los siguientes comandos.",
  comandos: [
    "TOKEN=$(curl -s -d \"usuario=admin&contrasena=marcos123\" localhost:8080/api/login | sed -n 's/.*\"token\":\"¬([^\"]*¬)\".*/¬1/p')",
    "echo $TOKEN"
  ],
  resultado: ["-FdBqXyOVQPJd3phyy5XjCWfJE2U87QDqgDJkPaoyhQ   (un token aleatorio distinto cada vez)"],
  decir: "Sin este token no se puede consultar ningún dato: la API exige autenticación."
});
paso({
  titulo: "Registrar un cliente",
  que: "Envía un cliente nuevo al CRM. Responde con el cliente guardado (código 201).",
  comandos: ["curl -s -H \"Authorization: Bearer $TOKEN\" --data-urlencode \"nombre=Carlos Ruiz\" --data-urlencode \"email=carlos@ferreteria.co\" -d \"telefono=3159876543\" --data-urlencode \"empresa=Ferreteria El Tornillo\" -d \"valorOportunidad=1200000\" localhost:8080/api/clientes"],
  resultado: ["{\"id\":1,\"nombre\":\"Carlos Ruiz\",\"email\":\"carlos@ferreteria.co\",...,\"valorOportunidad\":1200000}"]
});
paso({
  titulo: "Intentar registrar el mismo correo otra vez",
  que: "La regla de negocio no permite clientes duplicados: responde 400 con el motivo.",
  comandos: ["curl -s -H \"Authorization: Bearer $TOKEN\" --data-urlencode \"nombre=Carlos R\" --data-urlencode \"email=CARLOS@ferreteria.co\" -d \"telefono=3159876543\" --data-urlencode \"empresa=Otra\" -d \"valorOportunidad=1000\" localhost:8080/api/clientes"],
  resultado: ["{\"error\":\"Ya existe un cliente con el correo CARLOS@ferreteria.co\"}"]
});
paso({
  titulo: "Consultar los clientes",
  que: "Lista los clientes registrados. En el navegador (pestaña Operación) también aparece.",
  comandos: ["curl -s -H \"Authorization: Bearer $TOKEN\" localhost:8080/api/clientes"],
  resultado: ["[{\"id\":1,\"nombre\":\"Carlos Ruiz\",...}]"]
});

paso({
  seccion: "5. Manejo de datos: inventario",
  titulo: "Ver el inventario",
  que: "Muestra los productos y sus unidades en bodega: el teclado tiene 6.",
  comandos: ["curl -s -H \"Authorization: Bearer $TOKEN\" localhost:8080/api/productos"],
  resultado: ["[{\"id\":1,\"nombre\":\"Teclado inalámbrico\",\"precio\":85000,\"stock\":6}, ...]"]
});
paso({
  titulo: "Intentar vender 8 teclados (solo hay 6)",
  que: "La venta se rechaza con código 409 y el stock no cambia: el inventario nunca queda en negativo.",
  comandos: ["curl -s -w \" [HTTP %{http_code}]\" -H \"Authorization: Bearer $TOKEN\" -d \"productoId=1&cantidad=8\" localhost:8080/api/ventas"],
  resultado: ["{\"error\":\"Stock insuficiente para Teclado inalámbrico: solicitadas 8, disponibles 6\"} [HTTP 409]"],
  decir: "Este es el caso más importante de manejo de datos: no se puede vender lo que no hay en bodega."
});
paso({
  titulo: "Hacer una venta válida de 2 teclados",
  que: "Se registra la venta (201), se calcula el total y el stock baja de 6 a 4.",
  comandos: [
    "curl -s -H \"Authorization: Bearer $TOKEN\" -d \"productoId=1&cantidad=2\" localhost:8080/api/ventas",
    "curl -s -H \"Authorization: Bearer $TOKEN\" localhost:8080/api/productos"
  ],
  resultado: ["{\"id\":1,...,\"cantidad\":2,\"total\":170000,\"vendedor\":\"admin\"}", "[{\"id\":1,\"nombre\":\"Teclado inalámbrico\",\"precio\":85000,\"stock\":4}, ...]"]
});

// ------------------------------------------------------------------ Parte 3: seguridad y monitoreo
paso({
  seccion: "6. Seguridad desde la consola",
  titulo: "Login con contraseña incorrecta",
  que: "El sistema no deja entrar (401) y no entrega token. En el panel aparece al instante un evento LOGIN_FALLIDO en amarillo.",
  comandos: ["curl -s -w \" [HTTP %{http_code}]\" -d \"usuario=admin&contrasena=hola123\" localhost:8080/api/login"],
  resultado: ["{\"error\":\"Usuario o contraseña incorrectos\"} [HTTP 401]"],
  decir: "Con datos incorrectos no se entra, y el mismo mensaje sirve para usuario o contraseña: no revela qué usuarios existen."
});
paso({
  titulo: "Consultar datos sin iniciar sesión",
  que: "Sin token la API responde 401: nadie puede leer los clientes sin autenticarse.",
  comandos: ["curl -s -w \" [HTTP %{http_code}]\" localhost:8080/api/clientes"],
  resultado: ["{\"error\":\"Debe iniciar sesión\"} [HTTP 401]"]
});
paso({
  titulo: "El vendedor intenta eliminar un cliente",
  que: "El vendedor sí entra, pero no tiene permiso de administrador: responde 403 y queda registrado como ACCESO_DENEGADO.",
  comandos: [
    "TV=$(curl -s -d \"usuario=vendedor&contrasena=marcos123\" localhost:8080/api/login | sed -n 's/.*\"token\":\"¬([^\"]*¬)\".*/¬1/p')",
    "curl -s -w \" [HTTP %{http_code}]\" -X DELETE -H \"Authorization: Bearer $TV\" localhost:8080/api/clientes/1"
  ],
  resultado: ["{\"error\":\"No tiene permisos para esta acción\"} [HTTP 403]"]
});

paso({
  seccion: "7. Simular un ataque y verlo en el monitoreo",
  titulo: "Ejecutar la simulación de ataques",
  que: "Genera tráfico normal y una serie de ataques: fuerza bruta (6 contraseñas al azar), lectura de /etc/passwd con ../, token falsificado, escalada de privilegios y venta sin stock. Mira el panel del navegador mientras corre.",
  comandos: ["./scripts/simular-ataques.sh"],
  resultado: ["intento 1..6 -> 401   ·   GET /../../etc/passwd -> 400   ·   token falso -> 401", "DELETE /api/clientes/1 -> 403   ·   vender 8 teclados -> 409"],
  decir: "Ahora simulo un ataque real. Fíjense en el panel: los eventos críticos aparecen solos, en rojo, sin recargar la página."
});
paso({
  titulo: "Revisar el panel del administrador",
  que: "En la pestaña Monitoreo en tiempo real: suben Logins fallidos, Ataques de fuerza bruta, Cuentas bloqueadas e Intentos de recorrido de rutas. Usa el filtro Críticos para ver solo los ataques (FUERZA_BRUTA, CUENTA_BLOQUEADA, RECORRIDO_DE_RUTAS).",
  comandos: []
});
paso({
  titulo: "Ver el ataque en Grafana y las alertas en Prometheus",
  que: "Espera unos 30 segundos. Grafana muestra el pico de eventos de seguridad y el contador de críticos en rojo. En http://localhost:9090/alerts las reglas AtaqueFuerzaBruta, RecorridoDeRutas y MuchosAccesosDenegados pasan a FIRING (rojo). Duran 5 minutos y luego se apagan solas.",
  comandos: ["curl -s localhost:9090/api/v1/alerts | python3 -m json.tool | grep -E '\"alertname\"|\"state\"'"],
  resultado: ["\"alertname\": \"AtaqueFuerzaBruta\",  \"state\": \"firing\"", "\"alertname\": \"RecorridoDeRutas\",   \"state\": \"firing\""],
  decir: "Prometheus vigila desde afuera: aunque nadie esté mirando el panel, dispara la alerta."
});
paso({
  titulo: "Leer el registro de auditoría desde la consola",
  que: "Muestra los últimos eventos guardados y luego solo los críticos. Es el mismo registro que ve el panel, guardado en el volumen de Docker.",
  comandos: [
    "docker exec crm-pymes tail -n 5 /datos/logs/auditoria.jsonl",
    "docker exec crm-pymes grep CRITICO /datos/logs/auditoria.jsonl"
  ],
  resultado: ["{...\"nivel\":\"CRITICO\",\"tipo\":\"FUERZA_BRUTA\",...,\"detalle\":\"Posible ataque de fuerza bruta: 5 intentos fallidos en 5 minutos desde 172.18.0.1\"}"]
});
paso({
  titulo: "Demostrar que el registro se conserva al reiniciar",
  que: "Reinicia el contenedor del CRM, espera a que vuelva a estar listo y lee el registro: siguen los eventos anteriores y aparecen APP_DETENIDA y un nuevo APP_INICIADA. Nota: los clientes y ventas están en memoria y vuelven a los datos iniciales; el registro de auditoría no se pierde.",
  comandos: ["docker compose restart crm", "docker compose up -d --wait", "docker exec crm-pymes grep APP_ /datos/logs/auditoria.jsonl"],
  resultado: ["...\"tipo\":\"APP_INICIADA\"...", "...\"tipo\":\"APP_DETENIDA\"...", "...\"tipo\":\"APP_INICIADA\"..."],
  nota: "Después del reinicio vuelve a iniciar sesión en el navegador (el token anterior ya no sirve)."
});

paso({
  seccion: "8. Ejecutar las pruebas automáticas (etapa de Pruebas)",
  titulo: "Correr toda la suite de pruebas",
  que: "Ejecuta JUnit con cobertura, Postman con Newman y Playwright en el navegador. Usa sus propios puertos (8085 y 8086), así que no interfiere con Docker. Tarda alrededor de un minuto.",
  comandos: ["./scripts/ejecutar-pruebas.sh"],
  resultado: ["Tests run: 121, Failures: 0 · BUILD SUCCESS · Cobertura 93,4 %", "Peticiones: 21 ejecutadas, 0 fallidas · Validaciones: 42 · 17 passed"]
});
paso({
  titulo: "Inyectar un defecto y ver que las pruebas lo detectan",
  que: "Quita a propósito el control de stock, corre las pruebas (fallan: BUILD FAILURE), restaura el código y las vuelve a correr (BUILD SUCCESS).",
  comandos: ["./scripts/inyectar-defecto.sh inventario"],
  resultado: ["Tests run: 121, Failures: 5 · BUILD FAILURE", "Tests run: 121, Failures: 0 · BUILD SUCCESS"],
  decir: "Así se demuestra que las pruebas sí protegen el sistema: si alguien rompe una regla, se detecta antes de llegar al cliente."
});

paso({
  seccion: "9. Apagar todo al terminar",
  titulo: "Apagar los contenedores y salir",
  que: "Apaga los 3 contenedores. Los volúmenes (registro de auditoría, métricas y Grafana) se conservan para la próxima vez. Luego cierra la sesión SSH y, en la otra ventana, el túnel con Ctrl + C.",
  comandos: ["docker compose down", "exit"],
  resultado: ["Container crm-grafana Removed · Container crm-prometheus Removed · Container crm-pymes Removed"]
});

const PROBLEMAS = [
  ["ssh: connect to host ... timed out", "La VM está apagada o arrancando. Enciéndela en Hyper-V y espera un minuto."],
  ["Bind for 0.0.0.0:8080 failed: port is already allocated", "Otra copia del CRM usa el puerto. Ejecuta: pkill -f crm-pymes-1.0.0.jar y repite docker compose up -d"],
  ["Address already in use (al abrir el túnel)", "Ya hay un túnel abierto en otra ventana: úsalo o ciérralo con Ctrl + C."],
  ["Cuenta bloqueada por demasiados intentos fallidos", "Es la protección contra fuerza bruta: espera 15 minutos o ejecuta docker compose restart crm."],
  ["El navegador no carga localhost:8080", "Revisa que la ventana del túnel siga abierta y que docker compose ps muestre crm-pymes (healthy)."],
  ["\"Sesión inválida\" o \"Debe iniciar sesión\" en curl", "El token expiró (30 min) o el CRM se reinició: repite el comando TOKEN=$(...) del paso de inicio de sesión."]
];

module.exports = { PASOS, SERVICIOS, PROBLEMAS };
