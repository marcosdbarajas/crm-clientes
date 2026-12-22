package com.pymes.crm.monitoreo;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Monitoreo - Detección de ataques y métricas (Monitor)")
class MonitorTest {

    private Monitor monitor;

    @BeforeEach
    void preparar() {
        monitor = new Monitor(new RegistroEventos(null), Clock.fixed(Instant.parse("2026-10-14T20:00:00Z"), ZoneOffset.UTC));
    }

    private Evento pedir(String metodo, String ruta, int codigo, String usuario, String error) {
        return monitor.peticion(new Monitor.Peticion("10.0.0.7", metodo, ruta, codigo, 8, usuario, error));
    }

    @ParameterizedTest(name = "{0} {1} -> {2} se clasifica como {3} ({4})")
    @CsvSource({
            "POST, /api/login, 200, LOGIN_OK, INFO",
            "POST, /api/login, 401, LOGIN_FALLIDO, ALERTA",
            "GET, /api/clientes, 401, ACCESO_NO_AUTENTICADO, ALERTA",
            "DELETE, /api/clientes/1, 403, ACCESO_DENEGADO, ALERTA",
            "POST, /api/ventas, 409, VENTA_RECHAZADA, ALERTA",
            "GET, /../../etc/passwd, 400, RECORRIDO_DE_RUTAS, CRITICO",
            "GET, /%2e%2e/%2E%2E/etc/passwd, 400, RECORRIDO_DE_RUTAS, CRITICO",
            "GET, /api/clientes, 500, ERROR_SERVIDOR, CRITICO",
            "POST, /api/clientes, 400, PETICION_RECHAZADA, INFO",
            "GET, /api/clientes, 200, PETICION, INFO",
            "POST, /api/productos/reabastecer, 200, REABASTECIMIENTO, INFO",
            "POST, /api/productos/reabastecer, 403, ACCESO_DENEGADO, ALERTA"
    })
    @DisplayName("Clasifica cada petición según su riesgo")
    void clasificaPeticiones(String metodo, String ruta, int codigo, String tipo, Nivel nivel) {
        Evento e = pedir(metodo, ruta, codigo, "admin", "");
        assertEquals(tipo, e.tipo());
        assertEquals(nivel, e.nivel());
    }

    @Test
    @DisplayName("5 logins fallidos desde la misma IP generan una alerta CRÍTICA de fuerza bruta")
    void detectaFuerzaBruta() {
        for (int i = 0; i < 4; i++) {
            pedir("POST", "/api/login", 401, "admin", "Usuario o contraseña incorrectos");
        }
        assertEquals(0, monitor.metricas().eventos("FUERZA_BRUTA"), "con 4 intentos todavía no hay alerta");
        pedir("POST", "/api/login", 401, "admin", "Usuario o contraseña incorrectos");
        assertEquals(1, monitor.metricas().eventos("FUERZA_BRUTA"));
        Evento alerta = monitor.registro().todos().get(5);
        assertEquals(Nivel.CRITICO, alerta.nivel());
        assertTrue(alerta.detalle().contains("5 intentos fallidos"), alerta.detalle());
    }

    @Test
    @DisplayName("Un intento sobre una cuenta bloqueada es CRÍTICO")
    void cuentaBloqueada() {
        Evento e = pedir("POST", "/api/login", 401, "admin", "Cuenta bloqueada por demasiados intentos fallidos");
        assertEquals("CUENTA_BLOQUEADA", e.tipo());
        assertEquals(Nivel.CRITICO, e.nivel());
    }

    @Test
    @DisplayName("Registra el encendido de la aplicación como evento del sistema")
    void encendido() {
        Evento e = monitor.sistema("APP_INICIADA", "CRM encendido en el puerto 8080");
        assertEquals("APP_INICIADA", e.tipo());
        assertEquals(0, monitor.metricas().peticiones(), "no cuenta como petición");
    }

    @Test
    @DisplayName("No registra las consultas del propio panel ni los archivos estáticos (evita ruido)")
    void filtraRuido() {
        assertFalse(Monitor.debeRegistrar("/api/monitoreo/eventos"));
        assertFalse(Monitor.debeRegistrar("/metrics"));
        assertFalse(Monitor.debeRegistrar("/styles.css"));
        assertTrue(Monitor.debeRegistrar("/api/login"));
        assertTrue(Monitor.debeRegistrar("/../app.js"), "un ataque con .js igual se registra");
    }

    @Test
    @DisplayName("Los contadores de seguridad existen en 0 desde el encendido (necesario para las alertas)")
    void contadoresEnCero() {
        String texto = FormatoPrometheus.generar(monitor.metricas(), Map.of(), Instant.parse("2026-10-14T20:00:00Z"));
        assertTrue(texto.contains("crm_eventos_total{tipo=\"FUERZA_BRUTA\"} 0"), texto);
        assertTrue(texto.contains("crm_eventos_total{tipo=\"RECORRIDO_DE_RUTAS\"} 0"));
    }

    @Test
    @DisplayName("Las métricas exportadas tienen el formato de Prometheus")
    void formatoPrometheus() {
        pedir("GET", "/api/clientes", 200, "admin", "");
        pedir("POST", "/api/login", 401, "admin", "");
        String texto = FormatoPrometheus.generar(monitor.metricas(), Map.of("crm_clientes_registrados", 3.0),
                Instant.parse("2026-10-14T20:01:00Z"));
        assertTrue(texto.contains("# TYPE crm_http_peticiones_total counter"));
        assertTrue(texto.contains("crm_http_peticiones_total{codigo=\"401\"} 1"));
        assertTrue(texto.contains("crm_eventos_total{tipo=\"LOGIN_FALLIDO\"} 1"));
        assertTrue(texto.contains("crm_http_duracion_segundos_count 2"));
        assertTrue(texto.contains("crm_tiempo_activo_segundos 60"));
        assertTrue(texto.contains("crm_clientes_registrados 3"));
    }

    @Test
    @DisplayName("Publica el stock de cada producto con su nombre como etiqueta (lo usa el Agente Vigía)")
    void stockPorProducto() {
        String texto = FormatoPrometheus.generar(monitor.metricas(), Map.of(),
                Map.of("Teclado inalámbrico", 6.0), Instant.parse("2026-10-14T20:00:00Z"));
        assertTrue(texto.contains("# TYPE crm_producto_stock_unidades gauge"), texto);
        assertTrue(texto.contains("crm_producto_stock_unidades{producto=\"Teclado inalámbrico\"} 6"), texto);
    }

    @Test
    @DisplayName("Escapa comillas y barras en las etiquetas para no romper el formato de Prometheus")
    void escapaEtiquetas() {
        assertEquals("Cable \\\"USB\\\" C\\\\A", FormatoPrometheus.etiqueta("Cable \"USB\" C\\A"));
    }

    @Test
    @DisplayName("Sin productos no se publica la métrica de stock por producto")
    void sinProductos() {
        String texto = FormatoPrometheus.generar(monitor.metricas(), Map.of(), Instant.parse("2026-10-14T20:00:00Z"));
        assertFalse(texto.contains("crm_producto_stock_unidades"));
    }
}
