package com.pymes.crm.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.net.http.HttpResponse;

import static com.pymes.crm.seguridad.UsuarioRepositorio.ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_VENDEDOR;
import static com.pymes.crm.seguridad.UsuarioRepositorio.VENDEDOR;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Seguridad - API (autenticación y autorización)")
class SeguridadApiTest extends ApiTestBase {

    private static final String ERROR_CREDENCIALES = "{\"error\":\"Usuario o contraseña incorrectos\"}";

    @Test
    @DisplayName("Login correcto responde 200 con token y rol")
    void loginCorrecto() throws Exception {
        HttpResponse<String> r = login(ADMIN, CLAVE_ADMIN);
        assertEquals(200, r.statusCode());
        assertTrue(r.body().contains("\"rol\":\"ADMIN\""), r.body());
    }

    @Test
    @DisplayName("Contraseña incorrecta: 401 y NO entrega token")
    void contrasenaIncorrecta() throws Exception {
        HttpResponse<String> r = login(ADMIN, "admin123");
        assertEquals(401, r.statusCode());
        assertEquals(ERROR_CREDENCIALES, r.body());
        assertFalse(r.body().contains("token"));
    }

    @Test
    @DisplayName("Usuario inexistente: 401 con el mismo mensaje (no revela qué usuarios existen)")
    void usuarioInexistente() throws Exception {
        HttpResponse<String> r = login("hacker", CLAVE_ADMIN);
        assertEquals(401, r.statusCode());
        assertEquals(ERROR_CREDENCIALES, r.body());
    }

    @ParameterizedTest(name = "sin token, {0} responde 401")
    @ValueSource(strings = {"/api/clientes", "/api/productos", "/api/ventas", "/api/resumen"})
    @DisplayName("Sin iniciar sesión no se puede acceder a los datos")
    void sinToken(String ruta) throws Exception {
        HttpResponse<String> r = pedir("GET", ruta, null, null);
        assertEquals(401, r.statusCode());
        assertEquals("Bearer", r.headers().firstValue("WWW-Authenticate").orElse(""));
    }

    @Test
    @DisplayName("Un token inventado es rechazado con 401")
    void tokenInventado() throws Exception {
        assertEquals(401, pedir("GET", "/api/clientes", "abc123-falso", null).statusCode());
    }

    @Test
    @DisplayName("Después de cerrar sesión, el token ya no sirve")
    void logoutInvalidaToken() throws Exception {
        String token = token(ADMIN, CLAVE_ADMIN);
        assertEquals(200, pedir("GET", "/api/clientes", token, null).statusCode());
        assertEquals(204, pedir("POST", "/api/logout", token, null).statusCode());
        assertEquals(401, pedir("GET", "/api/clientes", token, null).statusCode());
    }

    @Test
    @DisplayName("El vendedor NO puede eliminar clientes: 403")
    void vendedorNoPuedeEliminar() throws Exception {
        String admin = token(ADMIN, CLAVE_ADMIN);
        pedir("POST", "/api/clientes", admin,
                "nombre=Ana+Gomez&email=ana%40espiga.co&telefono=3001234567&empresa=Espiga&valorOportunidad=1000");
        String vendedor = token(VENDEDOR, CLAVE_VENDEDOR);
        HttpResponse<String> r = pedir("DELETE", "/api/clientes/1", vendedor, null);
        assertEquals(403, r.statusCode());
        assertEquals("{\"error\":\"No tiene permisos para esta acción\"}", r.body());
        assertTrue(pedir("GET", "/api/clientes", admin, null).body().contains("ana@espiga.co"), "sigue existiendo");
    }

    @Test
    @DisplayName("Tras 5 intentos fallidos la cuenta queda bloqueada")
    void bloqueoPorFuerzaBruta() throws Exception {
        for (int i = 0; i < 5; i++) {
            assertEquals(401, login(VENDEDOR, "intento" + i).statusCode());
        }
        HttpResponse<String> r = login(VENDEDOR, CLAVE_VENDEDOR);
        assertEquals(401, r.statusCode());
        assertTrue(r.body().contains("Cuenta bloqueada"), r.body());
    }

    @Test
    @DisplayName("El reinicio de datos de prueba no existe fuera del modo pruebas")
    void reinicioDeshabilitado() throws Exception {
        assertEquals(404, pedir("POST", "/api/pruebas/reiniciar", null, null).statusCode());
    }
}
