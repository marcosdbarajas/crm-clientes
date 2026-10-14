// Panel de monitoreo en tiempo real (solo administrador): consulta la API cada 2 segundos
// y muestra el estado de la app, las métricas y el registro de auditoría con los eventos de seguridad.
(function () {
  const INTERVALO_MS = 2000;
  const MAX_EVENTOS = 500;
  const pestanaMonitoreo = $("pestana-monitoreo");
  const vistas = { operacion: $("vista-operacion"), monitoreo: $("vista-monitoreo") };
  let ultimoId = 0;
  let eventos = [];
  let temporizador = null;
  let pausado = false;
  let filtro = "todos";

  function mostrarVista(nombre) {
    Object.keys(vistas).forEach(function (v) { vistas[v].hidden = v !== nombre; });
    document.querySelectorAll(".pestana").forEach(function (b) { b.classList.toggle("activa", b.dataset.vista === nombre); });
    if (nombre === "monitoreo") iniciar(); else detener();
  }

  function iniciar() {
    if (temporizador) return;
    actualizar();
    temporizador = setInterval(actualizar, INTERVALO_MS);
  }

  function detener() {
    clearInterval(temporizador);
    temporizador = null;
  }

  function duracion(segundos) {
    const h = Math.floor(segundos / 3600);
    const m = Math.floor((segundos % 3600) / 60);
    const s = segundos % 60;
    const dos = function (n) { return String(n).padStart(2, "0"); };
    return (h > 0 ? h + " h " : "") + dos(m) + " min " + dos(s) + " s";
  }

  function estado(texto, clase) {
    const e = $("monitor-en-linea");
    e.textContent = texto;
    e.className = "pulso " + (clase || "");
  }

  async function actualizar() {
    if (pausado) return;
    const respuestas = await Promise.all([api("/api/monitoreo/resumen"), api("/api/monitoreo/eventos?desde=" + ultimoId)])
      .catch(function () { return null; });
    if (!respuestas || !respuestas[0].ok) {
      estado("Sin conexión con el servidor", "caido");
      return;
    }
    estado("En línea");
    pintarResumen(respuestas[0].datos);
    agregarEventos(respuestas[1].datos);
    $("monitor-actualizado").textContent = new Date().toLocaleTimeString("es-CO");
  }

  function pintarResumen(r) {
    $("monitor-inicio").textContent = new Date(r.inicio).toLocaleString("es-CO");
    $("monitor-activo").textContent = duracion(r.segundosActivo);
    $("mon-peticiones").textContent = r.peticiones;
    $("mon-latencia").textContent = r.latenciaPromedioMs + " ms";
    $("mon-errores").textContent = r.errores4xx + " / " + r.errores5xx;
    $("mon-sesiones").textContent = r.sesionesActivas;
    $("mon-memoria").textContent = r.memoriaUsadaMb + " / " + r.memoriaMaximaMb + " MB";
    $("mon-alertas").textContent = r.alertas;
    $("mon-criticos").textContent = r.criticos;
    $("mon-logins-fallidos").textContent = r.loginsFallidos;
    $("mon-fuerza-bruta").textContent = r.fuerzaBruta;
    $("mon-bloqueadas").textContent = r.cuentasBloqueadas;
    $("mon-denegados").textContent = r.accesosDenegados;
    $("mon-rutas").textContent = r.recorridoRutas;
    $("mon-archivo").textContent = "Registro persistente: " + r.archivoRegistro + " · " + r.eventosEnRegistro
      + " eventos (se conserva entre reinicios). Métricas desde el último encendido.";
    pintarGrafica(r.peticionesPorMinuto);
  }

  // Barras SVG de las peticiones por minuto (la última barra es el minuto actual)
  function pintarGrafica(serie) {
    const svg = $("mon-grafica");
    const NS = "http://www.w3.org/2000/svg";
    const maximo = Math.max(1, Math.max.apply(null, serie));
    const ancho = 450 / serie.length;
    svg.replaceChildren();
    serie.forEach(function (valor, i) {
      const alto = (valor / maximo) * 96;
      const barra = document.createElementNS(NS, "rect");
      barra.setAttribute("x", i * ancho + 3);
      barra.setAttribute("y", 104 - alto);
      barra.setAttribute("width", ancho - 6);
      barra.setAttribute("height", Math.max(alto, 1));
      barra.setAttribute("rx", 3);
      barra.setAttribute("fill", i === serie.length - 1 ? "#22d3ee" : "#6366f1");
      svg.append(barra);
      const etiqueta = document.createElementNS(NS, "text");
      etiqueta.setAttribute("x", i * ancho + ancho / 2);
      etiqueta.setAttribute("y", 118);
      etiqueta.setAttribute("text-anchor", "middle");
      etiqueta.setAttribute("font-size", "9");
      etiqueta.setAttribute("fill", "#94a3b8");
      etiqueta.textContent = valor;
      svg.append(etiqueta);
    });
  }

  function esDeSeguridad(e) {
    return e.nivel !== "INFO" || e.tipo.indexOf("LOGIN") === 0 || e.tipo.indexOf("SESION") === 0;
  }

  function agregarEventos(nuevos) {
    nuevos.forEach(function (e) { ultimoId = Math.max(ultimoId, e.id); });
    eventos = eventos.concat(nuevos).slice(-MAX_EVENTOS);
    pintarEventos(nuevos.map(function (e) { return e.id; }));
  }

  function celda(texto, clase) {
    const td = document.createElement("td");
    td.textContent = texto;
    if (clase) td.className = clase;
    return td;
  }

  // Se usa textContent (no innerHTML): un atacante no puede inyectar código a través del registro
  function pintarEventos(idsNuevos) {
    const tabla = $("tabla-eventos");
    tabla.replaceChildren();
    eventos.slice().reverse().filter(function (e) {
      if (filtro === "seguridad") return esDeSeguridad(e);
      if (filtro === "criticos") return e.nivel === "CRITICO";
      return true;
    }).forEach(function (e) {
      const fila = document.createElement("tr");
      fila.dataset.testid = "fila-evento";
      fila.dataset.tipo = e.tipo;
      fila.className = "fila-" + e.nivel;
      if (idsNuevos.indexOf(e.id) >= 0) fila.classList.add("nuevo");
      const nivel = document.createElement("td");
      const insignia = document.createElement("span");
      insignia.className = "nivel " + e.nivel;
      insignia.textContent = e.nivel;
      nivel.append(insignia);
      fila.append(celda(new Date(e.fecha).toLocaleTimeString("es-CO")), nivel, celda(e.tipo), celda(e.usuario),
        celda(e.ip), celda(e.metodo === "-" ? "-" : e.metodo + " " + e.ruta), celda(e.codigo || "-", "num"),
        celda(e.codigo ? e.ms : "-", "num"), celda(e.detalle));
      tabla.append(fila);
    });
  }

  document.querySelectorAll(".pestana").forEach(function (b) {
    b.addEventListener("click", function () { mostrarVista(b.dataset.vista); });
  });
  document.querySelectorAll(".filtro").forEach(function (b) {
    b.addEventListener("click", function () {
      filtro = b.dataset.filtro;
      document.querySelectorAll(".filtro").forEach(function (o) { o.classList.toggle("activo", o === b); });
      pintarEventos([]);
    });
  });
  $("btn-pausar").addEventListener("click", function () {
    pausado = !pausado;
    this.textContent = pausado ? "Reanudar" : "Pausar";
    estado(pausado ? "En pausa" : "En línea", pausado ? "pausado" : "");
    if (!pausado) actualizar();
  });

  document.addEventListener("sesion-iniciada", function (e) {
    pestanaMonitoreo.hidden = e.detail.rol !== "ADMIN";
    mostrarVista("operacion");
  });
  document.addEventListener("sesion-cerrada", function () {
    detener();
    pestanaMonitoreo.hidden = true;
    ultimoId = 0;
    eventos = [];
    mostrarVista("operacion");
  });
})();
