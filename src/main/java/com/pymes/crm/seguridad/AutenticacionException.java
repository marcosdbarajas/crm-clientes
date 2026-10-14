package com.pymes.crm.seguridad;

/** No se pudo confirmar la identidad del usuario (HTTP 401). */
public class AutenticacionException extends RuntimeException {

    public AutenticacionException(String mensaje) {
        super(mensaje);
    }
}
