package com.pymes.crm.servicio;

import com.pymes.crm.modelo.Cliente;
import com.pymes.crm.repositorio.ClienteRepositorio;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Pruebas unitarias - ClienteService")
class ClienteServiceTest {

    private ClienteService servicio;

    @BeforeEach
    void prepararEscenario() {
        // Cada prueba arranca con un CRM vacío: las pruebas son independientes entre sí
        servicio = new ClienteService(new ClienteRepositorio(), new ValidadorCliente());
    }

    private static Cliente cliente(String nombre, String email, String empresa, String valor) {
        return new Cliente(0, nombre, email, "3001234567", empresa, new BigDecimal(valor));
    }

    @Nested
    @DisplayName("Registrar cliente")
    class Registrar {

        @Test
        @DisplayName("Asigna un id y normaliza los datos del cliente")
        void registraYNormaliza() {
            // Arrange (preparar)
            Cliente nuevo = cliente("  Ana Gómez ", " ANA@Espiga.CO ", "La Espiga", "2500000");
            // Act (ejecutar)
            Cliente guardado = servicio.registrar(nuevo);
            // Assert (verificar)
            assertAll(
                    () -> assertEquals(1, guardado.id()),
                    () -> assertEquals("Ana Gómez", guardado.nombre()),
                    () -> assertEquals("ana@espiga.co", guardado.email()),
                    () -> assertEquals(1, servicio.listar().size()));
        }

        @Test
        @DisplayName("No permite dos clientes con el mismo correo (sin importar mayúsculas)")
        void rechazaCorreoDuplicado() {
            servicio.registrar(cliente("Ana Gómez", "ana@espiga.co", "La Espiga", "1000"));
            ValidacionException error = assertThrows(ValidacionException.class,
                    () -> servicio.registrar(cliente("Ana María", "ANA@espiga.co", "Otra", "2000")));
            assertTrue(error.getMessage().startsWith("Ya existe un cliente"));
            assertEquals(1, servicio.listar().size());
        }

        @Test
        @DisplayName("No guarda un cliente inválido")
        void noGuardaClienteInvalido() {
            assertThrows(ValidacionException.class,
                    () -> servicio.registrar(cliente("Ana Gómez", "correo-malo", "La Espiga", "1000")));
            assertTrue(servicio.listar().isEmpty());
        }
    }

    @Nested
    @DisplayName("Consultar y buscar")
    class Buscar {

        @BeforeEach
        void datos() {
            servicio.registrar(cliente("Ana Gómez", "ana@espiga.co", "Panadería La Espiga", "2500000"));
            servicio.registrar(cliente("Carlos Ruiz", "carlos@ferre.co", "Ferretería El Tornillo", "1200000"));
            servicio.registrar(cliente("Lucía Mora", "lucia@modas.co", "Modas Lucía", "800000"));
        }

        @Test
        @DisplayName("Busca por nombre del contacto sin distinguir mayúsculas")
        void buscaPorNombre() {
            List<Cliente> encontrados = servicio.buscar("CARLOS");
            assertEquals(1, encontrados.size());
            assertEquals("Carlos Ruiz", encontrados.get(0).nombre());
        }

        @Test
        @DisplayName("Busca por nombre de la empresa")
        void buscaPorEmpresa() {
            assertEquals("Lucía Mora", servicio.buscar("modas").get(0).nombre());
        }

        @Test
        @DisplayName("Una búsqueda vacía devuelve todos los clientes en orden de registro")
        void busquedaVaciaDevuelveTodos() {
            List<Cliente> todos = servicio.buscar("  ");
            assertEquals(List.of("Ana Gómez", "Carlos Ruiz", "Lucía Mora"),
                    todos.stream().map(Cliente::nombre).toList());
        }

        @Test
        @DisplayName("Calcula el total de oportunidades de venta")
        void totalOportunidades() {
            assertEquals(new BigDecimal("4500000"), servicio.totalOportunidades());
        }
    }

    @Nested
    @DisplayName("Eliminar cliente")
    class Eliminar {

        @Test
        @DisplayName("Elimina un cliente existente")
        void eliminaExistente() {
            Cliente guardado = servicio.registrar(cliente("Ana Gómez", "ana@espiga.co", "La Espiga", "1000"));
            servicio.eliminar(guardado.id());
            assertTrue(servicio.listar().isEmpty());
            assertEquals(BigDecimal.ZERO, servicio.totalOportunidades());
        }

        @Test
        @DisplayName("Falla al eliminar un cliente que no existe")
        void fallaSiNoExiste() {
            ValidacionException error = assertThrows(ValidacionException.class, () -> servicio.eliminar(99));
            assertEquals("No existe un cliente con id 99", error.getMessage());
        }
    }
}
