export type Objetivo = 'masa' | 'grasa' | 'fuerza' | 'calistenia' | 'cardio';
export type Lugar = 'gimnasio' | 'casa';
export type Equipo = 'barra' | 'mancuernas' | 'maquinas' | 'dominadas' | 'bandas' | 'corporal';
export type Nivel = 'nuevo' | 'intermedio' | 'avanzado';

export type Perfil = {
  nombre: string;
  objetivo: Objetivo;
  lugar: Lugar;
  equipo: Equipo[];
  diasSemana: number;
  nivel: Nivel;
  alturaCm: number;
  pesoKg: number;
  edad: number;
  lesiones: string;
};

export type EjercicioPlan = {
  id: string;
  nombre: string;
  series: number;
  repMin: number;
  repMax: number;
  descansoS: number;
  rirObjetivo: number;
  carga: number; // kg; 0 = peso corporal
  repsObjetivo: number;
  musculo: string;
};

export type DiaPlan = { id: string; diaSemana: string; nombre: string; ejercicios: EjercicioPlan[] };

export type Plan = {
  id: string;
  nombre: string;
  semanas: number;
  semanaActual: number;
  origen: 'reglas' | 'ia';
  justificacion: string;
  dias: DiaPlan[];
  creadoEn: string;
};

export type SerieLog = {
  id: string;
  sesionId: string;
  ejercicioId: string;
  ejercicio: string;
  numero: number;
  cargaSugerida: number;
  repsSugeridas: number;
  carga: number;
  reps: number;
  rir: number;
  corregida: boolean;
  confirmadaEn: string;
};

export type Sesion = {
  id: string;
  diaId: string;
  diaNombre: string;
  semana: number;
  inicio: string;
  fin?: string;
};

export type Evento = { id: string; sesionId?: string; serieId?: string; tipo: string; detalle?: Record<string, unknown>; en: string };

export type Mensaje = { id: string; rol: 'usuario' | 'coach'; texto: string; propuesta?: Propuesta; en: string };

export type Cambio = { diaId: string; ejercicioId: string; antes: string; despues: EjercicioPlan };
export type Propuesta = {
  id: string;
  titulo: string;
  resumen: string;
  cambios?: Cambio[];
  nuevoPerfil?: Partial<Perfil>; // regenerar plan con estos datos
  estado: 'pendiente' | 'aplicada' | 'descartada';
};
