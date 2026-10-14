#!/usr/bin/env bash
# Herramientas instaladas en el usuario (sin sudo): Maven y Node.js
export PATH="$HOME/.local/opt/apache-maven-3.9.11/bin:$HOME/.local/opt/node-v22.20.0-linux-x64/bin:$PATH"
# Playwright aún no reconoce Ubuntu 26.04; se usa el navegador compilado para 24.04 (compatible)
export PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64
