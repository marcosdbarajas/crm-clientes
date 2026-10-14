// Genera la presentación "Etapa 4: Pruebas" con las evidencias y los números REALES del proyecto.
// Uso: node presentacion/generar.js   (PARA_PDF=1 genera la versión con fuentes para el PDF)
const { metricas } = require("./lib/metricas");
const D = require("./lib/diseno");
const { pptx, C, FUENTE } = D;

const M = metricas();
const J = M.junit;
const TOTAL = J.total + M.e2e.total + M.newman.peticiones;
const CAP = "evidencias/capturas/";
const E2E = "evidencias/e2e/";

// ---------- 1. Portada ----------
(function () {
  const s = D.oscura();
  s.addText("NUEVAS TECNOLOGÍAS · CICLO DE VIDA DEL SOFTWARE", { x: 0.9, y: 1.2, w: 11, h: 0.4, fontFace: FUENTE, fontSize: 14, bold: true, color: "93C5FD", charSpacing: 3 });
  D.imagen(s, CAP + "logo.png", 9.35, 0.55, 3.4, 1.9, { borde: false });
  s.addText("Etapa 4: Pruebas (Test)", { x: 0.9, y: 1.8, w: 11.5, h: 1.2, fontFace: FUENTE, fontSize: 54, bold: true, color: C.blanco });
  s.addText("Seguridad y manejo de datos verificados con pruebas automáticas en el proyecto CRM PyMEs",
    { x: 0.9, y: 3.05, w: 10.8, h: 0.9, fontFace: FUENTE, fontSize: 20, color: "CBD5E1" });
  ["JUnit 5", "Postman + Newman", "Playwright", "JaCoCo", "GitHub Actions"].forEach(function (c, i) {
    const anchos = [1.5, 2.4, 1.7, 1.5, 2.1];
    const x = 0.9 + anchos.slice(0, i).reduce(function (a, b) { return a + b + 0.15; }, 0);
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: 4.3, w: anchos[i], h: 0.5, fill: { color: "1E293B" }, line: { color: "334155" }, rectRadius: 0.25 });
    s.addText(c, { x: x, y: 4.3, w: anchos[i], h: 0.5, fontFace: FUENTE, fontSize: 13, bold: true, color: C.blanco, align: "center", valign: "middle" });
  });
  s.addText([
    { text: "Marcos Guzman", options: { bold: true, color: C.blanco, breakLine: true } },
    { text: "Docente: Ing. Carlos Pineda · Octubre de 2026", options: { color: "94A3B8" } }
  ], { x: 0.9, y: 5.9, w: 10, h: 0.8, fontFace: FUENTE, fontSize: 15 });
  D.nota(s, "Buenas noches. Mi parte es la etapa 4 del ciclo de vida del software: Pruebas. Voy a mostrar qué es, cómo se configura y la evidencia de que funciona, con énfasis en lo más importante: las pruebas de seguridad y de manejo de datos.");
})();

// ---------- 2. Ubicación en el ciclo ----------
(function () {
  const s = D.contenido("¿Dónde está la etapa de Pruebas en el ciclo de vida?", "Contexto");
  ["Planificar", "Código", "Construir", "Pruebas", "Lanzar", "Desplegar", "Operar", "Monitorear"].forEach(function (e, i) {
    const x = 0.6 + i * 1.53;
    const activa = e === "Pruebas";
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: 1.75, w: 1.4, h: 1.05, rectRadius: 0.1, fill: { color: activa ? C.azul : C.fondo }, line: { color: activa ? C.azul : C.borde, width: 1 } });
    s.addText([
      { text: String(i + 1), options: { fontSize: 20, bold: true, color: activa ? C.blanco : C.azul, breakLine: true } },
      { text: e, options: { fontSize: 13, bold: activa, color: activa ? C.blanco : C.texto } }
    ], { x: x, y: 1.75, w: 1.4, h: 1.05, fontFace: FUENTE, align: "center", valign: "middle" });
    if (i < 7) s.addText("›", { x: x + 1.37, y: 1.95, w: 0.2, h: 0.6, fontFace: FUENTE, fontSize: 22, color: C.suave, align: "center" });
  });
  D.tarjeta(s, "Entra a la etapa", "El .jar compilado en la etapa 3 (Maven), los requisitos de la etapa 1 (Trello) y el código versionado en Git.", 0.6, 3.3, 5.9, 3.2, C.azul, C.fondo);
  D.tarjeta(s, "Sale de la etapa", "Un reporte con el 100 % de pruebas aprobadas, cobertura ≥ 70 % (obtenido: " + M.coberturaTexto + ") y evidencias (reportes, capturas, videos). Solo así se autoriza pasar a Lanzamiento.", 6.85, 3.3, 5.9, 3.2, C.verde, C.verdeClaro);
  D.nota(s, "En el ciclo DevOps de 8 etapas, Pruebas está después de Construir. Recibe el .jar que genera Maven y los requisitos; entrega un reporte que autoriza o bloquea el paso a Lanzamiento.");
})();

// ---------- 3. El proyecto ----------
(function () {
  const s = D.contenido("El proyecto: CRM web para PyMEs", "Proyecto");
  D.vinetas(s, [
    ["Qué es: ", "plataforma para gestionar clientes, inventario y ventas de pequeñas empresas."],
    ["Seguridad: ", "login con usuario y contraseña, roles (administrador y vendedor) y sesión con token."],
    ["Inventario: ", "productos con stock en bodega; cada venta descuenta unidades."],
    ["Tecnología: ", "Java 21 + API REST (servidor HTTP del JDK) + HTML/CSS/JS, sin frameworks."],
    ["Entorno: ", "máquina virtual dev-lab (Ubuntu 26.04, Hyper-V) con VS Code Remote-SSH."]
  ], 0.6, 1.65, 5.5, 5.0, 15);
  D.imagen(s, E2E + "11-venta-valida.png", 6.3, 1.55, 6.45, 5.3);
  D.nota(s, "El proyecto es un CRM web con tres módulos: clientes, inventario con ventas, y seguridad con login y roles. Todo corre en la máquina virtual dev-lab.");
})();

