#!/usr/bin/env python3
"""
Formatea los archivos que editó el agente, al final de cada turno.

Dos fases (para no romper ediciones de varios pasos, por ejemplo un import que se usa
en la edición siguiente):
  --registrar  (hook afterFileEdit): anota la ruta del archivo editado.
  --aplicar    (hook stop): formatea todos los archivos anotados en el turno.

Herramientas (si no existen, no hace nada):
  PHP           -> vendor/bin/pint del proyecto (no toca *.blade.php)
  Python        -> ruff format + orden de imports (usa .venv/bin/ruff o el ruff del sistema)
  JS/TS/CSS/Vue -> prettier, solo si el proyecto ya lo tiene en node_modules

Nunca bloquea al agente: ante cualquier error, sigue.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

OMITIR = {
    "vendor",
    "node_modules",
    ".venv",
    "venv",
    "storage",
    "bootstrap",
    ".git",
    "target",
    "dist",
    "build",
}
PRETTIER_EXT = {".js", ".jsx", ".ts", ".tsx", ".css", ".scss", ".vue"}


def leer_entrada() -> dict:
    try:
        datos = json.load(sys.stdin)
        return datos if isinstance(datos, dict) else {}
    except ValueError:
        return {}


def archivo_pendientes(datos: dict) -> Path:
    conv = re.sub(r"[^A-Za-z0-9_-]", "", str(datos.get("conversation_id") or "general"))[:80]
    carpeta = Path(tempfile.gettempdir()) / f"grok-kit-format-{os.getuid()}"
    carpeta.mkdir(mode=0o700, exist_ok=True)
    return carpeta / f"{conv or 'general'}.txt"


def buscar_hacia_arriba(desde: Path, relativo: str, tope: Path | None) -> Path | None:
    for carpeta in [desde, *desde.parents]:
        candidato = carpeta / relativo
        if candidato.exists():
            return candidato
        if tope is not None and carpeta == tope:
            break
    return None


def ejecutar(cmd: list[str], cwd: Path) -> None:
    try:
        r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=30, check=False)
        if r.returncode not in (0, 1):
            print(f"[format] {cmd[0]} -> código {r.returncode}: {r.stderr[:300]}", file=sys.stderr)
    except (OSError, subprocess.SubprocessError) as e:
        print(f"[format] omitido ({e})", file=sys.stderr)


def formatear(ruta: Path, raiz: Path) -> None:
    if not ruta.is_file() or OMITIR.intersection(ruta.parts):
        return
    tope = raiz if raiz in ruta.parents else None
    ext = ruta.suffix.lower()

    if ext == ".php" and not ruta.name.endswith(".blade.php"):
        pint = buscar_hacia_arriba(ruta.parent, "vendor/bin/pint", tope)
        if pint:
            ejecutar([str(pint), "--quiet", str(ruta)], cwd=pint.parents[2])

    elif ext == ".py":
        venv_ruff = buscar_hacia_arriba(ruta.parent, ".venv/bin/ruff", tope)
        local_ruff = Path.home() / ".local" / "bin" / "ruff"
        ruff = (
            str(venv_ruff)
            if venv_ruff
            else shutil.which("ruff") or (str(local_ruff) if local_ruff.exists() else None)
        )
        if ruff:
            carpeta = venv_ruff.parents[2] if venv_ruff else ruta.parent
            ejecutar([ruff, "format", "--quiet", str(ruta)], cwd=carpeta)
            ejecutar([ruff, "check", "--select", "I", "--fix", "--quiet", str(ruta)], cwd=carpeta)

    elif ext in PRETTIER_EXT:
        prettier = buscar_hacia_arriba(ruta.parent, "node_modules/.bin/prettier", tope)
        if prettier:
            cmd = [str(prettier), "--write", "--log-level", "warn", str(ruta)]
            ejecutar(cmd, cwd=prettier.parents[2])


def main() -> int:
    datos = leer_entrada()
    raiz = Path(os.environ.get("CURSOR_PROJECT_DIR") or os.getcwd()).resolve()
    try:
        pendientes = archivo_pendientes(datos)
        if "--registrar" in sys.argv:
            ruta = str(datos.get("file_path") or "")
            if ruta:
                with pendientes.open("a", encoding="utf-8") as f:
                    f.write(ruta + "\n")
        elif "--aplicar" in sys.argv and pendientes.exists():
            rutas = dict.fromkeys(pendientes.read_text(encoding="utf-8").splitlines())
            pendientes.unlink(missing_ok=True)
            for r in rutas:
                p = Path(r)
                formatear(p if p.is_absolute() else (raiz / p).resolve(), raiz)
    except OSError as e:
        print(f"[format] omitido ({e})", file=sys.stderr)
    print("{}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
