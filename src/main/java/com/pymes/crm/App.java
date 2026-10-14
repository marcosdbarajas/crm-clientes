package com.pymes.crm;

import com.pymes.crm.repositorio.ClienteRepositorio;
import com.pymes.crm.servicio.ClienteService;
import com.pymes.crm.servicio.ValidadorCliente;
import com.pymes.crm.web.CrmServidor;

/** Punto de entrada: java -jar target/crm-pymes-1.0.0.jar [puerto] */
public class App {

    public static void main(String[] args) throws Exception {
        int puerto = args.length > 0 ? Integer.parseInt(args[0]) : 8080;
        ClienteService servicio = new ClienteService(new ClienteRepositorio(), new ValidadorCliente());
        CrmServidor servidor = new CrmServidor(servicio);
        int real = servidor.iniciar(puerto);
        System.out.println("CRM PyMEs escuchando en http://localhost:" + real);
        Runtime.getRuntime().addShutdownHook(new Thread(servidor::detener));
    }
}
