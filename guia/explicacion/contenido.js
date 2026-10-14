// Contenido de "Cómo funciona todo". Tipos de bloque: h1, h2, p, lista, tabla, codigo, imagen, analogia, pregunta, salto.
// En los textos, **así** se escribe en negrita.
const B = [];
const h1 = function (t) { B.push({ tipo: "h1", t: t }); };
const h2 = function (t) { B.push({ tipo: "h2", t: t }); };
const p = function (t) { B.push({ tipo: "p", t: t }); };
const lista = function (items) { B.push({ tipo: "lista", items: items }); };
const tabla = function (enc, filas, anchos) { B.push({ tipo: "tabla", enc: enc, filas: filas, anchos: anchos }); };
const codigo = function (lineas) { B.push({ tipo: "codigo", lineas: lineas }); };
const imagen = function (archivo, alto) { B.push({ tipo: "imagen", archivo: archivo, alto: alto }); };
const analogia = function (t) { B.push({ tipo: "analogia", t: t }); };
const pregunta = function (q, a) { B.push({ tipo: "pregunta", q: q, a: a }); };
const salto = function () { B.push({ tipo: "salto" }); };

// ---------------------------------------------------------------- 1
h1("1. La idea en una página");
p("Tu trabajo es la **etapa 4 del ciclo de vida del software: Pruebas**. Para mostrarla construimos un proyecto real, el **CRM PyMEs**, y lo probamos de forma automática, con evidencia. Después le agregamos **monitoreo en tiempo real** y lo pusimos en **Docker**.");
p("Todo se reduce a tres piezas que trabajan juntas:");
lista([
  ["La aplicación (CRM PyMEs): ", "una página web con login, clientes, inventario y ventas, hecha en Java. Tiene reglas de negocio (no vender más de lo que hay, no dejar entrar con datos falsos)."],
  ["Las pruebas: ", "programas que usan la aplicación por ti y verifican que las reglas se cumplan. Son 121 en Java (JUnit), 21 peticiones en Postman/Newman y 17 en el navegador (Playwright). Si algo se rompe, avisan."],
  ["El monitoreo: ", "mientras la aplicación corre, todo lo que pasa queda registrado: quién entró, quién falló la contraseña, quién intentó atacar. El administrador lo ve en vivo, y Prometheus + Grafana lo vigilan y lo grafican."]
]);
p("Todo vive en tu máquina virtual **dev-lab**. Tu PC solo sirve para mirar (navegador) y dar órdenes (CMD o VS Code), porque esa es tu regla: no instalar nada en Windows.");
analogia("Piensa en un restaurante: la aplicación es la cocina que atiende pedidos; las pruebas son el inspector de calidad que prueba cada plato antes de servirlo; y el monitoreo son las cámaras y alarmas que vigilan el local mientras está abierto.");

// ---------------------------------------------------------------- 2
h1("2. Mapa general: dónde corre cada cosa");
imagen("diagramas/arquitectura.png", 330);
lista([
  ["Tu PC: ", "abres el navegador en localhost:8080 (CRM), :3000 (Grafana) y :9090 (Prometheus). \"localhost\" significa \"este mismo equipo\": funciona gracias al túnel."],
  ["Túnel SSH: ", "la VM tiene un firewall (ufw) que bloquea los puertos desde afuera. SSH es una conexión cifrada que ya está permitida; el túnel \"mete\" los puertos 8080, 3000 y 9090 por esa conexión hasta tu PC. Es más seguro que abrir el firewall."],
  ["La VM dev-lab: ", "un computador Ubuntu completo que corre dentro de tu Windows gracias a Hyper-V. Ahí están el código, las herramientas y Docker."],
  ["Docker: ", "dentro de la VM corren 3 contenedores (CRM, Prometheus y Grafana), cada uno aislado, con 3 volúmenes donde se guardan los datos para que no se pierdan."]
]);

