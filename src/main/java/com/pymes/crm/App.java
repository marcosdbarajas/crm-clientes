package com.pymes.crm;

import com.pymes.crm.web.CrmServidor;

import java.nio.file.Path;
import java.time.Clock;

/**
 * Punto de entrada: {@code java -jar target/crm-pymes-1.0.0.jar [puerto]}.
 * <ul>
 *   <li>CRM_LOG_DIR: carpeta del registro de auditoría (por defecto "logs").</li>
 *   <li>CRM_MODO_PRUEBAS=1: habilita el reinicio de datos para las pruebas E2E.</li>
 * </ul>
 */
public class App {

    public static void main(String[] args) throws Exception {
        int puerto = args.length > 0 ? Integer.parseInt(args[0]) : 8080;
        boolean modoPruebas = "1".equals(System.getenv("CRM_MODO_PRUEBAS"));
        String carpeta = System.getenv().getOrDefault("CRM_LOG_DIR", "logs");
        Path registro = Path.of(carpeta, "auditoria.jsonl");

        Aplicacion app = new Aplicacion(Clock.systemUTC(), registro);
        CrmServidor servidor = new CrmServidor(app, modoPruebas);
        int real = servidor.iniciar(puerto);
        app.monitor().sistema("APP_INICIADA", "CRM PyMEs 1.0.0 encendido en el puerto " + real
                + " (Java " + Runtime.version() + ")" + (modoPruebas ? " en modo pruebas" : ""));
        System.out.println("CRM PyMEs escuchando en http://localhost:" + real
                + (modoPruebas ? " (modo pruebas)" : "") + " · registro: " + registro.toAbsolutePath());
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            app.monitor().sistema("APP_DETENIDA", "CRM PyMEs apagado");
            servidor.detener();
        }));
    }
}
