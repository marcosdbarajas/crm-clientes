// Genera la presentación "Etapa 4: Pruebas" con las evidencias reales del proyecto.
// Uso: node generar.js   ->  Etapa4-Pruebas-CRM-PyMEs.pptx
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const RAIZ = path.resolve(__dirname, "..");
const IMG = {
  terminalJunit: ["evidencias/capturas/terminal-junit.png", 1770, 1020],
  terminalE2e: ["evidencias/capturas/terminal-e2e.png", 1770, 413],
  terminalFalla: ["evidencias/capturas/terminal-falla.png", 1770, 480],
  jacoco: ["evidencias/capturas/jacoco-cobertura.png", 1673, 207],
  surefire: ["evidencias/capturas/junit-surefire.png", 1755, 111],
  playwright: ["evidencias/capturas/playwright-reporte.png", 1500, 705],
  app: ["evidencias/e2e/02-cliente-registrado.png", 1280, 800],
  correoInvalido: ["evidencias/e2e/03-correo-invalido.png", 1280, 800],
  duplicado: ["evidencias/e2e/04-correo-duplicado.png", 1280, 800],
  busqueda: ["evidencias/e2e/05-busqueda.png", 1280, 800]
};

const C = {
  navy: "0F172A", azul: "2563EB", azulClaro: "DBEAFE", texto: "1F2937", suave: "6B7280",
  borde: "E5E7EB", fondo: "F8FAFC", verde: "15803D", verdeClaro: "DCFCE7", rojo: "B91C1C",
  rojoClaro: "FEE2E2", ambar: "B45309", ambarClaro: "FEF3C7", blanco: "FFFFFF"
};
// PARA_PDF=1 usa fuentes instaladas en la VM (DejaVu) para que el PDF se vea igual en cualquier equipo
const PARA_PDF = process.env.PARA_PDF === "1";
const FUENTE = PARA_PDF ? "DejaVu Sans" : "Segoe UI";
const CODIGO = PARA_PDF ? "DejaVu Sans Mono" : "Consolas";
// DejaVu es más ancha que Segoe UI/Consolas: en el PDF se reduce un poco el tamaño
const AJUSTE_TITULO = PARA_PDF ? 0.86 : 1;
const AJUSTE_CODIGO = PARA_PDF ? 0.84 : 1;

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 pulgadas
pptx.author = "Marcos Guzman";
pptx.title = "Etapa 4: Pruebas - CRM PyMEs";

const DIAPOSITIVAS = [];
const agregarDiapositiva = pptx.addSlide.bind(pptx);
pptx.addSlide = function (opciones) {
  const s = agregarDiapositiva(opciones);
  DIAPOSITIVAS.push(s);
  return s;
};

let numero = 0;

// Inserta una imagen dentro de una caja conservando su proporción (centrada)
function imagen(slide, clave, x, y, w, h, borde) {
  const datos = IMG[clave];
  const escala = Math.min(w / datos[1], h / datos[2]);
  const iw = datos[1] * escala;
  const ih = datos[2] * escala;
  const ix = x + (w - iw) / 2;
  const iy = y + (h - ih) / 2;
  if (borde) {
    slide.addShape(pptx.ShapeType.rect, { x: ix - 0.03, y: iy - 0.03, w: iw + 0.06, h: ih + 0.06,
      fill: { color: C.blanco }, line: { color: C.borde, width: 1 }, shadow: { type: "outer", blur: 6, offset: 2, angle: 90, opacity: 0.18, color: "000000" } });
  }
  slide.addImage({ path: path.join(RAIZ, datos[0]), x: ix, y: iy, w: iw, h: ih });
}

// Diapositiva de contenido con título, etiqueta de sección y número
function contenido(titulo, seccion) {
  numero += 1;
  const s = pptx.addSlide();
  s.background = { color: C.blanco };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.12, fill: { color: C.azul }, line: { color: C.azul } });
  s.addText(seccion.toUpperCase(), { x: 0.6, y: 0.35, w: 9, h: 0.3, fontFace: FUENTE, fontSize: 11, bold: true, color: C.azul, charSpacing: 2 });
  s.addText(titulo, { x: 0.6, y: 0.62, w: 12.1, h: 0.75, fontFace: FUENTE, fontSize: Math.round(28 * AJUSTE_TITULO), bold: true, color: C.navy });
  s.addText("CRM PyMEs · Etapa 4: Pruebas", { x: 0.6, y: 7.0, w: 6, h: 0.3, fontFace: FUENTE, fontSize: 10, color: C.suave });
  s.addText(String(numero + 1), { x: 12.1, y: 7.0, w: 0.6, h: 0.3, fontFace: FUENTE, fontSize: 10, color: C.suave, align: "right" });
  return s;
}

