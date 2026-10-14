package com.pymes.crm;

import com.pymes.crm.monitoreo.Monitor;
import com.pymes.crm.monitoreo.RegistroEventos;
import com.pymes.crm.repositorio.ClienteRepositorio;
import com.pymes.crm.repositorio.ProductoRepositorio;
import com.pymes.crm.repositorio.VentaRepositorio;
import com.pymes.crm.seguridad.AuthService;
import com.pymes.crm.seguridad.UsuarioRepositorio;
import com.pymes.crm.servicio.ClienteService;
import com.pymes.crm.servicio.InventarioService;
import com.pymes.crm.servicio.ValidadorCliente;

import java.nio.file.Path;
import java.time.Clock;

/** Arma todos los componentes del CRM (raíz de composición). */
public class Aplicacion {

    private final ClienteRepositorio clientes = new ClienteRepositorio();
    private final ProductoRepositorio productos = ProductoRepositorio.conInventarioDemo();
    private final VentaRepositorio ventas = new VentaRepositorio();
    private final ClienteService clienteService = new ClienteService(clientes, new ValidadorCliente());
    private final InventarioService inventario = new InventarioService(productos, ventas);
    private final AuthService auth;
    private final Monitor monitor;

    /** Aplicación con registro de auditoría solo en memoria (pruebas). */
    public Aplicacion() {
        this(Clock.systemUTC(), null);
    }

    /** @param archivoRegistro archivo donde se persiste el registro de auditoría, o null para solo memoria */
    public Aplicacion(Clock reloj, Path archivoRegistro) {
        this.auth = new AuthService(UsuarioRepositorio.conUsuariosDemo(), reloj);
        this.monitor = new Monitor(new RegistroEventos(archivoRegistro), reloj);
    }

    public ClienteService clientes() {
        return clienteService;
    }

    public InventarioService inventario() {
        return inventario;
    }

    public AuthService auth() {
        return auth;
    }

    public Monitor monitor() {
        return monitor;
    }

    /** Vuelve a los datos iniciales: sin clientes ni ventas, inventario de demostración y sin sesiones. */
    public void reiniciar() {
        clientes.limpiar();
        productos.cargarInventarioDemo();
        ventas.limpiar();
        auth.reiniciar();
        monitor.reiniciarDeteccion();
    }
}
