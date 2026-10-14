// Genera la colección de Postman del CRM (importable en Postman y ejecutable con Newman).
// Uso: node generar-coleccion.js
const fs = require("fs");
const path = require("path");

const ESQUEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";

// Construye una petición con sus pruebas (cada prueba es una línea de JavaScript de Postman)
function peticion(nombre, metodo, ruta, opciones) {
  const o = opciones || {};
  const encabezados = [];
  if (o.token) encabezados.push({ key: "Authorization", value: "Bearer {{" + o.token + "}}" });
  const req = { method: metodo, header: encabezados, url: "{{baseUrl}}" + ruta };
  if (o.formulario) {
    req.body = {
      mode: "urlencoded",
      urlencoded: Object.keys(o.formulario).map(function (k) { return { key: k, value: o.formulario[k] }; })
    };
  }
  return {
    name: nombre,
    request: req,
    event: [{ listen: "test", script: { type: "text/javascript", exec: o.pruebas || [] } }]
  };
}

function estado(codigo) {
  return "pm.test('Responde " + codigo + "', function () { pm.response.to.have.status(" + codigo + "); });";
}

function errorEs(mensaje) {
  return "pm.test('Mensaje: " + mensaje + "', function () { pm.expect(pm.response.json().error).to.eql('" + mensaje + "'); });";
}

const RAPIDO = "pm.test('Responde en menos de 1 segundo', function () { pm.expect(pm.response.responseTime).to.be.below(1000); });";
const SIN_TOKEN = "pm.test('No entrega token', function () { pm.expect(pm.response.text()).to.not.include('token'); });";
const CREDENCIALES = "Usuario o contraseña incorrectos";
const ANA = { nombre: "Ana Gómez", email: "ana@espiga.co", telefono: "3001234567", empresa: "Panadería La Espiga", valorOportunidad: "2500000" };

function guardarToken(variable, rol) {
  return [
    estado(200),
    "pm.test('Rol " + rol + "', function () { pm.expect(pm.response.json().rol).to.eql('" + rol + "'); });",
    "pm.collectionVariables.set('" + variable + "', pm.response.json().token);"
  ];
}

function stockTeclado(esperado) {
  return [
    estado(200),
    "pm.test('El teclado tiene " + esperado + " unidades en bodega', function () {",
    "  const teclado = pm.response.json().find(function (p) { return p.id === 1; });",
    "  pm.expect(teclado.stock).to.eql(" + esperado + ");",
    "});"
  ];
}