// ---------------------------------------------------------------- 3
h1("3. La aplicación por dentro");
p("El código Java está organizado en **capas**. Cada capa tiene una sola responsabilidad, y por eso se puede probar por separado:");
tabla(["Capa (carpeta)", "Qué hace", "Clases principales"], [
  ["web/", "Recibe las peticiones HTTP, llama a la capa correcta y responde en JSON. Traduce errores a códigos (400, 401, 403, 404, 409).", "CrmServidor, Json"],
  ["seguridad/", "Login, contraseñas cifradas, tokens de sesión, roles y bloqueo por intentos fallidos.", "AuthService, HashContrasena"],
  ["servicio/", "Las reglas de negocio: validar clientes, no duplicar correos, no vender más que el stock.", "ClienteService, InventarioService, ValidadorCliente"],
  ["monitoreo/", "Registra cada evento, detecta ataques y cuenta métricas para Prometheus.", "Monitor, RegistroEventos, Metricas"],
  ["repositorio/", "Guarda los datos (en memoria, suficiente para el proyecto académico).", "ClienteRepositorio, ProductoRepositorio"],
  ["modelo/", "Los datos en sí: Cliente, Producto, Venta.", "Cliente, Producto, Venta"],
  ["public/ (recursos)", "La página web que ves: HTML, CSS y JavaScript, más el logo.", "index.html, app.js, monitoreo.js"]
], [2000, 5000, 2360]);
p("**App.java** es el punto de arranque: lee la configuración (puerto, carpeta de registros), arma todo con **Aplicacion.java**, enciende el servidor y anota el evento APP_INICIADA. Al apagarse anota APP_DETENIDA.");
h2("El recorrido de una petición");
p("Así fluye **cualquier** acción: el navegador envía la petición, el servidor la recibe, la seguridad revisa el token, la regla de negocio decide, se arma la respuesta y, al final, el monitoreo la registra. Entender este recorrido es entender todo el proyecto.");
imagen("diagramas/peticion.png", 300);

// ---------------------------------------------------------------- 4
h1("4. Seguridad explicada fácil");
p("La seguridad responde dos preguntas distintas:");
tabla(["Concepto", "Pregunta", "Si falla", "En el proyecto"], [
  ["Autenticación", "¿Quién eres?", "401 Unauthorized", "Login con usuario y contraseña → token"],
  ["Autorización", "¿Qué puedes hacer?", "403 Forbidden", "Roles: admin puede eliminar, vendedor no"]
], [1900, 2000, 2000, 3460]);
h2("Contraseñas cifradas (PBKDF2 con sal)");
p("La contraseña **nunca** se guarda tal cual. Se guarda un \"hash\": el resultado de pasarla 60.000 veces por una función matemática de un solo sentido (PBKDF2). Al iniciar sesión se repite el cálculo con lo que escribió la persona y se comparan los resultados. Además cada usuario tiene una **sal** (un valor aleatorio), así que dos personas con la misma clave tienen hashes distintos.");
analogia("Es como una licuadora: con la fruta obtienes el jugo, pero con el jugo no puedes reconstruir la fruta. Si alguien roba los hashes, no obtiene las contraseñas.");
h2("El token de sesión");
p("Cuando el login es correcto, el servidor entrega un **token**: un texto aleatorio de 256 bits, imposible de adivinar. Desde ahí, cada petición lo envía en el encabezado **Authorization: Bearer <token>**. El token expira a los **30 minutos** y deja de servir al cerrar sesión.");
analogia("Es la manilla de un evento: en la entrada muestras tu documento una vez (usuario y contraseña) y te ponen la manilla (token). Adentro solo muestras la manilla. A medianoche la manilla vence.");
h2("Protecciones contra ataques");
tabla(["Ataque", "Cómo se protege", "Cómo se prueba"], [
  ["Adivinar contraseñas (fuerza bruta)", "Tras 5 intentos fallidos la cuenta se bloquea 15 minutos; el monitoreo genera alerta crítica", "AuthServiceTest, SeguridadApiTest, MON-02"],
  ["Descubrir qué usuarios existen", "Mismo mensaje para usuario o contraseña incorrectos", "credencialesIncorrectas (4 combinaciones)"],
  ["Usar la API sin entrar", "Toda ruta de datos exige token válido (401)", "SeguridadApiTest, Postman carpeta 1"],
  ["Escalada de privilegios", "Eliminar clientes exige rol ADMIN (403)", "SEG-05 en Playwright, Postman carpeta 3"],
  ["Leer archivos internos (../)", "Se bloquean rutas con .. o %2e%2e", "ClientesApiTest, MonitorTest"],
  ["Inyectar código (XSS)", "La página muestra datos con textContent, nunca como HTML", "Revisión de código (app.js, monitoreo.js)"],
  ["Bloquear al administrador a propósito", "El bloqueo es temporal (15 min), no permanente", "bloqueoTemporal (reloj controlado)"]
], [2700, 3700, 2960]);

