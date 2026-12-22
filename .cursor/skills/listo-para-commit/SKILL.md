---
name: listo-para-commit
description: Deja los cambios listos para commit (formato, lint, pruebas, revisión del diff y mensaje Conventional Commits en español). No hace push.
disable-model-invocation: true
---

# Listo para commit

1. `git status` y `git diff --stat` para ver el alcance. Si hay archivos que no deberían ir
   (`.env`, dumps, `vendor/`, `node_modules/`, `.venv/`, binarios), avísame y propón el `.gitignore`.
2. Formato y lint solo sobre lo cambiado:
   PHP `vendor/bin/pint --dirty` · Python `.venv/bin/ruff format` y `.venv/bin/ruff check --fix` · JS el linter del proyecto.
3. Pruebas: la suite del proyecto o, si es lenta, las pruebas relacionadas con los archivos cambiados.
   Muestra la salida real. Si algo falla, detente y explica la causa probable.
4. Revisa el diff como lo haría un revisor: código muerto, `dd()` / `print` / `console.log` olvidados,
   TODOs sin explicar, secretos, cambios fuera del alcance.
5. Propón el mensaje en este formato y espera mi OK antes de ejecutar `git commit`:
   `tipo(alcance): resumen en imperativo` (tipos: feat, fix, refactor, test, docs, chore, perf)
   + cuerpo de 2 a 4 viñetas con el porqué.
6. Nunca hagas `git push`. Al final dame el comando de push para que yo lo ejecute.
