// Pruebas E2E de clientes: un "robot" usa el CRM igual que lo haría una persona en el navegador.
const { test, expect } = require("@playwright/test");
const { EVIDENCIAS, ADMIN, reiniciarDatos, entrarComo, registrarCliente } = require("./utilidades");

const ANA = { nombre: "Ana Gómez", email: "ana@espiga.co", telefono: "3001234567", empresa: "Panadería La Espiga", valor: "2500000" };
const CARLOS = { nombre: "Carlos Ruiz", email: "carlos@ferre.co", telefono: "3159876543", empresa: "Ferretería El Tornillo", valor: "1200000" };

test.beforeEach(async ({ page, request }) => {
  await reiniciarDatos(request);
  await entrarComo(page, ADMIN);
});

test("E2E-01 Después de iniciar sesión se ve el CRM con el servicio activo", async ({ page }) => {
  await expect(page).toHaveTitle("CRM PyMEs");
  await expect(page.getByTestId("estado-servicio")).toHaveText("Servicio activo");
  await expect(page.getByTestId("usuario-actual")).toContainText("admin (Administrador)");
  await expect(page.getByTestId("sin-clientes")).toBeVisible();
  await page.screenshot({ path: EVIDENCIAS + "01-pagina-inicial.png", fullPage: true });
});

test("E2E-02 Registrar un cliente lo muestra en la tabla y actualiza los totales", async ({ page }) => {
  await registrarCliente(page, ANA);
  await expect(page.getByTestId("mensaje")).toHaveText("Cliente Ana Gómez registrado correctamente");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await expect(page.getByTestId("fila-cliente").first()).toContainText("ana@espiga.co");
  await expect(page.getByTestId("total-clientes")).toHaveText("1");
  await expect(page.getByTestId("total-oportunidades")).toContainText("2.500.000");
  await page.screenshot({ path: EVIDENCIAS + "02-cliente-registrado.png", fullPage: true });
});

test("E2E-03 Un correo inválido muestra un error y no guarda el cliente", async ({ page }) => {
  await registrarCliente(page, { ...ANA, email: "correo-malo" });
  await expect(page.getByTestId("mensaje")).toHaveText("El correo electrónico no es válido");
  await expect(page.getByTestId("mensaje")).toHaveClass(/error/);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(0);
  await page.screenshot({ path: EVIDENCIAS + "03-correo-invalido.png", fullPage: true });
});

test("E2E-04 No permite registrar dos veces el mismo correo", async ({ page }) => {
  await registrarCliente(page, ANA);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await registrarCliente(page, { ...ANA, nombre: "Ana María" });
  await expect(page.getByTestId("mensaje")).toContainText("Ya existe un cliente");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await page.screenshot({ path: EVIDENCIAS + "04-correo-duplicado.png", fullPage: true });
});

test("E2E-05 La búsqueda filtra por empresa", async ({ page }) => {
  await registrarCliente(page, ANA);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await registrarCliente(page, CARLOS);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(2);
  await page.getByTestId("input-buscar").fill("ferre");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await expect(page.getByTestId("fila-cliente").first()).toContainText("Carlos Ruiz");
  await page.screenshot({ path: EVIDENCIAS + "05-busqueda.png", fullPage: true });
});

test("E2E-06 El administrador elimina un cliente y desaparece de la tabla", async ({ page }) => {
  await registrarCliente(page, ANA);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await page.getByTestId("btn-eliminar").click();
  await expect(page.getByTestId("mensaje")).toHaveText("Cliente eliminado");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(0);
  await expect(page.getByTestId("total-clientes")).toHaveText("0");
  await page.screenshot({ path: EVIDENCIAS + "06-cliente-eliminado.png", fullPage: true });
});
