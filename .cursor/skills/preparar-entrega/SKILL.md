---
name: preparar-entrega
description: Prepara la entrega de un trabajo universitario o proyecto (README de instalación, prueba desde cero, paquete .tar.gz sin dependencias ni secretos y comandos para copiarlo a Windows).
disable-model-invocation: true
---

# Preparar entrega

1. Revisa que el proyecto corra desde cero en la VM: dependencias instaladas, `.env.example` completo,
   migraciones y seeders funcionando contra una base limpia (`--env=testing` o una base temporal).
2. Genera o actualiza `README.md` con: descripción en 3 líneas, requisitos con versiones, instalación paso a paso,
   cómo ejecutar, usuarios de prueba (sin contraseñas reales), estructura de carpetas y capturas sugeridas.
3. Lista lo que el enunciado pide y marca qué está cubierto y dónde (archivo o ruta). Señala lo que falte.
4. Crea el paquete en `~/entregas/` excluyendo `vendor`, `node_modules`, `.venv`, `.git`, `.env`, `storage/logs` y cachés:
   `tar --exclude=vendor --exclude=node_modules --exclude=.venv --exclude=.git --exclude=.env -czf ~/entregas/<nombre>-<fecha>.tar.gz -C <padre> <carpeta>`
   y muestra su tamaño con `ls -lh`.
5. Dame el comando para traerlo a Windows, indicando que va en PowerShell:
   `PS C:\Users\Personal> scp marcos@dev-lab.mshome.net:~/entregas/<archivo> .\Downloads\`