// ---------------------------------------------------------------- 5
h1("5. Manejo de datos: el inventario");
p("La regla central: **no se puede vender más de lo que hay en bodega**. Con 6 teclados, vender 8 se rechaza con código **409 Conflict** y el stock sigue en 6. Vender exactamente 6 sí se permite (queda en 0), y 7 ya no: eso son los **valores límite**, donde suelen esconderse los errores.");
lista([
  ["Cantidad 0 o negativa: ", "se rechaza (400). Vender -3 sería \"devolver\" mercancía sin control."],
  ["Concurrencia: ", "si 10 personas venden 1 teclado al mismo tiempo con 6 en bodega, solo 6 ventas pasan. El método vender es synchronized: atiende una venta a la vez, así dos ventas no pueden \"agarrar\" la misma unidad."],
  ["Total de la venta: ", "precio × cantidad (2 teclados × $85.000 = $170.000)."]
]);
analogia("synchronized es como una caja registradora con una sola fila: aunque lleguen 10 clientes a la vez, se atiende uno por uno, y nadie se lleva un producto que ya se vendió.");

// ---------------------------------------------------------------- 6
salto();
h1("6. Las pruebas: qué hace cada herramienta");
p("Una prueba automática es un programa que usa tu aplicación y verifica el resultado. Se organizan como una **pirámide**: muchas pruebas pequeñas y rápidas abajo, y pocas pruebas completas arriba.");
tabla(["Nivel", "Herramienta", "Qué prueba", "Cantidad"], [
  ["Unitarias", "JUnit 5", "Una clase sola, sin servidor (por ejemplo, InventarioService.vender)", "86"],
  ["Integración", "JUnit 5 + HttpClient", "El servidor real encendido en un puerto libre, con peticiones HTTP", "35"],
  ["API (colección)", "Postman + Newman", "Los mismos flujos, como los haría un tester, con validaciones en JavaScript", "21 peticiones · 42 validaciones"],
  ["End-to-end", "Playwright", "Todo el sistema desde un navegador Chromium real (clic, escribir, ver)", "17"]
], [1700, 2000, 4160, 1500]);
h2("Cada herramienta en una frase");
lista([
  ["JUnit 5: ", "el estándar para probar Java. Cada método con @Test es una prueba; assertEquals compara lo esperado con lo obtenido. Está en src/test/java."],
  ["Maven: ", "compila, ejecuta las pruebas (con su plugin Surefire, que hace el reporte HTML) y empaqueta el .jar. Todo se configura en pom.xml."],
  ["JaCoCo: ", "mide la cobertura: qué porcentaje del código se ejecutó durante las pruebas (93,4 % de líneas). Si baja del 70 %, el build falla."],
  ["Postman + Newman: ", "Postman es la herramienta visual para probar APIs; la colección está en postman/. Newman la ejecuta desde la consola y genera un reporte HTML."],
  ["Playwright: ", "controla un navegador como un robot: llena formularios y comprueba lo que se ve. Guarda capturas y videos. Está en e2e/tests. Se usó en lugar de Cypress porque corre sin permisos de administrador."],
  ["GitHub Actions: ", "el archivo .github/workflows/ci.yml describe cómo correr todo automáticamente en la nube con cada cambio (integración continua)."]
]);
h2("Ejemplo: cómo se lee una prueba");
codigo([
  "@Test",
  "@DisplayName(\"Vender 8 productos cuando solo hay 6 en bodega es rechazado\")",
  "void venderMasQueElStock() {",
  "    assertThrows(StockInsuficienteException.class,      // espera que falle...",
  "        () -> inventario.vender(TECLADO, 8, \"vendedor\")); // ...al vender 8",
  "    assertEquals(6, stockTeclado());                     // y que el stock siga en 6",
  "}"
]);
p("Patrón **AAA**: Arrange (preparar los datos), Act (ejecutar la acción), Assert (verificar el resultado).");
h2("Inyección de defectos: ¿las pruebas sirven de verdad?");
p("Una prueba que nunca falla podría no estar probando nada. Por eso **scripts/inyectar-defecto.sh** daña el código a propósito (por ejemplo, borra el control de stock), corre las pruebas (deben fallar: BUILD FAILURE), restaura el código y las corre otra vez (BUILD SUCCESS). Con el defecto de inventario fallan 5 pruebas; con el de contraseña, 9.");
analogia("Es como probar una alarma de humo con humo de verdad: si no suena, la alarma no sirve.");
h2("La ejecución oficial y la trazabilidad");
p("**scripts/ejecucion-oficial.sh** corre todo en orden (JUnit, Newman, Playwright, defectos y monitoreo) y solo arranca si el código está guardado en Git. Así cada resultado queda atado a un **commit** exacto. Al final genera **evidencias/informe-ejecucion.md** con fecha, commit, versiones y resultados, y regenera la presentación leyendo esos números (nada está escrito a mano).");

