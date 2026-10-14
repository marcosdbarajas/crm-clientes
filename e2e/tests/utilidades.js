// Funciones compartidas por las pruebas E2E.
const { expect } = require("@playwright/test");

const EVIDENCIAS = "../evidencias/e2e/";
const ADMIN = { usuario: "admin", contrasena: "Admin2026*" };
const VENDEDOR = { usuario: "vendedor", contrasena: "Vendedor2026*" };

// Deja el CRM con los datos iniciales (solo existe en modo pruebas)
async function reiniciarDatos(request) {
  const r = await request.post("/api/pruebas/reiniciar");
  expect(r.status()).toBe(204);
}

async function iniciarSesion(page, credenciales) {
  await page.getByTestId("input-usuario").fill(credenciales.usuario);
  await page.getByTestId("input-contrasena").fill(credenciales.contrasena);
  await page.getByTestId("btn-entrar").click();
}

async function entrarComo(page, credenciales) {
  await page.goto("/");
  await iniciarSesion(page, credenciales);
  await expect(page.getByTestId("pantalla-app")).toBeVisible();
}

async function registrarCliente(page, datos) {
  await page.getByTestId("input-nombre").fill(datos.nombre);
  await page.getByTestId("input-email").fill(datos.email);
  await page.getByTestId("input-telefono").fill(datos.telefono);
  await page.getByTestId("input-empresa").fill(datos.empresa);
  await page.getByTestId("input-valor").fill(datos.valor);
  await page.getByTestId("btn-guardar").click();
}

module.exports = { EVIDENCIAS, ADMIN, VENDEDOR, reiniciarDatos, iniciarSesion, entrarComo, registrarCliente };