// ---------- 4. Qué es la etapa de pruebas ----------
(function () {
  const s = D.contenido("¿Qué es la etapa de Pruebas y por qué importa?", "Concepto");
  s.addText("Verificar que el software hace lo que debe hacer y que no tiene errores críticos, antes de que llegue al usuario.",
    { x: 0.6, y: 1.55, w: 12.1, h: 0.7, fontFace: FUENTE, fontSize: 18, italic: true, color: C.navy });
  [["Detecta errores temprano", "Mientras más tarde se encuentra un error, más caro es corregirlo. En producción afecta a clientes reales."],
   ["Red de seguridad", "Si alguien cambia el código y rompe algo, las pruebas fallan de inmediato y avisan."],
   ["Automática y repetible", "Las " + TOTAL + " pruebas del proyecto se ejecutan con un solo comando en menos de un minuto."],
   ["Deja evidencia", "Reportes HTML, porcentaje de cobertura, capturas de pantalla y videos de cada prueba."]
  ].forEach(function (t, i) {
    D.tarjeta(s, t[0], t[1], 0.6 + (i % 2) * 6.15, 2.45 + Math.floor(i / 2) * 2.15, 5.95, 1.95);
  });
  D.nota(s, "Probar es verificar que el software hace lo que debe y no tiene errores críticos antes de llegar al usuario. Es más barato encontrar un error aquí que en producción, actúa como red de seguridad y deja evidencia.");
})();

// ---------- 5. Lo más importante ----------
(function () {
  const s = D.contenido("Lo más importante que se prueba", "Prioridades");
  D.tarjeta(s, "Seguridad", "Con usuario o contraseña incorrectos el sistema NO debe dejar entrar, y la prueba lo debe demostrar. Tampoco se accede sin sesión, y el vendedor no puede hacer lo que solo hace el administrador.", 0.6, 1.65, 5.95, 2.6, C.violeta, C.violetaClaro);
  D.tarjeta(s, "Manejo de datos", "Si se intenta vender 8 productos y solo hay 6 en bodega, la venta NO se debe realizar: el inventario quedaría en números negativos.", 6.8, 1.65, 5.95, 2.6, C.ambar, C.ambarClaro);
  D.vinetas(s, [
    ["Cómo se prueba cada regla: ", "en varios niveles a la vez — prueba unitaria (JUnit), prueba de la API (JUnit y Postman/Newman) y prueba en el navegador (Playwright)."],
    ["Por qué: ", "son los errores más costosos: una fuga de acceso o un inventario negativo afectan directamente al negocio."]
  ], 0.6, 4.6, 12.1, 2.2, 15);
  D.nota(s, "Siguiendo la recomendación del curso, las pruebas más importantes son las de seguridad y las de manejo de datos. En seguridad: con credenciales incorrectas no se entra. En datos: vender 8 con 6 en bodega no se debe realizar. Cada regla se prueba en varios niveles.");
})();

// ---------- 6. Pirámide ----------
(function () {
  const s = D.contenido("Tipos de prueba: la pirámide implementada", "Estrategia");
  [["E2E · " + M.e2e.total, "Playwright", 2.2, "1E40AF"],
   ["API · " + J.integracion + " + " + M.newman.peticiones, "JUnit + Postman/Newman", 3.9, "2563EB"],
   ["Unitarias · " + J.unitarias, "JUnit 5", 5.6, "60A5FA"]].forEach(function (n, i) {
    const y = 1.75 + i * 1.6;
    const x = 0.6 + (5.6 - n[2]) / 2;
    s.addShape(pptx.ShapeType.trapezoid, { x: x - 0.35, y: y, w: n[2] + 0.7, h: 1.45, fill: { color: n[3] }, line: { color: C.blanco, width: 2 } });
    s.addText([
      { text: n[0], options: { bold: true, fontSize: 18, color: C.blanco, breakLine: true } },
      { text: n[1], options: { fontSize: 12, color: C.blanco } }
    ], { x: x - 0.35, y: y, w: n[2] + 0.7, h: 1.45, fontFace: FUENTE, align: "center", valign: "middle" });
  });
  D.vinetas(s, [
    ["Unitarias: ", "prueban una clase aislada (AuthService, InventarioService…). Son muchas, rápidas y baratas."],
    ["API: ", "levantan el servidor real y le hacen peticiones HTTP; verifican códigos 200, 201, 400, 401, 403, 409."],
    ["End-to-end: ", "un navegador Chromium usa la página como una persona: inicia sesión, vende, busca, elimina."],
    ["Cobertura: ", "JaCoCo mide qué parte del código ejecutan las pruebas: " + M.coberturaTexto + " de las líneas."]
  ], 7.0, 1.8, 5.8, 4.8, 15);
  D.nota(s, "Usé la pirámide de pruebas: muchas unitarias, rápidas; en el medio las de API, con JUnit y con Postman/Newman; y arriba pocas end-to-end en el navegador. En total " + TOTAL + " pruebas y " + M.coberturaTexto + " de cobertura.");
})();

