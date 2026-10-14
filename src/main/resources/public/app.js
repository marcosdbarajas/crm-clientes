// Interfaz del CRM: consume la API REST del servidor Java.
// El token de sesión se guarda en sessionStorage (se borra al cerrar la pestaña).
const moneda = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const $ = function (id) { return document.querySelector("[data-testid=" + id + "]"); };

const pantallaLogin = $("pantalla-login");
const pantallaApp = $("pantalla-app");
const formLogin = $("form-login");
const formCliente = $("form-cliente");
const formVenta = $("form-venta");
const buscar = $("input-buscar");
let token = sessionStorage.getItem("token");

function mostrarMensaje(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = "mensaje " + tipo;
}

// Llama a la API con el token; si la sesión no es válida vuelve al login
async function api(ruta, opciones) {
  const config = Object.assign({ headers: {} }, opciones || {});
  if (token) config.headers.Authorization = "Bearer " + token;
  if (config.body) config.headers["Content-Type"] = "application/x-www-form-urlencoded";
  const respuesta = await fetch(ruta, config);
  if (respuesta.status === 401 && ruta !== "/api/login") {
    cerrarSesionLocal();
    mostrarMensaje($("mensaje-login"), "Su sesión terminó. Inicie sesión de nuevo.", "error");
  }
  const datos = respuesta.status === 204 ? null : await respuesta.json();
  return { ok: respuesta.ok, estado: respuesta.status, datos: datos };
}

function cerrarSesionLocal() {
  token = null;
  sessionStorage.removeItem("token");
  pantallaApp.hidden = true;
  pantallaLogin.hidden = false;
  $("usuario-actual").hidden = true;
  $("btn-salir").hidden = true;
  document.dispatchEvent(new CustomEvent("sesion-cerrada"));
}

function mostrarApp(sesion) {
  pantallaLogin.hidden = true;
  pantallaApp.hidden = false;
  const etiqueta = $("usuario-actual");
  etiqueta.replaceChildren(document.createTextNode("Usuario: "), negrita(sesion.usuario),
    document.createTextNode(" (" + (sesion.rol === "ADMIN" ? "Administrador" : "Vendedor") + ")"));
  etiqueta.hidden = false;
  $("btn-salir").hidden = false;
  cargar();
  // Avisa al panel de monitoreo (monitoreo.js) quién inició sesión
  document.dispatchEvent(new CustomEvent("sesion-iniciada", { detail: sesion }));
}

function negrita(texto) {
  const b = document.createElement("b");
  b.textContent = texto;
  return b;
}

function celda(texto, clase) {
  const td = document.createElement("td");
  td.textContent = texto;
  if (clase) td.className = clase;
  return td;
}

// Se usa textContent (no innerHTML) para evitar inyección de código (XSS).
function pintarClientes(clientes) {
  const tabla = $("tabla-clientes");
  tabla.replaceChildren();
  clientes.forEach(function (c) {
    const fila = document.createElement("tr");
    fila.dataset.testid = "fila-cliente";
    fila.append(celda(c.nombre), celda(c.email), celda(c.telefono), celda(c.empresa),
      celda(moneda.format(c.valorOportunidad), "num"));
    const acciones = document.createElement("td");
    const boton = document.createElement("button");
    boton.className = "eliminar";
    boton.textContent = "Eliminar";
    boton.dataset.testid = "btn-eliminar";
    boton.addEventListener("click", function () { eliminar(c.id); });
    acciones.append(boton);
    fila.append(acciones);
    tabla.append(fila);
  });
  $("sin-clientes").hidden = clientes.length > 0;
}

function pintarProductos(productos) {
  const tabla = $("tabla-productos");
  const selector = $("select-producto");
  const elegido = selector.value;
  tabla.replaceChildren();
  selector.replaceChildren();
  productos.forEach(function (p) {
    const fila = document.createElement("tr");
    fila.dataset.testid = "fila-producto";
    fila.append(celda(p.nombre), celda(moneda.format(p.precio), "num"),
      celda(String(p.stock), p.stock <= 2 ? "num stock-bajo" : "num"));
    fila.lastChild.dataset.testid = "stock-" + p.id;
    tabla.append(fila);
    const opcion = document.createElement("option");
    opcion.value = p.id;
    opcion.textContent = p.nombre + " (" + p.stock + " en bodega)";
    selector.append(opcion);
  });
  if (elegido) selector.value = elegido;
}

async function cargar() {
  const respuestas = await Promise.all([
    api("/api/clientes?q=" + encodeURIComponent(buscar.value)),
    api("/api/resumen"),
    api("/api/productos")
  ]);
  if (!respuestas.every(function (r) { return r.ok; })) return;
  pintarClientes(respuestas[0].datos);
  $("total-clientes").textContent = respuestas[1].datos.clientes;
  $("total-oportunidades").textContent = moneda.format(respuestas[1].datos.totalOportunidades);
  $("total-ventas").textContent = moneda.format(respuestas[1].datos.totalVentas);
  pintarProductos(respuestas[2].datos);
}

async function eliminar(id) {
  const r = await api("/api/clientes/" + id, { method: "DELETE" });
  if (r.ok) {
    mostrarMensaje($("mensaje"), "Cliente eliminado", "ok");
    cargar();
  } else {
    mostrarMensaje($("mensaje"), r.datos.error, "error");
  }
}

formLogin.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const r = await api("/api/login", { method: "POST", body: new URLSearchParams(new FormData(formLogin)) });
  if (r.ok) {
    token = r.datos.token;
    sessionStorage.setItem("token", token);
    formLogin.reset();
    mostrarMensaje($("mensaje-login"), "", "");
    mostrarApp(r.datos);
  } else {
    mostrarMensaje($("mensaje-login"), r.datos.error, "error");
    $("input-contrasena").value = "";
  }
});

$("btn-salir").addEventListener("click", async function () {
  await api("/api/logout", { method: "POST" });
  cerrarSesionLocal();
  mostrarMensaje($("mensaje-login"), "Sesión cerrada correctamente", "ok");
});

formCliente.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const r = await api("/api/clientes", { method: "POST", body: new URLSearchParams(new FormData(formCliente)) });
  if (r.ok) {
    mostrarMensaje($("mensaje"), "Cliente " + r.datos.nombre + " registrado correctamente", "ok");
    formCliente.reset();
    cargar();
  } else {
    mostrarMensaje($("mensaje"), r.datos.error, "error");
  }
});

formVenta.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const r = await api("/api/ventas", { method: "POST", body: new URLSearchParams(new FormData(formVenta)) });
  if (r.ok) {
    mostrarMensaje($("mensaje-venta"), "Venta registrada: " + r.datos.cantidad + " x " + r.datos.producto
      + " = " + moneda.format(r.datos.total), "ok");
    $("input-cantidad").value = "";
    cargar();
  } else {
    mostrarMensaje($("mensaje-venta"), r.datos.error, "error");
  }
});

buscar.addEventListener("input", cargar);

fetch("/api/salud").then(function (r) { return r.json(); }).then(function (s) {
  const estado = $("estado-servicio");
  estado.textContent = s.estado === "ok" ? "Servicio activo" : "Servicio con fallas";
  estado.classList.toggle("ok", s.estado === "ok");
});

// Si ya había una sesión abierta en esta pestaña, se valida con el servidor
if (token) {
  api("/api/sesion").then(function (r) { if (r.ok) mostrarApp(r.datos); });
}
