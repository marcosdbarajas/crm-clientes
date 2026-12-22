package com.pymes.crm.servicio;

import com.pymes.crm.modelo.Venta;
import com.pymes.crm.repositorio.ProductoRepositorio;
import com.pymes.crm.repositorio.VentaRepositorio;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Manejo de datos - Inventario y ventas (InventarioService)")
class InventarioServiceTest {

    private static final long TECLADO = 1; // 6 unidades en bodega, $85.000 c/u

    private InventarioService inventario;

    @BeforeEach
    void preparar() {
        inventario = new InventarioService(ProductoRepositorio.conInventarioDemo(), new VentaRepositorio());
    }

    private int stockTeclado() {
        return inventario.listarProductos().get(0).stock();
    }

    @Nested
    @DisplayName("Ventas válidas")
    class Validas {

        @Test
        @DisplayName("Vender 2 de 6 descuenta el stock y calcula el total")
        void ventaValida() {
            Venta venta = inventario.vender(TECLADO, 2, "vendedor");
            assertAll(
                    () -> assertEquals(new BigDecimal("170000"), venta.total()),
                    () -> assertEquals(4, stockTeclado()),
                    () -> assertEquals(1, inventario.listarVentas().size()));
        }

        @Test
        @DisplayName("Valor límite: vender exactamente las 6 unidades deja el stock en 0")
        void venderTodoElStock() {
            inventario.vender(TECLADO, 6, "vendedor");
            assertEquals(0, stockTeclado());
        }
    }

    @Nested
    @DisplayName("Ventas que NO se deben realizar")
    class Invalidas {

        @Test
        @DisplayName("Vender 8 productos cuando solo hay 6 en bodega es rechazado")
        void venderMasQueElStock() {
            StockInsuficienteException error = assertThrows(StockInsuficienteException.class,
                    () -> inventario.vender(TECLADO, 8, "vendedor"));
            assertEquals("Stock insuficiente para Teclado inalámbrico: solicitadas 8, disponibles 6",
                    error.getMessage());
            // El inventario no cambia y no se registra ninguna venta
            assertEquals(6, stockTeclado());
            assertTrue(inventario.listarVentas().isEmpty());
        }

        @Test
        @DisplayName("Valor límite: con 6 en bodega, pedir 7 ya es rechazado")
        void venderUnaMasQueElStock() {
            assertThrows(StockInsuficienteException.class, () -> inventario.vender(TECLADO, 7, "vendedor"));
            assertEquals(6, stockTeclado());
        }

        @Test
        @DisplayName("Tras agotar el stock, una nueva venta es rechazada")
        void ventaConStockAgotado() {
            inventario.vender(TECLADO, 6, "vendedor");
            assertThrows(StockInsuficienteException.class, () -> inventario.vender(TECLADO, 1, "vendedor"));
            assertEquals(0, stockTeclado());
        }

        @ParameterizedTest(name = "rechaza la cantidad {0}")
        @ValueSource(ints = {0, -1, -8})
        @DisplayName("Cantidades cero o negativas son rechazadas")
        void cantidadesInvalidas(int cantidad) {
            ValidacionException error = assertThrows(ValidacionException.class,
                    () -> inventario.vender(TECLADO, cantidad, "vendedor"));
            assertEquals("La cantidad debe ser mayor que cero", error.getMessage());
            assertEquals(6, stockTeclado());
        }

        @Test
        @DisplayName("Un producto inexistente es rechazado")
        void productoInexistente() {
            assertThrows(ValidacionException.class, () -> inventario.vender(99, 1, "vendedor"));
        }
    }

    @Nested
    @DisplayName("Reabastecimiento (lo ejecuta el Agente Asesor con aprobación del administrador)")
    class Reabastecimiento {

        @Test
        @DisplayName("Ingresar 10 teclados con 6 en bodega deja 16")
        void sumaAlStock() {
            assertEquals(16, inventario.reabastecer(TECLADO, 10).stock());
            assertEquals(16, stockTeclado());
        }

        @Test
        @DisplayName("Después de agotar el stock, reabastecer permite volver a vender")
        void reabastecerDespuesDeAgotar() {
            inventario.vender(TECLADO, 6, "vendedor");
            inventario.reabastecer(TECLADO, 3);
            inventario.vender(TECLADO, 3, "vendedor");
            assertEquals(0, stockTeclado());
        }

        @ParameterizedTest(name = "cantidad {0} -> rechazada")
        @ValueSource(ints = {0, -5, 1001})
        @DisplayName("Cantidades fuera de 1..1000 se rechazan y el stock no cambia")
        void cantidadesInvalidas(int cantidad) {
            assertThrows(ValidacionException.class, () -> inventario.reabastecer(TECLADO, cantidad));
            assertEquals(6, stockTeclado());
        }

        @Test
        @DisplayName("Producto inexistente: se rechaza")
        void productoInexistente() {
            ValidacionException e = assertThrows(ValidacionException.class, () -> inventario.reabastecer(99, 5));
            assertEquals("No existe un producto con id 99", e.getMessage());
        }
    }

    @Test
    @DisplayName("Concurrencia: 10 ventas simultáneas de 1 unidad con 6 en bodega -> solo 6 se realizan")
    void ventasSimultaneas() throws InterruptedException {
        ExecutorService hilos = Executors.newFixedThreadPool(10);
        CountDownLatch salida = new CountDownLatch(1);
        AtomicInteger exitosas = new AtomicInteger();
        AtomicInteger rechazadas = new AtomicInteger();
        for (int i = 0; i < 10; i++) {
            hilos.submit(() -> {
                try {
                    salida.await();
                    inventario.vender(TECLADO, 1, "vendedor");
                    exitosas.incrementAndGet();
                } catch (StockInsuficienteException e) {
                    rechazadas.incrementAndGet();
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            });
        }
        salida.countDown(); // todas las ventas arrancan a la vez
        hilos.shutdown();
        assertTrue(hilos.awaitTermination(10, TimeUnit.SECONDS));
        assertAll(
                () -> assertEquals(6, exitosas.get()),
                () -> assertEquals(4, rechazadas.get()),
                () -> assertEquals(0, stockTeclado(), "el stock nunca queda negativo"));
    }
}