// ---------------------------------------------------------------- 7
salto();
h1("7. El monitoreo: ver la aplicación mientras corre");
p("Las pruebas revisan la aplicación **antes** de publicarla. El monitoreo la vigila **mientras está funcionando**. Tiene cuatro partes:");
lista([
  ["Registro de auditoría (RegistroEventos): ", "cada petición y cada evento queda como una línea JSON en logs/auditoria.jsonl (en Docker, en el volumen crm-registros). Al encender la app se carga el historial, así que sobrevive a los reinicios."],
  ["Detector (Monitor): ", "clasifica cada petición en INFO, ALERTA o CRÍTICO. Por ejemplo: 5 logins fallidos desde la misma IP en 5 minutos = FUERZA_BRUTA (crítico)."],
  ["Panel del administrador: ", "la pestaña Monitoreo en tiempo real (monitoreo.js) consulta al servidor cada 2 segundos y muestra métricas, gráfica y el registro en vivo. El vendedor no lo ve (403)."],
  ["Métricas (/metrics): ", "contadores en el formato de texto que entiende Prometheus: peticiones por código, tiempos de respuesta, eventos por tipo, memoria, clientes y ventas."]
]);
tabla(["Evento", "Nivel", "Cuándo ocurre"], [
  ["APP_INICIADA / APP_DETENIDA", "INFO", "La aplicación se enciende o se apaga"],
  ["LOGIN_OK / SESION_CERRADA", "INFO", "Alguien entra o sale correctamente"],
  ["LOGIN_FALLIDO", "ALERTA", "Usuario o contraseña incorrectos"],
  ["ACCESO_NO_AUTENTICADO", "ALERTA", "Petición sin token o con token falso (401)"],
  ["ACCESO_DENEGADO", "ALERTA", "Acción no permitida para el rol (403)"],
  ["VENTA_RECHAZADA", "ALERTA", "Venta mayor al stock (409)"],
  ["FUERZA_BRUTA", "CRÍTICO", "5 intentos fallidos en 5 min desde una IP"],
  ["CUENTA_BLOQUEADA", "CRÍTICO", "Intento sobre una cuenta bloqueada"],
  ["RECORRIDO_DE_RUTAS", "CRÍTICO", "Intento de leer archivos con ../ o %2e%2e"],
  ["ERROR_SERVIDOR", "CRÍTICO", "La aplicación respondió con error 5xx"]
], [3300, 1400, 4660]);
h2("Prometheus y Grafana");
lista([
  ["Prometheus ", "visita /metrics cada 5 segundos, guarda el historial y evalúa las reglas de monitoreo/prometheus/alertas.yml (CRM caído, fuerza bruta, recorrido de rutas, muchos accesos denegados, errores 5xx). Si una regla se cumple, la alerta pasa a FIRING."],
  ["Grafana ", "se conecta a Prometheus y dibuja el tablero de 12 paneles (monitoreo/grafana/tableros/crm-pymes.json), que se actualiza cada 5 segundos."],
  ["Una lección real: ", "las alertas usan increase() (\"¿cuánto aumentó en 5 minutos?\"). Si el contador de fuerza bruta no existe hasta el primer ataque, Prometheus no ve un aumento y la alerta nunca se dispara. Por eso los contadores de seguridad se publican en 0 desde el encendido."]
]);
analogia("El registro y el panel son las cámaras de seguridad (graban cada detalle). Prometheus es la alarma (suena aunque nadie esté mirando, incluso si la aplicación se cae). Grafana es la pantalla grande de la sala de control.");

