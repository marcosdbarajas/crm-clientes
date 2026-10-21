import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * VALIDADOR del microservicio de validación de clientes.
 * Revisa los datos de un cliente antes de que se guarde en el CRM y devuelve la lista de errores
 * (lista vacía = el cliente es válido).
 */
public class ValidadorCliente {

    // Correo: texto@dominio.extensión (sin espacios)
    private static final String EMAIL = "^[^@ ]+@[^@ ]+[.][a-zA-Z]{2,}$";
    // Teléfono colombiano: celular 3XXXXXXXXX (10 dígitos) o fijo 60XXXXXXXX (10 dígitos)
    private static final String TELEFONO = "^(3[0-9]{9}|60[0-9]{8})$";

    public List<String> validar(Map<String, String> datos) {
        List<String> errores = new ArrayList<>();

        String nombre = datos.getOrDefault("nombre", "").trim();
        if (nombre.length() < 2 || nombre.length() > 80) {
            errores.add("El nombre es obligatorio y debe tener entre 2 y 80 caracteres");
        }

        String email = datos.getOrDefault("email", "").trim();
        if (!email.matches(EMAIL)) {
            errores.add("El correo no es válido");
        }

        String telefono = datos.getOrDefault("telefono", "").trim();
        if (!telefono.matches(TELEFONO)) {
            errores.add("El teléfono debe ser un celular (3XXXXXXXXX) o un fijo (60XXXXXXXX) de Colombia");
        }

        String valor = datos.getOrDefault("valorOportunidad", "0").trim();
        try {
            if (Long.parseLong(valor) < 0) {
                errores.add("El valor de la oportunidad no puede ser negativo");
            }
        } catch (NumberFormatException e) {
            errores.add("El valor de la oportunidad debe ser un número entero");
        }
        return errores;
    }
}
