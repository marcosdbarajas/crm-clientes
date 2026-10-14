package com.pymes.crm.servicio;

import com.pymes.crm.modelo.Cliente;

import java.math.BigDecimal;
import java.util.regex.Pattern;

/** Reglas de negocio que debe cumplir un cliente antes de guardarse. */
public class ValidadorCliente {

    private static final Pattern EMAIL =
            Pattern.compile("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)*\\.[a-zA-Z]{2,}$");
    /** Celular colombiano (3xx xxx xxxx) o fijo nacional (60x xxx xxxx). */
    private static final Pattern TELEFONO = Pattern.compile("^(3\\d{9}|60\\d{8})$");

    public void validar(Cliente cliente) {
        if (cliente == null) {
            throw new ValidacionException("El cliente es obligatorio");
        }
        if (cliente.nombre() == null || cliente.nombre().trim().length() < 3) {
            throw new ValidacionException("El nombre debe tener al menos 3 caracteres");
        }
        if (!esEmailValido(cliente.email())) {
            throw new ValidacionException("El correo electrónico no es válido");
        }
        if (!esTelefonoValido(cliente.telefono())) {
            throw new ValidacionException("El teléfono debe ser un celular (3xx) o fijo (60x) de 10 dígitos");
        }
        if (cliente.empresa() == null || cliente.empresa().isBlank()) {
            throw new ValidacionException("La empresa es obligatoria");
        }
        if (cliente.valorOportunidad() == null
                || cliente.valorOportunidad().compareTo(BigDecimal.ZERO) < 0) {
            throw new ValidacionException("El valor de la oportunidad no puede ser negativo");
        }
    }

    public boolean esEmailValido(String email) {
        return email != null && EMAIL.matcher(email.trim()).matches();
    }

    public boolean esTelefonoValido(String telefono) {
        return telefono != null && TELEFONO.matcher(telefono.trim()).matches();
    }
}
