package com.pymes.crm.monitoreo;

/** Gravedad de un evento del registro de auditoría. */
public enum Nivel {
    /** Funcionamiento normal (peticiones exitosas, inicio de sesión correcto). */
    INFO,
    /** Algo que merece atención (login fallido, acceso sin permiso, venta rechazada). */
    ALERTA,
    /** Posible ataque (fuerza bruta, cuenta bloqueada, intento de leer archivos internos). */
    CRITICO
}
