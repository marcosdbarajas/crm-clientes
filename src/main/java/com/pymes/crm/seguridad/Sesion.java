package com.pymes.crm.seguridad;

import java.time.Instant;

/** Sesión activa de un usuario autenticado, identificada por un token aleatorio. */
public record Sesion(String token, String usuario, Rol rol, Instant expira) {
}
