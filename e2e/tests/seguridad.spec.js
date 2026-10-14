// Pruebas E2E de seguridad: autenticación (login) y autorización (roles) desde el navegador.
const { test, expect } = require("@playwright/test");
const { EVIDENCIAS, ADMIN, VENDEDOR, reiniciarDatos, iniciarSesion, entrarComo, registrarCliente } = require("./utilidades");

test.beforeEach(async ({ page, request }) => {
  await reiniciarDatos(request);
  await page.goto("/");
});

test("SEG-01 Con contraseña incorrecta NO deja entrar y muestra el error", async ({ page }) => {
  await iniciarSesion(page, { usuario: "admin", contrasena: "admin123" });
  await expect(page.getByTestId("mensaje-login")).toHaveText("Usuario o contraseña incorrectos");
  await expect(page.getByTestId("pantalla-app")).toBeHidden();
  await expect(page.getByTestId("input-contrasena")).toHaveValue("");
  await page.screenshot({ path: EVIDENCIAS + "07-login-incorrecto.png", fullPage: true });
});

test("SEG-02 Con un usuario que no existe tampoco deja entrar (mismo mensaje)", async ({ page }) => {
  await iniciarSesion(page, { usuario: "hacker", contrasena: "Admin2026*" });
  await expect(page.getByTestId("mensaje-login")).toHaveText("Usuario o contraseña incorrectos");
  await expect(page.getByTestId("pantalla-app")).toBeHidden();
});

test("SEG-03 Con usuario y contraseña correctos entra y muestra su rol", async ({ page }) => {
  await iniciarSesion(page, VENDEDOR);
  await expect(page.getByTestId("pantalla-app")).toBeVisible();
  await expect(page.getByTestId("usuario-actual")).toContainText("vendedor (Vendedor)");
  await page.screenshot({ path: EVIDENCIAS + "08-login-correcto.png", fullPage: true });
});

test("SEG-04 Al cerrar sesión vuelve al login y no se puede volver a entrar sin credenciales", async ({ page }) => {
  await iniciarSesion(page, ADMIN);
  await expect(page.getByTestId("pantalla-app")).toBeVisible();
  await page.getByTestId("btn-salir").click();
  await expect(page.getByTestId("mensaje-login")).toHaveText("Sesión cerrada correctamente");
  await page.reload();
  await expect(page.getByTestId("pantalla-login")).toBeVisible();
  await expect(page.getByTestId("pantalla-app")).toBeHidden();
});

test("SEG-05 El vendedor no tiene permiso para eliminar clientes", async ({ page }) => {
  await iniciarSesion(page, ADMIN);
  await registrarCliente(page, { nombre: "Ana Gómez", email: "ana@espiga.co", telefono: "3001234567", empresa: "La Espiga", valor: "1000" });
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await page.getByTestId("btn-salir").click();
  await entrarComo(page, VENDEDOR);
  await page.getByTestId("btn-eliminar").click();
  await expect(page.getByTestId("mensaje")).toHaveText("No tiene permisos para esta acción");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await page.screenshot({ path: EVIDENCIAS + "09-vendedor-sin-permiso.png", fullPage: true });
});