// Lista con viñetas; cada elemento puede ser texto o [negrita, resto]
function vinetas(slide, items, x, y, w, h, tam) {
  const runs = [];
  items.forEach(function (it, i) {
    const ultimo = i === items.length - 1;
    const base = { fontFace: FUENTE, fontSize: tam || 16, color: C.texto };
    if (Array.isArray(it)) {
      runs.push({ text: it[0], options: Object.assign({}, base, { bold: true, bullet: { code: "25A0" }, color: C.navy }) });
      runs.push({ text: it[1], options: Object.assign({}, base, { breakLine: !ultimo }) });
    } else {
      runs.push({ text: it, options: Object.assign({}, base, { bullet: { code: "25A0" }, breakLine: !ultimo }) });
    }
  });
  slide.addText(runs, { x: x, y: y, w: w, h: h, valign: "top", paraSpaceAfter: 8, margin: 0 });
}

// Bloque de código con fondo oscuro; lineas es un arreglo de strings
function codigo(slide, lineas, x, y, w, h, titulo, tam) {
  slide.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: C.navy }, line: { color: C.navy }, rectRadius: 0.08 });
  if (titulo) {
    slide.addText(titulo, { x: x + 0.2, y: y + 0.08, w: w - 0.4, h: 0.3, fontFace: CODIGO, fontSize: 10, color: "94A3B8" });
  }
  const runs = lineas.map(function (l, i) {
    let color = "E2E8F0";
    if (/^ *(\/\/|<!--|#)/.test(l)) color = "94A3B8";
    else if (/@Test|@Parameterized|@ValueSource|@DisplayName|@Nested|@BeforeEach/.test(l)) color = "FBBF24";
    else if (/<artifactId>|<groupId>/.test(l)) color = "93C5FD";
    return { text: l.length ? l : " ", options: { fontFace: CODIGO, fontSize: Math.round((tam || 12) * AJUSTE_CODIGO * 2) / 2, color: color, breakLine: i < lineas.length - 1 } };
  });
  slide.addText(runs, { x: x + 0.2, y: y + (titulo ? 0.42 : 0.18), w: w - 0.4, h: h - (titulo ? 0.55 : 0.3), valign: "top", margin: 0, paraSpaceAfter: 0 });
}

// Tarjeta con número grande (indicador)
function kpi(slide, valor, etiqueta, x, y, w, color, fondo) {
  slide.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: 1.25, fill: { color: fondo }, line: { color: fondo }, rectRadius: 0.1 });
  slide.addText(valor, { x: x, y: y + 0.1, w: w, h: 0.65, fontFace: FUENTE, fontSize: 30, bold: true, color: color, align: "center" });
  slide.addText(etiqueta, { x: x + 0.1, y: y + 0.72, w: w - 0.2, h: 0.45, fontFace: FUENTE, fontSize: 12, color: C.texto, align: "center" });
}

// ---------- 1. Portada ----------
(function () {
  const s = pptx.addSlide();
  s.background = { color: C.navy };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: C.azul }, line: { color: C.azul } });
  s.addText("NUEVAS TECNOLOGÍAS · CICLO DE VIDA DEL SOFTWARE", { x: 0.9, y: 1.3, w: 11, h: 0.4, fontFace: FUENTE, fontSize: 14, bold: true, color: "93C5FD", charSpacing: 3 });
  s.addText("Etapa 4: Pruebas (Test)", { x: 0.9, y: 1.9, w: 11.5, h: 1.2, fontFace: FUENTE, fontSize: 54, bold: true, color: C.blanco });
  s.addText("Cómo se configura, se ejecuta y se evidencia la calidad del software en el proyecto CRM PyMEs",
    { x: 0.9, y: 3.15, w: 10.5, h: 0.9, fontFace: FUENTE, fontSize: 20, color: "CBD5E1" });
  const chips = ["JUnit 5", "Playwright", "JaCoCo", "Maven", "GitHub Actions"];
  chips.forEach(function (c, i) {
    s.addShape(pptx.ShapeType.roundRect, { x: 0.9 + i * 1.95, y: 4.35, w: 1.8, h: 0.5, fill: { color: "1E293B" }, line: { color: "334155" }, rectRadius: 0.25 });
    s.addText(c, { x: 0.9 + i * 1.95, y: 4.35, w: 1.8, h: 0.5, fontFace: FUENTE, fontSize: 13, bold: true, color: C.blanco, align: "center", valign: "middle" });
  });
  s.addText([
    { text: "Marcos Guzman", options: { bold: true, color: C.blanco, breakLine: true } },
    { text: "Docente: Ing. Carlos Pineda · Octubre de 2026", options: { color: "94A3B8" } }
  ], { x: 0.9, y: 5.9, w: 10, h: 0.8, fontFace: FUENTE, fontSize: 15 });
})();

