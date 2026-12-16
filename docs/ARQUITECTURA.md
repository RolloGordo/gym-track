# GymTrack — propuesta técnica

Sistema inteligente personalizado = app móvil + servicios en la nube + módulo de recomendación de carga + IA generativa (plan y coach).

## Stack recomendado

| Capa | Tecnología | Por qué |
|---|---|---|
| App móvil | **React Native + Expo** (TypeScript, Expo Router) | Un solo código para Android e iOS (RNF01). Pruebas en el celular con **Expo Go** escaneando un QR; APK para los 20 participantes con **EAS Build**. |
| Estado local / offline | TanStack Query + SQLite (expo-sqlite) | En el gimnasio falla la señal: la serie se guarda local y se sincroniza después. |
| Backend y BD | **Supabase** (PostgreSQL + Auth + Row Level Security + Edge Functions) | Autenticación (RF01, RNF03), API REST automática, registro de eventos con marca de tiempo (RF06). Hay conexión directa desde Claude Code (MCP), así que puedo crear tablas y migraciones desde aquí. |
| Módulo de recomendación | Regla de sobrecarga progresiva (Python ya probado con pytest) **portada a TypeScript** en una Edge Function, con los mismos 15 casos de prueba | Es determinista y es la variable independiente: no la decide la IA. |
| IA (plan + coach) | **Claude API** desde una Edge Function (la clave nunca va en el celular) | Ver sección IA. |
| Base de conocimiento | **pgvector** en Supabase (RAG) | Glosario, pautas ACSM/NSCA, catálogo de ejercicios con equipo requerido. |
| Código | GitHub `gym-track` | |

Render/Vercel no hacen falta: Supabase cubre API, BD, autenticación y funciones.

## Modelos de IA

| Uso | Modelo | Precio (USD por millón de tokens, entrada / salida) |
|---|---|---|
| Generar y ajustar el plan (salida JSON validada con esquema) | `claude-opus-5-5`, esfuerzo `high` | 4 / 20 |
| Coach conversacional (dudas, guía de uso) | `claude-opus-5-5`, esfuerzo `low` (opción barata: `claude-haiku-5-5`, 0.10 / 0.50) | |

Estimado del piloto (20 usuarios × 12 semanas): planes ≈ 20 × 15 llamadas; coach ≈ 20 × 10 mensajes/semana. Con caché de prompt queda en el orden de decenas de dólares.

### ¿Fine-tuning?

**No es necesario ni conveniente.**

1. Claude no ofrece fine-tuning abierto en su API, y los modelos de frontera ya dominan la ciencia del entrenamiento.
2. Los antecedentes de la tesis (Washif 2024, Puce 2025, Havers 2025) dicen que el problema de los LLM no es el conocimiento sino la **progresión y la adaptación al historial**. Eso se resuelve con datos del usuario y reglas, no reentrenando.
3. Un modelo ajustado sin dataset validado por entrenadores agrega riesgo y no se puede justificar metodológicamente.

En su lugar se usan cuatro técnicas, todas sobre modelos de deep learning (transformers):

- **Salidas estructuradas** (JSON Schema): el plan siempre llega con ejercicio, series, rango de reps, descanso y RIR objetivo.
- **RAG**: el modelo responde citando la base de conocimiento propia (glosario, catálogo de ejercicios por equipo).
- **Contexto del usuario**: perfil (objetivo, lugar, equipo, altura, peso, nivel, lesiones) + historial reciente de series.
- **Guardarraíles deterministas**: un validador revisa el plan generado (volumen semanal por músculo, ejercicios compatibles con el equipo) y la carga de cada sesión la calcula siempre el módulo de recomendación (8–12 reps, +2.5–5 %).

## Estado actual (sin costo)

Mientras no haya presupuesto para la API de Claude, la app usa un **motor de reglas local**:

- `mobile/src/lib/generadorPlan.ts`: arma el plan según días, objetivo, lugar, equipo, nivel y lesiones, con un catálogo de 36 ejercicios y cargas iniciales estimadas por peso corporal.
- `mobile/src/lib/coach.ts`: entiende pedidos frecuentes (términos del glosario, cambio de equipo, dolor, número de días, cambiar un ejercicio, por qué cambió la carga) y responde con propuestas que el usuario aplica o descarta.
- `mobile/src/lib/progresion.ts`: regla de carga de la tesis, con 12 pruebas unitarias (`npm test`).

Cuando se active Claude, la Edge Function devuelve el mismo formato (plan JSON y propuestas), así que las pantallas no cambian y el motor local queda como respaldo sin conexión.

## Flujo

1. Perfil → Edge Function `generar-plan` → Claude (JSON) → validador → tablas `rutina`, `ejercicio_rutina`.
2. Sesión precargada (RF04) → el usuario confirma con un toque (RNF02) → `serie` + `evento` con marca de tiempo (RF06).
3. Al cerrar la sesión → `recomendar-carga` calcula la carga siguiente (RF07).
4. Coach → Edge Function `coach` → Claude con herramientas `proponer_ajuste`, `explicar_termino`. Todo cambio al plan se muestra como propuesta y el usuario lo aplica o descarta.

## Prototipo

Las 8 pantallas del diseño están en `prototipo/` y en el lienzo compartible. La app real (`mobile/`) las implementa.
