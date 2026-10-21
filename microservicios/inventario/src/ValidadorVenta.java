import java.util.Map;

/**
 * VALIDADOR del microservicio de inventario.
 * Decide si una venta se puede hacer: la cantidad debe ser mayor que cero, el producto debe existir
 * y no se puede vender más de lo que hay en bodega (vender 8 con 6 en stock es rechazado).
 */
public class ValidadorVenta {

    /** Resultado de validar: código HTTP que corresponde y mensaje (null si la venta es válida). */
    public record Resultado(int codigo, String error) {
        public boolean valida() { return error == null; }
    }

    public Resultado validar(Map<Integer, Producto> productos, String productoId, String cantidadTexto) {
        int id, cantidad;
        try {
            id = Integer.parseInt(productoId);
            cantidad = Integer.parseInt(cantidadTexto);
        } catch (NumberFormatException e) {
            return new Resultado(400, "productoId y cantidad deben ser números enteros");
        }
        if (cantidad <= 0) {
            return new Resultado(400, "La cantidad debe ser mayor que cero");
        }
        Producto producto = productos.get(id);
        if (producto == null) {
            return new Resultado(404, "No existe un producto con id " + id);
        }
        if (cantidad > producto.stock) {
            return new Resultado(409, "Stock insuficiente para " + producto.nombre
                    + ": solicitadas " + cantidad + ", disponibles " + producto.stock);
        }
        return new Resultado(200, null);
    }

    /** Producto del inventario. */
    public static class Producto {
        final int id;
        final String nombre;
        final long precio;
        int stock;

        Producto(int id, String nombre, long precio, int stock) {
            this.id = id;
            this.nombre = nombre;
            this.precio = precio;
            this.stock = stock;
        }

        String json() {
            return "{\"id\":" + id + ",\"nombre\":\"" + nombre + "\",\"precio\":" + precio + ",\"stock\":" + stock + "}";
        }
    }
}
