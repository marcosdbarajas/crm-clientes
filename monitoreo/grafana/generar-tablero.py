"""Genera el tablero de Grafana del CRM (tableros/crm-pymes.json). Uso: python3 generar-tablero.py"""
import json
import pathlib

DS = {"type": "prometheus", "uid": "prometheus"}
SEGURIDAD = "LOGIN_FALLIDO|FUERZA_BRUTA|CUENTA_BLOQUEADA|ACCESO_DENEGADO|ACCESO_NO_AUTENTICADO|RECORRIDO_DE_RUTAS"
paneles = []


def panel(titulo, tipo, consultas, x, y, w, h, **extra):
    p = {"id": len(paneles) + 1, "title": titulo, "type": tipo, "datasource": DS,
         "gridPos": {"x": x, "y": y, "w": w, "h": h},
         "targets": [{"refId": chr(65 + i), "expr": c[0], "legendFormat": c[1], "datasource": DS}
                     for i, c in enumerate(consultas)]}
    p.update(extra)
    paneles.append(p)


def umbrales(*pasos):
    return {"mode": "absolute", "steps": [{"color": c, "value": v} for v, c in pasos]}


def stat(titulo, expr, x, w, unidad="short", pasos=((None, "green"),), mapeos=None, color="background"):
    defaults = {"unit": unidad, "decimals": 0, "thresholds": umbrales(*pasos), "color": {"mode": "thresholds"}}
    if mapeos:
        defaults["mappings"] = mapeos
    panel(titulo, "stat", [(expr, "")], x, 0, w, 4,
          fieldConfig={"defaults": defaults, "overrides": []},
          options={"colorMode": color, "graphMode": "area", "textMode": "value",
                   "reduceOptions": {"calcs": ["lastNotNull"], "fields": "", "values": False}})


def serie(titulo, consultas, x, y, w, h=8, unidad="short", apilado=False):
    custom = {"drawStyle": "line", "lineWidth": 2, "fillOpacity": 18, "showPoints": "never"}
    if apilado:
        custom.update({"drawStyle": "bars", "fillOpacity": 80, "stacking": {"mode": "normal"}})
    panel(titulo, "timeseries", consultas, x, y, w, h,
          fieldConfig={"defaults": {"unit": unidad, "custom": custom, "color": {"mode": "palette-classic"}}, "overrides": []},
          options={"legend": {"displayMode": "list", "placement": "bottom"}, "tooltip": {"mode": "multi"}})


# Fila 1: estado general
stat("Estado del CRM", 'up{job="crm"}', 0, 4, pasos=((None, "red"), (1, "green")),
     mapeos=[{"type": "value", "options": {"0": {"text": "CAÍDO"}, "1": {"text": "EN LÍNEA"}}}])
stat("Tiempo activo", "crm_tiempo_activo_segundos", 4, 4, unidad="s", color="value")
stat("Peticiones (total)", "sum(crm_http_peticiones_total)", 8, 4, color="value")
stat("Alertas de seguridad (5 min)", 'round(sum(increase(crm_eventos_nivel_total{nivel="ALERTA"}[5m])))', 12, 4,
     pasos=((None, "green"), (1, "orange")))
stat("Eventos CRÍTICOS (5 min)", 'round(sum(increase(crm_eventos_nivel_total{nivel="CRITICO"}[5m])))', 16, 4,
     pasos=((None, "green"), (1, "red")))
stat("Sesiones activas", "crm_sesiones_activas", 20, 4, color="value")

# Fila 2: tráfico y rendimiento
serie("Peticiones por segundo según código HTTP", [("sum by (codigo) (rate(crm_http_peticiones_total[1m]))", "{{codigo}}")],
      0, 4, 12, unidad="reqps")
serie("Tiempo de respuesta (percentiles)", [
    ("histogram_quantile(0.50, sum by (le) (rate(crm_http_duracion_segundos_bucket[1m])))", "p50"),
    ("histogram_quantile(0.95, sum by (le) (rate(crm_http_duracion_segundos_bucket[1m])))", "p95")],
      12, 4, 12, unidad="s")

# Fila 3: seguridad
serie("Eventos de seguridad (cada minuto)",
      [('round(sum by (tipo) (increase(crm_eventos_total{tipo=~"' + SEGURIDAD + '"}[1m])))', "{{tipo}}")], 0, 12, 16, apilado=True)
panel("Total por tipo de evento de seguridad", "bargauge",
      [('sum by (tipo) (crm_eventos_total{tipo=~"' + SEGURIDAD + '"})', "{{tipo}}")], 16, 12, 8, 8,
      fieldConfig={"defaults": {"thresholds": umbrales((None, "orange"), (5, "red")), "color": {"mode": "thresholds"}}, "overrides": []},
      options={"orientation": "horizontal", "displayMode": "gradient",
               "reduceOptions": {"calcs": ["lastNotNull"], "fields": "", "values": False}})

# Fila 4: negocio y recursos
serie("Negocio: clientes, unidades en bodega y ventas", [
    ("crm_clientes_registrados", "clientes"), ("crm_productos_stock_unidades", "unidades en bodega"),
    ("crm_ventas_realizadas", "ventas")], 0, 20, 12)
serie("Memoria de la JVM", [('crm_jvm_memoria_bytes{tipo="usada"}', "usada"), ('crm_jvm_memoria_bytes{tipo="maxima"}', "máxima")],
      12, 20, 12, unidad="bytes")

tablero = {
    "uid": "crm-pymes", "title": "CRM PyMEs · Monitoreo en tiempo real", "tags": ["crm", "seguridad"],
    "timezone": "browser", "refresh": "5s", "time": {"from": "now-30m", "to": "now"},
    "schemaVersion": 39, "version": 1, "editable": True, "panels": paneles,
}
destino = pathlib.Path(__file__).with_name("tableros") / "crm-pymes.json"
destino.write_text(json.dumps(tablero, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("Tablero generado:", destino, "-", len(paneles), "paneles")
