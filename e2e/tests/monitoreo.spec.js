// Pruebas E2E del monitoreo: el administrador ve en tiempo real lo que pasa en la aplicación.
const { test, expect } = require("@playwright/test");
const { EVIDENCIAS, ADMIN, VENDEDOR, reiniciarDatos, entrarComo } = require("./utilidades");
const http = require("http");

// Petición HTTP "cruda": envía la ruta tal cual (sin normalizar "../"), como lo hace un atacante con curl --path-as-is
function peticionCruda(baseURL, ruta) {
  const url = new URL(baseURL);
  return new Promise(function (resolver, rechazar) {
    const req = http.request({ host: url.hostname, port: url.port, path: ruta, method: "GET" }, function (res) {
      res.resume();
      res.on("end", resolver);
    });
    req.on("error", rechazar);
    req.end();
  });
}

test.beforeEach(async ({ request }) => {
  await reiniciarDatos(request);
});

test("MON-01 El administrador ve el panel con el estado de la app desde que se encendió", async ({ page }) => {
  await entrarComo(page, ADMIN);
  await page.getByTestId("pestana-monitoreo").click();
  await expect(page.getByTestId("vista-monitoreo")).toBeVisible();
  await expect(page.getByTestId("monitor-en-linea")).toHaveText("En línea");
  await expect(page.getByTestId("monitor-inicio")).not.toHaveText("-");
  await expect(page.locator("[data-testid=fila-evento][data-tipo=APP_INICIADA]").first()).toBeVisible();
  await expect(page.getByTestId("mon-archivo")).toContainText("Registro persistente");
});

const filas = function (page, tipo) { return page.locator("[data-testid=fila-evento][data-tipo=" + tipo + "]"); };

test("MON-02 Un ataque de fuerza bruta aparece en vivo en el panel del administrador", async ({ page, request, baseURL }) => {
  await entrarComo(page, ADMIN);
  await page.getByTestId("pestana-monitoreo").click();
  await expect(page.getByTestId("monitor-en-linea")).toHaveText("En línea");
  await expect(filas(page, "APP_INICIADA").first()).toBeVisible();
  // El panel muestra todo el historial: se compara lo que había antes con lo que hay después del ataque
  const antes = { fuerza: await filas(page, "FUERZA_BRUTA").count(), rutas: await filas(page, "RECORRIDO_DE_RUTAS").count(),
    fallidos: await filas(page, "LOGIN_FALLIDO").count(), contador: Number(await page.getByTestId("mon-fuerza-bruta").textContent()) };
  // Mientras el administrador mira el panel, "alguien" intenta adivinar la contraseña del vendedor
  for (let i = 1; i <= 5; i++) {
    await request.post("/api/login", { form: { usuario: "vendedor", contrasena: "intento" + i } });
  }
  // ...y también intenta leer un archivo del sistema saliéndose de la carpeta pública
  await peticionCruda(baseURL, "/../../etc/passwd");
  // El panel se actualiza solo (cada 2 s), sin recargar la página
  await expect(filas(page, "FUERZA_BRUTA")).toHaveCount(antes.fuerza + 1, { timeout: 8000 });
  await expect(filas(page, "RECORRIDO_DE_RUTAS")).toHaveCount(antes.rutas + 1);
  await expect(filas(page, "LOGIN_FALLIDO")).toHaveCount(antes.fallidos + 5);
  await expect(page.getByTestId("mon-fuerza-bruta")).toHaveText(String(antes.contador + 1));
  await page.getByTestId("filtro-seguridad").click();
  await expect(filas(page, "PETICION")).toHaveCount(0); // el filtro deja solo eventos de seguridad
  await page.screenshot({ path: EVIDENCIAS + "12-monitoreo-ataque.png", fullPage: true });
});

test("MON-03 El vendedor no ve el monitoreo", async ({ page }) => {
  await entrarComo(page, VENDEDOR);
  await expect(page.getByTestId("pestana-monitoreo")).toBeHidden();
  await expect(page.getByTestId("vista-monitoreo")).toBeHidden();
});
