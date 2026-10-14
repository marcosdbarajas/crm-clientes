// Pruebas E2E: un "robot" usa el CRM igual que lo haría una persona en el navegador.
const { test, expect } = require("@playwright/test");

const EVIDENCIAS = "../evidencias/e2e/";

async function limpiarClientes(request) {
  const clientes = await (await request.get("/api/clientes")).json();
  for (const c of clientes) {
    await request.delete("/api/clientes/" + c.id);
  }
}

async function registrar(page, datos) {
  await page.getByTestId("input-nombre").fill(datos.nombre);
  await page.getByTestId("input-email").fill(datos.email);
  await page.getByTestId("input-telefono").fill(datos.telefono);
  await page.getByTestId("input-empresa").fill(datos.empresa);
  await page.getByTestId("input-valor").fill(datos.valor);
  await page.getByTestId("btn-guardar").click();
}

const ANA = { nombre: "Ana Gómez", email: "ana@espiga.co", telefono: "3001234567", empresa: "Panadería La Espiga", valor: "2500000" };
const CARLOS = { nombre: "Carlos Ruiz", email: "carlos@ferre.co", telefono: "3159876543", empresa: "Ferretería El Tornillo", valor: "1200000" };

test.beforeEach(async ({ page, request }) => {
  await limpiarClientes(request);
  await page.goto("/");
  await expect(page.getByTestId("estado-servicio")).toHaveText("Servicio activo");
});

test("E2E-01 La página carga y el servicio está activo", async ({ page }) => {
  await expect(page).toHaveTitle("CRM PyMEs");
  await expect(page.getByTestId("sin-clientes")).toBeVisible();
  await expect(page.getByTestId("total-clientes")).toHaveText("0");
  await page.screenshot({ path: EVIDENCIAS + "01-pagina-inicial.png", fullPage: true });
});

test("E2E-02 Registrar un cliente lo muestra en la tabla y actualiza los totales", async ({ page }) => {
  await registrar(page, ANA);
  await expect(page.getByTestId("mensaje")).toHaveText("Cliente Ana Gómez registrado correctamente");
  const filas = page.getByTestId("fila-cliente");
  await expect(filas).toHaveCount(1);
  await expect(filas.first()).toContainText("ana@espiga.co");
  await expect(page.getByTestId("total-clientes")).toHaveText("1");
  await expect(page.getByTestId("total-oportunidades")).toContainText("2.500.000");
  await page.screenshot({ path: EVIDENCIAS + "02-cliente-registrado.png", fullPage: true });
});

test("E2E-03 Un correo inválido muestra un error y no guarda el cliente", async ({ page }) => {
  await registrar(page, { ...ANA, email: "correo-malo" });
  await expect(page.getByTestId("mensaje")).toHaveText("El correo electrónico no es válido");
  await expect(page.getByTestId("mensaje")).toHaveClass(/error/);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(0);
  await page.screenshot({ path: EVIDENCIAS + "03-correo-invalido.png", fullPage: true });
});

test("E2E-04 No permite registrar dos veces el mismo correo", async ({ page }) => {
  await registrar(page, ANA);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await registrar(page, { ...ANA, nombre: "Ana María" });
  await expect(page.getByTestId("mensaje")).toContainText("Ya existe un cliente");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await page.screenshot({ path: EVIDENCIAS + "04-correo-duplicado.png", fullPage: true });
});

test("E2E-05 La búsqueda filtra por empresa", async ({ page }) => {
  await registrar(page, ANA);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await registrar(page, CARLOS);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(2);
  await page.getByTestId("input-buscar").fill("ferre");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await expect(page.getByTestId("fila-cliente").first()).toContainText("Carlos Ruiz");
  await page.screenshot({ path: EVIDENCIAS + "05-busqueda.png", fullPage: true });
});

test("E2E-06 Eliminar un cliente lo quita de la tabla", async ({ page }) => {
  await registrar(page, ANA);
  await expect(page.getByTestId("fila-cliente")).toHaveCount(1);
  await page.getByTestId("btn-eliminar").click();
  await expect(page.getByTestId("mensaje")).toHaveText("Cliente eliminado");
  await expect(page.getByTestId("fila-cliente")).toHaveCount(0);
  await expect(page.getByTestId("total-clientes")).toHaveText("0");
  await page.screenshot({ path: EVIDENCIAS + "06-cliente-eliminado.png", fullPage: true });
});