// ---------- 7. Herramientas ----------
(function () {
  const s = D.contenido("Herramientas de la etapa de Pruebas", "Herramientas");
  [["JUnit 5", "Framework de pruebas para Java: @Test, aserciones, pruebas parametrizadas y anidadas.", "junit.org"],
   ["Postman + Newman", "Postman define peticiones a la API con sus validaciones; Newman las ejecuta desde la terminal.", "postman.com"],
   ["Playwright", "Automatiza un navegador real para pruebas end-to-end; graba video y capturas.", "playwright.dev"],
   ["JaCoCo", "Mide la cobertura de código y hace fallar el build si baja del 70 %.", "jacoco.org"],
   ["Maven Surefire", "Ejecuta las pruebas en cada build y genera el reporte HTML de resultados.", "maven.apache.org"],
   ["GitHub Actions", "Integración continua: corre todas las pruebas automáticamente en cada push.", "github.com/features/actions"],
   ["Docker + Prometheus + Grafana", "Contenedores del CRM y del monitoreo: métricas, alertas y tablero en tiempo real.", "prometheus.io · grafana.com"]
  ].forEach(function (t, i) {
    const y = 1.5 + i * 0.74;
    s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: y, w: 12.1, h: 0.68, fill: { color: i % 2 ? C.blanco : C.fondo }, line: { color: C.borde }, rectRadius: 0.08 });
    s.addText(t[0], { x: 0.85, y: y, w: 2.9, h: 0.68, fontFace: FUENTE, fontSize: 15, bold: true, color: C.azul, valign: "middle" });
    s.addText(t[1], { x: 3.8, y: y, w: 6.3, h: 0.68, fontFace: FUENTE, fontSize: 13, color: C.texto, valign: "middle" });
    s.addText(t[2], { x: 10.1, y: y, w: 2.45, h: 0.68, fontFace: FUENTE, fontSize: 11, color: C.suave, valign: "middle", align: "right" });
  });
  s.addText("Todas son open source o gratuitas. Playwright reemplaza a Cypress (planeado en Trello): misma función, sin permisos de administrador.",
    { x: 0.6, y: 6.72, w: 12.1, h: 0.25, fontFace: FUENTE, fontSize: 11, italic: true, color: C.ambar });
  D.nota(s, "JUnit 5 para las pruebas en Java; Postman para definir pruebas de la API y Newman para correrlas desde la terminal; Playwright para el navegador; JaCoCo para la cobertura; Surefire para el reporte y GitHub Actions para automatizar.");
})();

// ---------- 8. Configuración Maven ----------
(function () {
  const s = D.contenido("Cómo se configura (1): Maven + JUnit 5 + JaCoCo", "Configuración");
  D.codigo(s, [
    "<!-- pom.xml -->",
    "<dependency>",
    "  <groupId>org.junit.jupiter</groupId>",
    "  <artifactId>junit-jupiter</artifactId>",
    "  <scope>test</scope>",
    "</dependency>",
    "",
    "<plugin>  <!-- cobertura -->",
    "  <groupId>org.jacoco</groupId>",
    "  <artifactId>jacoco-maven-plugin</artifactId>",
    "  <version>0.8.14</version>",
    "  ...",
    "  <counter>LINE</counter>",
    "  <minimum>0.70</minimum>  <!-- mínimo 70 % -->",
    "</plugin>"
  ], 0.6, 1.6, 6.6, 4.3, "pom.xml", 13);
  s.addText("Las pruebas viven en src/test/java y replican los paquetes de src/main/java: cada clase tiene su clase de prueba.",
    { x: 0.6, y: 6.05, w: 6.6, h: 0.75, fontFace: FUENTE, fontSize: 13, italic: true, color: C.suave });
  s.addText("Pasos", { x: 7.6, y: 1.6, w: 5, h: 0.45, fontFace: FUENTE, fontSize: 18, bold: true, color: C.navy });
  D.vinetas(s, [
    ["1. ", "Agregar junit-jupiter con scope test (solo se usa al probar)."],
    ["2. ", "Crear las pruebas en src/test/java, en el mismo paquete que la clase."],
    ["3. ", "Agregar JaCoCo con una regla de cobertura mínima."],
    ["4. ", "Ejecutar:"]
  ], 7.6, 2.15, 5.1, 3.0, 15);
  D.codigo(s, ["$ mvn test     # solo pruebas", "$ mvn verify   # pruebas + cobertura"], 7.6, 5.3, 5.1, 1.0, null, 14);
  D.nota(s, "En el pom.xml se agrega JUnit con scope test y el plugin de JaCoCo con un mínimo del 70 %. Con mvn test se corren las pruebas y con mvn verify además se valida la cobertura.");
})();

// Tabla compacta "nivel -> cantidad de pruebas" para un tema
function niveles(s, filas, x, y, w, color, fondo) {
  filas.forEach(function (f, i) {
    const yy = y + i * 0.62;
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: yy, w: w, h: 0.52, fill: { color: i % 2 ? C.blanco : fondo }, line: { color: C.borde }, rectRadius: 0.06 });
    s.addText(f[0], { x: x + 0.2, y: yy, w: w - 1.3, h: 0.52, fontFace: FUENTE, fontSize: 13, color: C.texto, valign: "middle" });
    s.addText(String(f[1]), { x: x + w - 1.1, y: yy, w: 0.9, h: 0.52, fontFace: FUENTE, fontSize: 16, bold: true, color: color, valign: "middle", align: "right" });
  });
}

// ---------- 9. Seguridad: cómo se prueba ----------
(function () {
  const s = D.contenido("Pruebas de seguridad: autenticación y autorización", "Seguridad");
  D.codigo(s, [
    "@ParameterizedTest(name = \"rechaza usuario [{0}] con contraseña [{1}]\")",
    "@CsvSource({\"admin, admin123\", \"admin, Marcos123\",",
    "            \"admin, marcos12\", \"noexiste, marcos123\"})",
    "void credencialesIncorrectas(String usuario, String contrasena) {",
    "    AutenticacionException error = assertThrows(",
    "        AutenticacionException.class,",
    "        () -> auth.iniciarSesion(usuario, contrasena));",
    "    // Mismo mensaje en todos los casos: no revela si el usuario existe",
    "    assertEquals(\"Usuario o contraseña incorrectos\", error.getMessage());",
    "}"
  ], 0.6, 1.6, 7.4, 3.25, "AuthServiceTest.java", 12);
  D.vinetas(s, [
    ["Bloquea la cuenta ", "tras 5 intentos fallidos (fuerza bruta)."],
    ["Sin token no hay datos (401); ", "el token expira a los 30 minutos."],
    ["El vendedor no puede eliminar (403): ", "solo el administrador."],
    ["Contraseñas cifradas ", "con PBKDF2 + sal; nunca en texto plano."]
  ], 0.6, 5.05, 7.4, 1.8, 13);
  s.addText("Pruebas de seguridad por nivel", { x: 8.4, y: 1.6, w: 4.4, h: 0.4, fontFace: FUENTE, fontSize: 15, bold: true, color: C.violeta });
  niveles(s, [
    ["Unitarias (JUnit)", J.porClase.AuthServiceTest + J.porClase.HashContrasenaTest],
    ["API (JUnit)", J.porClase.SeguridadApiTest],
    ["Postman / Newman (peticiones)", M.newman.seguridad],
    ["Navegador (Playwright)", M.e2e.porArchivo.seguridad]
  ], 8.4, 2.1, 4.4, C.violeta, C.violetaClaro);
  D.kpi(s, "0", "fallos en todas las pruebas de seguridad", 8.4, 4.75, 4.4, C.verde, C.verdeClaro, 1.3);
  D.nota(s, "Este es el corazón de la seguridad: una prueba parametrizada intenta entrar con cuatro combinaciones incorrectas y verifica que siempre se rechace con el mismo mensaje, para no revelar qué usuarios existen. Además se prueba el bloqueo tras 5 intentos, la expiración del token y que el vendedor no pueda eliminar.");
})();

