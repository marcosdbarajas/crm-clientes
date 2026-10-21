import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * MICROSERVICIO 2 · Inventario y ventas (puerto 8092).
 * ENDPOINTS:
 *   GET  /salud          -> {"servicio":"inventario","estado":"ok"}
 *   GET  /api/productos  -> lista de productos con su stock
 *   POST /api/ventas     -> 201 venta registrada · 400 datos inválidos · 404 no existe · 409 sin stock
 * Ejemplo:
 *   curl -d "productoId=1&cantidad=8" localhost:8092/api/ventas     (hay 6: responde 409)
 */
public class ServicioInventario {

    private static final ValidadorVenta VALIDADOR = new ValidadorVenta();
    private static final Map<Integer, ValidadorVenta.Producto> PRODUCTOS = new LinkedHashMap<>();
    private static int ventas = 0;

    public static void main(String[] args) throws IOException {
        PRODUCTOS.put(1, new ValidadorVenta.Producto(1, "Teclado inalámbrico", 85000, 6));
        PRODUCTOS.put(2, new ValidadorVenta.Producto(2, "Mouse óptico", 35000, 15));
        PRODUCTOS.put(3, new ValidadorVenta.Producto(3, "Monitor 24 pulgadas", 650000, 3));

        int puerto = Integer.parseInt(System.getenv().getOrDefault("PUERTO", "8092"));
        HttpServer servidor = HttpServer.create(new InetSocketAddress(puerto), 0);

        servidor.createContext("/salud", ex -> responder(ex, 200, "{\"servicio\":\"inventario\",\"estado\":\"ok\"}"));

        servidor.createContext("/api/productos", ex -> {
            String lista;
            synchronized (PRODUCTOS) {
                lista = PRODUCTOS.values().stream().map(ValidadorVenta.Producto::json).collect(Collectors.joining(","));
            }
            responder(ex, 200, "[" + lista + "]");
        });

        servidor.createContext("/api/ventas", ex -> {
            if (!"POST".equals(ex.getRequestMethod())) {
                responder(ex, 405, "{\"error\":\"Use POST\"}");
                return;
            }
            Map<String, String> datos = leerFormulario(ex);
            // synchronized: dos ventas al mismo tiempo no pueden vender la misma unidad
            synchronized (PRODUCTOS) {
                ValidadorVenta.Resultado r = VALIDADOR.validar(PRODUCTOS, datos.getOrDefault("productoId", ""), datos.getOrDefault("cantidad", ""));
                if (!r.valida()) {
                    responder(ex, r.codigo(), "{\"error\":\"" + r.error() + "\"}");
                    return;
                }
                ValidadorVenta.Producto p = PRODUCTOS.get(Integer.parseInt(datos.get("productoId")));
                int cantidad = Integer.parseInt(datos.get("cantidad"));
                p.stock -= cantidad;
                ventas++;
                responder(ex, 201, "{\"venta\":" + ventas + ",\"producto\":\"" + p.nombre + "\",\"cantidad\":" + cantidad
                        + ",\"total\":" + (p.precio * cantidad) + ",\"stockRestante\":" + p.stock + "}");
            }
        });

        servidor.start();
        System.out.println("Microservicio inventario escuchando en el puerto " + puerto);
    }

    static Map<String, String> leerFormulario(HttpExchange ex) throws IOException {
        String cuerpo = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        Map<String, String> datos = new HashMap<>();
        for (String par : cuerpo.split("&")) {
            String[] kv = par.split("=", 2);
            if (kv.length == 2) {
                datos.put(URLDecoder.decode(kv[0], StandardCharsets.UTF_8), URLDecoder.decode(kv[1], StandardCharsets.UTF_8));
            }
        }
        return datos;
    }

    static void responder(HttpExchange ex, int codigo, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(codigo, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }
}
