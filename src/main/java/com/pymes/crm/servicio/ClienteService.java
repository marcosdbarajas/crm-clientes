package com.pymes.crm.servicio;

import com.pymes.crm.modelo.Cliente;
import com.pymes.crm.repositorio.ClienteRepositorio;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

/** Casos de uso del CRM: registrar, consultar, buscar y eliminar clientes. */
public class ClienteService {

    private final ClienteRepositorio repositorio;
    private final ValidadorCliente validador;

    public ClienteService(ClienteRepositorio repositorio, ValidadorCliente validador) {
        this.repositorio = repositorio;
        this.validador = validador;
    }

    public Cliente registrar(Cliente cliente) {
        validador.validar(cliente);
        if (repositorio.buscarPorEmail(cliente.email()).isPresent()) {
            throw new ValidacionException("Ya existe un cliente con el correo " + cliente.email().trim());
        }
        Cliente normalizado = new Cliente(0, cliente.nombre().trim(),
                cliente.email().trim().toLowerCase(Locale.ROOT), cliente.telefono().trim(),
                cliente.empresa().trim(), cliente.valorOportunidad());
        return repositorio.guardar(normalizado);
    }

    public List<Cliente> listar() {
        return repositorio.listar();
    }

    /** Busca por nombre del contacto o por empresa, sin distinguir mayúsculas. */
    public List<Cliente> buscar(String texto) {
        if (texto == null || texto.isBlank()) {
            return listar();
        }
        String filtro = texto.trim().toLowerCase(Locale.ROOT);
        return repositorio.listar().stream()
                .filter(c -> c.nombre().toLowerCase(Locale.ROOT).contains(filtro)
                        || c.empresa().toLowerCase(Locale.ROOT).contains(filtro))
                .toList();
    }

    public void eliminar(long id) {
        if (!repositorio.eliminar(id)) {
            throw new ValidacionException("No existe un cliente con id " + id);
        }
    }

    /** Suma el valor de todas las oportunidades de venta registradas. */
    public BigDecimal totalOportunidades() {
        return repositorio.listar().stream()
                .map(Cliente::valorOportunidad)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