// ---------------------------------------------------------------- 8
h1("8. Docker explicado fácil");
tabla(["Concepto", "Qué es", "En el proyecto"], [
  ["Imagen", "La receta empaquetada: el programa y todo lo que necesita para correr", "crm-pymes:1.0.0, prom/prometheus, grafana/grafana"],
  ["Contenedor", "Una imagen funcionando, aislada del resto", "crm-pymes, crm-prometheus, crm-grafana"],
  ["Volumen", "Un disco que no se borra aunque el contenedor se elimine", "crm-registros, prometheus-datos, grafana-datos"],
  ["Dockerfile", "Las instrucciones para construir la imagen del CRM", "Etapa 1 compila con Maven; etapa 2 solo trae Java (JRE) y el .jar"],
  ["docker-compose.yml", "Describe todos los contenedores, puertos y volúmenes juntos", "Un solo comando levanta los 3 servicios"]
], [1900, 3800, 3660]);
analogia("La imagen es la receta, el contenedor es el plato preparado y el volumen es la nevera: puedes botar el plato y hacer otro, pero lo que guardaste en la nevera sigue ahí.");
lista([
  ["Sin root: ", "dentro del contenedor la aplicación corre con un usuario limitado (crm). Si alguien la vulnerara, no controlaría el contenedor."],
  ["Healthcheck: ", "Docker comprueba cada 10 segundos que el CRM responde; por eso aparece (healthy)."],
  ["--wait: ", "docker compose up -d --wait espera a que todo esté listo antes de devolverte la consola."],
  ["restart: unless-stopped: ", "si un contenedor se cae, Docker lo vuelve a encender solo."]
]);

// ---------------------------------------------------------------- 9
salto();
h1("9. El entorno de trabajo");
lista([
  ["Hyper-V + dev-lab: ", "la VM Ubuntu donde vive todo. Se enciende desde el Administrador de Hyper-V."],
  ["SSH: ", "\"ssh dev-lab\" abre una consola cifrada en la VM. La configuración (host dev-lab.mshome.net, usuario marcos, llave) está en tu archivo .ssh/config, por eso no pide más datos."],
  ["VS Code Remote-SSH: ", "abre las carpetas de la VM como si fueran locales, con terminal incluida."],
  ["Git: ", "guarda cada versión del proyecto (commits). La evidencia oficial siempre corresponde a un commit."],
  ["Herramientas sin sudo: ", "Maven, Node.js y LibreOffice se instalaron en ~/.local/opt (tu carpeta de usuario); Docker sí se instaló con sudo, por ti."]
]);

