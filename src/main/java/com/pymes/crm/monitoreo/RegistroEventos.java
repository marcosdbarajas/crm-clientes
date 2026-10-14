package com.pymes.crm.monitoreo;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Registro de auditoría: guarda los eventos en memoria (los últimos {@value #MAXIMO_EN_MEMORIA})
 * y, si se indica un archivo, también en disco en formato JSON Lines (una línea por evento).
 * Al crearse, carga el historial del archivo: los eventos sobreviven a los reinicios.
 */
public class RegistroEventos {

    public static final int MAXIMO_EN_MEMORIA = 2000;

    private final Path archivo;
    private final Deque<Evento> eventos = new ArrayDeque<>();
    private long ultimoId;

    /** @param archivo archivo .jsonl donde se persiste el registro, o null para solo memoria */
    public RegistroEventos(Path archivo) {
        this.archivo = archivo;
        if (archivo != null) {
            cargarHistorial();
        }
    }

    public synchronized Evento registrar(Evento evento) {
        Evento conId = evento.conId(++ultimoId);
        eventos.addLast(conId);
        if (eventos.size() > MAXIMO_EN_MEMORIA) {
            eventos.removeFirst();
        }
        if (archivo != null) {
            try {
                Files.writeString(archivo, aJson(conId) + System.lineSeparator(), StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            } catch (IOException e) {
                throw new UncheckedIOException("No se pudo escribir el registro de auditoría", e);
            }
        }
        return conId;
    }

    /** Eventos con id mayor que el indicado (para actualizar el panel solo con lo nuevo). */
    public synchronized List<Evento> desde(long id, int maximo) {
        List<Evento> nuevos = new ArrayList<>();
        for (Evento e : eventos) {
            if (e.id() > id) {
                nuevos.add(e);
            }
        }
        return nuevos.size() > maximo ? nuevos.subList(nuevos.size() - maximo, nuevos.size()) : nuevos;
    }

    public synchronized List<Evento> todos() {
        return new ArrayList<>(eventos);
    }

    public Path archivo() {
        return archivo;
    }

    private void cargarHistorial() {
        try {
            Files.createDirectories(archivo.toAbsolutePath().getParent());
            if (!Files.exists(archivo)) {
                return;
            }
            for (String linea : Files.readAllLines(archivo, StandardCharsets.UTF_8)) {
                if (linea.isBlank()) {
                    continue;
                }
                Evento e = desdeJson(linea);
                eventos.addLast(e);
                ultimoId = Math.max(ultimoId, e.id());
                if (eventos.size() > MAXIMO_EN_MEMORIA) {
                    eventos.removeFirst();
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo leer el registro de auditoría", e);
        }
    }

    static String aJson(Evento e) {
        return "{\"id\":" + e.id()
                + ",\"fecha\":" + texto(e.fecha().toString())
                + ",\"nivel\":" + texto(e.nivel().name())
                + ",\"tipo\":" + texto(e.tipo())
                + ",\"usuario\":" + texto(e.usuario())
                + ",\"ip\":" + texto(e.ip())
                + ",\"metodo\":" + texto(e.metodo())
                + ",\"ruta\":" + texto(e.ruta())
                + ",\"codigo\":" + e.codigo()
                + ",\"ms\":" + e.ms()
                + ",\"detalle\":" + texto(e.detalle()) + "}";
    }

    static Evento desdeJson(String json) {
        Map<String, String> c = campos(json);
        return new Evento(Long.parseLong(c.get("id")), Instant.parse(c.get("fecha")), Nivel.valueOf(c.get("nivel")),
                c.get("tipo"), c.get("usuario"), c.get("ip"), c.get("metodo"), c.get("ruta"),
                Integer.parseInt(c.get("codigo")), Long.parseLong(c.get("ms")), c.get("detalle"));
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
                default -> sb.append(ch < 0x20 ? ' ' : ch);
            }
        }
        return sb.append('"').toString();
    }

    /** Lector de JSON plano (un nivel, valores texto o número), suficiente para este formato. */
    static Map<String, String> campos(String json) {
        Map<String, String> mapa = new HashMap<>();
        int i = json.indexOf('{') + 1;
        while (i < json.length()) {
            int ini = json.indexOf('"', i);
            if (ini < 0) {
                break;
            }
            int fin = json.indexOf('"', ini + 1);
            String clave = json.substring(ini + 1, fin);
            i = json.indexOf(':', fin) + 1;
            StringBuilder valor = new StringBuilder();
            if (json.charAt(i) == '"') {
                i++;
                while (json.charAt(i) != '"') {
                    char ch = json.charAt(i);
                    if (ch == '\\') {
                        char sig = json.charAt(++i);
                        valor.append(switch (sig) {
                            case 'n' -> '\n';
                            case 'r' -> '\r';
                            case 't' -> '\t';
                            default -> sig;
                        });
                    } else {
                        valor.append(ch);
                    }
                    i++;
                }
                i++;
            } else {
                while (i < json.length() && json.charAt(i) != ',' && json.charAt(i) != '}') {
                    valor.append(json.charAt(i++));
                }
            }
            mapa.put(clave, valor.toString().trim());
            i = json.indexOf(',', i) < 0 ? json.length() : json.indexOf(',', i) + 1;
        }
        return mapa;
    }
}