// ---------- 2. Ubicación en el ciclo de vida ----------
(function () {
  const s = contenido("¿Dónde está la etapa de Pruebas en el ciclo de vida?", "Contexto");
  const etapas = ["Planificar", "Código", "Construir", "Pruebas", "Lanzar", "Desplegar", "Operar", "Monitorear"];
  etapas.forEach(function (e, i) {
    const x = 0.6 + i * 1.53;
    const activa = e === "Pruebas";
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: 1.75, w: 1.4, h: 1.05, rectRadius: 0.1,
      fill: { color: activa ? C.azul : C.fondo }, line: { color: activa ? C.azul : C.borde, width: 1 } });
    s.addText([
      { text: String(i + 1), options: { fontSize: 20, bold: true, color: activa ? C.blanco : C.azul, breakLine: true } },
      { text: e, options: { fontSize: 13, bold: activa, color: activa ? C.blanco : C.texto } }
    ], { x: x, y: 1.75, w: 1.4, h: 1.05, fontFace: FUENTE, align: "center", valign: "middle" });
    if (i < etapas.length - 1) {
      s.addText("›", { x: x + 1.37, y: 1.95, w: 0.2, h: 0.6, fontFace: FUENTE, fontSize: 22, color: C.suave, align: "center" });
    }
  });
  s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 3.3, w: 5.9, h: 3.3, fill: { color: C.fondo }, line: { color: C.borde }, rectRadius: 0.1 });
  s.addText("Entra a la etapa", { x: 0.85, y: 3.45, w: 5.4, h: 0.4, fontFace: FUENTE, fontSize: 16, bold: true, color: C.azul });
  vinetas(s, ["El .jar compilado en la etapa 3 (Maven)", "Los requisitos y reglas de negocio de la etapa 1 (Trello)", "El código versionado en Git"], 0.85, 3.95, 5.4, 2.4, 15);
  s.addShape(pptx.ShapeType.roundRect, { x: 6.85, y: 3.3, w: 5.9, h: 3.3, fill: { color: C.verdeClaro }, line: { color: C.verdeClaro }, rectRadius: 0.1 });
  s.addText("Sale de la etapa", { x: 7.1, y: 3.45, w: 5.4, h: 0.4, fontFace: FUENTE, fontSize: 16, bold: true, color: C.verde });
  vinetas(s, ["Reporte con el 100 % de pruebas aprobadas", "Cobertura de código ≥ 70 % (obtenido: 87 %)", "Evidencias: reportes HTML, capturas y videos", "Autorización para pasar a Lanzamiento (CI/CD)"], 7.1, 3.95, 5.4, 2.4, 15);
})();

// ---------- 3. El proyecto ----------
(function () {
  const s = contenido("El proyecto: CRM web para PyMEs", "Proyecto");
  vinetas(s, [
    ["Qué es: ", "una plataforma para registrar clientes y oportunidades de venta de pequeñas empresas."],
    ["Funciones: ", "registrar, buscar, eliminar y ver el total de oportunidades (COP)."],
    ["Reglas a probar: ", "correo válido y único, celular 3xx o fijo 60x de 10 dígitos, nombre de 3+ letras, valor ≥ 0."],
    ["Tecnología: ", "Java 21 + API REST (servidor HTTP del JDK) + HTML/CSS/JS."],
    ["Entorno: ", "máquina virtual dev-lab (Ubuntu 26.04 en Hyper-V), trabajada con VS Code Remote-SSH."]
  ], 0.6, 1.65, 5.6, 5.0, 15);
  imagen(s, "app", 6.3, 1.55, 6.45, 5.3, true);
})();

// ---------- 4. Qué es la etapa de pruebas ----------
(function () {
  const s = contenido("¿Qué es la etapa de Pruebas y por qué importa?", "Concepto");
  s.addText("Verificar que el software hace lo que debe hacer y que no tiene errores críticos, antes de que llegue al usuario.",
    { x: 0.6, y: 1.55, w: 12.1, h: 0.7, fontFace: FUENTE, fontSize: 18, italic: true, color: C.navy });
  const tarjetas = [
    ["Detecta errores temprano", "Mientras más tarde se encuentra un error, más caro es corregirlo. En producción afecta a clientes reales."],
    ["Red de seguridad", "Si alguien cambia el código y rompe algo, las pruebas fallan de inmediato y avisan."],
    ["Automática y repetible", "Las 48 pruebas del proyecto se ejecutan con un solo comando en unos segundos."],
    ["Deja evidencia", "Reportes HTML, porcentaje de cobertura, capturas de pantalla y videos de cada prueba."]
  ];
  tarjetas.forEach(function (t, i) {
    const x = 0.6 + (i % 2) * 6.15;
    const y = 2.45 + Math.floor(i / 2) * 2.15;
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: 5.95, h: 1.95, fill: { color: C.fondo }, line: { color: C.borde }, rectRadius: 0.1 });
    s.addShape(pptx.ShapeType.rect, { x: x, y: y + 0.25, w: 0.08, h: 1.45, fill: { color: C.azul }, line: { color: C.azul } });
    s.addText(t[0], { x: x + 0.3, y: y + 0.2, w: 5.4, h: 0.45, fontFace: FUENTE, fontSize: 17, bold: true, color: C.navy });
    s.addText(t[1], { x: x + 0.3, y: y + 0.7, w: 5.4, h: 1.1, fontFace: FUENTE, fontSize: 14, color: C.texto, valign: "top" });
  });
})();

