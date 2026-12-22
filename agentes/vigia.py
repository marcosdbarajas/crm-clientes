"""Agente Vigía · agente REACTIVO y AUTOMÁTICO del CRM PyMEs.

Ciclo percepción -> decisión -> acción cada INTERVALO segundos, sin que nadie se lo pida:
  Percibe : si el CRM responde, el stock de cada producto (/metrics) y los eventos nuevos de seguridad.
  Decide  : con reglas fijas condición -> acción (tabla REGLAS). No planea ni recuerda el pasado más allá
            de qué alertas están activas, para no repetir la misma alerta en cada ciclo.
  Actúa   : activa o resuelve alertas, le avisa al Agente Asesor cuando un producto se agota o queda bajo
            el mínimo, y publica sus métricas para Prometheus y Grafana.
"""
import collections
import threading
import time

from comun import ClienteCRM, ErrorCRM, Metricas, ahora_iso, enviar_json, env, log, pagina, servir

NOMBRE = "vigia"

# Tabla de reglas condición -> acción (es lo que define al agente como reactivo)
REGLAS = [
    ("R1", "El CRM no responde a /api/salud", "Activar CRM_CAIDO (crítica)"),
    ("R2", "El CRM vuelve a responder", "Resolver CRM_CAIDO"),
    ("R3", "Stock de un producto = 0", "Activar AGOTADO (crítica) y avisar al Asesor"),
    ("R4", "0 < stock < stock mínimo", "Activar STOCK_BAJO (alerta) y avisar al Asesor"),
    ("R5", "Stock >= mínimo y el producto tenía alerta", "Resolver la alerta del producto"),
    ("R6", "Evento FUERZA_BRUTA, CUENTA_BLOQUEADA o RECORRIDO_DE_RUTAS en el CRM",
     "Registrar SEGURIDAD (crítica) con la IP de origen"),
]

EVENTOS_DE_SEGURIDAD = {"FUERZA_BRUTA", "CUENTA_BLOQUEADA", "RECORRIDO_DE_RUTAS"}


def decidir(percepcion, activas, minimo):
    """Función de decisión del agente reactivo (pura: no toca la red, se puede probar sola).

    percepcion: {"crm_disponible": bool, "stock": {producto: unidades} o None, "eventos": [evento del CRM]}
    activas:    {clave: {"tipo": ...}} alertas que ya están activas
    Devuelve la lista de acciones a ejecutar.
    """
    acciones = []
    caido_activo = "CRM" in activas

    if not percepcion["crm_disponible"]:
        if not caido_activo:  # R1
            acciones.append({"accion": "activar", "regla": "R1", "clave": "CRM", "tipo": "CRM_CAIDO",
                             "nivel": "CRITICA", "mensaje": "El CRM no responde", "notificar": False})
        return acciones  # sin CRM no hay más que percibir
    if caido_activo:  # R2
        acciones.append({"accion": "resolver", "regla": "R2", "clave": "CRM",
                         "mensaje": "El CRM volvió a responder"})

    for producto, stock in sorted((percepcion.get("stock") or {}).items()):
        clave = "STOCK:" + producto
        actual = activas.get(clave, {}).get("tipo")
        if stock <= 0:
            tipo, nivel, regla = "AGOTADO", "CRITICA", "R3"
            mensaje = f"{producto} se agotó (0 unidades)"
        elif stock < minimo:
            tipo, nivel, regla = "STOCK_BAJO", "ALERTA", "R4"
            mensaje = (f"{producto} quedó con {stock} {'unidad' if stock == 1 else 'unidades'}, "
                       f"por debajo del mínimo ({minimo})")
        else:
            if actual:  # R5
                acciones.append({"accion": "resolver", "regla": "R5", "clave": clave,
                                 "mensaje": f"{producto} se recuperó: {stock} unidades en bodega"})
            continue
        if actual != tipo:  # solo actúa cuando cambia la situación (no repite la alerta)
            acciones.append({"accion": "activar", "regla": regla, "clave": clave, "tipo": tipo, "nivel": nivel,
                             "mensaje": mensaje, "notificar": True, "producto": producto, "stock": stock})

    for e in percepcion.get("eventos") or []:  # R6
        if e.get("tipo") in EVENTOS_DE_SEGURIDAD:
            acciones.append({"accion": "registrar", "regla": "R6", "tipo": "SEGURIDAD", "nivel": "CRITICA",
                             "mensaje": f"{e['tipo']} desde {e.get('ip', '-')}: {e.get('detalle', '')}",
                             "notificar": False})
    return acciones


