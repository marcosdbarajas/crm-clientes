package com.pymes.crm.monitoreo;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;

/** Convierte las métricas al formato de texto que lee Prometheus (endpoint /metrics). */
public final class FormatoPrometheus {

    private FormatoPrometheus() {
    }

    /** @param negocio métricas del negocio (clientes, stock, ventas...) como nombre -> valor */
    public static String generar(Metricas m, Map<String, Double> negocio, Instant ahora) {
        return generar(m, negocio, Map.of(), ahora);
    }

    /**
     * @param stockPorProducto unidades en bodega de cada producto (nombre -> stock); se publica como
     *                         {@code crm_producto_stock_unidades{producto="..."}}
     */
    public static String generar(Metricas m, Map<String, Double> negocio, Map<String, Double> stockPorProducto,
                                 Instant ahora) {
        StringBuilder sb = new StringBuilder(generarBase(m, negocio, ahora));
        if (!stockPorProducto.isEmpty()) {
            metrica(sb, "crm_producto_stock_unidades", "gauge", "Unidades en bodega de cada producto");
            stockPorProducto.forEach((producto, stock) ->
                    linea(sb, "crm_producto_stock_unidades", "{producto=\"" + etiqueta(producto) + "\"}", stock));
        }
        return sb.toString();
    }

    /** Escapa una etiqueta según el formato de Prometheus (barra invertida, comillas y saltos de línea). */
    static String etiqueta(String valor) {
        return valor.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n");
    }

    private static String generarBase(Metricas m, Map<String, Double> negocio, Instant ahora) {
        StringBuilder sb = new StringBuilder();
        Runtime rt = Runtime.getRuntime();

        metrica(sb, "crm_inicio_timestamp_segundos", "gauge", "Momento en que se encendió la aplicación (epoch)");
        linea(sb, "crm_inicio_timestamp_segundos", "", m.inicio().getEpochSecond());
        metrica(sb, "crm_tiempo_activo_segundos", "gauge", "Segundos que lleva encendida la aplicación");
        linea(sb, "crm_tiempo_activo_segundos", "", ahora.getEpochSecond() - m.inicio().getEpochSecond());

        metrica(sb, "crm_http_peticiones_total", "counter", "Peticiones HTTP atendidas por código de respuesta");
        m.porCodigo().forEach((codigo, n) -> linea(sb, "crm_http_peticiones_total", "{codigo=\"" + codigo + "\"}", n));

        metrica(sb, "crm_http_duracion_segundos", "histogram", "Tiempo de respuesta de las peticiones");
        for (int i = 0; i < Metricas.LIMITES.length; i++) {
            linea(sb, "crm_http_duracion_segundos_bucket", "{le=\"" + Metricas.LIMITES[i] + "\"}", m.histograma(i));
        }
        linea(sb, "crm_http_duracion_segundos_bucket", "{le=\"+Inf\"}", m.peticiones());
        linea(sb, "crm_http_duracion_segundos_sum", "", m.sumaMs() / 1000.0);
        linea(sb, "crm_http_duracion_segundos_count", "", m.peticiones());

        metrica(sb, "crm_eventos_nivel_total", "counter", "Eventos del registro de auditoría por nivel de gravedad");
        for (Nivel n : Nivel.values()) {
            linea(sb, "crm_eventos_nivel_total", "{nivel=\"" + n + "\"}", m.eventos(n));
        }
        metrica(sb, "crm_eventos_total", "counter", "Eventos del registro de auditoría por tipo");
        m.porTipo().forEach((tipo, n) -> linea(sb, "crm_eventos_total", "{tipo=\"" + tipo + "\"}", n));

        metrica(sb, "crm_jvm_memoria_bytes", "gauge", "Memoria de la máquina virtual de Java");
        linea(sb, "crm_jvm_memoria_bytes", "{tipo=\"usada\"}", rt.totalMemory() - rt.freeMemory());
        linea(sb, "crm_jvm_memoria_bytes", "{tipo=\"maxima\"}", rt.maxMemory());

        negocio.forEach((nombre, valor) -> {
            metrica(sb, nombre, "gauge", "Métrica del negocio");
            linea(sb, nombre, "", valor);
        });
        return sb.toString();
    }

    private static void metrica(StringBuilder sb, String nombre, String tipo, String ayuda) {
        sb.append("# HELP ").append(nombre).append(' ').append(ayuda).append('\n');
        sb.append("# TYPE ").append(nombre).append(' ').append(tipo).append('\n');
    }

    private static void linea(StringBuilder sb, String nombre, String etiquetas, double valor) {
        String texto = valor == Math.rint(valor) && !Double.isInfinite(valor)
                ? String.valueOf((long) valor) : String.format(Locale.ROOT, "%.6f", valor);
        sb.append(nombre).append(etiquetas).append(' ').append(texto).append('\n');
    }
}
