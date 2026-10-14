package com.pymes.crm.web;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;

import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_VENDEDOR;
import static com.pymes.crm.seguridad.UsuarioRepositorio.VENDEDOR;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Manejo de datos - API de inventario y ventas")
class InventarioApiTest extends ApiTestBase {

    private String vendedor;

    @BeforeEach
    void iniciarSesion() throws Exception {
        vendedor = token(VENDEDOR, CLAVE_VENDEDOR);
    }

    private HttpResponse<String> vender(String productoId, String cantidad) throws Exception {
        return pedir("POST", "/api/ventas", vendedor, "productoId=" + productoId + "&cantidad=" + cantidad);
    }

    private String productos() throws Exception {
        return pedir("GET", "/api/productos", vendedor, null).body();
    }

    @Test
    @DisplayName("GET /api/productos muestra el inventario (teclado con 6 unidades)")
    void listaProductos() throws Exception {
        assertTrue(productos().contains("\"nombre\":\"Teclado inalámbrico\",\"precio\":85000,\"stock\":6"));
    }

    @Test
    @DisplayName("Venta válida: responde 201, calcula el total y descuenta el stock")
    void ventaValida() throws Exception {
        HttpResponse<String> r = vender("1", "2");
        assertEquals(201, r.statusCode());
        assertTrue(r.body().contains("\"cantidad\":2,\"total\":170000,\"vendedor\":\"vendedor\""), r.body());
        assertTrue(productos().contains("\"stock\":4"));
    }

    @Test
    @DisplayName("Vender 8 cuando hay 6 en bodega: 409 y el stock sigue en 6")
    void ventaMayorAlStock() throws Exception {
        HttpResponse<String> r = vender("1", "8");
        assertEquals(409, r.statusCode());
        assertEquals("{\"error\":\"Stock insuficiente para Teclado inalámbrico: solicitadas 8, disponibles 6\"}",
                r.body());
        assertTrue(productos().contains("\"stock\":6"), "el stock no cambia");
        assertEquals("[]", pedir("GET", "/api/ventas", vendedor, null).body(), "no se registra la venta");
    }

    @Test
    @DisplayName("Cantidad negativa: 400 y no se modifica el inventario")
    void cantidadNegativa() throws Exception {
        HttpResponse<String> r = vender("1", "-3");
        assertEquals(400, r.statusCode());
        assertEquals("{\"error\":\"La cantidad debe ser mayor que cero\"}", r.body());
        assertTrue(productos().contains("\"stock\":6"));
    }

    @Test
    @DisplayName("Datos inválidos: cantidad no numérica o faltante responde 400")
    void datosInvalidos() throws Exception {
        assertEquals(400, vender("1", "ocho").statusCode());
        assertEquals(400, pedir("POST", "/api/ventas", vendedor, "productoId=1").statusCode());
    }

    @Test
    @DisplayName("Producto inexistente: 404")
    void productoInexistente() throws Exception {
        assertEquals(404, vender("99", "1").statusCode());
    }

    @Test
    @DisplayName("Sin iniciar sesión no se puede vender: 401")
    void venderSinSesion() throws Exception {
        assertEquals(401, pedir("POST", "/api/ventas", null, "productoId=1&cantidad=1").statusCode());
        assertTrue(productos().contains("\"stock\":6"));
    }
}
