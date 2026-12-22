package com.pymes.crm.web;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;

import static com.pymes.crm.seguridad.UsuarioRepositorio.ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_VENDEDOR;
import static com.pymes.crm.seguridad.UsuarioRepositorio.VENDEDOR;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Agentes - API de reabastecimiento y stock por producto")
class ReabastecimientoApiTest extends ApiTestBase {

    private static final String RUTA = "/api/productos/reabastecer";
    private String admin;

    @BeforeEach
    void iniciarSesion() throws Exception {
        admin = token(ADMIN, CLAVE_ADMIN);
    }

    private String productos() throws Exception {
        return pedir("GET", "/api/productos", admin, null).body();
    }

    @Test
    @DisplayName("El administrador reabastece: 200 y el teclado pasa de 6 a 16 unidades")
    void adminReabastece() throws Exception {
        HttpResponse<String> r = pedir("POST", RUTA, admin, "productoId=1&cantidad=10");
        assertEquals(200, r.statusCode(), r.body());
        assertTrue(r.body().contains("\"nombre\":\"Teclado inalámbrico\",\"precio\":85000,\"stock\":16"), r.body());
        assertTrue(productos().contains("\"stock\":16"));
    }

    @Test
    @DisplayName("El vendedor no puede reabastecer: 403 y el stock no cambia")
    void vendedorNoPuede() throws Exception {
        String vendedor = token(VENDEDOR, CLAVE_VENDEDOR);
        assertEquals(403, pedir("POST", RUTA, vendedor, "productoId=1&cantidad=10").statusCode());
        assertTrue(productos().contains("\"nombre\":\"Teclado inalámbrico\",\"precio\":85000,\"stock\":6"));
    }

    @Test
    @DisplayName("Sin sesión: 401")
    void sinSesion() throws Exception {
        assertEquals(401, pedir("POST", RUTA, null, "productoId=1&cantidad=10").statusCode());
    }

    @Test
    @DisplayName("Datos inválidos: cantidad 0, no numérica o faltante -> 400; producto inexistente -> 404")
    void datosInvalidos() throws Exception {
        assertEquals(400, pedir("POST", RUTA, admin, "productoId=1&cantidad=0").statusCode());
        assertEquals(400, pedir("POST", RUTA, admin, "productoId=1&cantidad=diez").statusCode());
        assertEquals(400, pedir("POST", RUTA, admin, "productoId=1").statusCode());
        assertEquals(404, pedir("POST", RUTA, admin, "productoId=99&cantidad=5").statusCode());
        assertEquals(400, pedir("GET", RUTA, admin, null).statusCode(), "solo acepta POST");
        assertTrue(productos().contains("\"nombre\":\"Teclado inalámbrico\",\"precio\":85000,\"stock\":6"));
    }

    @Test
    @DisplayName("El reabastecimiento queda en el registro de auditoría como REABASTECIMIENTO")
    void quedaAuditado() throws Exception {
        pedir("POST", RUTA, admin, "productoId=3&cantidad=2");
        String eventos = pedir("GET", "/api/monitoreo/eventos", admin, null).body();
        assertTrue(eventos.contains("\"tipo\":\"REABASTECIMIENTO\",\"usuario\":\"admin\""), eventos);
    }

    @Test
    @DisplayName("GET /metrics publica el stock de cada producto y se actualiza tras vender y reabastecer")
    void metricaStockPorProducto() throws Exception {
        String m = pedir("GET", "/metrics", null, null).body();
        assertTrue(m.contains("crm_producto_stock_unidades{producto=\"Teclado inalámbrico\"} 6"), m);
        assertTrue(m.contains("crm_producto_stock_unidades{producto=\"Impresora multifuncional\"} 2"), m);
        String vendedor = token(VENDEDOR, CLAVE_VENDEDOR);
        pedir("POST", "/api/ventas", vendedor, "productoId=4&cantidad=2");
        assertTrue(pedir("GET", "/metrics", null, null).body()
                .contains("crm_producto_stock_unidades{producto=\"Impresora multifuncional\"} 0"));
        pedir("POST", RUTA, admin, "productoId=4&cantidad=5");
        assertTrue(pedir("GET", "/metrics", null, null).body()
                .contains("crm_producto_stock_unidades{producto=\"Impresora multifuncional\"} 5"));
    }
}
