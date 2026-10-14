package com.pymes.crm.modelo;

import java.math.BigDecimal;

/**
 * Cliente de una PyME registrado en el CRM.
 *
 * @param id               identificador único asignado por el repositorio
 * @param nombre           nombre completo del contacto
 * @param email            correo electrónico (único en el CRM)
 * @param telefono         celular (3xx) o fijo (60x) de 10 dígitos
 * @param empresa          empresa a la que pertenece el contacto
 * @param valorOportunidad valor estimado de la venta en pesos (COP)
 */
public record Cliente(long id, String nombre, String email, String telefono,
                      String empresa, BigDecimal valorOportunidad) {

    public Cliente conId(long nuevoId) {
        return new Cliente(nuevoId, nombre, email, telefono, empresa, valorOportunidad);
    }
}