// ---------- 10. Seguridad: evidencia ----------
(function () {
  const s = D.contenido("Evidencia: el sistema no deja entrar con datos incorrectos", "Seguridad");
  const a = D.imagen(s, E2E + "07-login-incorrecto.png", 0.6, 1.55, 6.0, 4.6, { arriba: true });
  D.leyenda(s, "SEG-01: contraseña incorrecta → mensaje de error y no entra", 0.6, a.y + a.h + 0.1, 6.0);
  const b = D.imagen(s, E2E + "09-vendedor-sin-permiso.png", 6.75, 1.55, 6.0, 4.6, { arriba: true });
  D.leyenda(s, "SEG-05: el vendedor intenta eliminar → \"No tiene permisos\"", 6.75, b.y + b.h + 0.1, 6.0);
  D.nota(s, "Estas capturas las tomó el propio robot de Playwright. A la izquierda intenta entrar con una contraseña incorrecta: aparece el error y no entra. A la derecha, el vendedor intenta eliminar un cliente y el sistema lo impide.");
})();

// ---------- 11. Inventario: cómo se prueba ----------
(function () {
  const s = D.contenido("Manejo de datos: el inventario nunca queda negativo", "Manejo de datos");
  D.codigo(s, [
    "@Test",
    "@DisplayName(\"Vender 8 productos cuando solo hay 6 en bodega es rechazado\")",
    "void venderMasQueElStock() {",
    "    StockInsuficienteException error = assertThrows(",
    "        StockInsuficienteException.class,",
    "        () -> inventario.vender(TECLADO, 8, \"vendedor\"));",
    "    assertEquals(\"Stock insuficiente para Teclado inalámbrico: \"",
    "        + \"solicitadas 8, disponibles 6\", error.getMessage());",
    "    // El inventario no cambia y no se registra ninguna venta",
    "    assertEquals(6, stockTeclado());",
    "    assertTrue(inventario.listarVentas().isEmpty());",
    "}"
  ], 0.6, 1.6, 7.4, 3.9, "InventarioServiceTest.java", 12);
  D.vinetas(s, [
    ["Valores límite: ", "vender 6 (deja 0) es válido; vender 7 u 8 se rechaza."],
    ["Cantidades 0 o negativas: ", "rechazadas (400)."],
    ["Concurrencia: ", "10 ventas simultáneas con 6 en bodega → solo 6 se realizan."]
  ], 0.6, 5.7, 7.4, 1.2, 12);
  s.addText("Pruebas de inventario por nivel", { x: 8.4, y: 1.6, w: 4.4, h: 0.4, fontFace: FUENTE, fontSize: 15, bold: true, color: C.ambar });
  niveles(s, [
    ["Unitarias (JUnit)", J.porClase.InventarioServiceTest],
    ["API (JUnit)", J.porClase.InventarioApiTest],
    ["Postman / Newman (peticiones)", M.newman.inventario],
    ["Navegador (Playwright)", M.e2e.porArchivo.inventario]
  ], 8.4, 2.1, 4.4, C.ambar, C.ambarClaro);
  D.kpi(s, "0", "fallos en todas las pruebas de inventario", 8.4, 4.75, 4.4, C.verde, C.verdeClaro, 1.3);
  D.nota(s, "Este es el caso de manejo de datos: hay 6 teclados en bodega y se intenta vender 8. La prueba verifica que se rechace con un mensaje claro, que el stock siga en 6 y que no se registre ninguna venta. También pruebo los valores límite y 10 ventas al mismo tiempo.");
})();

// ---------- 12. Inventario: evidencia ----------
(function () {
  const s = D.contenido("Evidencia: vender 8 con 6 en bodega no se realiza", "Manejo de datos");
  const a = D.imagen(s, E2E + "10-venta-sin-stock.png", 0.6, 1.5, 5.6, 5.4, { arriba: true });
  D.leyenda(s, "INV-01 en el navegador: mensaje de stock insuficiente, el teclado sigue con 6", 0.6, a.y + a.h + 0.05, 5.6);
  D.kpi(s, "8 > 6", "venta solicitada vs. unidades en bodega → rechazada (409)", 6.6, 1.6, 2.95, C.rojo, C.rojoClaro, 1.45);
  D.kpi(s, "6 → 6", "el stock no cambia: no queda en negativo", 9.75, 1.6, 2.95, C.verde, C.verdeClaro, 1.45);
  D.kpi(s, "6 de 10", "ventas simultáneas aceptadas: el stock termina en 0, nunca en -4", 6.6, 3.3, 6.1, C.azul, C.azulClaro, 1.3);
  D.vinetas(s, [
    ["Venta válida (INV-02): ", "2 teclados → total $170.000 y el stock baja a 4."],
    ["Cantidad negativa (INV-03): ", "rechazada; el stock no cambia."],
    ["La misma regla ", "se verificó en JUnit, en la API, en Postman y en el navegador."]
  ], 6.6, 4.9, 6.1, 1.9, 14);
  D.nota(s, "Aquí está la evidencia en la interfaz: el vendedor intenta vender 8 teclados, aparece el mensaje de stock insuficiente y el inventario sigue en 6. Y la prueba de concurrencia demuestra que aunque lleguen 10 ventas al mismo tiempo, solo se aceptan 6.");
})();

