package com.pymes.crm.seguridad;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Autenticación (¿quién eres?) y autorización (¿qué puedes hacer?) del CRM.
 *
 * <ul>
 *   <li>Mensaje genérico ante usuario o contraseña incorrectos: no revela cuál falló.</li>
 *   <li>Bloqueo temporal (15 min) de la cuenta tras {@value #MAX_INTENTOS} intentos fallidos seguidos.</li>
 *   <li>Token de sesión aleatorio (256 bits) que expira a los 30 minutos.</li>
 * </ul>
 */
public class AuthService {

    public static final int MAX_INTENTOS = 5;
    public static final Duration DURACION_SESION = Duration.ofMinutes(30);
    public static final Duration DURACION_BLOQUEO = Duration.ofMinutes(15);
    public static final String CREDENCIALES_INCORRECTAS = "Usuario o contraseña incorrectos";

    private final UsuarioRepositorio usuarios;
    private final Clock reloj;
    private final Map<String, Sesion> sesiones = new ConcurrentHashMap<>();
    private final Map<String, Integer> intentosFallidos = new ConcurrentHashMap<>();
    private final Map<String, java.time.Instant> ultimoFallo = new ConcurrentHashMap<>();
    private final SecureRandom aleatorio = new SecureRandom();

    public AuthService(UsuarioRepositorio usuarios, Clock reloj) {
        this.usuarios = usuarios;
        this.reloj = reloj;
    }

    public Sesion iniciarSesion(String usuario, String contrasena) {
        if (usuario == null || usuario.isBlank() || contrasena == null || contrasena.isEmpty()) {
            throw new AutenticacionException("Usuario y contraseña son obligatorios");
        }
        String clave = usuario.trim().toLowerCase(Locale.ROOT);
        if (intentosFallidos.getOrDefault(clave, 0) >= MAX_INTENTOS) {
            if (reloj.instant().isBefore(ultimoFallo.get(clave).plus(DURACION_BLOQUEO))) {
                throw new AutenticacionException("Cuenta bloqueada por demasiados intentos fallidos");
            }
            intentosFallidos.remove(clave); // pasó el tiempo de bloqueo: se permite intentar de nuevo
        }
        Optional<Usuario> encontrado = usuarios.buscar(clave);
        if (encontrado.isEmpty() || !HashContrasena.verificar(contrasena, encontrado.get().hashContrasena())) {
            intentosFallidos.merge(clave, 1, Integer::sum);
            ultimoFallo.put(clave, reloj.instant());
            throw new AutenticacionException(CREDENCIALES_INCORRECTAS);
        }
        intentosFallidos.remove(clave);
        Usuario u = encontrado.get();
        Sesion sesion = new Sesion(nuevoToken(), u.usuario(), u.rol(), reloj.instant().plus(DURACION_SESION));
        sesiones.put(sesion.token(), sesion);
        return sesion;
    }

    /** Devuelve la sesión del token o lanza 401 si no existe o ya expiró. */
    public Sesion validar(String token) {
        if (token == null || token.isBlank()) {
            throw new AutenticacionException("Debe iniciar sesión");
        }
        Sesion sesion = sesiones.get(token);
        if (sesion == null) {
            throw new AutenticacionException("Sesión inválida");
        }
        if (!reloj.instant().isBefore(sesion.expira())) {
            sesiones.remove(token);
            throw new AutenticacionException("La sesión expiró");
        }
        return sesion;
    }

    /** Lanza 403 si la sesión no tiene el rol requerido. */
    public void exigirRol(Sesion sesion, Rol rol) {
        if (sesion.rol() != rol) {
            throw new AutorizacionException("No tiene permisos para esta acción");
        }
    }

    public void cerrarSesion(String token) {
        if (token != null) {
            sesiones.remove(token);
        }
    }

    /** Sesiones abiertas que todavía no expiran. */
    public int sesionesActivas() {
        java.time.Instant ahora = reloj.instant();
        return (int) sesiones.values().stream().filter(s -> ahora.isBefore(s.expira())).count();
    }

    /** Borra sesiones e intentos fallidos (se usa al reiniciar los datos de prueba). */
    public void reiniciar() {
        sesiones.clear();
        intentosFallidos.clear();
        ultimoFallo.clear();
    }

    private String nuevoToken() {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
