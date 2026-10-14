package com.pymes.crm;

import com.pymes.crm.web.CrmServidor;

/**
 * Punto de entrada: {@code java -jar target/crm-pymes-1.0.0.jar [puerto]}.
 * Con la variable de entorno CRM_MODO_PRUEBAS=1 se habilita el reinicio de datos para las pruebas E2E.
 */
public class App {

    public static void main(String[] args) throws Exception {
        int puerto = args.length > 0 ? Integer.parseInt(args[0]) : 8080;
        boolean modoPruebas = "1".equals(System.getenv("CRM_MODO_PRUEBAS"));
        CrmServidor servidor = new CrmServidor(new Aplicacion(), modoPruebas);
        int real = servidor.iniciar(puerto);
        System.out.println("CRM PyMEs escuchando en http://localhost:" + real
                + (modoPruebas ? " (modo pruebas)" : ""));
        Runtime.getRuntime().addShutdownHook(new Thread(servidor::detener));
    }
}