def stock_desde_metricas(metricas):
    return {et["producto"]: int(v) for nombre, et, v in metricas
            if nombre == "crm_producto_stock_unidades" and "producto" in et}


class Vigia:
    def __init__(self):
        self.crm = ClienteCRM(env("CRM_URL", "http://localhost:8080"), env("CRM_USUARIO", "admin"),
                              env("CRM_CONTRASENA", "marcos123"))
        self.asesor_url = env("ASESOR_URL", "http://localhost:8094").rstrip("/")
        self.intervalo = env("VIGIA_INTERVALO", 10)
        self.minimo = env("STOCK_MINIMO", 3)
        self.activas = {}
        self.bitacora = collections.deque(maxlen=60)  # últimas alertas activadas o resueltas
        self.historial = collections.deque(maxlen=720)  # muestras de stock (2 h con intervalo de 10 s)
        self.ultimo_evento = None
        self.stock = {}
        self.crm_disponible = False
        self.ultimo_ciclo = None
        self.candado = threading.Lock()
        self.m = Metricas()
        self.m.definir("crm_agente_activo", "gauge", "1 si el agente está encendido")
        self.m.definir("vigia_ciclos_total", "counter", "Ciclos percepción-decisión-acción ejecutados")
        self.m.definir("vigia_crm_disponible", "gauge", "1 si el CRM respondió en el último ciclo")
        self.m.definir("vigia_alertas_activas", "gauge", "Alertas activas por tipo")
        self.m.definir("vigia_alertas_total", "counter", "Alertas activadas o registradas por tipo")
        self.m.definir("vigia_notificaciones_total", "counter", "Avisos enviados al Agente Asesor")
        self.m.definir("vigia_ultimo_ciclo_timestamp_segundos", "gauge", "Momento del último ciclo (epoch)")
        self.m.poner("crm_agente_activo", 1, agente=NOMBRE)
        for tipo in ("CRM_CAIDO", "AGOTADO", "STOCK_BAJO", "SEGURIDAD"):
            self.m.poner("vigia_alertas_activas", 0, tipo=tipo)
            self.m.sumar("vigia_alertas_total", 0, tipo=tipo)
        for resultado in ("ok", "error"):
            self.m.sumar("vigia_notificaciones_total", 0, resultado=resultado)

    # ---------------------------------------------------------------- percepción
    def _eventos_nuevos(self):
        if self.ultimo_evento is None:  # al encender, salta el historial: solo importa lo nuevo
            ultimo = 0
            while True:
                lote = self.crm.api("GET", f"/api/monitoreo/eventos?desde={ultimo}")
                if not lote:
                    break
                ultimo = lote[-1]["id"]
                if len(lote) < 300:
                    break
            self.ultimo_evento = ultimo
            return []
        lote = self.crm.api("GET", f"/api/monitoreo/eventos?desde={self.ultimo_evento}")
        if lote:
            self.ultimo_evento = lote[-1]["id"]
        return lote

    def percibir(self):
        percepcion = {"crm_disponible": self.crm.disponible(), "stock": None, "eventos": []}
        if percepcion["crm_disponible"]:
            try:
                percepcion["stock"] = stock_desde_metricas(self.crm.metricas())
                percepcion["eventos"] = self._eventos_nuevos()
            except (ErrorCRM, OSError, ValueError) as e:
                log(NOMBRE, f"percepción incompleta: {e}")
        return percepcion

    # -------------------------------------------------------------------- acción
    def actuar(self, acciones):
        for a in acciones:
            registro = {"fecha": ahora_iso(), "regla": a["regla"], "accion": a["accion"],
                        "tipo": a.get("tipo") or self.activas.get(a.get("clave"), {}).get("tipo", ""),
                        "nivel": a.get("nivel", "INFO"), "mensaje": a["mensaje"]}
            if a["accion"] == "activar":
                self.activas[a["clave"]] = {"tipo": a["tipo"], "nivel": a["nivel"], "mensaje": a["mensaje"],
                                            "desde": registro["fecha"]}
                self.m.sumar("vigia_alertas_total", tipo=a["tipo"])
            elif a["accion"] == "resolver":
                self.activas.pop(a["clave"], None)
                registro["nivel"] = "RESUELTA"
            else:
                self.m.sumar("vigia_alertas_total", tipo=a["tipo"])
            self.bitacora.appendleft(registro)
            log(NOMBRE, f"{a['regla']} {a['accion'].upper()}: {a['mensaje']}")
            if a.get("notificar"):
                ok = enviar_json(self.asesor_url + "/api/percepciones", {
                    "origen": "vigia", "tipo": a["tipo"], "producto": a.get("producto"), "stock": a.get("stock"),
                    "minimo": self.minimo, "mensaje": a["mensaje"], "fecha": registro["fecha"]})
                self.m.sumar("vigia_notificaciones_total", resultado="ok" if ok else "error")
                if not ok:
                    log(NOMBRE, "no se pudo avisar al Asesor (¿está encendido?)")
        for tipo in ("CRM_CAIDO", "AGOTADO", "STOCK_BAJO"):
            self.m.poner("vigia_alertas_activas", sum(1 for x in self.activas.values() if x["tipo"] == tipo),
                         tipo=tipo)

    def ciclo(self):
        percepcion = self.percibir()
        with self.candado:
            acciones = decidir(percepcion, self.activas, self.minimo)
            self.actuar(acciones)
            self.crm_disponible = percepcion["crm_disponible"]
            if percepcion["stock"] is not None:
                self.stock = percepcion["stock"]
                self.historial.append({"t": time.time(), "stock": dict(self.stock)})
            self.ultimo_ciclo = ahora_iso()
        self.m.sumar("vigia_ciclos_total")
        self.m.poner("vigia_crm_disponible", 1 if percepcion["crm_disponible"] else 0)
        self.m.poner("vigia_ultimo_ciclo_timestamp_segundos", time.time())

    def vivir(self):
        log(NOMBRE, f"encendido · revisa el CRM cada {self.intervalo} s · stock mínimo {self.minimo}")
        while True:
            try:
                self.ciclo()
            except Exception as e:  # el agente sigue vigilando aunque un ciclo falle
                log(NOMBRE, f"error en el ciclo: {e}")
            time.sleep(self.intervalo)

    # --------------------------------------------------------------- interfaz web
    def estado(self, _):
        with self.candado:
            return 200, "application/json", {
                "agente": "Vigía", "tipo": "Reactivo (reglas condición-acción)", "modo": "Automático",
                "intervaloSegundos": self.intervalo, "stockMinimo": self.minimo,
                "crmDisponible": self.crm_disponible, "ultimoCiclo": self.ultimo_ciclo, "stock": self.stock,
                "alertasActivas": [dict(v, clave=k) for k, v in self.activas.items()],
                "bitacora": list(self.bitacora),
                "reglas": [{"id": r, "condicion": c, "accion": a} for r, c, a in REGLAS]}

    def historial_stock(self, _):
        with self.candado:
            return 200, "application/json", list(self.historial)


def main():
    vigia = Vigia()
    puerto = env("VIGIA_PUERTO", 8093)
    servir(puerto, {
        ("GET", "/"): lambda _: (200, "text/html", pagina("vigia.html")),
        ("GET", "/salud"): lambda _: (200, "application/json", {"estado": "ok"}),
        ("GET", "/api/estado"): vigia.estado,
        ("GET", "/api/historial"): vigia.historial_stock,
        ("GET", "/metrics"): lambda _: (200, "text/plain; version=0.0.4", vigia.m.texto()),
    }, NOMBRE)
    log(NOMBRE, f"página de estado en http://localhost:{puerto}")
    vigia.vivir()


if __name__ == "__main__":
    main()
