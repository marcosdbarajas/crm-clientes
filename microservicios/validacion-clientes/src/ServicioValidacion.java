import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * MICROSERVICIO 1 · Validación de clientes (puerto 8091).
 * ENDPOINTS:
 *   GET  /salud                 -> {"servicio":"validacion-clientes","estado":"ok"}
 *   POST /api/validar/cliente   -> 200 {"valido":true}  o  400 {"valido":false,"errores":[...]}
 * Ejemplo:
 *   curl -d "nombre=Ana&email=ana@tienda.co&telefono=3001234567&valorOportunidad=500000" localhost:8091/api/validar/cliente
 */
public class ServicioValidacion {

    private static final ValidadorCliente VALIDADOR = new ValidadorCliente();

    public static void main(String[] args) throws IOException {
        int puerto = Integer.parseInt(System.getenv().getOrDefault("PUERTO", "8091"));
        HttpServer servidor = HttpServer.create(new InetSocketAddress(puerto), 0);

        servidor.createContext("/salud", ex ->
                responder(ex, 200, "{\"servicio\":\"validacion-clientes\",\"estado\":\"ok\"}"));

        servidor.createContext("/api/validar/cliente", ex -> {
            if (!"POST".equals(ex.getRequestMethod())) {
                responder(ex, 405, "{\"error\":\"Use POST\"}");
                return;
            }
            Map<String, String> datos = leerFormulario(ex);
            List<String> errores = VALIDADOR.validar(datos);
            if (errores.isEmpty()) {
                responder(ex, 200, "{\"valido\":true}");
            } else {
                String lista = errores.stream().map(e -> "\"" + e + "\"").collect(Collectors.joining(","));
                responder(ex, 400, "{\"valido\":false,\"errores\":[" + lista + "]}");
            }
        });

        servidor.start();
        System.out.println("Microservicio validacion-clientes escuchando en el puerto " + puerto);
    }

    /** Lee un formulario nombre=valor&otro=valor (application/x-www-form-urlencoded). */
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