// ---------------------------------------------------------------- 10
h1("10. Mapa de carpetas y scripts");
tabla(["Ubicación", "Qué contiene"], [
  ["src/main/java/com/pymes/crm/", "El código de la aplicación (capas web, seguridad, servicio, monitoreo...)"],
  ["src/main/resources/public/", "La página web: index.html, styles.css, app.js, monitoreo.js, logo.svg"],
  ["src/test/java/com/pymes/crm/", "Las 121 pruebas JUnit (unitarias e integración)"],
  ["postman/", "Colección de Postman (21 peticiones) y su ejecución con Newman"],
  ["e2e/", "Las 17 pruebas de Playwright y su configuración"],
  ["monitoreo/", "Configuración de Prometheus (reglas de alerta) y Grafana (tablero)"],
  ["Dockerfile · docker-compose.yml", "Cómo se construye y levanta todo con Docker"],
  ["evidencias/", "Capturas, logs e informe de la ejecución oficial"],
  ["presentacion/ · guia/", "Diapositivas, guía de demostración y este documento, con sus generadores"],
  ["docs/", "Plan de pruebas y ciclo de vida aplicado"]
], [3400, 5960]);
tabla(["Script", "Para qué sirve"], [
  ["scripts/ejecucion-oficial.sh", "Todo en orden + informe + presentación (exige código guardado en Git)"],
  ["scripts/ejecutar-pruebas.sh", "Solo las pruebas: JUnit + cobertura + Newman + Playwright"],
  ["scripts/inyectar-defecto.sh", "Daña el código a propósito y comprueba que las pruebas lo detectan"],
  ["scripts/simular-ataques.sh", "Genera tráfico normal y ataques para ver el monitoreo en acción"],
  ["scripts/ejecutar-postman.sh", "Solo la colección de Postman con Newman"]
], [3400, 5960]);

// ---------------------------------------------------------------- 11
h1("11. Los números finales (ejecución oficial)");
tabla(["Qué", "Resultado"], [
  ["Pruebas JUnit", "121 / 121 (86 unitarias + 35 de integración)"],
  ["Postman / Newman", "21 peticiones · 42 validaciones · 0 fallos"],
  ["Playwright (navegador)", "17 / 17"],
  ["Cobertura de código (JaCoCo)", "93,4 % de líneas (mínimo exigido 70 %)"],
  ["Defecto de inventario inyectado", "Detectado por 5 pruebas"],
  ["Defecto de contraseña inyectado", "Detectado por 9 pruebas"],
  ["Monitoreo en Docker", "3 alertas de Prometheus en FIRING tras la simulación de ataques"],
  ["Error real encontrado por las pruebas", "El panel del CRM se veía antes del login (CSS); corregido"]
], [4000, 5360]);

