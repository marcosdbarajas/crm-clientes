"""Agente Asesor · agente DELIBERATIVO (basado en metas y utilidad) y SEMIAUTOMÁTICO del CRM PyMEs.

  Meta     : que ningún producto se quede sin stock durante el horizonte de planeación y que ninguno
             quede por debajo del mínimo, sin pasarse del presupuesto de compra.
  Percibe  : productos y precios, ventas, tiempo encendido del CRM, el historial de stock que guarda el
             Agente Vigía y las alertas que el Vigía le envía.
  Modelo   : estima a qué ritmo se vende cada producto (unidades por hora) y cuántas horas le quedan.
  Delibera : arma VARIOS planes de compra alternativos (estrategias), predice el resultado de cada uno
             con una función de utilidad y escoge el mejor. Explica por qué.
  Actúa    : SOLO cuando el administrador aprueba el plan (semiautomático): reabastece en el CRM.
"""
import collections
import math
import threading
import time
import uuid

from comun import ClienteCRM, ErrorCRM, Metricas, ahora_iso, env, leer_json, log, pagina, servir

NOMBRE = "asesor"

ESTRATEGIAS = {
    "urgencia": "Primero lo que se agota antes",
    "ingresos": "Primero lo que más dinero vende por hora",
    "equilibrada": "Unidad por unidad al producto con menos horas de cobertura",
}


# ------------------------------------------------------------------- modelo del mundo

def tasa_reciente(historial, producto, ventana_seg, ahora):
    """Unidades vendidas por hora según las muestras del Vigía (solo cuenta bajadas: las subidas son compras)."""
    muestras = [(h["t"], h["stock"][producto]) for h in historial
                if h["t"] >= ahora - ventana_seg and producto in h["stock"]]
    if len(muestras) < 2:
        return None
    lapso = muestras[-1][0] - muestras[0][0]
    if lapso < 90:  # menos de minuto y medio de datos no es suficiente para estimar
        return None
    consumo = sum(max(0, a - b) for (_, a), (_, b) in zip(muestras, muestras[1:]))
    return consumo / (lapso / 3600)


def estimar_tasas(productos, vendidas, horas_activo, historial, ventana_seg, ahora):
    """Para cada producto: (unidades por hora, de dónde salió la estimación)."""
    tasas = {}
    for p in productos:
        reciente = tasa_reciente(historial, p["nombre"], ventana_seg, ahora)
        if reciente is not None:
            tasas[p["nombre"]] = (reciente, "Vigía (últimos minutos)")
        else:
            horas = max(horas_activo, 1 / 60)
            tasas[p["nombre"]] = (vendidas.get(p["id"], 0) / horas, "promedio desde que encendió el CRM")
    return tasas


# ------------------------------------------------------------------------ deliberación

def _analisis(productos, tasas, cfg):
    filas = []
    for p in productos:
        tasa = tasas.get(p["nombre"], (0.0, "sin datos"))[0]
        demanda = math.ceil(tasa * cfg["horizonte_horas"] - 1e-9) if tasa > 0 else 0
        objetivo = demanda + cfg["minimo"]
        filas.append({
            "productoId": p["id"], "producto": p["nombre"], "precio": float(p["precio"]), "stock": p["stock"],
            "tasa": tasa, "fuente": tasas.get(p["nombre"], (0, "sin datos"))[1],
            "horasAgotarse": (p["stock"] / tasa) if tasa > 0 else None,
            "demandaHorizonte": demanda,
            "falta": max(0, min(cfg["max_por_producto"], objetivo - p["stock"])),
            "costoUnitario": round(float(p["precio"]) * cfg["factor_costo"]),
        })
    return filas


def utilidad(filas, compra, cfg):
    """Pesos en ventas que el inventario podrá atender en el horizonte, menos una penalización por cada
    producto que quede por debajo del stock mínimo. Es la medida con la que el agente compara planes."""
    total = 0.0
    for f in filas:
        final = f["stock"] + compra.get(f["producto"], 0)
        total += f["precio"] * min(final, f["demandaHorizonte"])
        if final < cfg["minimo"]:
            total -= cfg["penalizacion"]
    return total


