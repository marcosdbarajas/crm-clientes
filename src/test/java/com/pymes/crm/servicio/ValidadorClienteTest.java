package com.pymes.crm.servicio;

import com.pymes.crm.modelo.Cliente;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Pruebas unitarias - ValidadorCliente")
class ValidadorClienteTest {

    private final ValidadorCliente validador = new ValidadorCliente();

    private static Cliente clienteValido() {
        return new Cliente(0, "Ana Gómez", "ana@espiga.co", "3001234567",
                "Panadería La Espiga", new BigDecimal("2500000"));
    }

    @Test
    @DisplayName("Un cliente con todos sus datos correctos es válido")
    void clienteValidoNoLanzaError() {
        assertDoesNotThrow(() -> validador.validar(clienteValido()));
    }

    @Test
    @DisplayName("Un cliente nulo es rechazado")
    void clienteNuloEsRechazado() {
        ValidacionException error = assertThrows(ValidacionException.class, () -> validador.validar(null));
        assertEquals("El cliente es obligatorio", error.getMessage());
    }

    @Nested
    @DisplayName("Correo electrónico")
    class Email {

        @ParameterizedTest(name = "acepta el correo [{0}]")
        @ValueSource(strings = {"ana@espiga.co", "ventas.norte@empresa.com.co", "j.perez+crm@gmail.com"})
        void aceptaCorreosValidos(String email) {
            assertTrue(validador.esEmailValido(email));
        }

        @ParameterizedTest(name = "rechaza el correo [{0}]")
        @ValueSource(strings = {"ana", "ana@", "@espiga.co", "ana@espiga", "ana espiga@correo.com", "ana@@espiga.co"})
        void rechazaCorreosInvalidos(String email) {
            assertFalse(validador.esEmailValido(email));
        }

        @ParameterizedTest(name = "rechaza correo nulo o vacío [{0}]")
        @NullAndEmptySource
        void rechazaCorreoNuloOVacio(String email) {
            assertFalse(validador.esEmailValido(email));
        }
    }

    @Nested
    @DisplayName("Teléfono")
    class Telefono {

        @ParameterizedTest(name = "acepta el teléfono [{0}]")
        @ValueSource(strings = {"3001234567", "3159876543", "6014567890"})
        void aceptaTelefonosValidos(String telefono) {
            assertTrue(validador.esTelefonoValido(telefono));
        }

        @ParameterizedTest(name = "rechaza el teléfono [{0}]")
        @ValueSource(strings = {"300123456", "30012345678", "2001234567", "300-123-4567", "abcdefghij"})
        void rechazaTelefonosInvalidos(String telefono) {
            assertFalse(validador.esTelefonoValido(telefono));
        }
    }

    @Nested
    @DisplayName("Reglas de negocio")
    class Reglas {

        @Test
        @DisplayName("El nombre debe tener al menos 3 caracteres")
        void nombreMuyCorto() {
            Cliente c = new Cliente(0, "Al", "al@espiga.co", "3001234567", "La Espiga", BigDecimal.TEN);
            ValidacionException error = assertThrows(ValidacionException.class, () -> validador.validar(c));
            assertEquals("El nombre debe tener al menos 3 caracteres", error.getMessage());
        }

        @Test
        @DisplayName("La empresa es obligatoria")
        void empresaVacia() {
            Cliente c = new Cliente(0, "Ana Gómez", "ana@espiga.co", "3001234567", "  ", BigDecimal.TEN);
            assertThrows(ValidacionException.class, () -> validador.validar(c));
        }

        @Test
        @DisplayName("El valor de la oportunidad no puede ser negativo")
        void valorNegativo() {
            Cliente c = new Cliente(0, "Ana Gómez", "ana@espiga.co", "3001234567", "La Espiga",
                    new BigDecimal("-1"));
            ValidacionException error = assertThrows(ValidacionException.class, () -> validador.validar(c));
            assertEquals("El valor de la oportunidad no puede ser negativo", error.getMessage());
        }

        @Test
        @DisplayName("Una oportunidad de valor cero es válida (cliente potencial)")
        void valorCeroEsValido() {
            Cliente c = new Cliente(0, "Ana Gómez", "ana@espiga.co", "3001234567", "La Espiga", BigDecimal.ZERO);
            assertDoesNotThrow(() -> validador.validar(c));
        }
    }
}
