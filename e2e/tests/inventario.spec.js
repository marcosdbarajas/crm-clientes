// Pruebas E2E de manejo de datos: el inventario nunca queda en negativo.
const { test, expect } = require("@playwright/test");
const { EVIDENCIAS, VENDEDOR, reiniciarDatos, entrarComo } = require("./utilidades");

async function vender(page, producto, cantidad) {
  await page.getByTestId("select-producto").selectOption({ label: producto });
  await page.getByTestId("input-cantidad").fill(String(cantidad));
  await page.getByTestId("btn-vender").click();
}

test.beforeEach(async ({ page, request }) => {
  await reiniciarDatos(request);
  await entrarComo(page, VENDEDOR);
  await expect(page.getByTestId("stock-1")).toHaveText("6");
});

test("INV-01 Vender 8 teclados cuando solo hay 6 en bodega NO se realiza", async ({ page }) => {
  await vender(page, "Teclado inalámbrico (6 en bodega)", 8);
  await expect(page.getByTestId("mensaje-venta"))
    .toHaveText("Stock insuficiente para Teclado inalámbrico: solicitadas 8, disponibles 6");
  await expect(page.getByTestId("stock-1")).toHaveText("6");
  await expect(page.getByTestId("total-ventas")).toContainText("0");
  await page.getByTestId("form-venta").scrollIntoViewIfNeeded();
  await page.screenshot({ path: EVIDENCIAS + "10-venta-sin-stock.png", fullPage: true });
});

test("INV-02 Una venta válida descuenta el stock y suma el total vendido", async ({ page }) => {
  await vender(page, "Teclado inalámbrico (6 en bodega)", 2);
  await expect(page.getByTestId("mensaje-venta")).toContainText("Venta registrada: 2 x Teclado inalámbrico");
  await expect(page.getByTestId("stock-1")).toHaveText("4");
  await expect(page.getByTestId("total-ventas")).toContainText("170.000");
  await page.screenshot({ path: EVIDENCIAS + "11-venta-valida.png", fullPage: true });
});

test("INV-03 Una cantidad negativa es rechazada y el stock no cambia", async ({ page }) => {
  await vender(page, "Teclado inalámbrico (6 en bodega)", -3);
  await expect(page.getByTestId("mensaje-venta")).toHaveText("La cantidad debe ser mayor que cero");
  await expect(page.getByTestId("stock-1")).toHaveText("6");
});
