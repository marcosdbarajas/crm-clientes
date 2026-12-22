package com.pymes.crm.web;

import com.pymes.crm.Aplicacion;
import com.pymes.crm.modelo.Cliente;
import com.pymes.crm.monitoreo.FormatoPrometheus;
import com.pymes.crm.monitoreo.Monitor;
import com.pymes.crm.seguridad.AutenticacionException;
import com.pymes.crm.seguridad.AutorizacionException;
import com.pymes.crm.seguridad.Rol;
import com.pymes.crm.seguridad.Sesion;
import com.pymes.crm.servicio.StockInsuficienteException;
import com.pymes.crm.servicio.ValidacionException;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Servidor HTTP del CRM (servidor incluido en el JDK, sin frameworks).
 *
 * <pre>
 * Públicas:   GET /api/salud · POST /api/login · GET / (interfaz web)
 * Con token:  POST /api/logout · GET /api/sesion · GET /api/resumen
 *             GET|POST /api/clientes · DELETE /api/clientes/{id} (solo ADMIN)
 *             GET /api/productos · GET|POST /api/ventas
 * Solo ADMIN: GET /api/monitoreo/resumen · GET /api/monitoreo/eventos?desde=id
 *             POST /api/productos/reabastecer (lo usa el Agente Asesor)
 * Prometheus: GET /metrics
 * Pruebas:    POST /api/pruebas/reiniciar (solo si se inicia en modo pruebas)
 * </pre>
 */
public class CrmServidor {

    @FunctionalInterface
    private interface Manejador {
        void atender(HttpExchange ex) throws IOException;
    }

    private final Aplicacion app;
    private final boolean modoPruebas;
    private HttpServer servidor;
    private ExecutorService hilos;

    public CrmServidor(Aplicacion app, boolean modoPruebas) {
        this.app = app;
        this.modoPruebas = modoPruebas;
    }

    /** Inicia el servidor; con puerto 0 el sistema elige uno libre. Devuelve el puerto real. */
    public int iniciar(int puerto) throws IOException {
        servidor = HttpServer.create(new InetSocketAddress("0.0.0.0", puerto), 0);
        hilos = Executors.newFixedThreadPool(8); // varias peticiones a la vez (el panel consulta cada 2 s)
        servidor.setExecutor(hilos);
        ruta("/api/salud", ex -> responder(ex, 200, Json.salud()));
        ruta("/api/login", this::login);
        ruta("/api/logout", ex -> {
            app.auth().cerrarSesion(token(ex));
            responder(ex, 204, null);
        });
        ruta("/api/sesion", ex -> responder(ex, 200, Json.sesion(sesion(ex), false)));
        ruta("/api/resumen", this::resumen);
        ruta("/api/clientes", this::clientes);
        ruta("/api/productos", ex -> {
            sesion(ex);
            responder(ex, 200, Json.lista(app.inventario().listarProductos(), Json::producto));
        });
        ruta("/api/productos/reabastecer", this::reabastecer);
        ruta("/api/ventas", this::ventas);
        ruta("/api/pruebas/reiniciar", this::reiniciar);
        ruta("/api/monitoreo/resumen", this::monitoreoResumen);
        ruta("/api/monitoreo/eventos", this::monitoreoEventos);
        ruta("/metrics", this::metricasPrometheus);
        ruta("/", this::archivoEstatico);
        servidor.start();
        return servidor.getAddress().getPort();
    }

    public void detener() {
        if (servidor != null) {
            servidor.stop(0);
            hilos.shutdownNow();
        }
    }

    /** Registra una ruta, traduce cada error del negocio a su código HTTP y reporta la petición al monitoreo. */
    private void ruta(String ruta, Manejador manejador) {
        servidor.createContext(ruta, ex -> {
            long inicio = System.nanoTime();
            try {
                atender(ex, manejador);
            } finally {
                String camino = ex.getRequestURI().getRawPath();
                if (Monitor.debeRegistrar(camino)) {
                    app.monitor().peticion(new Monitor.Peticion(
                            ex.getRemoteAddress().getAddress().getHostAddress(), ex.getRequestMethod(), camino,
                            ex.getResponseCode(), (System.nanoTime() - inicio) / 1_000_000,
                            (String) ex.getAttribute("crm.usuario"), (String) ex.getAttribute("crm.error")));
                }
            }
        });
    }

