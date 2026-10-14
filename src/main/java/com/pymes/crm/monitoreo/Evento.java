package com.pymes.crm.monitoreo;

import java.time.Instant;

/**
 * Evento registrado por el monitoreo.
 *
 * @param id      número consecutivo (permite pedir solo los eventos nuevos)
 * @param fecha   momento en que ocurrió
 * @param nivel   gravedad
 * @param tipo    categoría (PETICION, LOGIN_FALLIDO, FUERZA_BRUTA, APP_INICIADA...)
 * @param usuario usuario autenticado o intentado ("-" si no aplica)
 * @param ip      dirección de origen
 * @param metodo  método HTTP ("-" para eventos del sistema)
 * @param ruta    ruta solicitada
 * @param codigo  código HTTP de la respuesta (0 si no aplica)
 * @param ms      tiempo de respuesta en milisegundos
 * @param detalle descripción legible
 */
public record Evento(long id, Instant fecha, Nivel nivel, String tipo, String usuario, String ip,
                     String metodo, String ruta, int codigo, long ms, String detalle) {

    public Evento conId(long nuevoId) {
        return new Evento(nuevoId, fecha, nivel, tipo, usuario, ip, metodo, ruta, codigo, ms, detalle);
    }

    public boolean esDeSeguridad() {
        return nivel != Nivel.INFO || tipo.startsWith("LOGIN") || tipo.startsWith("SESION");
    }
}
