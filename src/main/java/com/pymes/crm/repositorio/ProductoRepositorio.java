package com.pymes.crm.repositorio;

import com.pymes.crm.modelo.Producto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Inventario en memoria. */
public class ProductoRepositorio {

    private final Map<Long, Producto> productos = new ConcurrentHashMap<>();

    /** Inventario de demostración: el teclado tiene exactamente 6 unidades en bodega. */
    public static ProductoRepositorio conInventarioDemo() {
        ProductoRepositorio repo = new ProductoRepositorio();
        repo.cargarInventarioDemo();
        return repo;
    }

    public void cargarInventarioDemo() {
        productos.clear();
        guardar(new Producto(1, "Teclado inalámbrico", new BigDecimal("85000"), 6));
        guardar(new Producto(2, "Mouse óptico", new BigDecimal("35000"), 15));
        guardar(new Producto(3, "Monitor 24 pulgadas", new BigDecimal("650000"), 3));
        guardar(new Producto(4, "Impresora multifuncional", new BigDecimal("820000"), 2));
    }

    public void guardar(Producto producto) {
        productos.put(producto.id(), producto);
    }

    public Optional<Producto> buscarPorId(long id) {
        return Optional.ofNullable(productos.get(id));
    }

    public List<Producto> listar() {
        List<Producto> lista = new ArrayList<>(productos.values());
        lista.sort(Comparator.comparingLong(Producto::id));
        return lista;
    }
}
