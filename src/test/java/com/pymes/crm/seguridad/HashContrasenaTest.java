package com.pymes.crm.seguridad;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Seguridad - Cifrado de contraseñas (PBKDF2)")
class HashContrasenaTest {

    @Test
    @DisplayName("La contraseña nunca se guarda en texto plano")
    void noGuardaTextoPlano() {
        String hash = HashContrasena.generar("marcos123");
        assertFalse(hash.contains("marcos123"));
    }

    @Test
    @DisplayName("La contraseña correcta se verifica contra su hash")
    void verificaContrasenaCorrecta() {
        assertTrue(HashContrasena.verificar("marcos123", HashContrasena.generar("marcos123")));
    }

    @Test
    @DisplayName("Una contraseña incorrecta (aunque se parezca) no se verifica")
    void rechazaContrasenaIncorrecta() {
        String hash = HashContrasena.generar("marcos123");
        assertFalse(HashContrasena.verificar("Marcos123", hash));
        assertFalse(HashContrasena.verificar("marcos12", hash));
        assertFalse(HashContrasena.verificar("", hash));
    }

    @Test
    @DisplayName("La misma contraseña produce hashes distintos (sal aleatoria)")
    void salAleatoria() {
        assertNotEquals(HashContrasena.generar("marcos123"), HashContrasena.generar("marcos123"));
    }

    @Test
    @DisplayName("Un hash con formato inválido no se acepta")
    void formatoInvalido() {
        assertFalse(HashContrasena.verificar("marcos123", "texto-cualquiera"));
        assertFalse(HashContrasena.verificar(null, HashContrasena.generar("x")));
    }
}
