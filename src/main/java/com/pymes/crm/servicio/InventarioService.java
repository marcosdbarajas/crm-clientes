package com.pymes.crm.servicio;

import com.pymes.crm.modelo.Producto;
import com.pymes.crm.modelo.Venta;
import com.pymes.crm.repositorio.ProductoRepositorio;
import com.pymes.crm.repositorio.VentaRepositorio;

import java.math.BigDecimal;
import java.util.List;

/**
 * Manejo de datos del inventario: una venta solo se registra si hay unidades suficientes,
 * de modo que el stock nunca queda en números negativos.
 */
public class InventarioService {

    private final ProductoRepositorio productos;
    private final VentaRepositorio ventas;

    public InventarioService(ProductoRepositorio productos, VentaRepositorio ventas) {
        this.productos = productos;
        this.ventas = ventas;
    }

    public List<Producto> listarProductos() {
        return productos.listar();
    }

    public List<Venta> listarVentas() {
        return ventas.listar();
    }

    /**
     * Registra una venta y descuenta el stock. Es {@code synchronized} para que dos ventas
     * simultáneas no puedan vender la misma unidad dos veces.
     */
    public synchronized Venta vender(long productoId, int cantidad, String vendedor) {
        if (cantidad <= 0) {
            throw new ValidacionException("La cantidad debe ser mayor que cero");
        }
        Producto producto = productos.buscarPorId(productoId)
                .orElseThrow(() -> new ValidacionException("No existe un producto con id " + productoId));
        if (cantidad > producto.stock()) {
            throw new StockInsuficienteException("Stock insuficiente para " + producto.nombre()
                    + ": solicitadas " + cantidad + ", disponibles " + producto.stock());
        }
        productos.guardar(producto.conStock(producto.stock() - cantidad));
        BigDecimal total = producto.precio().multiply(BigDecimal.valueOf(cantidad));
        return ventas.guardar(new Venta(0, producto.id(), producto.nombre(), cantidad, total, vendedor));
    }

    /** Máximo de unidades que se pueden ingresar a bodega en un solo reabastecimiento. */
    public static final int MAXIMO_POR_REABASTECIMIENTO = 1000;

    /**
     * Ingresa mercancía a la bodega (la usa el Agente Asesor cuando el administrador aprueba su plan).
     * Es {@code synchronized} por la misma razón que {@link #vender}: no mezclar operaciones simultáneas.
     */
    public synchronized Producto reabastecer(long productoId, int cantidad) {
        if (cantidad <= 0 || cantidad > MAXIMO_POR_REABASTECIMIENTO) {
            throw new ValidacionException("La cantidad a reabastecer debe estar entre 1 y "
                    + MAXIMO_POR_REABASTECIMIENTO);
        }
        Producto producto = productos.buscarPorId(productoId)
                .orElseThrow(() -> new ValidacionException("No existe un producto con id " + productoId));
        Producto actualizado = producto.conStock(producto.stock() + cantidad);
        productos.guardar(actualizado);
        return actualizado;
    }
}
