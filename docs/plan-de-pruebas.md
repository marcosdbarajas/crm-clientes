# Plan de pruebas · CRM PyMEs

## 1. Objetivo
Verificar que el CRM cumple sus requisitos y no tiene errores críticos **antes** de pasar a
la etapa de Lanzamiento, con pruebas **automatizadas**, **repetibles** y con **evidencia**.

## 2. Alcance
| Incluido | No incluido (fuera del alcance académico) |
|---|---|
| Reglas de validación de clientes | Pruebas de carga y estrés |
| Registro, búsqueda, resumen y eliminación | Persistencia en base de datos (se usa memoria) |
| API REST (códigos HTTP y mensajes) | Compatibilidad con varios navegadores |
| Flujo completo en el navegador | Pruebas de penetración formales |

## 3. Niveles de prueba y herramientas

| Nivel | Qué verifica | Herramienta | Cantidad |
|---|---|---|---|
| Unitarias | Una clase aislada (validador, servicio) | **JUnit 5** | 34 |
| Integración | Servidor HTTP + servicio + repositorio juntos | **JUnit 5** + `java.net.http.HttpClient` | 8 |
| End-to-end (E2E) | El sistema completo desde el navegador | **Playwright** (Chromium) | 6 |
| Cobertura | Qué porcentaje del código ejecutan las pruebas | **JaCoCo** | ≥ 70 % exigido |

Técnicas usadas: patrón **AAA** (Arrange-Act-Assert), **pruebas parametrizadas**
(`@ParameterizedTest`), **valores límite** (nombre de 2 vs 3 letras, valor 0 vs -1),
**particiones de equivalencia** (correos/teléfonos válidos e inválidos) y
**pruebas independientes** (`@BeforeEach` reinicia los datos).

## 4. Casos de prueba principales

| ID | Caso | Entrada | Resultado esperado | Nivel |
|---|---|---|---|---|
| CP-01 | Cliente válido | Datos completos | Se acepta | Unitaria |
| CP-02 | Correo inválido | `ana@`, `@espiga.co`, `ana@espiga` | Se rechaza | Unitaria |
| CP-03 | Teléfono inválido | 9 dígitos, 11 dígitos, empieza en 2 | Se rechaza | Unitaria |
| CP-04 | Nombre corto (valor límite) | `Al` | "El nombre debe tener al menos 3 caracteres" | Unitaria |
| CP-05 | Valor negativo (valor límite) | `-1` / `0` | Rechaza `-1`, acepta `0` | Unitaria |
| CP-06 | Correo duplicado | `ana@espiga.co` y `ANA@espiga.co` | Se rechaza el segundo | Unitaria |
| CP-07 | Búsqueda | `CARLOS`, `modas` | Encuentra sin importar mayúsculas | Unitaria |
| CP-08 | Total de oportunidades | 3 clientes | Suma 4.500.000 | Unitaria |
| CP-09 | API registrar | `POST /api/clientes` | 201 + JSON del cliente | Integración |
| CP-10 | API con error | correo inválido | 400 + mensaje claro | Integración |
| CP-11 | API eliminar | `DELETE` dos veces | 204 y luego 404 | Integración |
| CP-12 | Seguridad de rutas | `/../pom.xml` | No entrega el archivo | Integración |
| E2E-01 | Carga inicial | Abrir la página | Servicio activo, 0 clientes | E2E |
| E2E-02 | Registrar desde la interfaz | Formulario completo | Aparece en la tabla y suben los totales | E2E |
| E2E-03 | Error visible al usuario | Correo inválido | Mensaje rojo, no se guarda | E2E |
| E2E-04 | Duplicado desde la interfaz | Mismo correo dos veces | Mensaje "Ya existe…" | E2E |
| E2E-05 | Búsqueda en vivo | `ferre` | Solo muestra Ferretería | E2E |
| E2E-06 | Eliminar desde la interfaz | Clic en Eliminar | Desaparece y el total vuelve a 0 | E2E |

## 5. Criterios de aceptación (salida de la etapa)
1. El 100 % de las pruebas pasa (`BUILD SUCCESS`).
2. Cobertura de líneas ≥ 70 % (si no, `mvn verify` falla automáticamente).
3. Reportes y evidencias generados en cada ejecución.

## 6. Cómo se ejecuta
```bash
./scripts/ejecutar-pruebas.sh   # todo: JUnit + cobertura + E2E + evidencias
mvn test                        # solo JUnit
cd e2e && npx playwright test   # solo E2E
./scripts/demo-falla.sh         # demostración: un defecto hace fallar las pruebas
```

## 7. Resultados obtenidos
| Métrica | Resultado |
|---|---|
| Pruebas JUnit | **42 / 42 aprobadas** |
| Pruebas E2E | **6 / 6 aprobadas** |
| Cobertura de líneas | **87,2 %** |
| Defecto simulado (correo duplicado) | **Detectado** por CP-06 (unitaria) y E2E-04 |