    private void atender(HttpExchange ex, Manejador manejador) throws IOException {
        try {
            manejador.atender(ex);
        } catch (AutenticacionException e) {
            ex.setAttribute("crm.error", e.getMessage());
            ex.getResponseHeaders().set("WWW-Authenticate", "Bearer");
            responder(ex, 401, Json.error(e.getMessage()));
        } catch (AutorizacionException e) {
            ex.setAttribute("crm.error", e.getMessage());
            responder(ex, 403, Json.error(e.getMessage()));
        } catch (StockInsuficienteException e) {
            ex.setAttribute("crm.error", e.getMessage());
            responder(ex, 409, Json.error(e.getMessage()));
        } catch (ValidacionException e) {
            ex.setAttribute("crm.error", e.getMessage());
            responder(ex, e.getMessage().startsWith("No existe") ? 404 : 400, Json.error(e.getMessage()));
        } catch (NumberFormatException e) {
            ex.setAttribute("crm.error", "Dato numérico inválido");
            responder(ex, 400, Json.error("Dato numérico inválido"));
        } catch (RuntimeException e) {
            ex.setAttribute("crm.error", e.getClass().getSimpleName() + ": " + e.getMessage());
            responder(ex, 500, Json.error("Error interno del servidor"));
        }
    }

    private void login(HttpExchange ex) throws IOException {
        exigirMetodo(ex, "POST");
        Map<String, String> f = parametros(leerCuerpo(ex));
        if (f.get("usuario") != null) {
            ex.setAttribute("crm.usuario", f.get("usuario").trim().toLowerCase(java.util.Locale.ROOT));
        }
        Sesion s = app.auth().iniciarSesion(f.get("usuario"), f.get("contrasena"));
        responder(ex, 200, Json.sesion(s, true));
    }

    private void resumen(HttpExchange ex) throws IOException {
        sesion(ex);
        var ventas = app.inventario().listarVentas();
        BigDecimal totalVentas = ventas.stream().map(v -> v.total()).reduce(BigDecimal.ZERO, BigDecimal::add);
        responder(ex, 200, Json.resumen(app.clientes().listar().size(), app.clientes().totalOportunidades(),
                ventas.size(), totalVentas));
    }

    private void clientes(HttpExchange ex) throws IOException {
        Sesion s = sesion(ex);
        String ruta = ex.getRequestURI().getPath();
        switch (ex.getRequestMethod()) {
            case "GET" -> responder(ex, 200, Json.lista(
                    app.clientes().buscar(parametros(ex.getRequestURI().getRawQuery()).get("q")), Json::cliente));
            case "POST" -> {
                Map<String, String> f = parametros(leerCuerpo(ex));
                Cliente nuevo = app.clientes().registrar(new Cliente(0, f.get("nombre"), f.get("email"),
                        f.get("telefono"), f.get("empresa"), decimal(f.get("valorOportunidad"))));
                responder(ex, 201, Json.cliente(nuevo));
            }
            case "DELETE" -> {
                app.auth().exigirRol(s, Rol.ADMIN);
                app.clientes().eliminar(Long.parseLong(ruta.substring(ruta.lastIndexOf('/') + 1)));
                responder(ex, 204, null);
            }
            default -> responder(ex, 405, Json.error("Método no permitido"));
        }
    }

    private void ventas(HttpExchange ex) throws IOException {
        Sesion s = sesion(ex);
        if ("POST".equals(ex.getRequestMethod())) {
            Map<String, String> f = parametros(leerCuerpo(ex));
            responder(ex, 201, Json.venta(app.inventario().vender(
                    Long.parseLong(valor(f, "productoId")), Integer.parseInt(valor(f, "cantidad")), s.usuario())));
        } else {
            responder(ex, 200, Json.lista(app.inventario().listarVentas(), Json::venta));
        }
    }

    /** POST /api/productos/reabastecer (solo ADMIN): ingresa unidades a la bodega. Lo usa el Agente Asesor. */
    private void reabastecer(HttpExchange ex) throws IOException {
        Sesion s = sesion(ex);
        exigirMetodo(ex, "POST");
        app.auth().exigirRol(s, Rol.ADMIN);
        Map<String, String> f = parametros(leerCuerpo(ex));
        responder(ex, 200, Json.producto(app.inventario().reabastecer(
                Long.parseLong(valor(f, "productoId")), Integer.parseInt(valor(f, "cantidad")))));
    }

    private void monitoreoResumen(HttpExchange ex) throws IOException {
        app.auth().exigirRol(sesion(ex), Rol.ADMIN);
        Monitor m = app.monitor();
        responder(ex, 200, Json.resumenMonitoreo(m.metricas(), java.time.Instant.now(), app.auth().sesionesActivas(),
                m.registro().todos().size(), String.valueOf(m.registro().archivo())));
    }

    private void monitoreoEventos(HttpExchange ex) throws IOException {
        app.auth().exigirRol(sesion(ex), Rol.ADMIN);
        String desde = parametros(ex.getRequestURI().getRawQuery()).get("desde");
        long id = desde == null || desde.isBlank() ? 0 : Long.parseLong(desde);
        responder(ex, 200, Json.lista(app.monitor().registro().desde(id, 300), Json::evento));
    }

