package com.pymes.crm.modelo;

import java.math.BigDecimal;

/** Venta registrada: descuenta unidades del inventario. */
public record Venta(long id, long productoId, String producto, int cantidad,
                    BigDecimal total, String vendedor) {

    public Venta conId(long nuevoId) {
        return new Venta(nuevoId, productoId, producto, cantidad, total, vendedor);
    }
}