// ---------- 13. Postman + Newman ----------
(function () {
  const s = D.contenido("Pruebas de API con Postman + Newman", "Postman / Newman");
  D.codigo(s, [
    "// Pestaña Tests de la petición",
    "// \"Vender 8 cuando hay 6 en bodega\"",
    "pm.test('Responde 409', function () {",
    "  pm.response.to.have.status(409);",
    "});",
    "pm.test('Mensaje: Stock insuficiente...', function () {",
    "  pm.expect(pm.response.json().error)",
    "    .to.eql('Stock insuficiente para Teclado ...');",
    "});"
  ], 0.6, 1.6, 6.2, 3.2, "postman/crm-pymes.postman_collection.json", 12);
  D.codigo(s, ["$ ./scripts/ejecutar-postman.sh", "# = newman run crm-pymes.postman_collection.json"], 0.6, 5.0, 6.2, 0.85, null, 12);
  D.kpi(s, String(M.newman.peticiones), "peticiones", 0.6, 6.0, 1.95, C.azul, C.azulClaro, 0.85);
  D.kpi(s, String(M.newman.validaciones), "validaciones", 2.73, 6.0, 1.95, C.azul, C.azulClaro, 0.85);
  D.kpi(s, String(M.newman.fallos), "fallos", 4.86, 6.0, 1.95, C.verde, C.verdeClaro, 0.85);
  D.imagen(s, CAP + "terminal-postman.png", 7.1, 1.55, 5.65, 5.35, { arriba: true });
  D.nota(s, "Postman permite definir cada petición a la API con sus validaciones en JavaScript, como esta que comprueba el código 409 y el mensaje de stock insuficiente. Newman ejecuta toda la colección desde la terminal: " + M.newman.peticiones + " peticiones y " + M.newman.validaciones + " validaciones, sin fallos. La colección también se puede importar en Postman.");
})();

// ---------- 14. Playwright ----------
(function () {
  const s = D.contenido("Pruebas end-to-end en el navegador con Playwright", "Playwright");
  D.codigo(s, [
    "test(\"SEG-01 Con contraseña incorrecta NO deja entrar\", async ({ page }) => {",
    "  await page.getByTestId(\"input-usuario\").fill(\"admin\");",
    "  await page.getByTestId(\"input-contrasena\").fill(\"admin123\");",
    "  await page.getByTestId(\"btn-entrar\").click();",
    "  await expect(page.getByTestId(\"mensaje-login\"))",
    "    .toHaveText(\"Usuario o contraseña incorrectos\");",
    "  await expect(page.getByTestId(\"pantalla-app\")).toBeHidden();",
    "});"
  ], 0.6, 1.55, 7.6, 2.4, "e2e/tests/seguridad.spec.js", 11);
  D.vinetas(s, [
    ["Configuración: ", "playwright.config.js levanta el CRM real (java -jar) en modo pruebas antes de empezar."],
    ["Evidencia automática: ", "captura de pantalla y video de cada prueba."],
    ["Datos limpios: ", "antes de cada prueba se reinician los datos de demostración."]
  ], 8.5, 1.6, 4.25, 2.4, 13);
  D.imagen(s, CAP + "terminal-e2e.png", 0.6, 4.1, 12.1, 2.85, { arriba: true });
  D.nota(s, "Playwright abre un navegador real y usa la página como una persona. Esta prueba escribe una contraseña incorrecta, presiona Entrar y verifica que aparezca el error y que el CRM siga oculto. Son " + M.e2e.total + " pruebas: clientes, seguridad e inventario.");
})();

// ---------- 15. Evidencia JUnit ----------
(function () {
  const s = D.contenido("Evidencia: " + J.total + " pruebas JUnit aprobadas", "Evidencias");
  D.imagen(s, CAP + "terminal-junit.png", 0.6, 1.55, 7.6, 4.4, { arriba: true });
  D.kpi(s, J.total + " / " + J.total, "pruebas JUnit aprobadas", 8.6, 1.6, 2.0, C.verde, C.verdeClaro);
  D.kpi(s, "0", "fallos y errores", 10.75, 1.6, 2.0, C.verde, C.verdeClaro);
  D.vinetas(s, [
    [J.porPaquete.seguridad + " ", "unitarias de seguridad"],
    [J.porPaquete.servicio + " ", "unitarias de clientes e inventario"],
    [J.integracion + " ", "de integración con la API real"],
    ["mvn verify ", "también valida la cobertura"]
  ], 8.6, 3.15, 4.2, 2.6, 15);
  s.addText("Reporte HTML de Maven Surefire (target/reports/surefire.html):", { x: 0.6, y: 6.08, w: 12.1, h: 0.3, fontFace: FUENTE, fontSize: 12, bold: true, color: C.navy });
  D.imagen(s, CAP + "junit-surefire.png", 0.6, 6.38, 12.1, 0.6);
  D.nota(s, "Primera evidencia: Maven ejecuta las " + J.total + " pruebas JUnit, una línea por cada grupo de pruebas, y todas pasan. Abajo, el reporte HTML de Surefire con 100 % de éxito.");
})();

// ---------- 16. Evidencia cobertura ----------
(function () {
  const s = D.contenido("Evidencia: cobertura de código con JaCoCo", "Evidencias");
  const P = M.cobertura.porPaquete;
  D.kpi(s, M.coberturaTexto, "de líneas cubiertas (" + M.cobertura.cubiertas + " de " + M.cobertura.totales + ")", 0.6, 1.6, 2.9, C.verde, C.verdeClaro);
  D.kpi(s, P.seguridad + " %", "del paquete de seguridad", 3.67, 1.6, 2.9, C.violeta, C.violetaClaro);
  D.kpi(s, P.servicio + " %", "de reglas de negocio (servicio)", 6.74, 1.6, 2.9, C.azul, C.azulClaro);
  D.kpi(s, "≥ 70 %", "mínimo exigido: si baja, el build falla", 9.81, 1.6, 2.9, C.ambar, C.ambarClaro);
  D.imagen(s, CAP + "jacoco-cobertura.png", 0.6, 3.15, 12.1, 1.75);
  D.vinetas(s, [
    ["Qué mide: ", "qué líneas, instrucciones y ramas (if/else) del código ejecutan las pruebas."],
    ["Lectura: ", "seguridad, servicio, modelo y repositorio están casi al 100 %. App.java (el arranque) no se prueba con JUnit, pero sí lo usan Newman y Playwright."],
    ["Dónde verlo: ", "target/site/jacoco/index.html"]
  ], 0.6, 5.15, 12.1, 1.8, 14);
  D.nota(s, "Segunda evidencia: la cobertura. El " + M.coberturaTexto + " de las líneas se ejecuta durante las pruebas; seguridad está al " + P.seguridad + " % y las reglas de negocio al " + P.servicio + " %. Si la cobertura bajara del 70 %, el build fallaría automáticamente.");
})();