    /** Métricas en formato Prometheus: las lee el servidor de Prometheus cada 5 segundos. */
    private void metricasPrometheus(HttpExchange ex) throws IOException {
        Map<String, Double> negocio = new LinkedHashMap<>();
        negocio.put("crm_clientes_registrados", (double) app.clientes().listar().size());
        negocio.put("crm_productos_stock_unidades", (double) app.inventario().listarProductos().stream()
                .mapToInt(pr -> pr.stock()).sum());
        negocio.put("crm_ventas_realizadas", (double) app.inventario().listarVentas().size());
        negocio.put("crm_ventas_valor_pesos", app.inventario().listarVentas().stream()
                .mapToDouble(v -> v.total().doubleValue()).sum());
        negocio.put("crm_sesiones_activas", (double) app.auth().sesionesActivas());
        // Stock de cada producto: lo vigila el Agente Vigía y se grafica en Grafana
        Map<String, Double> stockPorProducto = new LinkedHashMap<>();
        app.inventario().listarProductos().forEach(pr -> stockPorProducto.put(pr.nombre(), (double) pr.stock()));
        byte[] cuerpo = FormatoPrometheus.generar(app.monitor().metricas(), negocio, stockPorProducto,
                        java.time.Instant.now())
                .getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
        ex.sendResponseHeaders(200, cuerpo.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(cuerpo);
        }
    }

    private void reiniciar(HttpExchange ex) throws IOException {
        if (!modoPruebas) {
            responder(ex, 404, Json.error("No encontrado"));
            return;
        }
        app.reiniciar();
        responder(ex, 204, null);
    }

    private void archivoEstatico(HttpExchange ex) throws IOException {
        String ruta = ex.getRequestURI().getPath();
        if (ruta.equals("/")) {
            ruta = "/index.html";
        }
        if (ruta.contains("..")) {
            responder(ex, 400, Json.error("Ruta inválida"));
            return;
        }
        try (InputStream in = getClass().getResourceAsStream("/public" + ruta)) {
            if (in == null) {
                responder(ex, 404, Json.error("No encontrado"));
                return;
            }
            byte[] contenido = in.readAllBytes();
            ex.getResponseHeaders().set("Content-Type", tipoContenido(ruta));
            ex.sendResponseHeaders(200, contenido.length);
            try (OutputStream out = ex.getResponseBody()) {
                out.write(contenido);
            }
        }
    }

    /** Lee el token del encabezado "Authorization: Bearer ..." y valida la sesión (401 si falla). */
    private Sesion sesion(HttpExchange ex) {
        Sesion s = app.auth().validar(token(ex));
        ex.setAttribute("crm.usuario", s.usuario());
        return s;
    }

    private static String token(HttpExchange ex) {
        String encabezado = ex.getRequestHeaders().getFirst("Authorization");
        return encabezado != null && encabezado.startsWith("Bearer ") ? encabezado.substring(7).trim() : null;
    }

    private static void exigirMetodo(HttpExchange ex, String metodo) {
        if (!metodo.equals(ex.getRequestMethod())) {
            throw new ValidacionException("Use el método " + metodo);
        }
    }

    private static String valor(Map<String, String> f, String campo) {
        String v = f.get(campo);
        if (v == null || v.isBlank()) {
            throw new ValidacionException("El campo " + campo + " es obligatorio");
        }
        return v.trim();
    }

    private static void responder(HttpExchange ex, int codigo, String json) throws IOException {
        if (json == null) {
            ex.sendResponseHeaders(codigo, -1);
            ex.close();
            return;
        }
        byte[] cuerpo = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(codigo, cuerpo.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(cuerpo);
        }
    }

    private static String leerCuerpo(HttpExchange ex) throws IOException {
        try (InputStream in = ex.getRequestBody()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    static Map<String, String> parametros(String texto) {
        Map<String, String> mapa = new HashMap<>();
        if (texto == null || texto.isBlank()) {
            return mapa;
        }
        for (String par : texto.split("&")) {
            String[] kv = par.split("=", 2);
            mapa.put(URLDecoder.decode(kv[0], StandardCharsets.UTF_8),
                    kv.length > 1 ? URLDecoder.decode(kv[1], StandardCharsets.UTF_8) : "");
        }
        return mapa;
    }

    private static BigDecimal decimal(String valor) {
        return valor == null || valor.isBlank() ? null : new BigDecimal(valor.trim());
    }

    private static String tipoContenido(String ruta) {
        if (ruta.endsWith(".html")) return "text/html; charset=utf-8";
        if (ruta.endsWith(".css")) return "text/css; charset=utf-8";
        if (ruta.endsWith(".js")) return "text/javascript; charset=utf-8";
        if (ruta.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
}
