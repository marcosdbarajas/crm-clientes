#!/usr/bin/env bash
# Herramientas instaladas en el usuario (sin sudo) en la VM: Maven y Node.js
for d in "$HOME/.local/opt/apache-maven-3.9.11/bin" "$HOME/.local/opt/node-v22.20.0-linux-x64/bin"; do
  if [ -d "$d" ]; then export PATH="$d:$PATH"; fi
done
# Playwright aún no reconoce Ubuntu 26.04; se usa el navegador compilado para 24.04 (compatible)
if grep -q 'VERSION_ID="26' /etc/os-release 2>/dev/null; then
  export PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64
fi
