package com.pymes.crm.seguridad;

/**
 * Usuario que puede iniciar sesión. Nunca se guarda la contraseña, solo su hash.
 *
 * @param usuario         nombre de usuario (en minúsculas)
 * @param hashContrasena  hash PBKDF2 con sal (ver {@link HashContrasena})
 * @param rol             rol que determina sus permisos
 */
public record Usuario(String usuario, String hashContrasena, Rol rol) {
}
