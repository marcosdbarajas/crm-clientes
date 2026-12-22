---
name: laravel-feature
description: Crea un módulo CRUD completo en Laravel (migración, modelo, factory, FormRequests, Policy, controlador, rutas, vistas o Resource y pruebas). Úsalo cuando pida "crea el módulo / CRUD de X".
disable-model-invocation: true
---

# Módulo Laravel de punta a punta

Entrada que necesitas (pregunta solo lo que falte): nombre del recurso, campos con tipo y reglas,
quién puede ver, crear, editar y borrar, y si es web (Blade) o API (JSON).

1. Reconocimiento: lee `composer.json`, `routes/web.php` o `routes/api.php` y un módulo existente.
   Copia sus convenciones (nombres, carpetas, estilo de vistas, Pest o PHPUnit).
2. Plan en 10 líneas como máximo con la lista de archivos. Si son más de 5 archivos, espera mi OK.
3. Genera la base con Artisan, no a mano:
   `php artisan make:model <Modelo> -mf --policy` y
   `php artisan make:request Store<Modelo>Request` / `Update<Modelo>Request`.
   Controlador: `php artisan make:controller <Modelo>Controller --resource --model=<Modelo>`
   (o `--api` si es API).
4. Migración reversible con tipos, índices y claves foráneas. Modelo con `$fillable`, `casts()` y relaciones tipadas.
5. FormRequests con reglas completas y `authorize()` delegando en la Policy.
6. Controlador delgado: autoriza, valida (FormRequest), delega en una Action/Service si hay lógica, responde.
   Rutas con `Route::resource` / `apiResource` y middleware `auth` + `can:`.
7. Vistas Blade siguiendo el layout existente, o `JsonResource` si es API.
8. Pruebas feature: listar, crear, actualizar y borrar (caso feliz), 403 sin permiso y 422 por validación.
9. Verifica y muestra la salida real:
   `php artisan migrate --env=testing` (si aplica) · `php artisan test --filter=<Modelo>` ·
   `vendor/bin/pint --dirty` · `php artisan route:list --path=<recurso>`
10. Cierra con: archivos creados o modificados, comandos ejecutados con su resultado y pendientes.
