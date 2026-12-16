import type { Equipo, Nivel } from './tipos';

// Catálogo de ejercicios. `ratio` estima la carga inicial como fracción del peso corporal
// para un nivel intermedio (se ajusta por nivel). `alternativas` sirve para cambios por equipo o molestias.
export type Patron =
  | 'empuje_h' | 'empuje_v' | 'jalon_v' | 'remo' | 'sentadilla' | 'bisagra'
  | 'unilateral' | 'isquio' | 'gemelo' | 'biceps' | 'triceps' | 'core' | 'cardio';

export type EjercicioCat = {
  nombre: string;
  patron: Patron;
  musculo: string;
  equipo: Equipo[]; // necesita TODOS estos
  ratio: number; // carga / peso corporal (0 = peso corporal)
  porMano?: boolean; // mancuernas: la carga es por mancuerna
  dificultad: number; // 1 fácil – 3 difícil (para calistenia)
  hombroArriba?: boolean; // empuje por encima de la cabeza
};

export const CATALOGO: EjercicioCat[] = [
  { nombre: 'Press banca con barra', patron: 'empuje_h', musculo: 'Pecho', equipo: ['barra'], ratio: 0.8, dificultad: 2 },
  { nombre: 'Press con mancuernas', patron: 'empuje_h', musculo: 'Pecho', equipo: ['mancuernas'], ratio: 0.3, porMano: true, dificultad: 2 },
  { nombre: 'Press de pecho en máquina', patron: 'empuje_h', musculo: 'Pecho', equipo: ['maquinas'], ratio: 0.7, dificultad: 1 },
  { nombre: 'Flexiones', patron: 'empuje_h', musculo: 'Pecho', equipo: ['corporal'], ratio: 0, dificultad: 1 },
  { nombre: 'Flexiones con pies elevados', patron: 'empuje_h', musculo: 'Pecho', equipo: ['corporal'], ratio: 0, dificultad: 2 },
  { nombre: 'Press militar con barra', patron: 'empuje_v', musculo: 'Hombros', equipo: ['barra'], ratio: 0.45, dificultad: 2, hombroArriba: true },
  { nombre: 'Press de hombro con mancuernas', patron: 'empuje_v', musculo: 'Hombros', equipo: ['mancuernas'], ratio: 0.18, porMano: true, dificultad: 2, hombroArriba: true },
  { nombre: 'Flexiones en pica', patron: 'empuje_v', musculo: 'Hombros', equipo: ['corporal'], ratio: 0, dificultad: 2, hombroArriba: true },
  { nombre: 'Elevaciones laterales', patron: 'empuje_v', musculo: 'Hombros', equipo: ['mancuernas'], ratio: 0.08, porMano: true, dificultad: 1 },
  { nombre: 'Dominadas', patron: 'jalon_v', musculo: 'Espalda', equipo: ['dominadas'], ratio: 0, dificultad: 3 },
  { nombre: 'Dominadas asistidas con banda', patron: 'jalon_v', musculo: 'Espalda', equipo: ['dominadas', 'bandas'], ratio: 0, dificultad: 2 },
  { nombre: 'Jalón al pecho', patron: 'jalon_v', musculo: 'Espalda', equipo: ['maquinas'], ratio: 0.65, dificultad: 1 },
  { nombre: 'Jalón con banda', patron: 'jalon_v', musculo: 'Espalda', equipo: ['bandas'], ratio: 0, dificultad: 1 },
  { nombre: 'Remo con barra', patron: 'remo', musculo: 'Espalda', equipo: ['barra'], ratio: 0.7, dificultad: 2 },
  { nombre: 'Remo con mancuerna a una mano', patron: 'remo', musculo: 'Espalda', equipo: ['mancuernas'], ratio: 0.35, porMano: true, dificultad: 1 },
  { nombre: 'Remo en polea baja', patron: 'remo', musculo: 'Espalda', equipo: ['maquinas'], ratio: 0.65, dificultad: 1 },
  { nombre: 'Remo invertido', patron: 'remo', musculo: 'Espalda', equipo: ['corporal'], ratio: 0, dificultad: 2 },
  { nombre: 'Sentadilla con barra', patron: 'sentadilla', musculo: 'Piernas', equipo: ['barra'], ratio: 1.0, dificultad: 2 },
  { nombre: 'Sentadilla goblet', patron: 'sentadilla', musculo: 'Piernas', equipo: ['mancuernas'], ratio: 0.3, dificultad: 1 },
  { nombre: 'Prensa de piernas', patron: 'sentadilla', musculo: 'Piernas', equipo: ['maquinas'], ratio: 1.6, dificultad: 1 },
  { nombre: 'Sentadilla con peso corporal', patron: 'sentadilla', musculo: 'Piernas', equipo: ['corporal'], ratio: 0, dificultad: 1 },
  { nombre: 'Peso muerto rumano', patron: 'bisagra', musculo: 'Isquios y glúteos', equipo: ['barra'], ratio: 0.9, dificultad: 2 },
  { nombre: 'Peso muerto rumano con mancuernas', patron: 'bisagra', musculo: 'Isquios y glúteos', equipo: ['mancuernas'], ratio: 0.35, porMano: true, dificultad: 1 },
  { nombre: 'Puente de glúteo', patron: 'bisagra', musculo: 'Glúteos', equipo: ['corporal'], ratio: 0, dificultad: 1 },
  { nombre: 'Zancadas con mancuernas', patron: 'unilateral', musculo: 'Piernas', equipo: ['mancuernas'], ratio: 0.2, porMano: true, dificultad: 2 },
  { nombre: 'Sentadilla búlgara', patron: 'unilateral', musculo: 'Piernas', equipo: ['corporal'], ratio: 0, dificultad: 2 },
  { nombre: 'Curl femoral en máquina', patron: 'isquio', musculo: 'Isquios', equipo: ['maquinas'], ratio: 0.4, dificultad: 1 },
  { nombre: 'Elevación de talones', patron: 'gemelo', musculo: 'Gemelos', equipo: ['corporal'], ratio: 0, dificultad: 1 },
  { nombre: 'Curl con barra', patron: 'biceps', musculo: 'Bíceps', equipo: ['barra'], ratio: 0.35, dificultad: 1 },
  { nombre: 'Curl con mancuernas', patron: 'biceps', musculo: 'Bíceps', equipo: ['mancuernas'], ratio: 0.15, porMano: true, dificultad: 1 },
  { nombre: 'Curl con banda', patron: 'biceps', musculo: 'Bíceps', equipo: ['bandas'], ratio: 0, dificultad: 1 },
  { nombre: 'Extensión de tríceps en polea', patron: 'triceps', musculo: 'Tríceps', equipo: ['maquinas'], ratio: 0.3, dificultad: 1 },
  { nombre: 'Fondos en banco', patron: 'triceps', musculo: 'Tríceps', equipo: ['corporal'], ratio: 0, dificultad: 1 },
  { nombre: 'Plancha', patron: 'core', musculo: 'Core', equipo: ['corporal'], ratio: 0, dificultad: 1 },
  { nombre: 'Elevación de piernas colgado', patron: 'core', musculo: 'Core', equipo: ['dominadas'], ratio: 0, dificultad: 2 },
  { nombre: 'Intervalos en bicicleta o trote (10 min)', patron: 'cardio', musculo: 'Cardio', equipo: ['corporal'], ratio: 0, dificultad: 1 },
];

const factorNivel: Record<Nivel, number> = { nuevo: 0.6, intermedio: 1, avanzado: 1.25 };

export function cargaInicial(e: EjercicioCat, pesoKg: number, nivel: Nivel): number {
  if (e.ratio === 0) return 0;
  const bruto = e.ratio * pesoKg * factorNivel[nivel];
  const paso = e.porMano ? 1 : 2.5;
  return Math.max(paso, Math.round(bruto / paso) * paso);
}

export function disponible(e: EjercicioCat, equipo: Equipo[]): boolean {
  const tengo = new Set<Equipo>([...equipo, 'corporal']);
  return e.equipo.every((x) => tengo.has(x));
}
