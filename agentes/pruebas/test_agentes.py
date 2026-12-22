"""Pruebas unitarias de los agentes (sin red). Ejecutar desde la carpeta agentes/:
    python3 -m unittest discover -s pruebas -v
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from asesor import deliberar, estimar_tasas, generar_planes, tasa_reciente, utilidad, _analisis  # noqa: E402
from comun import Metricas, leer_metricas  # noqa: E402
from vigia import decidir, stock_desde_metricas  # noqa: E402

PRODUCTOS = [
    {"id": 1, "nombre": "Teclado inalámbrico", "precio": 85000, "stock": 6},
    {"id": 2, "nombre": "Mouse óptico", "precio": 35000, "stock": 15},
    {"id": 3, "nombre": "Monitor 24 pulgadas", "precio": 650000, "stock": 3},
    {"id": 4, "nombre": "Impresora multifuncional", "precio": 820000, "stock": 2},
]
CFG = {"presupuesto": 3000000, "horizonte_horas": 8.0, "minimo": 3, "max_por_producto": 20,
       "factor_costo": 0.7, "penalizacion": 500000, "ventana_seg": 1800}


def percepcion(stock=None, disponible=True, eventos=None):
    return {"crm_disponible": disponible, "stock": stock, "eventos": eventos or []}


class VigiaReactivo(unittest.TestCase):

    def test_r3_producto_agotado_activa_alerta_critica_y_avisa(self):
        acciones = decidir(percepcion({"Teclado inalámbrico": 0}), {}, 3)
        self.assertEqual(1, len(acciones))
        a = acciones[0]
        self.assertEqual(("R3", "activar", "AGOTADO", "CRITICA", True),
                         (a["regla"], a["accion"], a["tipo"], a["nivel"], a["notificar"]))

    def test_r4_stock_por_debajo_del_minimo_es_stock_bajo(self):
        a = decidir(percepcion({"Impresora multifuncional": 2}), {}, 3)[0]
        self.assertEqual(("R4", "STOCK_BAJO", "ALERTA"), (a["regla"], a["tipo"], a["nivel"]))

    def test_stock_justo_en_el_minimo_no_es_alerta(self):
        self.assertEqual([], decidir(percepcion({"Monitor 24 pulgadas": 3}), {}, 3))

    def test_no_repite_una_alerta_que_ya_esta_activa(self):
        activas = {"STOCK:Monitor 24 pulgadas": {"tipo": "STOCK_BAJO"}}
        self.assertEqual([], decidir(percepcion({"Monitor 24 pulgadas": 2}), activas, 3))

    def test_escala_de_stock_bajo_a_agotado(self):
        activas = {"STOCK:Monitor 24 pulgadas": {"tipo": "STOCK_BAJO"}}
        a = decidir(percepcion({"Monitor 24 pulgadas": 0}), activas, 3)[0]
        self.assertEqual("AGOTADO", a["tipo"])

    def test_r5_resuelve_cuando_el_stock_se_recupera(self):
        activas = {"STOCK:Teclado inalámbrico": {"tipo": "AGOTADO"}}
        a = decidir(percepcion({"Teclado inalámbrico": 3}), activas, 3)[0]
        self.assertEqual(("R5", "resolver"), (a["regla"], a["accion"]))

    def test_stock_normal_sin_alerta_no_hace_nada(self):
        self.assertEqual([], decidir(percepcion({"Mouse óptico": 15}), {}, 3))

    def test_r1_y_r2_crm_caido_y_recuperado(self):
        a = decidir(percepcion(disponible=False), {}, 3)
        self.assertEqual(("R1", "CRM_CAIDO"), (a[0]["regla"], a[0]["tipo"]))
        self.assertEqual([], decidir(percepcion(disponible=False), {"CRM": {"tipo": "CRM_CAIDO"}}, 3))
        b = decidir(percepcion({}), {"CRM": {"tipo": "CRM_CAIDO"}}, 3)
        self.assertEqual(("R2", "resolver"), (b[0]["regla"], b[0]["accion"]))

    def test_r6_eventos_de_seguridad(self):
        eventos = [{"tipo": "FUERZA_BRUTA", "ip": "10.0.0.9", "detalle": "5 intentos"},
                   {"tipo": "LOGIN_OK", "ip": "10.0.0.2"}, {"tipo": "RECORRIDO_DE_RUTAS", "ip": "10.0.0.9"}]
        acciones = decidir(percepcion({}, eventos=eventos), {}, 3)
        self.assertEqual(["R6", "R6"], [a["regla"] for a in acciones])
        self.assertIn("10.0.0.9", acciones[0]["mensaje"])

    def test_lee_el_stock_por_producto_de_las_metricas_del_crm(self):
        texto = ('# TYPE crm_producto_stock_unidades gauge\n'
                 'crm_producto_stock_unidades{producto="Teclado inalámbrico"} 6\n'
                 'crm_producto_stock_unidades{producto="Cable \\"USB\\""} 0\n'
                 'crm_clientes_registrados 4\n')
        self.assertEqual({"Teclado inalámbrico": 6, 'Cable "USB"': 0}, stock_desde_metricas(leer_metricas(texto)))


class AsesorDeliberativo(unittest.TestCase):

    def test_tasa_reciente_cuenta_solo_las_bajadas(self):
        historial = [{"t": 0, "stock": {"A": 10}}, {"t": 60, "stock": {"A": 8}},
                     {"t": 120, "stock": {"A": 20}}, {"t": 180, "stock": {"A": 17}}]
        # se vendieron 2 + 3 = 5 unidades en 3 minutos -> 100 u/h (la subida a 20 fue una compra)
        self.assertAlmostEqual(100.0, tasa_reciente(historial, "A", 3600, 180))

    def test_sin_datos_suficientes_usa_el_promedio_desde_el_encendido(self):
        tasas = estimar_tasas(PRODUCTOS[:1], {1: 4}, 2.0, [], 1800, 0)
        self.assertEqual((2.0, "promedio desde que encendió el CRM"), tasas["Teclado inalámbrico"])

    def test_sin_ventas_no_compra_lo_que_esta_por_encima_del_minimo(self):
        tasas = {p["nombre"]: (0.0, "x") for p in PRODUCTOS}
        plan = deliberar(PRODUCTOS, tasas, CFG)
        compras = {i["producto"]: i["comprar"] for i in plan["items"]}
        self.assertEqual(0, compras["Teclado inalámbrico"])
        self.assertEqual(0, compras["Mouse óptico"])
        self.assertEqual(1, compras["Impresora multifuncional"], "tenía 2 y el mínimo es 3")

    def test_nunca_se_pasa_del_presupuesto(self):
        tasas = {p["nombre"]: (5.0, "x") for p in PRODUCTOS}
        for presupuesto in (0, 300000, 1000000, 3000000):
            cfg = dict(CFG, presupuesto=presupuesto)
            filas = _analisis(PRODUCTOS, tasas, cfg)
            for compra in generar_planes(filas, cfg).values():
                costo = sum(compra.get(f["producto"], 0) * f["costoUnitario"] for f in filas)
                self.assertLessEqual(costo, presupuesto)

    def test_elige_la_alternativa_de_mayor_utilidad(self):
        tasas = {"Teclado inalámbrico": (3.0, "x"), "Mouse óptico": (1.0, "x"),
                 "Monitor 24 pulgadas": (0.5, "x"), "Impresora multifuncional": (0.2, "x")}
        plan = deliberar(PRODUCTOS, tasas, CFG)
        mejor = max(e["utilidad"] for e in plan["estrategias"])
        self.assertEqual(mejor, plan["utilidad"])
        self.assertGreater(plan["mejora"], 0)
        self.assertEqual(1, sum(1 for e in plan["estrategias"] if e["elegida"]))
        self.assertLessEqual(plan["costoTotal"], CFG["presupuesto"])

    def test_con_presupuesto_escaso_prioriza_y_lo_explica(self):
        tasas = {"Teclado inalámbrico": (6.0, "x"), "Mouse óptico": (0.0, "x"),
                 "Monitor 24 pulgadas": (1.0, "x"), "Impresora multifuncional": (0.0, "x")}
        plan = deliberar(PRODUCTOS, tasas, dict(CFG, presupuesto=1500000))
        teclado = next(i for i in plan["items"] if i["producto"] == "Teclado inalámbrico")
        self.assertGreater(teclado["comprar"], 0, "el teclado se agota en 1 h: debe tener prioridad")
        self.assertTrue(any("presupuesto" in i["razon"] for i in plan["items"]))

    def test_utilidad_penaliza_productos_bajo_el_minimo(self):
        tasas = {p["nombre"]: (0.0, "x") for p in PRODUCTOS}
        filas = _analisis(PRODUCTOS, tasas, CFG)
        self.assertEqual(-500000, utilidad(filas, {}, CFG), "solo la impresora (2 u) está bajo el mínimo")
        self.assertEqual(0, utilidad(filas, {"Impresora multifuncional": 1}, CFG))

    def test_inventario_suficiente_no_propone_compras(self):
        productos = [dict(p, stock=100) for p in PRODUCTOS]
        tasas = {p["nombre"]: (1.0, "x") for p in PRODUCTOS}
        plan = deliberar(productos, tasas, CFG)
        self.assertFalse(plan["hayCompras"])
        self.assertEqual(0, plan["costoTotal"])


class MetricasPropias(unittest.TestCase):

    def test_formato_prometheus(self):
        m = Metricas()
        m.definir("vigia_alertas_total", "counter", "Alertas")
        m.sumar("vigia_alertas_total", tipo="AGOTADO")
        m.sumar("vigia_alertas_total", 2, tipo="AGOTADO")
        texto = m.texto()
        self.assertIn("# TYPE vigia_alertas_total counter", texto)
        self.assertIn('vigia_alertas_total{tipo="AGOTADO"} 3', texto)


if __name__ == "__main__":
    unittest.main()
