# Plan de pruebas · CRM PyMEs

## 1. Objetivo
Verificar que el CRM cumple sus requisitos y no tiene errores críticos **antes** de pasar a
Lanzamiento, con énfasis en las dos áreas de mayor riesgo:
**seguridad** (nadie entra sin credenciales válidas ni hace lo que su rol no permite) y
**manejo de datos** (el inventario nunca queda en números negativos).

## 2. Alcance
| Incluido | Fuera del alcance académico |
|---|---|
| Autenticación, sesiones, bloqueo por intentos y roles | Pruebas de carga y estrés |
| Inventario y ventas (stock, cantidades, totales, concurrencia) | Persistencia en base de datos (se usa memoria) |
| Registro, búsqueda y eliminación de clientes | Compatibilidad con varios navegadores |
| API REST (códigos HTTP y mensajes) y flujos en el navegador | Pruebas de penetración formales |

## 3. Niveles de prueba y herramientas
| Nivel | Qué verifica | Herramienta | Cantidad |
|---|---|---|---|
| Unitarias | Una clase aislada (AuthService, InventarioService, Monitor, validador…) | **JUnit 5** | 86 |
| Integración | Servidor HTTP real + servicios, vía peticiones HTTP | **JUnit 5** + `HttpClient` | 35 |
| API (colección) | Los mismos flujos, como los ejecutaría un tester | **Postman + Newman** | 21 peticiones / 42 validaciones |
| End-to-end | El sistema completo desde el navegador | **Playwright** (Chromium) | 17 |
| Cobertura | Porcentaje del código ejecutado por las pruebas | **JaCoCo** | ≥ 70 % exigido |

Técnicas: patrón **AAA**, **pruebas parametrizadas**, **valores límite** (vender 6, 7 y 8 con 6 en
bodega; cantidad 0 y -1), **particiones de equivalencia** (credenciales válidas e inválidas),
**reloj controlado** para probar la expiración de sesión, **concurrencia** (10 ventas simultáneas)
y **pruebas independientes** (los datos se reinician antes de cada prueba).

## 4. Casos de prueba de seguridad
| ID | Caso | Resultado esperado | Niveles |
|---|---|---|---|
| SEG-01 | Login con contraseña incorrecta | 401 "Usuario o contraseña incorrectos", sin token | Unit · API · Postman · E2E |
| SEG-02 | Login con usuario inexistente | Mismo mensaje que SEG-01 (no revela usuarios) | Unit · API · Postman · E2E |
| SEG-03 | Login correcto | 200 con token y rol; entra a la aplicación | Unit · API · Postman · E2E |
| SEG-04 | Cerrar sesión | El token deja de servir (401) | Unit · API · Postman · E2E |
| SEG-05 | Vendedor intenta eliminar un cliente | 403 "No tiene permisos para esta acción" | Unit · API · Postman · E2E |
| SEG-06 | Acceso a datos sin token o con token inventado | 401 | API · Postman |
| SEG-07 | 5 intentos fallidos seguidos | Cuenta bloqueada 15 min aunque la clave sea correcta; luego se libera | Unit · API |
| SEG-08 | Sesión con más de 30 minutos | 401 "La sesión expiró" | Unit |
| SEG-09 | Contraseñas guardadas | Hash PBKDF2 con sal, nunca texto plano | Unit |
| SEG-10 | Ruta `/../pom.xml` | No entrega archivos internos | API |

## 5. Casos de prueba de manejo de datos (inventario)
| ID | Caso | Resultado esperado | Niveles |
|---|---|---|---|
| INV-01 | **Vender 8 con 6 en bodega** | 409 "Stock insuficiente…", el stock sigue en 6, no se registra venta | Unit · API · Postman · E2E |
| INV-02 | Venta válida de 2 | 201, total = 170.000, stock baja a 4 | Unit · API · Postman · E2E |
| INV-03 | Cantidad negativa o cero | 400 "La cantidad debe ser mayor que cero" | Unit · API · Postman · E2E |
| INV-04 | Valores límite: vender 6 y luego 1 / vender 7 | Vender 6 deja 0; lo demás se rechaza | Unit |
| INV-05 | 10 ventas simultáneas de 1 con 6 en bodega | Solo 6 se realizan; el stock nunca es negativo | Unit |
| INV-06 | Producto inexistente o cantidad no numérica | 404 / 400 | Unit · API |

## 6. Casos de prueba de monitoreo
| ID | Caso | Resultado esperado | Niveles |
|---|---|---|---|
| MON-01 | El administrador abre el panel | Ve la hora de encendido, el tiempo activo y el evento APP_INICIADA | E2E |
| MON-02 | Ataque mientras el administrador mira | Fuerza bruta y recorrido de rutas aparecen solos en el panel | Unit · API · E2E |
| MON-03 | El vendedor intenta ver el monitoreo | No ve la pestaña; la API responde 403 | API · E2E |
| MON-04 | Reinicio de la aplicación | El registro de auditoría se conserva (archivo / volumen de Docker) | Unit · Docker |
| MON-05 | Clasificación de eventos | Cada petición queda con su tipo y nivel (INFO / ALERTA / CRÍTICO) | Unit |
| MON-06 | Métricas para Prometheus | `/metrics` en formato Prometheus, sin datos sensibles, contadores en 0 desde el inicio | Unit · API |
| MON-07 | Alertas de Prometheus | Tras simular ataques: AtaqueFuerzaBruta y RecorridoDeRutas en FIRING | Docker |

## 7. Casos de prueba de clientes
| ID | Caso | Resultado esperado |
|---|---|---|
| CLI-01 | Cliente válido | Se registra y normaliza (correo en minúsculas) |
| CLI-02 | Correo, teléfono, nombre o valor inválidos | Se rechaza con un mensaje claro |
| CLI-03 | Correo duplicado (sin importar mayúsculas) | Se rechaza el segundo |
| CLI-04 | Búsqueda por nombre o empresa | Encuentra sin distinguir mayúsculas |
| CLI-05 | Resumen | Suma correcta de oportunidades |

## 8. Criterios de aceptación (salida de la etapa)
1. El 100 % de las pruebas pasa (JUnit, Newman y Playwright).
2. Cobertura de líneas ≥ 70 % (si no, `mvn verify` falla automáticamente).
3. Reportes y evidencias generados en cada ejecución.

## 9. Cómo se ejecuta
```bash
./scripts/ejecucion-oficial.sh         # ejecución oficial completa + informe
./scripts/ejecutar-pruebas.sh          # solo las pruebas: JUnit + cobertura + Newman + E2E
./scripts/inyectar-defecto.sh inventario     # inyección de defecto: se quita el control de stock
./scripts/inyectar-defecto.sh seguridad      # inyección de defecto: se quita la verificación de contraseña
```

## 10. Resultados obtenidos
| Métrica | Resultado |
|---|---|
| Pruebas JUnit (unitarias + integración) | **121 / 121 aprobadas** |
| Postman / Newman | **21 peticiones, 42 validaciones, 0 fallos** |
| Pruebas E2E | **17 / 17 aprobadas** |
| Cobertura de líneas | **93,4 %** (seguridad y servicio: 98 %, monitoreo: 96 %) |
| Defecto inyectado: sin control de stock | **Detectado**: 5 pruebas fallan (se llegó a stock -4) |
| Defecto inyectado: sin verificación de contraseña | **Detectado**: 9 pruebas fallan |
| Monitoreo (Docker) | **3 alertas de Prometheus en FIRING** tras la simulación de ataques |
| Hallazgo real | SEG-01 (E2E) detectó que el panel del CRM se veía antes del login; corregido en el CSS |
