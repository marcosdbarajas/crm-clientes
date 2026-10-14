package com.pymes.crm.seguridad;

/** Roles del CRM: definen qué puede hacer cada usuario (autorización). */
public enum Rol {
    /** Acceso total: puede eliminar clientes. */
    ADMIN,
    /** Registra clientes y ventas, pero no puede eliminar. */
    VENDEDOR
}
