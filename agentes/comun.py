"""Piezas compartidas por los dos agentes: cliente del CRM, lectura de métricas y servidor HTTP.

Solo usa la biblioteca estándar de Python (no hay que instalar nada).
"""
import json
import os
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def env(nombre, defecto):
    """Lee una variable de entorno y la convierte al tipo del valor por defecto."""
    valor = os.environ.get(nombre)
    if valor is None or valor == "":
        return defecto
    if isinstance(defecto, bool):
        return valor.strip().lower() in ("1", "true", "si", "sí", "yes")
    if isinstance(defecto, int):
        return int(valor)
    if isinstance(defecto, float):
        return float(valor)
    return valor


def ahora_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def log(agente, mensaje):
    print(f"{time.strftime('%Y-%m-%d %H:%M:%S')} [{agente}] {mensaje}", flush=True)


# --------------------------------------------------------------------------- CRM

class ErrorCRM(Exception):
    def __init__(self, codigo, mensaje):
        super().__init__(f"{codigo}: {mensaje}")
        self.codigo = codigo
        self.mensaje = mensaje


class ClienteCRM:
    """Habla con la API REST del CRM. Inicia sesión una vez y renueva el token si vence (401)."""

    def __init__(self, base, usuario, contrasena, timeout=5):
        self.base = base.rstrip("/")
        self.usuario = usuario
        self.contrasena = contrasena
        self.timeout = timeout
        self.token = None
        self._candado = threading.Lock()

    def _pedir(self, metodo, ruta, datos=None, con_token=True):
        cuerpo = urllib.parse.urlencode(datos).encode() if datos is not None else None
        req = urllib.request.Request(self.base + ruta, data=cuerpo, method=metodo)
        if cuerpo is not None:
            req.add_header("Content-Type", "application/x-www-form-urlencoded")
        if con_token and self.token:
            req.add_header("Authorization", "Bearer " + self.token)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                return r.status, r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode("utf-8", "replace")

    def iniciar_sesion(self):
        codigo, cuerpo = self._pedir("POST", "/api/login",
                                     {"usuario": self.usuario, "contrasena": self.contrasena}, False)
        if codigo != 200:
            raise ErrorCRM(codigo, _mensaje(cuerpo))
        self.token = json.loads(cuerpo)["token"]

    def api(self, metodo, ruta, datos=None):
        """Petición autenticada; devuelve el JSON de la respuesta o lanza ErrorCRM."""
        with self._candado:
            if not self.token:
                self.iniciar_sesion()
        codigo, cuerpo = self._pedir(metodo, ruta, datos)
        if codigo == 401:  # la sesión expira a los 30 minutos: se renueva una vez
            with self._candado:
                self.iniciar_sesion()
            codigo, cuerpo = self._pedir(metodo, ruta, datos)
        if codigo >= 400:
            raise ErrorCRM(codigo, _mensaje(cuerpo))
        return json.loads(cuerpo) if cuerpo else None

    def disponible(self):
        try:
            codigo, cuerpo = self._pedir("GET", "/api/salud", con_token=False)
            return codigo == 200 and '"ok"' in cuerpo
        except OSError:
            return False

    def metricas(self):
        codigo, cuerpo = self._pedir("GET", "/metrics", con_token=False)
        if codigo != 200:
            raise ErrorCRM(codigo, "no se pudieron leer las métricas")
        return leer_metricas(cuerpo)


def _mensaje(cuerpo):
    try:
        return json.loads(cuerpo).get("error", cuerpo)
    except (ValueError, AttributeError):
        return cuerpo


_LINEA = re.compile(r'^([a-zA-Z_:][a-zA-Z0-9_:]*)(\{(.*)\})?\s+(\S+)')
_ETIQUETA = re.compile(r'([a-zA-Z_][a-zA-Z0-9_]*)="((?:[^"\\]|\\.)*)"')


def leer_metricas(texto):
    """Convierte el texto de /metrics en una lista de (nombre, {etiquetas}, valor)."""
    resultado = []
    for linea in texto.splitlines():
        if not linea or linea.startswith("#"):
            continue
        m = _LINEA.match(linea)
        if not m:
            continue
        etiquetas = {}
        if m.group(3):
            for k, v in _ETIQUETA.findall(m.group(3)):
                etiquetas[k] = v.replace('\\"', '"').replace("\\n", "\n").replace("\\\\", "\\")
        try:
            resultado.append((m.group(1), etiquetas, float(m.group(4))))
        except ValueError:
            pass
    return resultado


