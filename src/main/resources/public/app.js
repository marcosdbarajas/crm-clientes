// Interfaz del CRM: consume la API REST del servidor Java.
const moneda = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

const form = document.getElementById("form-cliente");
const mensaje = document.querySelector("[data-testid=mensaje]");
const tabla = document.getElementById("tabla-clientes");
const sinClientes = document.querySelector("[data-testid=sin-clientes]");
const buscar = document.getElementById("buscar");

function mostrarMensaje(texto, tipo) {
  mensaje.textContent = texto;
  mensaje.className = "mensaje " + tipo;
}

function celda(texto, clase) {
  const td = document.createElement("td");
  td.textContent = texto;
  if (clase) td.className = clase;
  return td;
}

// Se usa textContent (no innerHTML) para evitar inyección de código (XSS).
function pintarClientes(clientes) {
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
  sinClientes.hidden = clientes.length > 0;
}

async function cargar() {
  const q = encodeURIComponent(buscar.value);
  const respuestas = await Promise.all([
    fetch("/api/clientes?q=" + q).then(function (r) { return r.json(); }),
    fetch("/api/resumen").then(function (r) { return r.json(); })
  ]);
  pintarClientes(respuestas[0]);
  document.querySelector("[data-testid=total-clientes]").textContent = respuestas[1].clientes;
  document.querySelector("[data-testid=total-oportunidades]").textContent = moneda.format(respuestas[1].totalOportunidades);
}

async function eliminar(id) {
  await fetch("/api/clientes/" + id, { method: "DELETE" });
  mostrarMensaje("Cliente eliminado", "ok");
  cargar();
}

form.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const respuesta = await fetch("/api/clientes", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(new FormData(form))
  });
  const datos = await respuesta.json();
  if (respuesta.ok) {
    mostrarMensaje("Cliente " + datos.nombre + " registrado correctamente", "ok");
    form.reset();
    cargar();
  } else {
    mostrarMensaje(datos.error, "error");
  }
});

buscar.addEventListener("input", cargar);

fetch("/api/salud").then(function (r) { return r.json(); }).then(function (s) {
  const estado = document.querySelector("[data-testid=estado-servicio]");
  estado.textContent = s.estado === "ok" ? "Servicio activo" : "Servicio con fallas";
  estado.classList.toggle("ok", s.estado === "ok");
});

cargar();
