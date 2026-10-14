package com.pymes.crm.modelo;

import java.math.BigDecimal;

/**
 * Producto del inventario (bodega).
 *
 * @param id     identificador
 * @param nombre nombre del producto
 * @param precio precio unitario en pesos (COP)
 * @param stock  unidades disponibles en bodega
 */
public record Producto(long id, String nombre, BigDecimal precio, int stock) {

    public Producto conStock(int nuevoStock) {
        return new Producto(id, nombre, precio, nuevoStock);
    }
}