const coleccion = {
  info: {
    name: "CRM PyMEs - Pruebas de API",
    description: "Etapa 4 (Pruebas): seguridad, manejo de datos e inventario. Ejecutar en orden (Newman o Collection Runner).",
    schema: ESQUEMA
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:8086" },
    { key: "tokenAdmin", value: "" },
    { key: "tokenVendedor", value: "" },
    { key: "clienteId", value: "" }
  ],
  item: [
    { name: "0. Preparación", item: [
      peticion("Reiniciar datos de prueba", "POST", "/api/pruebas/reiniciar", { pruebas: [estado(204)] }),
      peticion("El servicio está activo", "GET", "/api/salud", { pruebas: [estado(200), RAPIDO,
        "pm.test('Estado ok', function () { pm.expect(pm.response.json().estado).to.eql('ok'); });"] })
    ] },
    { name: "1. Seguridad - Autenticación", item: [
      peticion("Login con contraseña incorrecta", "POST", "/api/login", {
        formulario: { usuario: "admin", contrasena: "admin123" }, pruebas: [estado(401), errorEs(CREDENCIALES), SIN_TOKEN] }),
      peticion("Login con usuario inexistente", "POST", "/api/login", {
        formulario: { usuario: "hacker", contrasena: "Admin2026*" }, pruebas: [estado(401), errorEs(CREDENCIALES), SIN_TOKEN] }),
      peticion("Acceso a clientes sin token", "GET", "/api/clientes", { pruebas: [estado(401), errorEs("Debe iniciar sesión")] }),
      peticion("Acceso con token inventado", "GET", "/api/clientes", {
        token: "tokenInventado", pruebas: [estado(401), errorEs("Sesión inválida")] }),
      peticion("Login correcto - administrador", "POST", "/api/login", {
        formulario: { usuario: "admin", contrasena: "Admin2026*" }, pruebas: guardarToken("tokenAdmin", "ADMIN").concat([RAPIDO]) }),
      peticion("Login correcto - vendedor", "POST", "/api/login", {
        formulario: { usuario: "vendedor", contrasena: "Vendedor2026*" }, pruebas: guardarToken("tokenVendedor", "VENDEDOR") })
    ] },
    { name: "2. Manejo de datos - Clientes", item: [
      peticion("Registrar cliente válido", "POST", "/api/clientes", { token: "tokenAdmin", formulario: ANA, pruebas: [estado(201),
        "pm.test('Correo normalizado', function () { pm.expect(pm.response.json().email).to.eql('ana@espiga.co'); });",
        "pm.collectionVariables.set('clienteId', pm.response.json().id);"] }),
      peticion("Registrar cliente con correo inválido", "POST", "/api/clientes", {
        token: "tokenAdmin", formulario: Object.assign({}, ANA, { email: "correo-malo" }),
        pruebas: [estado(400), errorEs("El correo electrónico no es válido")] }),
      peticion("Registrar el mismo correo dos veces", "POST", "/api/clientes", {
        token: "tokenAdmin", formulario: Object.assign({}, ANA, { email: "ANA@espiga.co" }), pruebas: [estado(400),
        "pm.test('Rechaza el duplicado', function () { pm.expect(pm.response.json().error).to.include('Ya existe un cliente'); });"] })
    ] },
    { name: "3. Seguridad - Autorización (roles)", item: [
      peticion("Vendedor intenta eliminar un cliente", "DELETE", "/api/clientes/{{clienteId}}", {
        token: "tokenVendedor", pruebas: [estado(403), errorEs("No tiene permisos para esta acción")] }),
      peticion("Administrador elimina el cliente", "DELETE", "/api/clientes/{{clienteId}}", {
        token: "tokenAdmin", pruebas: [estado(204)] })
    ] },
    { name: "4. Manejo de datos - Inventario", item: [
      peticion("Consultar inventario inicial", "GET", "/api/productos", { token: "tokenVendedor", pruebas: stockTeclado(6) }),
      peticion("Vender 8 cuando hay 6 en bodega", "POST", "/api/ventas", {
        token: "tokenVendedor", formulario: { productoId: "1", cantidad: "8" },
        pruebas: [estado(409), errorEs("Stock insuficiente para Teclado inalámbrico: solicitadas 8, disponibles 6")] }),
      peticion("El stock sigue en 6 (no quedó negativo)", "GET", "/api/productos", { token: "tokenVendedor", pruebas: stockTeclado(6) }),
      peticion("Vender una cantidad negativa", "POST", "/api/ventas", {
        token: "tokenVendedor", formulario: { productoId: "1", cantidad: "-3" },
        pruebas: [estado(400), errorEs("La cantidad debe ser mayor que cero")] }),
      peticion("Venta válida de 2 unidades", "POST", "/api/ventas", {
        token: "tokenVendedor", formulario: { productoId: "1", cantidad: "2" }, pruebas: [estado(201),
        "pm.test('Total = 2 x 85.000', function () { pm.expect(pm.response.json().total).to.eql(170000); });"] }),
      peticion("El stock bajó a 4", "GET", "/api/productos", { token: "tokenVendedor", pruebas: stockTeclado(4) })
    ] },
    { name: "5. Seguridad - Cierre de sesión", item: [
      peticion("Cerrar sesión del administrador", "POST", "/api/logout", { token: "tokenAdmin", pruebas: [estado(204)] }),
      peticion("El token cerrado ya no sirve", "GET", "/api/clientes", { token: "tokenAdmin", pruebas: [estado(401)] })
    ] }
  ]
};

const destino = path.join(__dirname, "crm-pymes.postman_collection.json");
fs.writeFileSync(destino, JSON.stringify(coleccion, null, 2) + "\n");
const total = coleccion.item.reduce(function (n, carpeta) { return n + carpeta.item.length; }, 0);
console.log("Colección generada: " + destino + " (" + total + " peticiones)");
