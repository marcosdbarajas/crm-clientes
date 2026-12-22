---
name: revisar-seguridad
description: Revisión de seguridad del código cambiado o de un módulo (OWASP adaptado a Laravel, FastAPI, Spring y n8n) con hallazgos priorizados. Úsalo antes de entregar o desplegar.
disable-model-invocation: true
---

# Revisión de seguridad

Alcance por defecto: los cambios sin commitear (`git diff` y `git diff --staged`). Si te indico un módulo, revisa ese.
Delega la lectura profunda en el subagente `auditor-seguridad` si el alcance pasa de 10 archivos.

Revisa en este orden:
1. Autenticación y autorización: cada ruta o endpoint protegido, Policies/Gates o dependencias de auth,
   acceso a recursos de otros usuarios (IDOR).
2. Validación de entradas y asignación masiva (`$fillable`, esquemas Pydantic, `@Valid`).
3. Inyección: SQL crudo con concatenación, comandos de sistema, plantillas sin escapar (`{!! !!}`), rutas de archivo.
4. Secretos: claves en código, logs, JSON de n8n o commits. `.env` fuera de git.
5. Uploads, webhooks (firma HMAC), CORS, CSRF y rate limiting.
6. Dependencias con vulnerabilidades conocidas: `composer audit`, `pip-audit` si está instalado, `npm audit`.

Entrega una tabla: severidad (Crítica, Alta, Media, Baja), archivo:línea, problema, cómo explotarlo en una frase
y corrección concreta. No corrijas nada sin que te lo pida; al final ofrece aplicar las correcciones críticas y altas.
