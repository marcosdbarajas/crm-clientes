package com.pymes.crm.web;

import com.pymes.crm.modelo.Cliente;
import com.pymes.crm.servicio.ClienteService;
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
import java.util.Map;

/**
 * Servidor HTTP del CRM (usa el servidor incluido en el JDK, sin frameworks).
 *
 * <pre>
 * GET    /api/salud            estado del servicio
 * GET    /api/resumen          cantidad de clientes y total de oportunidades
 * GET    /api/clientes?q=texto lista o búsqueda de clientes
 * POST   /api/clientes         registra un cliente (formulario)
 * DELETE /api/clientes/{id}    elimina un cliente
 * GET    /                     interfaz web
 * </pre>
 */
public class CrmServidor {

    private final ClienteService servicio;
    private HttpServer servidor;

    public CrmServidor(ClienteService servicio) {
        this.servicio = servicio;
    }

    /** Inicia el servidor; con puerto 0 el sistema elige uno libre. Devuelve el puerto real. */
    public int iniciar(int puerto) throws IOException {
        servidor = HttpServer.create(new InetSocketAddress("0.0.0.0", puerto), 0);
        servidor.createContext("/api/salud", ex -> responder(ex, 200, "{\"estado\":\"ok\"}"));
        servidor.createContext("/api/resumen", this::resumen);
        servidor.createContext("/api/clientes", this::clientes);
        servidor.createContext("/", this::archivoEstatico);
        servidor.start();
        return servidor.getAddress().getPort();
    }

    public void detener() {
        if (servidor != null) {
            servidor.stop(0);
        }
    }

    private void clientes(HttpExchange ex) throws IOException {
        try {
            String ruta = ex.getRequestURI().getPath();
            switch (ex.getRequestMethod()) {
                case "GET" -> {
                    String q = parametros(ex.getRequestURI().getRawQuery()).get("q");
                    responder(ex, 200, Json.clientes(servicio.buscar(q)));
                }
                case "POST" -> {
                    Map<String, String> f = parametros(leerCuerpo(ex));
                    Cliente nuevo = servicio.registrar(new Cliente(0, f.get("nombre"), f.get("email"),
                            f.get("telefono"), f.get("empresa"), decimal(f.get("valorOportunidad"))));
                    responder(ex, 201, Json.cliente(nuevo));
                }
                case "DELETE" -> {
                    servicio.eliminar(Long.parseLong(ruta.substring(ruta.lastIndexOf('/') + 1)));
                    responder(ex, 204, null);
                }
                default -> responder(ex, 405, Json.error("Método no permitido"));
            }
        } catch (NumberFormatException e) {
            responder(ex, 400, Json.error("Dato numérico inválido"));
        } catch (ValidacionException e) {
            int codigo = e.getMessage().startsWith("No existe") ? 404 : 400;
            responder(ex, codigo, Json.error(e.getMessage()));
        }
    }

    private void resumen(HttpExchange ex) throws IOException {
        responder(ex, 200, "{\"clientes\":" + servicio.listar().size()
                + ",\"totalOportunidades\":" + servicio.totalOportunidades().toPlainString() + "}");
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
        return "application/octet-stream";
    }
}
