package com.pymes.crm.web;

import com.pymes.crm.modelo.Cliente;
import com.pymes.crm.modelo.Producto;
import com.pymes.crm.modelo.Venta;
import com.pymes.crm.monitoreo.Evento;
import com.pymes.crm.monitoreo.Metricas;
import com.pymes.crm.monitoreo.Nivel;
import com.pymes.crm.seguridad.Sesion;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Conversión mínima a JSON, sin librerías externas. */
final class Json {

    private Json() {
    }

    static String salud() {
        return "{\"estado\":\"ok\"}";
    }

    static String cliente(Cliente c) {
        return "{\"id\":" + c.id()
                + ",\"nombre\":" + texto(c.nombre())
                + ",\"email\":" + texto(c.email())
                + ",\"telefono\":" + texto(c.telefono())
                + ",\"empresa\":" + texto(c.empresa())
                + ",\"valorOportunidad\":" + c.valorOportunidad().toPlainString() + "}";
    }

    static String producto(Producto p) {
        return "{\"id\":" + p.id()
                + ",\"nombre\":" + texto(p.nombre())
                + ",\"precio\":" + p.precio().toPlainString()
                + ",\"stock\":" + p.stock() + "}";
    }

    static String venta(Venta v) {
        return "{\"id\":" + v.id()
                + ",\"productoId\":" + v.productoId()
                + ",\"producto\":" + texto(v.producto())
                + ",\"cantidad\":" + v.cantidad()
                + ",\"total\":" + v.total().toPlainString()
                + ",\"vendedor\":" + texto(v.vendedor()) + "}";
    }

    static String sesion(Sesion s, boolean incluirToken) {
        return "{" + (incluirToken ? "\"token\":" + texto(s.token()) + "," : "")
                + "\"usuario\":" + texto(s.usuario())
                + ",\"rol\":" + texto(s.rol().name()) + "}";
    }

    static String resumen(int clientes, BigDecimal oportunidades, int ventas, BigDecimal totalVentas) {
        return "{\"clientes\":" + clientes
                + ",\"totalOportunidades\":" + oportunidades.toPlainString()
                + ",\"ventas\":" + ventas
                + ",\"totalVentas\":" + totalVentas.toPlainString() + "}";
    }

    static String evento(Evento e) {
        return "{\"id\":" + e.id()
                + ",\"fecha\":" + texto(e.fecha().toString())
                + ",\"nivel\":" + texto(e.nivel().name())
                + ",\"tipo\":" + texto(e.tipo())
                + ",\"usuario\":" + texto(e.usuario())
                + ",\"ip\":" + texto(e.ip())
                + ",\"metodo\":" + texto(e.metodo())
                + ",\"ruta\":" + texto(e.ruta())
                + ",\"codigo\":" + e.codigo()
                + ",\"ms\":" + e.ms()
                + ",\"detalle\":" + texto(e.detalle()) + "}";
    }

    static String resumenMonitoreo(Metricas m, Instant ahora, int sesiones, int eventosRegistro, String archivo) {
        Runtime rt = Runtime.getRuntime();
        long peticiones = m.peticiones();
        long errores4xx = m.porCodigo().entrySet().stream().filter(c -> c.getKey() >= 400 && c.getKey() < 500)
                .mapToLong(Map.Entry::getValue).sum();
        long errores5xx = m.porCodigo().entrySet().stream().filter(c -> c.getKey() >= 500)
                .mapToLong(Map.Entry::getValue).sum();
        String serie = Arrays.stream(m.porMinuto(ahora, 15)).mapToObj(String::valueOf)
                .collect(Collectors.joining(",", "[", "]"));
        return "{\"inicio\":" + texto(m.inicio().toString())
                + ",\"segundosActivo\":" + (ahora.getEpochSecond() - m.inicio().getEpochSecond())
                + ",\"peticiones\":" + peticiones
                + ",\"latenciaPromedioMs\":" + (peticiones == 0 ? 0 : Math.round((double) m.sumaMs() / peticiones))
                + ",\"errores4xx\":" + errores4xx
                + ",\"errores5xx\":" + errores5xx
                + ",\"alertas\":" + m.eventos(Nivel.ALERTA)
                + ",\"criticos\":" + m.eventos(Nivel.CRITICO)
                + ",\"loginsFallidos\":" + m.eventos("LOGIN_FALLIDO")
                + ",\"fuerzaBruta\":" + m.eventos("FUERZA_BRUTA")
                + ",\"cuentasBloqueadas\":" + m.eventos("CUENTA_BLOQUEADA")
                + ",\"accesosDenegados\":" + (m.eventos("ACCESO_DENEGADO") + m.eventos("ACCESO_NO_AUTENTICADO"))
                + ",\"recorridoRutas\":" + m.eventos("RECORRIDO_DE_RUTAS")
                + ",\"sesionesActivas\":" + sesiones
                + ",\"memoriaUsadaMb\":" + (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024)
                + ",\"memoriaMaximaMb\":" + rt.maxMemory() / (1024 * 1024)
                + ",\"peticionesPorMinuto\":" + serie
                + ",\"eventosEnRegistro\":" + eventosRegistro
                + ",\"archivoRegistro\":" + texto(archivo) + "}";
    }

    static <T> String lista(List<T> elementos, Function<T, String> conversor) {
        return elementos.stream().map(conversor).collect(Collectors.joining(",", "[", "]"));
    }

    static String error(String mensaje) {
        return "{\"error\":" + texto(mensaje) + "}";
    }

    static String texto(String valor) {
        StringBuilder sb = new StringBuilder("\"");
        for (char ch : valor.toCharArray()) {
            switch (ch) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (ch < 0x20) {
                        sb.append(String.format("\\u%04x", (int) ch));
                    } else {
                        sb.append(ch);
                    }
                }
            }
        }
        return sb.append('"').toString();
    }
}