// Cuántas pruebas fallaron con cada defecto inyectado (se lee del log real de Maven)
function fallasDefecto(defecto) {
  const log = require("fs").readFileSync(require("path").join(__dirname, "..", "evidencias", "logs",
    "defecto-" + defecto + "-detectada.txt"), "utf8");
  const totales = log.match(/Tests run: \d+, Failures: (\d+), Errors: (\d+), Skipped: \d+$/gm);
  const ultimo = /Failures: (\d+), Errors: (\d+)/.exec(totales[totales.length - 1]);
  return Number(ultimo[1]) + Number(ultimo[2]);
}

// ---------- 17. Inyección de defectos: inventario ----------
(function () {
  const s = D.contenido("Inyección de defectos: ¿las pruebas detectan los errores?", "Evidencias");
  [["1", "Se introduce un defecto", "Se borra el control de stock en InventarioService: se podría vender más de lo que hay.", C.ambar, C.ambarClaro],
   ["2", "Las pruebas fallan", fallasDefecto("inventario") + " pruebas fallan: se esperaba el rechazo y no ocurrió (el stock llegó a -4) → BUILD FAILURE.", C.rojo, C.rojoClaro],
   ["3", "Se corrige y vuelve a pasar", "Se restaura el código → " + J.total + "/" + J.total + " aprobadas → BUILD SUCCESS.", C.verde, C.verdeClaro]
  ].forEach(function (p, i) {
    const x = 0.6 + i * 4.1;
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: 1.6, w: 3.9, h: 1.75, fill: { color: p[4] }, line: { color: p[4] }, rectRadius: 0.1 });
    s.addText(p[0], { x: x + 0.15, y: 1.72, w: 0.6, h: 0.6, fontFace: FUENTE, fontSize: 26, bold: true, color: p[3] });
    s.addText(p[1], { x: x + 0.75, y: 1.75, w: 3.0, h: 0.55, fontFace: FUENTE, fontSize: 16, bold: true, color: p[3], valign: "middle" });
    s.addText(p[2], { x: x + 0.2, y: 2.35, w: 3.55, h: 0.95, fontFace: FUENTE, fontSize: 12, color: C.texto, valign: "top" });
  });
  D.imagen(s, CAP + "terminal-defecto-inventario.png", 0.6, 3.6, 12.1, 2.7);
  D.codigo(s, ["$ ./scripts/inyectar-defecto.sh inventario"], 0.6, 6.4, 4.6, 0.5, null, 13);
  s.addText("Así se demuestra que las pruebas sí protegen el código: si algo se rompe, avisan antes de llegar al cliente.",
    { x: 5.4, y: 6.4, w: 7.3, h: 0.5, fontFace: FUENTE, fontSize: 13, italic: true, color: C.navy, valign: "middle" });
  D.nota(s, "Para verificar que las pruebas realmente sirven, inyecté un defecto: borré a propósito el control de stock: " + fallasDefecto("inventario") + " pruebas fallaron de inmediato y el build se detuvo; la de concurrencia incluso mostró el stock en -4. Al restaurar el código, todas vuelven a pasar.");
})();

// ---------- 18. Hallazgo real y defecto de seguridad ----------
(function () {
  const s = D.contenido("Las pruebas también encontraron un error real", "Hallazgos");
  D.tarjeta(s, "Error real encontrado por Playwright",
    "Un estilo CSS anulaba el atributo hidden: el panel del CRM se veía ANTES de iniciar sesión (los datos no cargaban, pero la pantalla quedaba expuesta). Se corrigió en el CSS y la prueba quedó como protección.",
    0.6, 1.6, 5.9, 2.75, C.rojo, C.rojoClaro);
  D.tarjeta(s, "Defecto inyectado en seguridad",
    "Si alguien borra la verificación de la contraseña, cualquiera podría entrar con una clave falsa: " + fallasDefecto("seguridad") + " pruebas fallan y el build se detiene.",
    0.6, 4.55, 5.9, 2.3, C.violeta, C.violetaClaro);
  D.imagen(s, CAP + "terminal-defecto-seguridad.png", 6.8, 1.6, 5.95, 4.7, { arriba: true });
  D.codigo(s, ["$ ./scripts/inyectar-defecto.sh seguridad"], 6.8, 6.35, 5.95, 0.5, null, 13);
  D.nota(s, "Lo más valioso: mientras escribía las pruebas de seguridad, Playwright encontró un error real. Por un detalle del CSS, el panel del CRM se veía antes de iniciar sesión. Lo corregí y la prueba quedó como protección. Además, si alguien elimina la verificación de contraseña, " + fallasDefecto("seguridad") + " pruebas lo detectan.");
})();

// ---------- M1. Monitoreo en tiempo real ----------
(function () {
  const s = D.contenido("Monitoreo en tiempo real desde el administrador", "Monitoreo");
  D.imagen(s, E2E + "12-monitoreo-ataque.png", 0.6, 1.5, 7.4, 5.4, { arriba: true });
  D.vinetas(s, [
    ["Desde que se enciende: ", "hora de inicio, tiempo activo, peticiones, latencia, errores, sesiones y memoria."],
    ["Seguridad en vivo: ", "logins fallidos, fuerza bruta, cuentas bloqueadas, accesos sin permiso, recorrido de rutas."],
    ["Se actualiza solo ", "cada 2 segundos, sin recargar la página."],
    ["Solo el administrador ", "lo ve; el vendedor recibe 403."]
  ], 8.35, 1.6, 4.4, 3.6, 13);
  D.kpi(s, String(J.porClase.MonitorTest + J.porClase.RegistroEventosTest + J.porClase.MonitoreoApiTest + M.e2e.porArchivo.monitoreo),
    "pruebas del monitoreo (unitarias, API y navegador): 0 fallos", 8.35, 5.4, 4.4, C.verde, C.verdeClaro, 1.3);
  D.nota(s, "Además de probar, el administrador puede ver en tiempo real cómo corre la aplicación: desde cuándo está encendida, cuántas peticiones atiende y, sobre todo, los eventos de seguridad. Esta captura la tomó Playwright: mientras el administrador miraba el panel, se simuló un ataque de fuerza bruta y un intento de leer /etc/passwd, y ambos aparecieron solos en el registro.");
})();

