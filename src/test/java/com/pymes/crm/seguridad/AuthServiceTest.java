package com.pymes.crm.seguridad;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static com.pymes.crm.seguridad.UsuarioRepositorio.ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_ADMIN;
import static com.pymes.crm.seguridad.UsuarioRepositorio.CLAVE_VENDEDOR;
import static com.pymes.crm.seguridad.UsuarioRepositorio.VENDEDOR;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@DisplayName("Seguridad - Autenticación y autorización (AuthService)")
class AuthServiceTest {

    /** Reloj controlable para probar la expiración de la sesión sin esperar 30 minutos. */
    static final class RelojDePrueba extends Clock {
        private Instant ahora = Instant.parse("2026-10-14T20:00:00Z");

        void avanzar(Duration tiempo) {
            ahora = ahora.plus(tiempo);
        }

        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zona) { return this; }
        @Override public Instant instant() { return ahora; }
    }

    private RelojDePrueba reloj;
    private AuthService auth;

    @BeforeEach
    void preparar() {
        reloj = new RelojDePrueba();
        auth = new AuthService(UsuarioRepositorio.conUsuariosDemo(), reloj);
    }

    @Nested
    @DisplayName("Autenticación (¿quién eres?)")
    class Autenticacion {

        @Test
        @DisplayName("Con usuario y contraseña correctos inicia sesión y recibe un token")
        void loginCorrecto() {
            Sesion sesion = auth.iniciarSesion(ADMIN, CLAVE_ADMIN);
            assertEquals(ADMIN, sesion.usuario());
            assertEquals(Rol.ADMIN, sesion.rol());
            assertEquals(43, sesion.token().length(), "token de 256 bits en Base64");
        }

        @ParameterizedTest(name = "rechaza usuario [{0}] con contraseña [{1}]")
        @CsvSource({"admin, admin123", "admin, Marcos123", "admin, marcos12", "noexiste, marcos123"})
        @DisplayName("No deja entrar con usuario o contraseña incorrectos")
        void credencialesIncorrectas(String usuario, String contrasena) {
            AutenticacionException error = assertThrows(AutenticacionException.class,
                    () -> auth.iniciarSesion(usuario, contrasena));
            // Mismo mensaje en todos los casos: no revela si el usuario existe
            assertEquals(AuthService.CREDENCIALES_INCORRECTAS, error.getMessage());
        }

        @Test
        @DisplayName("Usuario o contraseña vacíos son rechazados")
        void camposVacios() {
            assertThrows(AutenticacionException.class, () -> auth.iniciarSesion("", CLAVE_ADMIN));
            assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(ADMIN, ""));
            assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(null, null));
        }

        @Test
        @DisplayName("Tras 5 intentos fallidos la cuenta se bloquea, aunque luego la clave sea correcta")
        void bloqueoPorIntentos() {
            for (int i = 0; i < AuthService.MAX_INTENTOS; i++) {
                assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(ADMIN, "incorrecta"));
            }
            AutenticacionException error = assertThrows(AutenticacionException.class,
                    () -> auth.iniciarSesion(ADMIN, CLAVE_ADMIN));
            assertEquals("Cuenta bloqueada por demasiados intentos fallidos", error.getMessage());
        }

        @Test
        @DisplayName("El bloqueo es temporal: a los 15 minutos se puede volver a entrar")
        void bloqueoTemporal() {
            for (int i = 0; i < AuthService.MAX_INTENTOS; i++) {
                assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(ADMIN, "incorrecta"));
            }
            reloj.avanzar(Duration.ofMinutes(14));
            assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(ADMIN, CLAVE_ADMIN));
            reloj.avanzar(Duration.ofMinutes(1));
            assertDoesNotThrow(() -> auth.iniciarSesion(ADMIN, CLAVE_ADMIN));
        }

        @Test
        @DisplayName("Un login correcto reinicia el contador de intentos fallidos")
        void loginCorrectoReiniciaIntentos() {
            for (int i = 0; i < AuthService.MAX_INTENTOS - 1; i++) {
                assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(ADMIN, "incorrecta"));
            }
            auth.iniciarSesion(ADMIN, CLAVE_ADMIN);
            assertThrows(AutenticacionException.class, () -> auth.iniciarSesion(ADMIN, "incorrecta"));
            assertDoesNotThrow(() -> auth.iniciarSesion(ADMIN, CLAVE_ADMIN));
        }

        @Test
        @DisplayName("Cada inicio de sesión genera un token diferente")
        void tokensUnicos() {
            assertNotEquals(auth.iniciarSesion(ADMIN, CLAVE_ADMIN).token(),
                    auth.iniciarSesion(ADMIN, CLAVE_ADMIN).token());
        }
    }

    @Nested
    @DisplayName("Sesión y token")
    class Token {

        @Test
        @DisplayName("Un token válido identifica al usuario")
        void tokenValido() {
            String token = auth.iniciarSesion(VENDEDOR, CLAVE_VENDEDOR).token();
            assertEquals(VENDEDOR, auth.validar(token).usuario());
        }

        @Test
        @DisplayName("Sin token, o con un token inventado, se rechaza el acceso")
        void tokenAusenteOInventado() {
            assertEquals("Debe iniciar sesión",
                    assertThrows(AutenticacionException.class, () -> auth.validar(null)).getMessage());
            assertEquals("Sesión inválida",
                    assertThrows(AutenticacionException.class, () -> auth.validar("token-falso")).getMessage());
        }

        @Test
        @DisplayName("La sesión expira a los 30 minutos")
        void sesionExpira() {
            String token = auth.iniciarSesion(ADMIN, CLAVE_ADMIN).token();
            reloj.avanzar(Duration.ofMinutes(29));
            assertDoesNotThrow(() -> auth.validar(token));
            reloj.avanzar(Duration.ofMinutes(1));
            assertEquals("La sesión expiró",
                    assertThrows(AutenticacionException.class, () -> auth.validar(token)).getMessage());
        }

        @Test
        @DisplayName("Después de cerrar sesión el token deja de servir")
        void cerrarSesion() {
            String token = auth.iniciarSesion(ADMIN, CLAVE_ADMIN).token();
            auth.cerrarSesion(token);
            assertThrows(AutenticacionException.class, () -> auth.validar(token));
        }
    }

    @Nested
    @DisplayName("Autorización (¿qué puedes hacer?)")
    class Autorizacion {

        @Test
        @DisplayName("El administrador tiene permiso de administrador")
        void adminAutorizado() {
            Sesion admin = auth.iniciarSesion(ADMIN, CLAVE_ADMIN);
            assertDoesNotThrow(() -> auth.exigirRol(admin, Rol.ADMIN));
        }

        @Test
        @DisplayName("El vendedor NO tiene permiso de administrador")
        void vendedorNoAutorizado() {
            Sesion vendedor = auth.iniciarSesion(VENDEDOR, CLAVE_VENDEDOR);
            AutorizacionException error = assertThrows(AutorizacionException.class,
                    () -> auth.exigirRol(vendedor, Rol.ADMIN));
            assertEquals("No tiene permisos para esta acción", error.getMessage());
        }
    }
}
