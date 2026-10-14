package com.pymes.crm.web;

import com.pymes.crm.modelo.Cliente;

import java.util.List;
import java.util.stream.Collectors;

/** Conversión mínima a JSON, sin librerías externas. */
final class Json {

    private Json() {
    }

    static String cliente(Cliente c) {
        return "{\"id\":" + c.id()
                + ",\"nombre\":" + texto(c.nombre())
                + ",\"email\":" + texto(c.email())
                + ",\"telefono\":" + texto(c.telefono())
                + ",\"empresa\":" + texto(c.empresa())
                + ",\"valorOportunidad\":" + c.valorOportunidad().toPlainString() + "}";
    }

    static String clientes(List<Cliente> clientes) {
        return clientes.stream().map(Json::cliente).collect(Collectors.joining(",", "[", "]"));
    }

    static String error(String mensaje) {
        return "{\"error\":" + texto(mensaje) + "}";
    }

    static String texto(String valor) {
        StringBuilder sb = new StringBuilder("\"");
        for (char ch : valor.toCharArray()) {
            switch (ch) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (ch < 0x20) {
                        sb.append(String.format("\\u%04x", (int) ch));
                    } else {
                        sb.append(ch);
                    }
                }
            }
        }
        return sb.append('"').toString();
    }
}