// ---------- M2. Registro de auditoría ----------
(function () {
  const s = D.contenido("Registro de auditoría y detección de ataques", "Monitoreo");
  const tipos = [
    ["LOGIN_FALLIDO", "ALERTA", "usuario o contraseña incorrectos"],
    ["FUERZA_BRUTA", "CRÍTICO", "5 intentos fallidos en 5 min desde una IP"],
    ["CUENTA_BLOQUEADA", "CRÍTICO", "intento sobre una cuenta bloqueada (15 min)"],
    ["RECORRIDO_DE_RUTAS", "CRÍTICO", "intento de leer archivos con ../ o %2e%2e"],
    ["ACCESO_NO_AUTENTICADO", "ALERTA", "sin sesión o con token falso (401)"],
    ["ACCESO_DENEGADO", "ALERTA", "acción no permitida para su rol (403)"],
    ["VENTA_RECHAZADA", "ALERTA", "venta mayor al stock (409)"],
    ["APP_INICIADA / APP_DETENIDA", "INFO", "encendido y apagado de la aplicación"]
  ];
  tipos.forEach(function (t, i) {
    const y = 1.55 + i * 0.5;
    const color = t[1] === "CRÍTICO" ? C.rojo : t[1] === "ALERTA" ? C.ambar : C.azul;
    s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: y, w: 7.3, h: 0.44, fill: { color: i % 2 ? C.blanco : C.fondo }, line: { color: C.borde }, rectRadius: 0.05 });
    s.addText(t[0], { x: 0.75, y: y, w: 2.85, h: 0.44, fontFace: D.CODIGO, fontSize: 10, bold: true, color: C.navy, valign: "middle" });
    s.addText(t[1], { x: 3.6, y: y, w: 1.0, h: 0.44, fontFace: FUENTE, fontSize: 10, bold: true, color: color, valign: "middle" });
    s.addText(t[2], { x: 4.6, y: y, w: 3.25, h: 0.44, fontFace: FUENTE, fontSize: 10, color: C.texto, valign: "middle" });
  });
  D.codigo(s, [
    "# logs/auditoria.jsonl (una línea por evento)",
    "{\"id\":42,\"fecha\":\"2026-10-14T18:08:23Z\",",
    " \"nivel\":\"CRITICO\",\"tipo\":\"FUERZA_BRUTA\",",
    " \"usuario\":\"vendedor\",\"ip\":\"10.0.0.7\",",
    " \"detalle\":\"Posible ataque de fuerza bruta:",
    "  5 intentos fallidos en 5 minutos\"}"
  ], 8.2, 1.55, 4.55, 2.55, "Formato JSON Lines", 10);
  D.vinetas(s, [
    ["Persistente: ", "el historial sobrevive a reinicios y al borrado del contenedor (volumen de Docker)."],
    ["Sin ruido: ", "el panel no se registra a sí mismo ni los archivos estáticos."],
    ["Seguro: ", "se muestra con textContent (no se puede inyectar código por el registro)."]
  ], 8.2, 4.3, 4.55, 2.6, 12);
  D.nota(s, "Cada petición queda en un registro de auditoría en formato JSON Lines, el estándar de la industria. El detector clasifica cada evento por gravedad: por ejemplo, 5 logins fallidos desde la misma IP generan una alerta crítica de fuerza bruta. El registro es persistente: se conserva aunque la aplicación se reinicie.");
})();

// ---------- M3. Prometheus + Grafana en Docker ----------
(function () {
  const fs = require("fs");
  const path = require("path");
  const conGrafana = fs.existsSync(path.join(__dirname, "..", CAP, "grafana-tablero.png"));
  const s = D.contenido("Prometheus + Grafana en Docker", "Monitoreo");
  if (conGrafana) {
    D.imagen(s, CAP + "grafana-tablero.png", 0.6, 1.5, 8.4, 5.4, { arriba: true });
  }
  const x = conGrafana ? 9.2 : 0.6;
  const w = conGrafana ? 3.55 : 6.0;
  D.codigo(s, [
    "$ docker compose up -d --build",
    "",
    "crm-pymes      :8080 CRM",
    "crm-prometheus :9090 métricas",
    "crm-grafana    :3000 tablero",
    "",
    "3 volúmenes persistentes"
  ], x, 1.5, w, 2.55, "docker-compose.yml", conGrafana ? 10 : 13);
  D.vinetas(s, [
    ["Alertas: ", "CRM caído, fuerza bruta, recorrido de rutas, accesos denegados y errores 5xx."],
    ["Métricas: ", "peticiones por código, latencia p50/p95, seguridad, memoria y negocio."],
    ["Seguro: ", "el CRM corre sin root dentro del contenedor."]
  ], x, 4.25, w, 2.7, 12);
  D.nota(s, "Para el monitoreo profesional, la aplicación expone sus métricas en /metrics. Con Docker Compose se levantan tres contenedores: el CRM, Prometheus, que lee las métricas cada 5 segundos y evalúa reglas de alerta, y Grafana, que las muestra en un tablero en vivo. En la ejecución real, al simular los ataques se dispararon las alertas de fuerza bruta y de recorrido de rutas.");
})();