// ---------- 5. Pirámide de pruebas ----------
(function () {
  const s = contenido("Tipos de prueba: la pirámide implementada", "Estrategia");
  const niveles = [
    ["E2E · 6", "Playwright", 2.2, "1E40AF"],
    ["Integración · 8", "JUnit 5 + HttpClient", 3.9, "2563EB"],
    ["Unitarias · 34", "JUnit 5", 5.6, "60A5FA"]
  ];
  niveles.forEach(function (n, i) {
    const y = 1.75 + i * 1.6;
    const x = 0.6 + (5.6 - n[2]) / 2;
    s.addShape(pptx.ShapeType.trapezoid, { x: x - 0.35, y: y, w: n[2] + 0.7, h: 1.45, fill: { color: n[3] }, line: { color: C.blanco, width: 2 }, flipV: false });
    s.addText([
      { text: n[0], options: { bold: true, fontSize: 18, color: C.blanco, breakLine: true } },
      { text: n[1], options: { fontSize: 12, color: C.blanco } }
    ], { x: x - 0.35, y: y, w: n[2] + 0.7, h: 1.45, fontFace: FUENTE, align: "center", valign: "middle" });
  });
  const desc = [
    ["Unitarias: ", "prueban una clase aislada (ValidadorCliente, ClienteService). Son muchas, rápidas y baratas."],
    ["Integración: ", "levantan el servidor real y le hacen peticiones HTTP: verifican códigos 201, 400, 404 y mensajes."],
    ["End-to-end: ", "un navegador Chromium usa la página como una persona: llena el formulario, busca y elimina."],
    ["Cobertura: ", "JaCoCo mide qué parte del código ejecutan las pruebas: 87 % de las líneas."]
  ];
  vinetas(s, desc, 7.0, 1.8, 5.8, 4.8, 15);
})();

// ---------- 6. Herramientas ----------
(function () {
  const s = contenido("Herramientas de la etapa de Pruebas (open source)", "Herramientas");
  const h = [
    ["JUnit 5", "Framework de pruebas para Java: @Test, aserciones, pruebas parametrizadas y anidadas.", "junit.org"],
    ["Playwright", "Automatiza un navegador real para pruebas end-to-end; graba video y capturas.", "playwright.dev"],
    ["JaCoCo", "Mide la cobertura de código y hace fallar el build si baja del 70 %.", "jacoco.org"],
    ["Maven Surefire", "Ejecuta las pruebas en cada build y genera el reporte HTML de resultados.", "maven.apache.org"],
    ["GitHub Actions", "Integración continua: corre todas las pruebas automáticamente en cada push.", "github.com/features/actions"]
  ];
  h.forEach(function (t, i) {
    const y = 1.6 + i * 1.03;
    s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: y, w: 12.1, h: 0.88, fill: { color: i % 2 ? C.blanco : C.fondo }, line: { color: C.borde }, rectRadius: 0.08 });
    s.addText(t[0], { x: 0.85, y: y, w: 2.6, h: 0.88, fontFace: FUENTE, fontSize: 17, bold: true, color: C.azul, valign: "middle" });
    s.addText(t[1], { x: 3.5, y: y, w: 6.6, h: 0.88, fontFace: FUENTE, fontSize: 14, color: C.texto, valign: "middle" });
    s.addText(t[2], { x: 10.1, y: y, w: 2.45, h: 0.88, fontFace: FUENTE, fontSize: 11, color: C.suave, valign: "middle", align: "right" });
  });
  s.addText("Nota: en Trello se planeó Cypress para E2E; se usó Playwright (misma función) porque corre sin permisos de administrador en la VM.",
    { x: 0.6, y: 6.75, w: 12.1, h: 0.3, fontFace: FUENTE, fontSize: 11, italic: true, color: C.ambar });
})();

