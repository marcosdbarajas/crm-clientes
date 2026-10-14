package com.pymes.crm.repositorio;

import com.pymes.crm.modelo.Cliente;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/** Almacena los clientes en memoria (suficiente para la demostración). */
public class ClienteRepositorio {

    private final Map<Long, Cliente> clientes = new ConcurrentHashMap<>();
    private final AtomicLong secuencia = new AtomicLong();

    public Cliente guardar(Cliente cliente) {
        Cliente conId = cliente.conId(secuencia.incrementAndGet());
        clientes.put(conId.id(), conId);
        return conId;
    }

    public List<Cliente> listar() {
        List<Cliente> lista = new ArrayList<>(clientes.values());
        lista.sort(Comparator.comparingLong(Cliente::id));
        return lista;
    }

    public Optional<Cliente> buscarPorEmail(String email) {
        return clientes.values().stream()
                .filter(c -> c.email().equalsIgnoreCase(email.trim()))
                .findFirst();
    }

    public boolean eliminar(long id) {
        return clientes.remove(id) != null;
    }

    public void limpiar() {
        clientes.clear();
        secuencia.set(0);
    }
}