// ---------------------------------------------------------------- 12
salto();
h1("12. Preguntas que te puede hacer el profesor");
pregunta("¿Por qué la etapa de pruebas es importante?", "Porque detecta errores antes de que lleguen al cliente, cuando corregirlos es más barato. Funciona como red de seguridad: si alguien cambia el código y rompe algo, las pruebas fallan de inmediato. Y deja evidencia de que el software cumple sus reglas.");
pregunta("¿Qué diferencia hay entre una prueba unitaria, de integración y end-to-end?", "La unitaria prueba una clase sola y es muy rápida; la de integración enciende el servidor real y prueba varias piezas juntas por HTTP; la end-to-end usa la aplicación completa desde un navegador, como una persona.");
pregunta("¿Qué es la cobertura de código y por qué 93 %?", "Es el porcentaje del código que se ejecuta durante las pruebas. 93,4 % significa que casi todo el código fue probado. Lo que falta es principalmente el arranque (App.java), que se prueba con Newman y Playwright, no con JUnit.");
pregunta("¿Cómo sabes que tus pruebas sirven?", "Con la inyección de defectos: dañé el código a propósito (quité el control de stock y la verificación de contraseña) y las pruebas fallaron (5 y 9). Al restaurar el código volvieron a pasar.");
pregunta("¿Qué pasa si intento entrar con una contraseña incorrecta?", "Responde 401 con el mensaje \"Usuario o contraseña incorrectos\", sin token, y queda registrado como LOGIN_FALLIDO. A los 5 intentos se detecta fuerza bruta y la cuenta se bloquea 15 minutos.");
pregunta("¿Por qué no se puede vender 8 si hay 6?", "Porque el inventario quedaría en negativo. La regla está en InventarioService: si la cantidad supera el stock, lanza StockInsuficienteException, el servidor responde 409 y el stock no cambia. Incluso con 10 ventas simultáneas solo pasan 6, gracias a synchronized.");
pregunta("¿Cómo se guardan las contraseñas?", "No se guardan: se guarda un hash PBKDF2 con sal aleatoria y 60.000 iteraciones. Al iniciar sesión se recalcula y se compara en tiempo constante.");
pregunta("¿Qué diferencia hay entre el panel del CRM y Prometheus?", "El panel muestra cada evento en detalle (quién, cuándo, desde dónde) para investigar; Prometheus vigila los números desde afuera y dispara alertas aunque nadie esté mirando, incluso si la aplicación se cae. Grafana los grafica.");
pregunta("¿Por qué Docker?", "Porque empaqueta la aplicación con todo lo que necesita: funciona igual en cualquier máquina, se levanta con un comando, y los volúmenes conservan los datos aunque los contenedores se borren.");
pregunta("¿Por qué usaste Playwright y no Cypress, si en Trello decía Cypress?", "Cumplen la misma función (pruebas end-to-end en el navegador), pero Cypress necesitaba librerías del sistema que exigen permisos de administrador en la VM; Playwright funcionó sin ellos. Lo dejé documentado.");
pregunta("¿Qué es Postman y para qué sirve Newman?", "Postman es la herramienta visual para enviar peticiones a una API y validar las respuestas. Newman ejecuta esa misma colección desde la consola, lo que permite automatizarla y generar reportes.");
pregunta("¿Cómo garantizas que la evidencia es real?", "La ejecución oficial solo corre con el código guardado en Git, registra el commit, la fecha y las versiones, y la presentación lee los números directamente de los reportes; no hay nada escrito a mano.");

// ---------------------------------------------------------------- 13
h1("13. Glosario");
tabla(["Término", "Significado"], [
  ["API REST", "Forma en que la página (o curl) habla con el servidor: rutas como /api/ventas con métodos GET, POST o DELETE y respuestas en JSON"],
  ["JSON", "Formato de texto para datos, por ejemplo {\"nombre\":\"Carlos\"}"],
  ["Código HTTP", "Número que resume la respuesta: 200 OK, 201 creado, 400 dato inválido, 401 sin sesión, 403 sin permiso, 404 no existe, 409 conflicto, 500 error del servidor"],
  ["Token", "Texto aleatorio que identifica una sesión abierta"],
  ["Hash", "Huella de un dato, imposible de revertir"],
  ["Fuerza bruta", "Ataque que prueba muchas contraseñas hasta acertar"],
  ["Recorrido de rutas", "Ataque que usa ../ para salirse de la carpeta pública y leer archivos del servidor"],
  ["Cobertura", "Porcentaje del código ejecutado por las pruebas"],
  ["Commit", "Versión guardada del proyecto en Git"],
  ["Contenedor", "Programa empaquetado y aislado que corre con Docker"],
  ["Volumen", "Almacenamiento de Docker que sobrevive a los contenedores"],
  ["Métrica", "Número que se mide en el tiempo (peticiones, errores, memoria)"],
  ["Alerta FIRING", "Regla de Prometheus que se cumplió y está avisando"],
  ["Túnel SSH", "Conexión cifrada que trae un puerto de la VM a tu PC"]
], [2400, 6960]);

module.exports = { BLOQUES: B };