// ---------- 7. Configuración: pom.xml ----------
(function () {
  const s = contenido("Cómo se configura (1): Maven + JUnit 5 + JaCoCo", "Configuración");
  codigo(s, [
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
  s.addText("Las pruebas viven en src/test/java y replican los paquetes de src/main/java: cada clase tiene su clase de prueba.", { x: 0.6, y: 6.05, w: 6.6, h: 0.75, fontFace: FUENTE, fontSize: 13, italic: true, color: C.suave });
  s.addText("Pasos", { x: 7.6, y: 1.6, w: 5, h: 0.45, fontFace: FUENTE, fontSize: 18, bold: true, color: C.navy });
  vinetas(s, [
    ["1. ", "Agregar la dependencia junit-jupiter con scope test (solo se usa al probar)."],
    ["2. ", "Crear las pruebas en src/test/java, en el mismo paquete que la clase."],
    ["3. ", "Agregar JaCoCo con una regla de cobertura mínima."],
    ["4. ", "Ejecutar:"]
  ], 7.6, 2.15, 5.1, 3.0, 15);
  codigo(s, ["$ mvn test     # solo pruebas", "$ mvn verify   # pruebas + cobertura"], 7.6, 5.3, 5.1, 1.0, null, 14);
})();

// ---------- 8. Ejemplo de prueba unitaria ----------
(function () {
  const s = contenido("Ejemplo: prueba unitaria con el patrón AAA", "Configuración");
  codigo(s, [
    "@Test",
    "@DisplayName(\"No permite dos clientes con el mismo correo\")",
    "void rechazaCorreoDuplicado() {",
    "    // Arrange: preparar los datos",
    "    servicio.registrar(cliente(\"Ana Gómez\", \"ana@espiga.co\"));",
    "",
    "    // Act + Assert: ejecutar y verificar",
    "    ValidacionException error = assertThrows(",
    "        ValidacionException.class,",
    "        () -> servicio.registrar(cliente(\"Ana María\", \"ANA@espiga.co\")));",
    "",
    "    assertTrue(error.getMessage().startsWith(\"Ya existe\"));",
    "    assertEquals(1, servicio.listar().size());",
    "}"
  ], 0.6, 1.6, 7.6, 5.2, "ClienteServiceTest.java", 12);
  vinetas(s, [
    ["Arrange: ", "se prepara el escenario (un cliente ya registrado)."],
    ["Act: ", "se ejecuta la acción a probar (registrar el mismo correo)."],
    ["Assert: ", "se verifica el resultado esperado (error y solo 1 cliente)."],
    ["@ParameterizedTest: ", "una prueba se repite con muchos datos (6 correos inválidos, 5 teléfonos inválidos)."],
    ["@BeforeEach: ", "cada prueba empieza con un CRM vacío (pruebas independientes)."]
  ], 8.6, 1.7, 4.2, 5.0, 14);
})();

// ---------- 9. Configuración Playwright ----------
(function () {
  const s = contenido("Cómo se configura (2): pruebas E2E con Playwright", "Configuración");
  codigo(s, [
    "// playwright.config.js",
    "use: {",
    "  baseURL: \"http://localhost:8085\",",
    "  screenshot: \"on\",  // captura de cada prueba",
    "  video: \"on\"        // video de cada prueba",
    "},",
    "webServer: {         // levanta el CRM real",
    "  command: \"java -jar ../target/crm-pymes-1.0.0.jar 8085\"",
    "}"
  ], 0.6, 1.6, 6.0, 3.0, "e2e/playwright.config.js", 12);
  codigo(s, [
    "test(\"Un correo inválido muestra un error\", async ({ page }) => {",
    "  await page.getByTestId(\"input-email\").fill(\"correo-malo\");",
    "  // ... llena el resto del formulario",
    "  await page.getByTestId(\"btn-guardar\").click();",
    "  await expect(page.getByTestId(\"mensaje\"))",
    "    .toHaveText(\"El correo electrónico no es válido\");",
    "  await expect(page.getByTestId(\"fila-cliente\")).toHaveCount(0);",
    "});"
  ], 0.6, 4.8, 6.0, 2.05, "e2e/tests/clientes.spec.js", 11);
  imagen(s, "correoInvalido", 6.95, 1.6, 5.8, 3.65, true);
  s.addText("Resultado que ve el robot: el mensaje rojo aparece y el cliente no se guarda.",
    { x: 6.95, y: 5.45, w: 5.8, h: 0.6, fontFace: FUENTE, fontSize: 13, color: C.suave, align: "center" });
  codigo(s, ["$ cd e2e && npx playwright test"], 6.95, 6.1, 5.8, 0.6, null, 13);
})();

// ---------- 10. Evidencia JUnit ----------
(function () {
  const s = contenido("Evidencia 1: 42 pruebas JUnit aprobadas", "Evidencias");
  imagen(s, "terminalJunit", 0.6, 1.55, 7.6, 4.4, true);
  kpi(s, "42 / 42", "pruebas JUnit aprobadas", 8.6, 1.6, 2.0, C.verde, C.verdeClaro);
  kpi(s, "0", "fallos y errores", 10.75, 1.6, 2.0, C.verde, C.verdeClaro);
  s.addText("Reporte HTML de Maven Surefire (target/reports/surefire.html):", { x: 0.6, y: 6.08, w: 12.1, h: 0.3, fontFace: FUENTE, fontSize: 12, bold: true, color: C.navy });
  imagen(s, "surefire", 0.6, 6.38, 12.1, 0.62, true);
  vinetas(s, [["34 ", "pruebas unitarias (paquete servicio)"], ["8 ", "pruebas de integración (paquete web)"], ["100 % ", "de éxito en 0,7 segundos"], ["mvn verify ", "también valida la cobertura"]], 8.6, 3.15, 4.2, 2.6, 15);
})();

// ---------- 11. Evidencia cobertura ----------
(function () {
  const s = contenido("Evidencia 2: cobertura de código con JaCoCo", "Evidencias");
  kpi(s, "87 %", "de líneas cubiertas (150 de 172)", 0.6, 1.6, 3.9, C.verde, C.verdeClaro);
  kpi(s, "97 %", "de instrucciones en el paquete servicio (reglas de negocio)", 4.7, 1.6, 3.9, C.azul, C.azulClaro);
  kpi(s, "≥ 70 %", "mínimo exigido: si baja, el build falla", 8.8, 1.6, 3.9, C.ambar, C.ambarClaro);
  imagen(s, "jacoco", 0.6, 3.15, 12.1, 1.6, true);
  vinetas(s, [
    ["Qué mide: ", "qué líneas, instrucciones y ramas (if/else) del código ejecutan las pruebas."],
    ["Lectura: ", "lo más importante (servicio, repositorio y modelo) está casi al 100 %. App.java (el main) no se prueba con JUnit, pero sí lo usan las pruebas E2E."],
    ["Dónde verlo: ", "target/site/jacoco/index.html"]
  ], 0.6, 5.0, 12.1, 1.9, 14);
})();

// ---------- 12. Evidencia E2E ----------
(function () {
  const s = contenido("Evidencia 3: 6 pruebas end-to-end en el navegador", "Evidencias");
  imagen(s, "terminalE2e", 0.6, 1.55, 7.0, 1.75, true);
  imagen(s, "playwright", 0.6, 3.55, 7.0, 2.85, true);
  imagen(s, "duplicado", 7.95, 1.55, 4.8, 2.6, true);
  s.addText("E2E-04: correo duplicado rechazado", { x: 7.95, y: 4.2, w: 4.8, h: 0.3, fontFace: FUENTE, fontSize: 11, color: C.suave, align: "center" });
  imagen(s, "busqueda", 7.95, 4.6, 4.8, 2.0, true);
  s.addText("E2E-05: búsqueda en vivo por empresa", { x: 7.95, y: 6.62, w: 4.8, h: 0.3, fontFace: FUENTE, fontSize: 11, color: C.suave, align: "center" });
})();

// ---------- 13. Demostración de falla ----------
(function () {
  const s = contenido("Demostración: las pruebas detectan un error a propósito", "Evidencias");
  const pasos = [
    ["1", "Se introduce un defecto", "Se borra la validación de correo duplicado en ClienteService.", C.ambar, C.ambarClaro],
    ["2", "Las pruebas fallan", "rechazaCorreoDuplicado: se esperaba un error y no ocurrió → BUILD FAILURE.", C.rojo, C.rojoClaro],
    ["3", "Se corrige y vuelve a pasar", "Se restaura el código → 42/42 aprobadas → BUILD SUCCESS.", C.verde, C.verdeClaro]
  ];
  pasos.forEach(function (p, i) {
    const x = 0.6 + i * 4.1;
    s.addShape(pptx.ShapeType.roundRect, { x: x, y: 1.6, w: 3.9, h: 1.75, fill: { color: p[4] }, line: { color: p[4] }, rectRadius: 0.1 });
    s.addText(p[0], { x: x + 0.15, y: 1.72, w: 0.6, h: 0.6, fontFace: FUENTE, fontSize: 26, bold: true, color: p[3] });
    s.addText(p[1], { x: x + 0.75, y: 1.75, w: 3.0, h: 0.55, fontFace: FUENTE, fontSize: 16, bold: true, color: p[3], valign: "middle" });
    s.addText(p[2], { x: x + 0.2, y: 2.35, w: 3.55, h: 0.95, fontFace: FUENTE, fontSize: 13, color: C.texto, valign: "top" });
  });
  imagen(s, "terminalFalla", 0.6, 3.6, 12.1, 2.7, true);
  codigo(s, ["$ ./scripts/demo-falla.sh"], 0.6, 6.4, 4.0, 0.5, null, 13);
  s.addText("Así se demuestra que las pruebas sí protegen el código: si algo se rompe, avisan antes de llegar al cliente.",
    { x: 4.8, y: 6.4, w: 7.9, h: 0.5, fontFace: FUENTE, fontSize: 13, italic: true, color: C.navy, valign: "middle" });
})();

// ---------- 14. Integración continua y criterios ----------
(function () {
  const s = contenido("Integración continua (CI) y criterios de aceptación", "Automatización");
  codigo(s, [
    "# .github/workflows/ci.yml",
    "on: [push, pull_request]",
    "jobs:",
    "  pruebas:",
    "    runs-on: ubuntu-latest",
    "    steps:",
    "      - uses: actions/checkout@v4",
    "      - uses: actions/setup-java@v4",
    "      - run: mvn -B verify          # JUnit + JaCoCo",
    "      - run: npx playwright test    # E2E",
    "      - uses: actions/upload-artifact@v4  # reportes"
  ], 0.6, 1.6, 6.4, 4.6, "GitHub Actions", 13);
  s.addText("La etapa se aprueba solo si:", { x: 7.4, y: 1.6, w: 5.3, h: 0.45, fontFace: FUENTE, fontSize: 18, bold: true, color: C.navy });
  const criterios = [["100 % de pruebas aprobadas", "48 / 48"], ["Cobertura de líneas ≥ 70 %", "87 %"], ["Reportes y evidencias generados", "Sí"]];
  criterios.forEach(function (c, i) {
    const y = 2.2 + i * 1.05;
    s.addShape(pptx.ShapeType.roundRect, { x: 7.4, y: y, w: 5.3, h: 0.85, fill: { color: C.verdeClaro }, line: { color: C.verdeClaro }, rectRadius: 0.08 });
    s.addText("✓  " + c[0], { x: 7.6, y: y, w: 3.8, h: 0.85, fontFace: FUENTE, fontSize: 15, color: C.texto, valign: "middle" });
    s.addText(c[1], { x: 11.2, y: y, w: 1.35, h: 0.85, fontFace: FUENTE, fontSize: 18, bold: true, color: C.verde, valign: "middle", align: "right" });
  });
  s.addText("Si cualquier criterio falla, el pipeline se detiene y el código NO pasa a Lanzamiento (etapa 5).",
    { x: 7.4, y: 5.45, w: 5.3, h: 0.8, fontFace: FUENTE, fontSize: 13, italic: true, color: C.rojo });
})();

// ---------- 15. Demo en vivo ----------
(function () {
  const s = contenido("Demostración en vivo (máquina virtual dev-lab)", "Demo");
  codigo(s, [
    "$ cd ~/proyectos/nuevas-tecnologias/crm-pymes",
    "",
    "# 1. Toda la etapa de pruebas (JUnit + cobertura + E2E)",
    "$ ./scripts/ejecutar-pruebas.sh",
    "",
    "# 2. Un error a propósito y cómo lo detectan",
    "$ ./scripts/demo-falla.sh",
    "",
    "# 3. Ver la aplicación funcionando",
    "$ java -jar target/crm-pymes-1.0.0.jar",
    "#    -> http://localhost:8080"
  ], 0.6, 1.6, 7.4, 4.1, "Terminal de VS Code (Remote-SSH: dev-lab)", 14);
  s.addText("Si algo falla en vivo, las diapositivas 10 a 13 muestran la evidencia de una ejecución real.", { x: 0.6, y: 5.95, w: 7.4, h: 0.6, fontFace: FUENTE, fontSize: 13, italic: true, color: C.ambar });
  vinetas(s, [
    ["Reporte JUnit: ", "target/reports/surefire.html"],
    ["Cobertura: ", "target/site/jacoco/index.html"],
    ["Reporte E2E: ", "e2e/reportes/playwright/index.html"],
    ["Videos: ", "e2e/reportes/artefactos/"],
    ["Plan de pruebas: ", "docs/plan-de-pruebas.md"],
    ["Tablero: ", "trello.com/b/jA0Wg09k"]
  ], 8.4, 1.7, 4.4, 4.8, 14);
})();

// ---------- 16. Conclusiones ----------
(function () {
  numero += 1;
  const s = pptx.addSlide();
  s.background = { color: C.navy };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: C.azul }, line: { color: C.azul } });
  s.addText("Conclusiones", { x: 0.9, y: 0.7, w: 11, h: 0.9, fontFace: FUENTE, fontSize: 40, bold: true, color: C.blanco });
  const puntos = [
    "Las pruebas no son el final del desarrollo: son una etapa que decide si el software puede avanzar.",
    "Combinar niveles (34 unitarias, 8 de integración, 6 E2E) da confianza a bajo costo.",
    "Automatizar con Maven, JaCoCo y CI hace que la calidad se verifique sola en cada cambio.",
    "La evidencia (reportes, cobertura, capturas y videos) demuestra que el CRM funciona y cumple sus reglas."
  ];
  s.addText(puntos.map(function (p, i) {
    return { text: p, options: { bullet: { code: "25A0" }, breakLine: i < puntos.length - 1 } };
  }), { x: 0.9, y: 1.85, w: 11.3, h: 3.6, fontFace: FUENTE, fontSize: 19, color: "E2E8F0", paraSpaceAfter: 14, valign: "top" });
  s.addText("¡Gracias! · ¿Preguntas?", { x: 0.9, y: 5.9, w: 11, h: 0.7, fontFace: FUENTE, fontSize: 26, bold: true, color: "93C5FD" });
})();

