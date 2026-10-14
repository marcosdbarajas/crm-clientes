package com.pymes.crm.seguridad;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Usuarios registrados en el CRM (en memoria). */
public class UsuarioRepositorio {

    /** Credenciales de demostración (solo para la exposición académica). */
    public static final String ADMIN = "admin";
    public static final String CLAVE_ADMIN = "Admin2026*";
    public static final String VENDEDOR = "vendedor";
    public static final String CLAVE_VENDEDOR = "Vendedor2026*";

    private final Map<String, Usuario> usuarios = new ConcurrentHashMap<>();

    public static UsuarioRepositorio conUsuariosDemo() {
        UsuarioRepositorio repo = new UsuarioRepositorio();
        repo.registrar(ADMIN, CLAVE_ADMIN, Rol.ADMIN);
        repo.registrar(VENDEDOR, CLAVE_VENDEDOR, Rol.VENDEDOR);
        return repo;
    }

    public void registrar(String usuario, String contrasena, Rol rol) {
        String clave = usuario.trim().toLowerCase(Locale.ROOT);
        usuarios.put(clave, new Usuario(clave, HashContrasena.generar(contrasena), rol));
    }

    public Optional<Usuario> buscar(String usuario) {
        return Optional.ofNullable(usuarios.get(usuario.trim().toLowerCase(Locale.ROOT)));
    }
}
