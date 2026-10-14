package com.pymes.crm.monitoreo;

import java.time.Instant;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.LongAdder;

/** Contadores del funcionamiento de la app: alimentan el panel y el endpoint /metrics de Prometheus. */
public class Metricas {

    /** Límites (en segundos) de los grupos del histograma de tiempos de respuesta. */
    static final double[] LIMITES = {0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5};

    /**
     * Tipos de evento que se publican desde el encendido con valor 0. Prometheus necesita ver el contador
     * en 0 antes del primer ataque: si la serie nace directamente en 1, increase() no detecta el cambio.
     */
    static final String[] TIPOS_VIGILADOS = {"LOGIN_OK", "LOGIN_FALLIDO", "FUERZA_BRUTA", "CUENTA_BLOQUEADA",
            "RECORRIDO_DE_RUTAS", "ACCESO_NO_AUTENTICADO", "ACCESO_DENEGADO", "VENTA_RECHAZADA", "ERROR_SERVIDOR"};

    private final Instant inicio;
    private final LongAdder peticiones = new LongAdder();
    private final LongAdder sumaMs = new LongAdder();
    private final LongAdder[] histograma = new LongAdder[LIMITES.length];
    private final Map<Integer, LongAdder> porCodigo = new ConcurrentHashMap<>();
    private final Map<String, LongAdder> porTipo = new ConcurrentHashMap<>();
    private final Map<Nivel, LongAdder> porNivel = new ConcurrentHashMap<>();
    private final Map<Long, AtomicLong> porMinuto = new ConcurrentHashMap<>();

    public Metricas(Instant inicio) {
        this.inicio = inicio;
        for (String tipo : TIPOS_VIGILADOS) {
            porTipo.put(tipo, new LongAdder());
        }
        for (int i = 0; i < histograma.length; i++) {
            histograma[i] = new LongAdder();
        }
    }

    void contar(Evento e) {
        porTipo.computeIfAbsent(e.tipo(), t -> new LongAdder()).increment();
        porNivel.computeIfAbsent(e.nivel(), n -> new LongAdder()).increment();
        if (e.codigo() == 0) {
            return; // eventos del sistema (inicio, apagado): no son peticiones
        }
        peticiones.increment();
        sumaMs.add(e.ms());
        porCodigo.computeIfAbsent(e.codigo(), c -> new LongAdder()).increment();
        double segundos = e.ms() / 1000.0;
        for (int i = 0; i < LIMITES.length; i++) {
            if (segundos <= LIMITES[i]) {
                histograma[i].increment();
            }
        }
        long minuto = e.fecha().getEpochSecond() / 60;
        porMinuto.computeIfAbsent(minuto, m -> new AtomicLong()).incrementAndGet();
        porMinuto.keySet().removeIf(m -> m < minuto - 60);
    }

    public Instant inicio() { return inicio; }

    public long peticiones() { return peticiones.sum(); }

    public long sumaMs() { return sumaMs.sum(); }

    public long histograma(int i) { return histograma[i].sum(); }

    public long eventos(String tipo) {
        LongAdder c = porTipo.get(tipo);
        return c == null ? 0 : c.sum();
    }

    public long eventos(Nivel nivel) {
        LongAdder c = porNivel.get(nivel);
        return c == null ? 0 : c.sum();
    }

    public Map<String, Long> porTipo() {
        Map<String, Long> copia = new TreeMap<>();
        porTipo.forEach((k, v) -> copia.put(k, v.sum()));
        return copia;
    }

    public Map<Integer, Long> porCodigo() {
        Map<Integer, Long> copia = new TreeMap<>();
        porCodigo.forEach((k, v) -> copia.put(k, v.sum()));
        return copia;
    }

    /** Peticiones de cada uno de los últimos {@code minutos} minutos (el último es el minuto actual). */
    public long[] porMinuto(Instant ahora, int minutos) {
        long actual = ahora.getEpochSecond() / 60;
        long[] serie = new long[minutos];
        for (int i = 0; i < minutos; i++) {
            AtomicLong c = porMinuto.get(actual - (minutos - 1 - i));
            serie[i] = c == null ? 0 : c.get();
        }
        return serie;
    }
}