# ------------------------------------------------------------- métricas propias

class Metricas:
    """Contadores y medidores del agente en formato Prometheus (los lee Prometheus y los grafica Grafana)."""

    def __init__(self):
        self._valores = {}  # (nombre, etiquetas ordenadas) -> valor
        self._ayuda = {}
        self._candado = threading.Lock()

    def definir(self, nombre, tipo, ayuda):
        self._ayuda[nombre] = (tipo, ayuda)

    def poner(self, nombre, valor, **etiquetas):
        with self._candado:
            self._valores[(nombre, tuple(sorted(etiquetas.items())))] = float(valor)

    def sumar(self, nombre, cantidad=1, **etiquetas):
        clave = (nombre, tuple(sorted(etiquetas.items())))
        with self._candado:
            self._valores[clave] = self._valores.get(clave, 0.0) + cantidad

    def valor(self, nombre, **etiquetas):
        return self._valores.get((nombre, tuple(sorted(etiquetas.items()))), 0.0)

    def texto(self):
        lineas = []
        with self._candado:
            nombres = sorted({n for n, _ in self._valores} | set(self._ayuda))
            for nombre in nombres:
                tipo, ayuda = self._ayuda.get(nombre, ("gauge", "Métrica del agente"))
                lineas.append(f"# HELP {nombre} {ayuda}")
                lineas.append(f"# TYPE {nombre} {tipo}")
                for (n, etiquetas), v in sorted(self._valores.items()):
                    if n != nombre:
                        continue
                    et = ",".join(f'{k}="{_escapar(str(val))}"' for k, val in etiquetas)
                    num = str(int(v)) if v == int(v) else f"{v:.6f}"
                    lineas.append(f"{nombre}{{{et}}} {num}" if et else f"{nombre} {num}")
        return "\n".join(lineas) + "\n"


def _escapar(valor):
    return valor.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")


# ----------------------------------------------------------------- servidor HTTP

def servir(puerto, rutas, nombre):
    """Levanta un servidor HTTP en segundo plano. rutas: {("GET", "/ruta"): funcion(cuerpo_json) -> (codigo, tipo, cuerpo)}."""

    class Manejador(BaseHTTPRequestHandler):
        def _atender(self, metodo):
            ruta = urllib.parse.urlparse(self.path).path
            funcion = rutas.get((metodo, ruta))
            if funcion is None:
                return self._responder(404, "application/json", {"error": "No encontrado"})
            datos = {}
            largo = int(self.headers.get("Content-Length") or 0)
            if largo:
                try:
                    datos = json.loads(self.rfile.read(largo).decode("utf-8") or "{}")
                except ValueError:
                    return self._responder(400, "application/json", {"error": "JSON inválido"})
            try:
                codigo, tipo, cuerpo = funcion(datos)
            except Exception as e:  # el agente nunca se cae por una petición
                log(nombre, f"error atendiendo {metodo} {ruta}: {e}")
                codigo, tipo, cuerpo = 500, "application/json", {"error": "Error interno del agente"}
            self._responder(codigo, tipo, cuerpo)

        def _responder(self, codigo, tipo, cuerpo):
            if not isinstance(cuerpo, (str, bytes)):
                cuerpo = json.dumps(cuerpo, ensure_ascii=False)
            if isinstance(cuerpo, str):
                cuerpo = cuerpo.encode("utf-8")
            self.send_response(codigo)
            self.send_header("Content-Type", tipo + ("; charset=utf-8" if "charset" not in tipo else ""))
            self.send_header("Content-Length", str(len(cuerpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(cuerpo)

        def do_GET(self):
            self._atender("GET")

        def do_POST(self):
            self._atender("POST")

        def log_message(self, *args):  # sin ruido en la consola
            pass

    servidor = ThreadingHTTPServer(("0.0.0.0", puerto), Manejador)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return servidor


def pagina(archivo):
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), archivo)
    with open(ruta, encoding="utf-8") as f:
        return f.read()


def enviar_json(url, datos, timeout=3):
    """POST con cuerpo JSON (lo usa el Vigía para avisarle al Asesor). Devuelve True si respondió 2xx."""
    req = urllib.request.Request(url, data=json.dumps(datos).encode("utf-8"), method="POST",
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return 200 <= r.status < 300
    except (urllib.error.URLError, OSError):
        return False


def leer_json(url, timeout=3):
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))
