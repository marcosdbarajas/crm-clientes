package com.pymes.crm.web;

import com.pymes.crm.repositorio.ClienteRepositorio;
import com.pymes.crm.servicio.ClienteService;
import com.pymes.crm.servicio.ValidadorCliente;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Pruebas de integración - API REST del CRM")
class CrmServidorTest {

    private static final ClienteRepositorio REPOSITORIO = new ClienteRepositorio();
    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static CrmServidor servidor;
    private static String base;

    @BeforeAll
    static void levantarServidor() throws IOException {
        servidor = new CrmServidor(new ClienteService(REPOSITORIO, new ValidadorCliente()));
        int puerto = servidor.iniciar(0); // puerto libre elegido por el sistema
        base = "http://localhost:" + puerto;
    }

    @AfterAll
    static void apagarServidor() {
        servidor.detener();
    }

    @BeforeEach
    void limpiarDatos() {
        REPOSITORIO.limpiar();
    }

    private HttpResponse<String> get(String ruta) throws Exception {
        return HTTP.send(HttpRequest.newBuilder(URI.create(base + ruta)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String formulario) throws Exception {
        return HTTP.send(HttpRequest.newBuilder(URI.create(base + "/api/clientes"))
                        .header("Content-Type", "application/x-www-form-urlencoded")
                        .POST(HttpRequest.BodyPublishers.ofString(formulario)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> delete(String ruta) throws Exception {
        return HTTP.send(HttpRequest.newBuilder(URI.create(base + ruta)).DELETE().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private static final String ANA =
            "nombre=Ana+G%C3%B3mez&email=ana%40espiga.co&telefono=3001234567&empresa=La+Espiga&valorOportunidad=2500000";

    @Test
    @DisplayName("GET /api/salud responde 200 con estado ok")
    void saludDelServicio() throws Exception {
        HttpResponse<String> r = get("/api/salud");
        assertEquals(200, r.statusCode());
        assertEquals("{\"estado\":\"ok\"}", r.body());
    }

    @Test
    @DisplayName("POST /api/clientes registra un cliente y responde 201")
    void registraCliente() throws Exception {
        HttpResponse<String> r = post(ANA);
        assertEquals(201, r.statusCode());
        assertTrue(r.body().contains("\"nombre\":\"Ana Gómez\""), r.body());
        assertTrue(get("/api/clientes").body().contains("ana@espiga.co"));
    }

    @Test
    @DisplayName("POST con correo inválido responde 400 y explica el error")
    void rechazaCorreoInvalido() throws Exception {
        HttpResponse<String> r = post(ANA.replace("ana%40espiga.co", "correo-malo"));
        assertEquals(400, r.statusCode());
        assertEquals("{\"error\":\"El correo electrónico no es válido\"}", r.body());
    }

    @Test
    @DisplayName("POST con valor no numérico responde 400")
    void rechazaValorNoNumerico() throws Exception {
        HttpResponse<String> r = post(ANA.replace("2500000", "mucho"));
        assertEquals(400, r.statusCode());
    }

    @Test
    @DisplayName("GET /api/resumen suma las oportunidades registradas")
    void resumen() throws Exception {
        post(ANA);
        post("nombre=Carlos+Ruiz&email=carlos%40ferre.co&telefono=3159876543&empresa=Ferre&valorOportunidad=1500000");
        assertEquals("{\"clientes\":2,\"totalOportunidades\":4000000}", get("/api/resumen").body());
    }

    @Test
    @DisplayName("DELETE elimina (204) y luego no encuentra el cliente (404)")
    void eliminaCliente() throws Exception {
        post(ANA);
        assertEquals(204, delete("/api/clientes/1").statusCode());
        assertEquals(404, delete("/api/clientes/1").statusCode());
    }

    @Test
    @DisplayName("GET / entrega la interfaz web")
    void entregaInterfazWeb() throws Exception {
        HttpResponse<String> r = get("/");
        assertEquals(200, r.statusCode());
        assertTrue(r.body().contains("<title>CRM PyMEs</title>"));
    }

    @Test
    @DisplayName("Bloquea intentos de leer archivos fuera de la carpeta pública")
    void bloqueaRecorridoDeRutas() throws Exception {
        HttpResponse<String> r = get("/../pom.xml");
        assertTrue(r.statusCode() == 400 || r.statusCode() == 404, "código " + r.statusCode());
    }
}
