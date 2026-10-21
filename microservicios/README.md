# Microservicios del CRM PyMEs

Dos servicios independientes: cada uno es su propio programa Java, con su propio contenedor Docker,
su puerto, su endpoint de salud y su validador. Se levantan con el resto del sistema:

    docker compose up -d --build --wait

| Microservicio | Puerto | Endpoint principal | Validador |
|---|---|---|---|
| validacion-clientes | 8091 | POST /api/validar/cliente | ValidadorCliente.java (nombre, correo, teléfono colombiano, valor) |
| inventario | 8092 | GET /api/productos · POST /api/ventas | ValidadorVenta.java (cantidad > 0, producto existe, no vender más que el stock) |

Ambos responden GET /salud, que Docker usa como healthcheck.
