# GymTrack

Sistema inteligente personalizado para el monitoreo del entrenamiento físico (proyecto de tesis).
App móvil que arma un plan de entrenamiento según el objetivo, el equipo y el nivel del usuario, precarga cada serie para registrarla con un toque, ajusta la carga de la siguiente sesión con la regla de sobrecarga progresiva (8–12 reps, +2.5–5 %) y acompaña al usuario con un coach conversacional.

| Carpeta | Contenido |
|---|---|
| `mobile/` | App en React Native + Expo (Expo Router, TypeScript) |
| `supabase/migrations/` | Esquema de base de datos con Row Level Security |
| `docs/` | Arquitectura y decisiones técnicas |
| `prototipo/` | Prototipo navegable de las pantallas (lienzo de diseño) |

## Probar la app

```bash
cd mobile
npm install
npx expo start
```

- **En el celular:** instala Expo Go, escanea el QR.
- **En el navegador:** pulsa `w` en la terminal de Expo.
- **Pruebas del algoritmo de carga:** `npm test`.

## Estado

- Plan y coach funcionan con un motor de reglas local (gratis, sin conexión).
- La IA generativa (Claude API) se conecta después mediante una Edge Function, sin cambiar la app.
- Los datos se guardan en el teléfono y se sincronizan con Supabase cuando hay sesión y señal.