def _por_orden(filas, orden, presupuesto):
    compra, restante = {}, presupuesto
    for f in orden:
        n = min(f["falta"], int(restante // f["costoUnitario"])) if f["costoUnitario"] > 0 else f["falta"]
        if n > 0:
            compra[f["producto"]] = n
            restante -= n * f["costoUnitario"]
    return compra


def _cobertura(f, unidades, minimo):
    disponible = f["stock"] + unidades - minimo
    if f["tasa"] > 0:
        return disponible / f["tasa"]
    return -1 if disponible < 0 else math.inf


def generar_planes(filas, cfg):
    """Genera un plan de compra por cada estrategia (las alternativas que el agente pone a competir)."""
    sin_fin = lambda h: h if h is not None else math.inf
    planes = {
        "urgencia": _por_orden(filas, sorted(filas, key=lambda f: (sin_fin(f["horasAgotarse"]),
                                                                   -f["tasa"] * f["precio"])), cfg["presupuesto"]),
        "ingresos": _por_orden(filas, sorted(filas, key=lambda f: (-f["tasa"] * f["precio"],
                                                                   sin_fin(f["horasAgotarse"]))), cfg["presupuesto"]),
    }
    compra, restante = {}, cfg["presupuesto"]
    while True:
        candidatos = [f for f in filas if compra.get(f["producto"], 0) < f["falta"]
                      and f["costoUnitario"] <= restante]
        if not candidatos:
            break
        f = min(candidatos, key=lambda x: (_cobertura(x, compra.get(x["producto"], 0), cfg["minimo"]),
                                           -x["tasa"] * x["precio"]))
        compra[f["producto"]] = compra.get(f["producto"], 0) + 1
        restante -= f["costoUnitario"]
    planes["equilibrada"] = compra
    return planes


def _num(valor, decimales=1):
    return f"{valor:.{decimales}f}".replace(".", ",")


def _razon(f, comprar):
    if f["falta"] == 0:
        return "El stock alcanza para el horizonte y queda por encima del mínimo."
    if f["stock"] <= 0 and f["tasa"] > 0:
        agota = f"ya está agotado y se vende a {_num(f['tasa'])} u/h"
    elif f["horasAgotarse"] is not None and f["horasAgotarse"] < 1:
        agota = f"se agota en {round(f['horasAgotarse'] * 60)} min al ritmo de {_num(f['tasa'])} u/h"
    elif f["horasAgotarse"] is not None:
        agota = f"se agota en {_num(f['horasAgotarse'])} h al ritmo de {_num(f['tasa'])} u/h"
    else:
        agota = "casi no se vende, pero está por debajo del mínimo"
    if comprar >= f["falta"]:
        return f"Comprar {comprar} u: {agota}; con esto cubre el horizonte y el mínimo."
    if comprar > 0:
        return f"Comprar {comprar} de {f['falta']} u necesarias: {agota}. El presupuesto no alcanza para todo."
    return f"Necesita {f['falta']} u ({agota}), pero el presupuesto se usó en productos con más prioridad."


def deliberar(productos, tasas, cfg):
    """Corazón del agente deliberativo: analiza, genera alternativas, las evalúa y elige la mejor."""
    filas = _analisis(productos, tasas, cfg)
    base = utilidad(filas, {}, cfg)
    alternativas = []
    for nombre, compra in generar_planes(filas, cfg).items():
        costo = sum(compra.get(f["producto"], 0) * f["costoUnitario"] for f in filas)
        alternativas.append({"estrategia": nombre, "descripcion": ESTRATEGIAS[nombre], "compra": compra,
                             "utilidad": utilidad(filas, compra, cfg), "costo": costo,
                             "unidades": sum(compra.values())})
    orden = list(ESTRATEGIAS)
    mejor = max(alternativas, key=lambda a: (round(a["utilidad"], 2), -a["costo"], -orden.index(a["estrategia"])))
    items = []
    for f in filas:
        comprar = mejor["compra"].get(f["producto"], 0)
        items.append(dict(f, comprar=comprar, costo=comprar * f["costoUnitario"], stockFinal=f["stock"] + comprar,
                          razon=_razon(f, comprar)))
    for a in alternativas:
        a["elegida"] = a is mejor
    return {
        "utilidadBase": base, "estrategias": alternativas, "elegida": mejor["estrategia"],
        "utilidad": mejor["utilidad"], "mejora": mejor["utilidad"] - base, "costoTotal": mejor["costo"],
        "presupuestoRestante": cfg["presupuesto"] - mejor["costo"], "items": items,
        "hayCompras": mejor["unidades"] > 0,
    }


# -------------------------------------------------------------------------- el agente

class Asesor:
    def __init__(self):
        self.crm = ClienteCRM(env("CRM_URL", "http://localhost:8080"), env("CRM_USUARIO", "admin"),
                              env("CRM_CONTRASENA", "marcos123"), timeout=10)
        self.vigia_url = env("VIGIA_URL", "http://localhost:8093").rstrip("/")
        self.cfg = {
            "presupuesto": env("ASESOR_PRESUPUESTO", 3000000),
            "horizonte_horas": env("ASESOR_HORIZONTE_HORAS", 8.0),
            "minimo": env("STOCK_MINIMO", 3),
            "max_por_producto": env("ASESOR_MAXIMO_POR_PRODUCTO", 20),
            "factor_costo": env("ASESOR_FACTOR_COSTO", 0.7),
            "penalizacion": env("ASESOR_PENALIZACION", 500000),
            "ventana_seg": env("ASESOR_VENTANA_MINUTOS", 30) * 60,
        }
        self.auto_planificar = env("ASESOR_AUTO_PLANIFICAR", True)
        self.planificando = False  # evita armar dos planes a la vez si llegan varios avisos juntos
        self.plan = None
        self.historial = collections.deque(maxlen=20)
        self.percepciones = collections.deque(maxlen=40)
        self.candado = threading.Lock()
        self.m = Metricas()
        self.m.definir("crm_agente_activo", "gauge", "1 si el agente está encendido")
        self.m.definir("asesor_planes_total", "counter", "Planes de compra generados según quién los pidió")
        self.m.definir("asesor_planes_ejecutados_total", "counter", "Planes aprobados y ejecutados")
        self.m.definir("asesor_planes_descartados_total", "counter", "Planes descartados por el administrador")
        self.m.definir("asesor_unidades_reabastecidas_total", "counter", "Unidades ingresadas al CRM por producto")
        self.m.definir("asesor_inversion_pesos_total", "counter", "Costo estimado de las compras ejecutadas")
        self.m.definir("asesor_plan_pendiente", "gauge", "1 si hay un plan esperando aprobación")
        self.m.definir("asesor_percepciones_total", "counter", "Avisos recibidos del Agente Vigía por tipo")
        self.m.definir("asesor_ultima_utilidad_pesos", "gauge", "Utilidad del último plan elegido")
        self.m.definir("asesor_ultima_mejora_pesos", "gauge", "Cuánto mejora el último plan frente a no comprar")
        self.m.poner("crm_agente_activo", 1, agente=NOMBRE)
        for origen in ("administrador", "vigia"):
            self.m.sumar("asesor_planes_total", 0, origen=origen)
        for nombre in ("asesor_planes_ejecutados_total", "asesor_planes_descartados_total",
                       "asesor_inversion_pesos_total", "asesor_plan_pendiente"):
            self.m.sumar(nombre, 0)

    # ---------------------------------------------------------------- percepción
    def percibir(self):
        productos = self.crm.api("GET", "/api/productos")
        vendidas = collections.Counter()
        for v in self.crm.api("GET", "/api/ventas"):
            vendidas[v["productoId"]] += v["cantidad"]
        horas = self.crm.api("GET", "/api/monitoreo/resumen")["segundosActivo"] / 3600
        try:
            historial = leer_json(self.vigia_url + "/api/historial")
        except (OSError, ValueError):
            historial = []  # sin Vigía, usa el promedio desde que encendió el CRM
        return productos, vendidas, horas, historial

    # -------------------------------------------------------------- deliberación
    def planificar(self, origen="administrador", ajustes=None):
        cfg = dict(self.cfg)
        for clave, campo in (("presupuesto", "presupuesto"), ("horizonte_horas", "horizonteHoras")):
            if ajustes and ajustes.get(campo) not in (None, ""):
                cfg[clave] = float(ajustes[campo])
        if cfg["presupuesto"] < 0 or not 0 < cfg["horizonte_horas"] <= 720:
            raise ValueError("El presupuesto no puede ser negativo y el horizonte debe estar entre 0 y 720 horas")
        productos, vendidas, horas, historial = self.percibir()
        tasas = estimar_tasas(productos, vendidas, horas, historial, cfg["ventana_seg"], time.time())
        resultado = deliberar(productos, tasas, cfg)
        with self.candado:
            alertas = [p for p in self.percepciones if p.get("tipo") in ("AGOTADO", "STOCK_BAJO")][:5]
            self.plan = dict(resultado, id=uuid.uuid4().hex[:8], fecha=ahora_iso(), origen=origen,
                             estado="pendiente" if resultado["hayCompras"] else "sin compras",
                             presupuesto=cfg["presupuesto"], horizonteHoras=cfg["horizonte_horas"],
                             minimo=cfg["minimo"], alertasConsideradas=alertas, alertasNuevas=0)
            plan = self.plan
        self.m.sumar("asesor_planes_total", origen=origen)
        self.m.poner("asesor_plan_pendiente", 1 if plan["estado"] == "pendiente" else 0)
        self.m.poner("asesor_ultima_utilidad_pesos", plan["utilidad"])
        self.m.poner("asesor_ultima_mejora_pesos", plan["mejora"])
        log(NOMBRE, f"plan {plan['id']} ({origen}): estrategia '{plan['elegida']}', "
                    f"{sum(i['comprar'] for i in plan['items'])} u, costo {plan['costoTotal']:,.0f} pesos")
        return plan

    # -------------------------------------------------------------------- acción
    def ejecutar(self):
        with self.candado:
            if not self.plan or self.plan["estado"] != "pendiente":
                raise ValueError("No hay un plan pendiente de aprobación")
            plan = self.plan
            plan["estado"] = "ejecutando"
        resultados, invertido = [], 0
        for item in plan["items"]:
            if item["comprar"] <= 0:
                continue
            try:
                p = self.crm.api("POST", "/api/productos/reabastecer",
                                 {"productoId": item["productoId"], "cantidad": item["comprar"]})
                resultados.append({"producto": item["producto"], "ok": True, "stockNuevo": p["stock"]})
                invertido += item["costo"]
                self.m.sumar("asesor_unidades_reabastecidas_total", item["comprar"], producto=item["producto"])
            except (ErrorCRM, OSError) as e:
                resultados.append({"producto": item["producto"], "ok": False, "error": str(e)})
        with self.candado:
            plan["resultados"] = resultados
            plan["estado"] = "ejecutado" if all(r["ok"] for r in resultados) else "ejecutado con errores"
            plan["ejecutadoEn"] = ahora_iso()
            self.historial.appendleft(_resumen(plan))
        self.m.sumar("asesor_planes_ejecutados_total")
        self.m.sumar("asesor_inversion_pesos_total", invertido)
        self.m.poner("asesor_plan_pendiente", 0)
        log(NOMBRE, f"plan {plan['id']} {plan['estado']}: " +
            ", ".join(f"{r['producto']}={'ok' if r['ok'] else 'error'}" for r in resultados))
        return plan

    def descartar(self):
        with self.candado:
            if not self.plan or self.plan["estado"] != "pendiente":
                raise ValueError("No hay un plan pendiente de aprobación")
            self.plan["estado"] = "descartado"
            self.historial.appendleft(_resumen(self.plan))
            plan = self.plan
        self.m.sumar("asesor_planes_descartados_total")
        self.m.poner("asesor_plan_pendiente", 0)
        log(NOMBRE, f"plan {plan['id']} descartado por el administrador")
        return plan

    # ---------------------------------------------------- conexión con el Vigía
    def recibir_percepcion(self, datos):
        datos = {k: datos.get(k) for k in ("origen", "tipo", "producto", "stock", "minimo", "mensaje", "fecha")}
        datos["recibido"] = ahora_iso()
        with self.candado:
            self.percepciones.appendleft(datos)
            pendiente = self.plan is not None and self.plan["estado"] == "pendiente"
            if pendiente:
                self.plan["alertasNuevas"] += 1
            planear = (self.auto_planificar and not pendiente and not self.planificando
                       and datos.get("tipo") in ("AGOTADO", "STOCK_BAJO"))
            if planear:
                self.planificando = True
        self.m.sumar("asesor_percepciones_total", tipo=datos.get("tipo") or "OTRO")
        log(NOMBRE, f"aviso del Vigía: {datos.get('mensaje')}")
        if planear:
            # Prepara un plan por su cuenta, pero NO lo ejecuta: espera la aprobación del administrador
            threading.Thread(target=self._planificar_seguro, args=("vigia",), daemon=True).start()

    def _planificar_seguro(self, origen):
        time.sleep(1.5)  # espera un momento por si llegan avisos de varios productos a la vez
        try:
            self.planificar(origen)
        except Exception as e:
            log(NOMBRE, f"no se pudo planear automáticamente: {e}")
        finally:
            with self.candado:
                self.planificando = False

    # --------------------------------------------------------------- interfaz web
    def estado(self, _):
        with self.candado:
            return 200, "application/json", {
                "agente": "Asesor", "tipo": "Deliberativo (basado en metas y utilidad)", "modo": "Semiautomático",
                "configuracion": {"presupuesto": self.cfg["presupuesto"], "horizonteHoras": self.cfg["horizonte_horas"],
                                  "stockMinimo": self.cfg["minimo"], "factorCosto": self.cfg["factor_costo"],
                                  "penalizacion": self.cfg["penalizacion"],
                                  "maximoPorProducto": self.cfg["max_por_producto"],
                                  "autoPlanificar": self.auto_planificar},
                "plan": self.plan, "percepciones": list(self.percepciones), "historial": list(self.historial)}

    def http_planificar(self, datos):
        try:
            return 200, "application/json", self.planificar("administrador", datos)
        except ValueError as e:
            return 400, "application/json", {"error": str(e)}
        except (ErrorCRM, OSError) as e:
            return 502, "application/json", {"error": f"No se pudo consultar el CRM: {e}"}

    def http_accion(self, funcion):
        def atender(_):
            try:
                return 200, "application/json", funcion()
            except ValueError as e:
                return 409, "application/json", {"error": str(e)}
        return atender

    def http_percepcion(self, datos):
        if not isinstance(datos, dict) or not datos.get("tipo"):
            return 400, "application/json", {"error": "Falta el tipo de percepción"}
        self.recibir_percepcion(datos)
        return 202, "application/json", {"recibido": True}


def _resumen(plan):
    return {"id": plan["id"], "fecha": plan["fecha"], "origen": plan["origen"], "estado": plan["estado"],
            "estrategia": plan["elegida"], "unidades": sum(i["comprar"] for i in plan["items"]),
            "costo": plan["costoTotal"], "mejora": plan["mejora"]}


def main():
    asesor = Asesor()
    puerto = env("ASESOR_PUERTO", 8094)
    servir(puerto, {
        ("GET", "/"): lambda _: (200, "text/html", pagina("asesor.html")),
        ("GET", "/salud"): lambda _: (200, "application/json", {"estado": "ok"}),
        ("GET", "/api/estado"): asesor.estado,
        ("POST", "/api/planificar"): asesor.http_planificar,
        ("POST", "/api/plan/aprobar"): asesor.http_accion(asesor.ejecutar),
        ("POST", "/api/plan/descartar"): asesor.http_accion(asesor.descartar),
        ("POST", "/api/percepciones"): asesor.http_percepcion,
        ("GET", "/metrics"): lambda _: (200, "text/plain; version=0.0.4", asesor.m.texto()),
    }, NOMBRE)
    log(NOMBRE, f"encendido · espera órdenes en http://localhost:{puerto} · "
                f"presupuesto {asesor.cfg['presupuesto']:,.0f} pesos · horizonte {asesor.cfg['horizonte_horas']} h")
    while True:
        time.sleep(3600)


if __name__ == "__main__":
    main()
