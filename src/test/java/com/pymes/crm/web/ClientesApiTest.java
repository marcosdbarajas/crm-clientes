package com.pymes.crm.web;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;

import static com.pymes.crm.seguridad.UsuarioRepositorio.ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_ADMIN;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Integración - API de clientes")
class ClientesApiTest extends ApiTestBase {

    private static final String ANA =
            "nombre=Ana+G%C3%B3mez&email=ana%40espiga.co&telefono=3001234567&empresa=La+Espiga&valorOportunidad=2500000";

    private String admin;

    @BeforeEach
    void iniciarSesion() throws Exception {
        admin = token(ADMIN, CLAVE_ADMIN);
    }

    @Test
    @DisplayName("GET /api/salud responde 200 sin necesidad de iniciar sesión")
    void saludDelServicio() throws Exception {
        HttpResponse<String> r = pedir("GET", "/api/salud", null, null);
        assertEquals(200, r.statusCode());
        assertEquals("{\"estado\":\"ok\"}", r.body());
    }

    @Test
    @DisplayName("POST /api/clientes registra un cliente y responde 201")
    void registraCliente() throws Exception {
        HttpResponse<String> r = pedir("POST", "/api/clientes", admin, ANA);
        assertEquals(201, r.statusCode());
        assertTrue(r.body().contains("\"nombre\":\"Ana Gómez\""), r.body());
        assertTrue(pedir("GET", "/api/clientes", admin, null).body().contains("ana@espiga.co"));
    }

    @Test
    @DisplayName("POST con correo inválido responde 400 y explica el error")
    void rechazaCorreoInvalido() throws Exception {
        HttpResponse<String> r = pedir("POST", "/api/clientes", admin, ANA.replace("ana%40espiga.co", "correo-malo"));
        assertEquals(400, r.statusCode());
        assertEquals("{\"error\":\"El correo electrónico no es válido\"}", r.body());
    }

    @Test
    @DisplayName("POST con valor no numérico responde 400")
    void rechazaValorNoNumerico() throws Exception {
        assertEquals(400, pedir("POST", "/api/clientes", admin, ANA.replace("2500000", "mucho")).statusCode());
    }

    @Test
    @DisplayName("GET /api/resumen suma las oportunidades registradas")
    void resumen() throws Exception {
        pedir("POST", "/api/clientes", admin, ANA);
        pedir("POST", "/api/clientes", admin,
                "nombre=Carlos+Ruiz&email=carlos%40ferre.co&telefono=3159876543&empresa=Ferre&valorOportunidad=1500000");
        String resumen = pedir("GET", "/api/resumen", admin, null).body();
        assertTrue(resumen.startsWith("{\"clientes\":2,\"totalOportunidades\":4000000"), resumen);
    }

    @Test
    @DisplayName("DELETE (como administrador) elimina (204) y luego no lo encuentra (404)")
    void eliminaCliente() throws Exception {
        pedir("POST", "/api/clientes", admin, ANA);
        assertEquals(204, pedir("DELETE", "/api/clientes/1", admin, null).statusCode());
        assertEquals(404, pedir("DELETE", "/api/clientes/1", admin, null).statusCode());
    }

    @Test
    @DisplayName("GET / entrega la interfaz web")
    void entregaInterfazWeb() throws Exception {
        HttpResponse<String> r = pedir("GET", "/", null, null);
        assertEquals(200, r.statusCode());
        assertTrue(r.body().contains("<title>CRM PyMEs</title>"));
    }

    @Test
    @DisplayName("GET /logo.svg entrega el logo con el tipo image/svg+xml")
    void entregaLogo() throws Exception {
        HttpResponse<String> r = pedir("GET", "/logo.svg", null, null);
        assertEquals(200, r.statusCode());
        assertEquals("image/svg+xml", r.headers().firstValue("Content-Type").orElse(""));
        assertTrue(r.body().startsWith("<svg"));
    }

    @Test
    @DisplayName("Bloquea intentos de leer archivos fuera de la carpeta pública")
    void bloqueaRecorridoDeRutas() throws Exception {
        int codigo = pedir("GET", "/../pom.xml", null, null).statusCode();
        assertTrue(codigo == 400 || codigo == 404, "código " + codigo);
        int codificado = pedir("GET", "/%2e%2e/pom.xml", null, null).statusCode();
        assertTrue(codificado == 400 || codificado == 404, "versión codificada, código " + codificado);
    }
}