// ---------- Notas del orador (guion para la exposición) ----------
const NOTAS = [
  "Buenos días. Mi parte es la etapa 4 del ciclo de vida del software: Pruebas. Voy a mostrar qué es, cómo se configura y la evidencia de que funciona, usando un proyecto real: un CRM para PyMEs.",
  "En el ciclo DevOps de 8 etapas, Pruebas está justo después de Construir. Recibe el .jar que genera Maven y los requisitos de Planificación; entrega un reporte que autoriza o bloquea el paso a Lanzamiento.",
  "El proyecto es un CRM web: registra clientes y oportunidades de venta. Lo importante para mí son sus reglas de negocio, porque eso es lo que se prueba: correo válido y único, teléfono colombiano, nombre mínimo y valor no negativo. Todo corre en la máquina virtual dev-lab.",
  "Probar es verificar que el software hace lo que debe y no tiene errores críticos antes de llegar al usuario. Es más barato encontrar un error aquí que en producción, actúa como red de seguridad y deja evidencia.",
  "Usé la pirámide de pruebas: muchas pruebas unitarias, rápidas y baratas; algunas de integración que levantan el servidor real; y pocas end-to-end que usan el navegador como una persona. En total 48 pruebas y 87 % de cobertura.",
  "Todas las herramientas son open source. JUnit 5 para las pruebas en Java, Playwright para el navegador, JaCoCo para la cobertura, Surefire para el reporte y GitHub Actions para automatizar. En Trello planeamos Cypress; usé Playwright porque cumple la misma función y no necesita permisos de administrador.",
  "Configurarlo es sencillo: en el pom.xml se agrega JUnit con scope test y el plugin de JaCoCo con un mínimo del 70 %. Con mvn test se corren las pruebas y con mvn verify además se valida la cobertura.",
  "Este es un ejemplo real. Sigue el patrón AAA: preparar, ejecutar y verificar. Aquí verifico que no se pueda registrar dos veces el mismo correo, aunque cambien las mayúsculas.",
  "Para las pruebas end-to-end, Playwright levanta el CRM real, abre un navegador y llena el formulario. En este caso escribe un correo inválido y comprueba que aparece el mensaje de error y que no se guarda nada. Graba captura y video de cada prueba.",
  "Primera evidencia: la ejecución de Maven con las 42 pruebas JUnit aprobadas, 0 fallos, y el reporte HTML de Surefire con 100 % de éxito.",
  "Segunda evidencia: la cobertura. El 87 % de las líneas se ejecuta en las pruebas, y el paquete de reglas de negocio está al 97 %. Si la cobertura bajara del 70 %, el build fallaría automáticamente.",
  "Tercera evidencia: las 6 pruebas end-to-end aprobadas en el navegador, con su reporte y las pantallas que capturó el robot, por ejemplo el correo duplicado rechazado y la búsqueda en vivo.",
  "Esta es la prueba de que las pruebas sirven: borré a propósito la validación de correo duplicado. Una prueba falló de inmediato y el build se detuvo. Al restaurar el código, las 42 vuelven a pasar.",
  "Esto se automatiza con integración continua: en cada cambio, GitHub Actions corre todo. La etapa solo se aprueba si pasa el 100 % de las pruebas, la cobertura es de al menos 70 % y se generan las evidencias.",
  "Ahora lo muestro en vivo en la máquina virtual: primero toda la etapa de pruebas, luego la demostración del error. Si algo falla por la red o la VM, las diapositivas anteriores tienen la evidencia de una ejecución real.",
  "Para cerrar: las pruebas son una etapa que decide si el software puede avanzar. Combinando niveles y automatizándolos, la calidad se verifica sola en cada cambio. Gracias, ¿preguntas?"
];
DIAPOSITIVAS.forEach(function (s, i) {
  if (NOTAS[i]) s.addNotes(NOTAS[i]);
});

pptx.writeFile({ fileName: PARA_PDF ? "/tmp/Etapa4-Pruebas-CRM-PyMEs.pptx" : path.join(__dirname, "Etapa4-Pruebas-CRM-PyMEs.pptx") }).then(function (f) {
  console.log("Presentación generada: " + f);
});
