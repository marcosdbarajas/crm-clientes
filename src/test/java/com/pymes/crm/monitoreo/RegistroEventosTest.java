package com.pymes.crm.monitoreo;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Monitoreo - Registro de auditoría persistente")
class RegistroEventosTest {

    private static Evento evento(String tipo, String detalle) {
        return new Evento(0, Instant.parse("2026-10-14T20:00:00Z"), Nivel.ALERTA, tipo, "admin", "10.0.0.7",
                "POST", "/api/login", 401, 12, detalle);
    }

    @Test
    @DisplayName("Cada evento se guarda como una línea JSON en el archivo")
    void guardaEnArchivo(@TempDir Path carpeta) throws Exception {
        Path archivo = carpeta.resolve("auditoria.jsonl");
        RegistroEventos registro = new RegistroEventos(archivo);
        registro.registrar(evento("LOGIN_FALLIDO", "Usuario o contraseña incorrectos"));
        registro.registrar(evento("LOGIN_FALLIDO", "otro intento"));
        List<String> lineas = Files.readAllLines(archivo);
        assertEquals(2, lineas.size());
        assertTrue(lineas.get(0).startsWith("{\"id\":1,"), lineas.get(0));
        assertTrue(lineas.get(0).contains("\"tipo\":\"LOGIN_FALLIDO\""));
    }

    @Test
    @DisplayName("El historial sobrevive a un reinicio de la aplicación")
    void sobreviveAlReinicio(@TempDir Path carpeta) {
        Path archivo = carpeta.resolve("auditoria.jsonl");
        new RegistroEventos(archivo).registrar(evento("LOGIN_FALLIDO", "antes del reinicio"));
        RegistroEventos despues = new RegistroEventos(archivo); // la app se volvió a encender
        Evento nuevo = despues.registrar(evento("APP_INICIADA", "después del reinicio"));
        assertEquals(2, despues.todos().size());
        assertEquals("antes del reinicio", despues.todos().get(0).detalle());
        assertEquals(2, nuevo.id(), "los ids continúan, no se repiten");
    }

    @Test
    @DisplayName("Textos con comillas, barras y saltos de línea se guardan y leen sin alterarse")
    void escapaCaracteresEspeciales(@TempDir Path carpeta) {
        Path archivo = carpeta.resolve("auditoria.jsonl");
        String raro = "usuario \"hacker\" con \\barra\\ y\nsalto, coma";
        new RegistroEventos(archivo).registrar(evento("LOGIN_FALLIDO", raro));
        assertEquals(raro, new RegistroEventos(archivo).todos().get(0).detalle());
    }

    @Test
    @DisplayName("desde(id) devuelve solo los eventos nuevos (el panel no repite filas)")
    void soloEventosNuevos() {
        RegistroEventos registro = new RegistroEventos(null);
        for (int i = 0; i < 5; i++) {
            registro.registrar(evento("PETICION", "n" + i));
        }
        List<Evento> nuevos = registro.desde(3, 100);
        assertEquals(List.of(4L, 5L), nuevos.stream().map(Evento::id).toList());
    }

    @Test
    @DisplayName("En memoria guarda como máximo los últimos 2000 eventos")
    void limiteEnMemoria() {
        RegistroEventos registro = new RegistroEventos(null);
        for (int i = 0; i < RegistroEventos.MAXIMO_EN_MEMORIA + 10; i++) {
            registro.registrar(evento("PETICION", "n" + i));
        }
        assertEquals(RegistroEventos.MAXIMO_EN_MEMORIA, registro.todos().size());
        assertEquals(11, registro.todos().get(0).id());
    }
}