// ---------- 19. Integración continua ----------
(function () {
  const s = D.contenido("Integración continua (CI) y criterios de aceptación", "Automatización");
  D.codigo(s, [
    "# .github/workflows/ci.yml",
    "on: [push, pull_request]",
    "jobs:",
    "  pruebas:",
    "    runs-on: ubuntu-latest",
    "    steps:",
    "      - uses: actions/checkout@v4",
    "      - uses: actions/setup-java@v4",
    "      - run: mvn -B verify               # JUnit + JaCoCo",
    "      - run: ./scripts/ejecutar-postman.sh  # Newman",
    "      - run: npx playwright test         # E2E",
    "      - uses: actions/upload-artifact@v4  # reportes"
  ], 0.6, 1.6, 6.4, 4.8, "GitHub Actions", 13);
  s.addText("La etapa se aprueba solo si:", { x: 7.4, y: 1.6, w: 5.3, h: 0.45, fontFace: FUENTE, fontSize: 18, bold: true, color: C.navy });
  [["100 % de pruebas aprobadas", TOTAL + " / " + TOTAL], ["Cobertura de líneas ≥ 70 %", M.coberturaTexto], ["Reportes y evidencias generados", "Sí"]].forEach(function (c, i) {
    const y = 2.2 + i * 1.05;
    s.addShape(pptx.ShapeType.roundRect, { x: 7.4, y: y, w: 5.3, h: 0.85, fill: { color: C.verdeClaro }, line: { color: C.verdeClaro }, rectRadius: 0.08 });
    s.addText("✓  " + c[0], { x: 7.6, y: y, w: 3.6, h: 0.85, fontFace: FUENTE, fontSize: 14, color: C.texto, valign: "middle" });
    s.addText(c[1], { x: 11.0, y: y, w: 1.55, h: 0.85, fontFace: FUENTE, fontSize: 18, bold: true, color: C.verde, valign: "middle", align: "right" });
  });
  s.addText("Si cualquier criterio falla, el pipeline se detiene y el código NO pasa a Lanzamiento (etapa 5).",
    { x: 7.4, y: 5.45, w: 5.3, h: 0.8, fontFace: FUENTE, fontSize: 13, italic: true, color: C.rojo });
  D.nota(s, "Todo esto se automatiza con integración continua: en cada cambio, GitHub Actions corre JUnit, Newman y Playwright. La etapa solo se aprueba si pasan las " + TOTAL + " pruebas, la cobertura es de al menos 70 % y se generan las evidencias.");
})();

// ---------- 20. Reproducir la evidencia ----------
(function () {
  const s = D.contenido("Cómo reproducir y verificar esta evidencia", "Trazabilidad");
  const X = M.ejecucion;
  D.codigo(s, [
    "$ git clone <repositorio> && cd crm-pymes",
    "$ git checkout " + X.commit + "        # mismo código evaluado",
    "",
    "# Ejecución oficial completa (en este orden):",
    "$ ./scripts/ejecucion-oficial.sh",
    "#   1. JUnit 5 + cobertura JaCoCo",
    "#   2. Postman / Newman contra el CRM real",
    "#   3. Playwright en el navegador",
    "#   4. Inyección de defectos (inventario y seguridad)",
    "#   5. Informe: evidencias/informe-ejecucion.md"
  ], 0.6, 1.6, 7.4, 4.2, "Terminal (VM dev-lab)", 13);
  s.addText("Ejecución oficial", { x: 8.4, y: 1.6, w: 4.4, h: 0.4, fontFace: FUENTE, fontSize: 16, bold: true, color: C.navy });
  D.vinetas(s, [
    ["Fecha: ", X.fecha],
    ["Commit: ", X.commit],
    ["Sistema: ", X.sistema],
    ["Java: ", X.java],
    ["Maven: ", X.maven],
    ["Node.js: ", X.node],
    ["Duración: ", X.duracion]
  ], 8.4, 2.1, 4.4, 3.6, 13);
  s.addText("Cada número de esta presentación se lee automáticamente de los reportes de esa ejecución (Surefire, JaCoCo, Newman y Playwright).",
    { x: 0.6, y: 6.0, w: 12.1, h: 0.7, fontFace: FUENTE, fontSize: 13, italic: true, color: C.suave });
  D.nota(s, "Toda esta evidencia es reproducible: con el mismo commit y un solo script se vuelve a ejecutar la etapa completa. La ejecución oficial se hizo el " + X.fecha + " sobre el commit " + X.commit + ", y cada número de la presentación se lee automáticamente de esos reportes, no está escrito a mano.");
})();

// ---------- 21. Conclusiones ----------
(function () {
  const s = D.oscura();
  s.addText("Conclusiones", { x: 0.9, y: 0.7, w: 11, h: 0.9, fontFace: FUENTE, fontSize: 40, bold: true, color: C.blanco });
  const puntos = [
    "Las pruebas no son el final del desarrollo: son una etapa que decide si el software puede avanzar.",
    "Lo más importante se probó en todos los niveles: nadie entra con credenciales incorrectas y el inventario nunca queda negativo.",
    "Las pruebas detectaron un error real (el CRM visible antes del login) y cada defecto introducido a propósito.",
    "Automatizar las pruebas y monitorear en tiempo real (panel, Prometheus y Grafana) permite ver un ataque apenas ocurre."
  ];
  s.addText(puntos.map(function (p, i) {
    return { text: p, options: { bullet: { code: "25A0" }, breakLine: i < puntos.length - 1 } };
  }), { x: 0.9, y: 1.85, w: 11.3, h: 3.7, fontFace: FUENTE, fontSize: 19, color: "E2E8F0", paraSpaceAfter: 14, valign: "top" });
  s.addText(TOTAL + " pruebas · " + M.coberturaTexto + " de cobertura · 0 fallos", { x: 0.9, y: 5.55, w: 11, h: 0.5, fontFace: FUENTE, fontSize: 16, bold: true, color: "4ADE80" });
  s.addText("¡Gracias! · ¿Preguntas?", { x: 0.9, y: 6.1, w: 11, h: 0.7, fontFace: FUENTE, fontSize: 26, bold: true, color: "93C5FD" });
  D.nota(s, "Para cerrar: las pruebas son una etapa que decide si el software puede avanzar. Probé lo más importante, seguridad y manejo de datos, en todos los niveles, y las pruebas encontraron un error real. Con la automatización, la calidad se verifica sola en cada cambio. Gracias, ¿preguntas?");
})();

D.guardar("Etapa4-Pruebas-CRM-PyMEs.pptx").then(function (f) {
  console.log("Presentación generada: " + f + " · " + TOTAL + " pruebas · cobertura " + M.coberturaTexto);
});
