package com.pymes.crm.monitoreo;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Monitoreo de la aplicación: clasifica cada petición, detecta posibles ataques y lo deja
 * todo en el registro de auditoría y en las métricas.
 */
public class Monitor {

    /** Intentos de login fallidos desde una misma IP que se consideran fuerza bruta. */
    public static final int UMBRAL_FUERZA_BRUTA = 5;
    public static final Duration VENTANA_FUERZA_BRUTA = Duration.ofMinutes(5);

    /** Datos de una petición atendida por el servidor. */
    public record Peticion(String ip, String metodo, String ruta, int codigo, long ms,
                           String usuario, String error) {
    }

    private final RegistroEventos registro;
    private final Metricas metricas;
    private final Clock reloj;
    private final Map<String, Deque<Instant>> fallosPorIp = new ConcurrentHashMap<>();

    public Monitor(RegistroEventos registro, Clock reloj) {
        this.registro = registro;
        this.reloj = reloj;
        this.metricas = new Metricas(reloj.instant());
    }

    public RegistroEventos registro() { return registro; }

    public Metricas metricas() { return metricas; }

    /** Las consultas del propio panel, /metrics y los archivos de estilos no se registran (sería ruido). */
    public static boolean debeRegistrar(String ruta) {
        if (ruta.startsWith("/api/monitoreo") || ruta.equals("/metrics") || ruta.equals("/favicon.ico")) {
            return false;
        }
        return !(ruta.endsWith(".css") || ruta.endsWith(".js") || ruta.endsWith(".svg")) || esRecorridoDeRutas(ruta);
    }

    /** Detecta "../" también cuando viene codificado (%2e%2e), como lo envían los atacantes. */
    public static boolean esRecorridoDeRutas(String ruta) {
        String r = ruta.toLowerCase(java.util.Locale.ROOT);
        return r.contains("..") || r.contains("%2e%2e") || r.contains("%2e.") || r.contains(".%2e");
    }

    /** Olvida los intentos fallidos por IP (reinicio de datos de prueba). El registro de auditoría NO se borra. */
    public void reiniciarDeteccion() {
        fallosPorIp.clear();
    }

    /** Evento del sistema: encendido, apagado, configuración. */
    public Evento sistema(String tipo, String detalle) {
        return guardar(new Evento(0, reloj.instant(), Nivel.INFO, tipo, "-", "-", "-", "-", 0, 0, detalle));
    }

    public Evento peticion(Peticion p) {
        String usuario = p.usuario() == null || p.usuario().isBlank() ? "-" : p.usuario();
        String error = p.error() == null ? "" : p.error();
        Nivel nivel = Nivel.INFO;
        String tipo = "PETICION";
        String detalle = "Respuesta " + p.codigo();

        if (esRecorridoDeRutas(p.ruta())) {
            nivel = Nivel.CRITICO;
            tipo = "RECORRIDO_DE_RUTAS";
            detalle = "Intento de leer archivos fuera de la carpeta pública";
        } else if (p.ruta().equals("/api/login")) {
            if (p.codigo() == 200) {
                tipo = "LOGIN_OK";
                detalle = "Inicio de sesión correcto";
            } else if (error.contains("bloqueada")) {
                nivel = Nivel.CRITICO;
                tipo = "CUENTA_BLOQUEADA";
                detalle = "Intento de entrar a una cuenta bloqueada por fuerza bruta";
            } else if (p.codigo() == 401) {
                nivel = Nivel.ALERTA;
                tipo = "LOGIN_FALLIDO";
                detalle = "Usuario o contraseña incorrectos";
            }
        } else if (p.ruta().equals("/api/productos/reabastecer") && p.codigo() == 200) {
            tipo = "REABASTECIMIENTO";
            detalle = "Ingreso de mercancía a la bodega";
        } else if (p.ruta().equals("/api/logout") && p.codigo() == 204) {
            tipo = "SESION_CERRADA";
            detalle = "Cierre de sesión";
        } else if (p.codigo() == 401) {
            nivel = Nivel.ALERTA;
            tipo = "ACCESO_NO_AUTENTICADO";
            detalle = error.isEmpty() ? "Acceso sin sesión válida" : error;
        } else if (p.codigo() == 403) {
            nivel = Nivel.ALERTA;
            tipo = "ACCESO_DENEGADO";
            detalle = "Acción sin permiso para su rol: " + p.metodo() + " " + p.ruta();
        } else if (p.codigo() == 409) {
            nivel = Nivel.ALERTA;
            tipo = "VENTA_RECHAZADA";
            detalle = error;
        } else if (p.codigo() >= 500) {
            nivel = Nivel.CRITICO;
            tipo = "ERROR_SERVIDOR";
            detalle = error.isEmpty() ? "Error interno" : error;
        } else if (p.codigo() >= 400) {
            tipo = "PETICION_RECHAZADA";
            detalle = error.isEmpty() ? "Respuesta " + p.codigo() : error;
        }

        Evento evento = guardar(new Evento(0, reloj.instant(), nivel, tipo, usuario, p.ip(), p.metodo(), p.ruta(),
                p.codigo(), p.ms(), detalle));
        if (tipo.equals("LOGIN_FALLIDO") || tipo.equals("CUENTA_BLOQUEADA")) {
            detectarFuerzaBruta(p.ip(), usuario);
        }
        return evento;
    }

    /** Cada 5 intentos fallidos en 5 minutos desde la misma IP se genera una alerta crítica. */
    private void detectarFuerzaBruta(String ip, String usuario) {
        Instant ahora = reloj.instant();
        Deque<Instant> fallos = fallosPorIp.computeIfAbsent(ip, k -> new ArrayDeque<>());
        int cantidad;
        synchronized (fallos) {
            fallos.addLast(ahora);
            while (!fallos.isEmpty() && fallos.peekFirst().isBefore(ahora.minus(VENTANA_FUERZA_BRUTA))) {
                fallos.removeFirst();
            }
            cantidad = fallos.size();
        }
        if (cantidad % UMBRAL_FUERZA_BRUTA == 0) {
            guardar(new Evento(0, ahora, Nivel.CRITICO, "FUERZA_BRUTA", usuario, ip, "POST", "/api/login", 0, 0,
                    "Posible ataque de fuerza bruta: " + cantidad + " intentos fallidos en 5 minutos desde " + ip));
        }
    }

    private Evento guardar(Evento evento) {
        Evento guardado = registro.registrar(evento);
        metricas.contar(guardado);
        return guardado;
    }
}
