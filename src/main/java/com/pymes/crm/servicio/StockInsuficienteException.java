package com.pymes.crm.servicio;

/** Se pide vender más unidades de las que hay en bodega (HTTP 409). */
public class StockInsuficienteException extends RuntimeException {

    public StockInsuficienteException(String mensaje) {
        super(mensaje);
    }
}
