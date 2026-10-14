package com.pymes.crm.web;

import com.pymes.crm.Aplicacion;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Base de las pruebas de integración: levanta el servidor real en un puerto libre. */
abstract class ApiTestBase {

    protected static final Aplicacion APP = new Aplicacion();
    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static final Pattern TOKEN = Pattern.compile("\"token\":\"([^\"]+)\"");
    private static CrmServidor servidor;
    private static String base;

    @BeforeAll
    static void levantarServidor() throws IOException {
        servidor = new CrmServidor(APP, false);
        base = "http://localhost:" + servidor.iniciar(0);
    }

    @AfterAll
    static void apagarServidor() {
        servidor.detener();
    }

    @BeforeEach
    void datosIniciales() {
        APP.reiniciar(); // cada prueba empieza con los mismos datos
    }

    /** Envía una petición; token y formulario son opcionales (null). */
    protected static HttpResponse<String> pedir(String metodo, String ruta, String token, String formulario)
            throws Exception {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create(base + ruta));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        if (formulario != null) {
            req.header("Content-Type", "application/x-www-form-urlencoded");
        }
        req.method(metodo, formulario == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(formulario));
        return HTTP.send(req.build(), HttpResponse.BodyHandlers.ofString());
    }

    protected static HttpResponse<String> login(String usuario, String contrasena) throws Exception {
        return pedir("POST", "/api/login", null, "usuario=" + usuario + "&contrasena=" + contrasena);
    }

    /** Inicia sesión y devuelve el token (falla la prueba si el login no responde 200). */
    protected static String token(String usuario, String contrasena) throws Exception {
        HttpResponse<String> r = login(usuario, contrasena);
        assertEquals(200, r.statusCode(), r.body());
        Matcher m = TOKEN.matcher(r.body());
        if (!m.find()) {
            throw new AssertionError("La respuesta no trae token: " + r.body());
        }
        return m.group(1);
    }
}
