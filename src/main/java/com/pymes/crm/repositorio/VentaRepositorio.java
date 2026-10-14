package com.pymes.crm.repositorio;

import com.pymes.crm.modelo.Venta;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;

/** Historial de ventas en memoria. */
public class VentaRepositorio {

    private final List<Venta> ventas = new CopyOnWriteArrayList<>();
    private final AtomicLong secuencia = new AtomicLong();

    public Venta guardar(Venta venta) {
        Venta conId = venta.conId(secuencia.incrementAndGet());
        ventas.add(conId);
        return conId;
    }

    public List<Venta> listar() {
        return List.copyOf(ventas);
    }

    public void limpiar() {
        ventas.clear();
        secuencia.set(0);
    }
}
