package com.pymes.crm.seguridad;

/** El usuario está autenticado pero no tiene permiso para la acción (HTTP 403). */
public class AutorizacionException extends RuntimeException {

    public AutorizacionException(String mensaje) {
        super(mensaje);
    }
}
