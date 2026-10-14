package com.pymes.crm.servicio;

/** Se lanza cuando los datos de un cliente no cumplen las reglas del negocio. */
public class ValidacionException extends RuntimeException {

    public ValidacionException(String mensaje) {
        super(mensaje);
    }
}
