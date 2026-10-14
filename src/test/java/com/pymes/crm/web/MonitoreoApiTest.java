package com.pymes.crm.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static com.pymes.crm.seguridad.UsuarioRepositorio.ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_VENDEDOR;
import static com.pymes.crm.seguridad.UsuarioRepositorio.VENDEDOR;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Monitoreo - API del panel y métricas de Prometheus")
class MonitoreoApiTest extends ApiTestBase {

    private static final Pattern ULTIMO_ID = Pattern.compile("\"id\":(\\d+)");

    private static long ultimoId(String json) {
        Matcher m = ULTIMO_ID.matcher(json);
        long id = 0;
        while (m.find()) {
            id = Long.parseLong(m.group(1));
        }
        return id;
    }

    @Test
    @DisplayName("Solo el administrador ve el monitoreo: vendedor 403, sin sesión 401")
    void soloAdministrador() throws Exception {
        String vendedor = token(VENDEDOR, CLAVE_VENDEDOR);
        assertEquals(403, pedir("GET", "/api/monitoreo/resumen", vendedor, null).statusCode());
        assertEquals(403, pedir("GET", "/api/monitoreo/eventos", vendedor, null).statusCode());
        assertEquals(401, pedir("GET", "/api/monitoreo/eventos", null, null).statusCode());
    }

    @Test
    @DisplayName("Un login fallido aparece en el registro con el usuario intentado")
    void registraLoginFallido() throws Exception {
        String admin = token(ADMIN, CLAVE_ADMIN);
        long antes = ultimoId(pedir("GET", "/api/monitoreo/eventos", admin, null).body());
        login("vendedor", "clave-falsa");
        String nuevos = pedir("GET", "/api/monitoreo/eventos?desde=" + antes, admin, null).body();
        assertTrue(nuevos.contains("\"nivel\":\"ALERTA\",\"tipo\":\"LOGIN_FALLIDO\",\"usuario\":\"vendedor\""), nuevos);
    }

    @Test
    @DisplayName("Un intento de recorrido de rutas queda registrado como CRÍTICO")
    void registraRecorridoDeRutas() throws Exception {
        String admin = token(ADMIN, CLAVE_ADMIN);
        long antes = ultimoId(pedir("GET", "/api/monitoreo/eventos", admin, null).body());
        pedir("GET", "/../../etc/passwd", null, null);
        String nuevos = pedir("GET", "/api/monitoreo/eventos?desde=" + antes, admin, null).body();
        assertTrue(nuevos.contains("\"nivel\":\"CRITICO\",\"tipo\":\"RECORRIDO_DE_RUTAS\""), nuevos);
    }

    @Test
    @DisplayName("El vendedor que intenta eliminar queda registrado como ACCESO_DENEGADO")
    void registraAccesoDenegado() throws Exception {
        String admin = token(ADMIN, CLAVE_ADMIN);
        long antes = ultimoId(pedir("GET", "/api/monitoreo/eventos", admin, null).body());
        pedir("DELETE", "/api/clientes/1", token(VENDEDOR, CLAVE_VENDEDOR), null);
        String nuevos = pedir("GET", "/api/monitoreo/eventos?desde=" + antes, admin, null).body();
        assertTrue(nuevos.contains("\"tipo\":\"ACCESO_DENEGADO\",\"usuario\":\"vendedor\""), nuevos);
    }

    @Test
    @DisplayName("El panel no se registra a sí mismo (evita ruido en la auditoría)")
    void panelNoGeneraRuido() throws Exception {
        String admin = token(ADMIN, CLAVE_ADMIN);
        String eventos = pedir("GET", "/api/monitoreo/eventos", admin, null).body();
        long antes = ultimoId(eventos);
        pedir("GET", "/api/monitoreo/resumen", admin, null);
        String nuevos = pedir("GET", "/api/monitoreo/eventos?desde=" + antes, admin, null).body();
        assertEquals("[]", nuevos);
    }

    @Test
    @DisplayName("El resumen informa encendido, tiempo activo y contadores de seguridad")
    void resumen() throws Exception {
        String r = pedir("GET", "/api/monitoreo/resumen", token(ADMIN, CLAVE_ADMIN), null).body();
        for (String campo : new String[] {"inicio", "segundosActivo", "peticiones", "loginsFallidos", "fuerzaBruta",
                "accesosDenegados", "peticionesPorMinuto", "archivoRegistro"}) {
            assertTrue(r.contains("\"" + campo + "\":"), "falta " + campo + " en " + r);
        }
    }

    @Test
    @DisplayName("GET /metrics expone las métricas en formato Prometheus")
    void metricasPrometheus() throws Exception {
        HttpResponse<String> r = pedir("GET", "/metrics", null, null);
        assertEquals(200, r.statusCode());
        assertTrue(r.headers().firstValue("Content-Type").orElse("").startsWith("text/plain"));
        assertTrue(r.body().contains("# TYPE crm_http_peticiones_total counter"));
        assertTrue(r.body().contains("crm_tiempo_activo_segundos"));
        assertFalse(r.body().contains("marcos123"), "no expone datos sensibles");
    }
}
