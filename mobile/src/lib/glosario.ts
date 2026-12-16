export type Termino = { clave: string; nombre: string; corto: string; texto: string; patrones: RegExp };

export const GLOSARIO: Termino[] = [
  {
    clave: 'rir', nombre: 'RIR (repeticiones en reserva)', corto: 'Cuántas más podías hacer',
    texto: 'Cuántas repeticiones más podías hacer con buena técnica al terminar la serie. RIR 0 es el fallo; RIR 2 significa que te quedaban dos. Para ganar músculo, la mayoría de series deberían terminar entre RIR 1 y 3. Lo uso para saber si la carga te queda fácil.',
    patrones: /\brir\b|reserva/i,
  },
  {
    clave: 'rpe', nombre: 'RPE', corto: 'Esfuerzo del 1 al 10',
    texto: 'Esfuerzo percibido del 1 al 10. RPE 10 es el máximo posible; RPE 8 equivale más o menos a RIR 2. En GymTrack usamos RIR porque es más fácil de contar.',
    patrones: /\brpe\b|esfuerzo percibido/i,
  },
  {
    clave: 'efectiva', nombre: 'Serie efectiva', corto: 'La que termina cerca del fallo',
    texto: 'Una serie que terminas cerca del fallo (RIR 0 a 3). Las series que se quedan muy lejos casi no cuentan para ganar músculo.',
    patrones: /serie(s)? efectiva/i,
  },
  {
    clave: 'sobrecarga', nombre: 'Sobrecarga progresiva', corto: 'Pedir un poco más cada vez',
    texto: 'Pedirle al cuerpo un poco más con el tiempo: más carga o más repeticiones. Es la regla de la app: trabajas de 8 a 12 repeticiones; cuando haces 12 en todas las series, la próxima sesión sube la carga entre 2.5 y 5 %. Si ninguna serie llega a 8, baja 5 %. En los demás casos se mantiene y te pido una repetición más.',
    patrones: /sobrecarga|progresi(ó|o)n|por qu(é|e) (sub|baj)/i,
  },
  {
    clave: 'descarga', nombre: 'Descarga (deload)', corto: 'Semana suave para recuperar',
    texto: 'Una semana con menos volumen (una serie menos por ejercicio) para recuperarte y llegar con energía al siguiente bloque. Tu plan la tiene en las semanas 6 y 12.',
    patrones: /descarga|deload/i,
  },
  {
    clave: '1rm', nombre: '1RM', corto: 'Tu máximo a una repetición',
    texto: 'El peso máximo que podrías levantar una sola vez. La app no te pide probarlo: lo estima con tus series (fórmula de Epley: carga × (1 + reps / 30)).',
    patrones: /\b1 ?rm\b|repetici(ó|o)n m(á|a)xima/i,
  },
  {
    clave: 'rango', nombre: 'Rango de repeticiones', corto: 'Entre 8 y 12',
    texto: 'Tu plan usa de 8 a 12 repeticiones por serie. Es un rango que sirve tanto para ganar músculo como fuerza, y nos da una regla clara para subir la carga.',
    patrones: /rango|cu(á|a)ntas repeticiones/i,
  },
  {
    clave: 'descanso', nombre: 'Descanso entre series', corto: '90 a 120 segundos',
    texto: 'Descansa de 90 a 120 segundos en los ejercicios grandes y unos 90 en los pequeños. Descansar muy poco te hace perder repeticiones en la siguiente serie.',
    patrones: /descans/i,
  },
];

export function epley(carga: number, reps: number): number {
  return carga * (1 + reps / 30);
}
