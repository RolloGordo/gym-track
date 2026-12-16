// Sincronización con Supabase. La app funciona sin conexión: cada operación se guarda en una cola
// local y se envía cuando hay sesión y señal. Los ids se generan en el teléfono (uuid), así que
// reenviar es seguro (upsert).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { asegurarUsuario, supabase } from './supabase';
import type { Evento, Mensaje, Perfil, Plan, Sesion, SerieLog } from './tipos';

type Op = { tabla: string; filas: Record<string, unknown>[] };
const CLAVE = 'gymtrack:cola';
let cola: Op[] = [];
let cargada = false;
let enviando = false;

async function cargar() {
  if (cargada) return;
  cargada = true;
  try { cola = JSON.parse((await AsyncStorage.getItem(CLAVE)) ?? '[]'); } catch { cola = []; }
}
async function guardar() { await AsyncStorage.setItem(CLAVE, JSON.stringify(cola)); }

async function encolar(op: (uid: string) => Op[]) {
  await cargar();
  const id = await asegurarUsuario();
  if (!id) { pendientes.push(op); return; }
  cola.push(...op(id));
  await guardar();
  void vaciar();
}
// Al cambiar de cuenta: se descarta lo pendiente (la tienda vuelve a subir todo con el nuevo usuario).
export async function reiniciarCola() {
  await cargar();
  cola = [];
  pendientes.length = 0;
  await guardar();
}

// Operaciones creadas antes de tener usuario
const pendientes: ((uid: string) => Op[])[] = [];

export async function vaciar(): Promise<{ ok: boolean; pendientes: number }> {
  await cargar();
  if (enviando) return { ok: false, pendientes: cola.length };
  const id = await asegurarUsuario();
  if (!id) return { ok: false, pendientes: cola.length + pendientes.length };
  while (pendientes.length) cola.push(...pendientes.shift()!(id));
  enviando = true;
  try {
    while (cola.length) {
      const op = cola[0];
      const { error } = await supabase.from(op.tabla).upsert(op.filas);
      // Errores permanentes (permiso, referencia o dato inválido): se descarta la operación para no bloquear la cola.
      if (error && !['42501', '23503', '22P02', '23514'].includes(error.code ?? '')) break;
      cola.shift();
      await guardar();
    }
  } finally { enviando = false; }
  return { ok: cola.length === 0, pendientes: cola.length };
}

export const sync = {
  perfil: (p: Perfil, coachActivo: boolean) => encolar((uid) => [{ tabla: 'perfiles', filas: [{
    id: uid, nombre: p.nombre, objetivo: p.objetivo, lugar: p.lugar, equipo: p.equipo, dias_semana: p.diasSemana,
    nivel: p.nivel, altura_cm: p.alturaCm, peso_kg: p.pesoKg, edad: p.edad, lesiones: p.lesiones,
    coach_activo: coachActivo, updated_at: new Date().toISOString(),
  }] }]),
  plan: (plan: Plan) => encolar((uid) => [
    { tabla: 'planes', filas: [{ id: plan.id, user_id: uid, nombre: plan.nombre, semanas: plan.semanas, semana_actual: plan.semanaActual, origen: plan.origen, justificacion: plan.justificacion, created_at: plan.creadoEn }] },
    { tabla: 'plan_dias', filas: plan.dias.map((d, i) => ({ id: d.id, plan_id: plan.id, user_id: uid, orden: i, dia_semana: d.diaSemana, nombre: d.nombre })) },
    { tabla: 'plan_ejercicios', filas: plan.dias.flatMap((d) => d.ejercicios.map((e, i) => ({
      id: e.id, plan_dia_id: d.id, user_id: uid, orden: i, ejercicio: e.nombre, series: e.series, rep_min: e.repMin, rep_max: e.repMax,
      descanso_s: e.descansoS, rir_objetivo: e.rirObjetivo, carga_kg: e.carga, reps_objetivo: e.repsObjetivo,
    }))) },
  ]),
  sesion: (s: Sesion) => encolar((uid) => [{ tabla: 'sesiones', filas: [{ id: s.id, user_id: uid, plan_dia_id: s.diaId, semana: s.semana, inicio: s.inicio, fin: s.fin ?? null }] }]),
  serie: (x: SerieLog) => encolar((uid) => [{ tabla: 'series', filas: [{
    id: x.id, sesion_id: x.sesionId, user_id: uid, plan_ejercicio_id: x.ejercicioId, ejercicio: x.ejercicio, numero: x.numero,
    carga_sugerida: x.cargaSugerida, reps_sugeridas: x.repsSugeridas, carga_kg: x.carga, reps: x.reps, rir: x.rir, corregida: x.corregida, confirmada_at: x.confirmadaEn,
  }] }]),
  evento: (e: Evento) => encolar((uid) => [{ tabla: 'eventos', filas: [{ id: e.id, user_id: uid, sesion_id: e.sesionId ?? null, serie_id: e.serieId ?? null, tipo: e.tipo, detalle: e.detalle ?? {}, at: e.en }] }]),
  recomendacion: (r: { id: string; ejercicioId: string; sesionId: string; antes: number; despues: number; reps: number; regla: string }) =>
    encolar((uid) => [{ tabla: 'recomendaciones', filas: [{ id: r.id, user_id: uid, plan_ejercicio_id: r.ejercicioId, sesion_id: r.sesionId, carga_anterior: r.antes, carga_nueva: r.despues, reps_objetivo: r.reps, regla: r.regla }] }]),
  mensaje: (m: Mensaje) => encolar((uid) => [{ tabla: 'coach_mensajes', filas: [{ id: m.id, user_id: uid, rol: m.rol, texto: m.texto, created_at: m.en }] }]),
  // Sube todo el historial local de una vez (al cambiar de cuenta o si hubo datos sin conexión).
  todo: async (d: { perfil: Perfil; coachActivo: boolean; plan: Plan | null; sesiones: Sesion[]; series: SerieLog[]; eventos: Evento[]; mensajes: Mensaje[] }) => {
    await sync.perfil(d.perfil, d.coachActivo);
    if (d.plan) await sync.plan(d.plan);
    const ids = new Set(d.plan?.dias.flatMap((x) => [x.id, ...x.ejercicios.map((e) => e.id)]) ?? []);
    const enLotes = <T,>(xs: T[], n = 200) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
    await encolar((uid) => [
      ...enLotes(d.sesiones).map((l) => ({ tabla: 'sesiones', filas: l.map((s) => ({ id: s.id, user_id: uid, plan_dia_id: ids.has(s.diaId) ? s.diaId : null, semana: s.semana, inicio: s.inicio, fin: s.fin ?? null })) })),
      ...enLotes(d.series).map((l) => ({ tabla: 'series', filas: l.map((x) => ({
        id: x.id, sesion_id: x.sesionId, user_id: uid, plan_ejercicio_id: ids.has(x.ejercicioId) ? x.ejercicioId : null, ejercicio: x.ejercicio, numero: x.numero,
        carga_sugerida: x.cargaSugerida, reps_sugeridas: x.repsSugeridas, carga_kg: x.carga, reps: x.reps, rir: x.rir, corregida: x.corregida, confirmada_at: x.confirmadaEn,
      })) })),
      ...enLotes(d.eventos).map((l) => ({ tabla: 'eventos', filas: l.map((e) => ({ id: e.id, user_id: uid, sesion_id: e.sesionId ?? null, serie_id: e.serieId ?? null, tipo: e.tipo, detalle: e.detalle ?? {}, at: e.en })) })),
      ...enLotes(d.mensajes).map((l) => ({ tabla: 'coach_mensajes', filas: l.map((m) => ({ id: m.id, user_id: uid, rol: m.rol, texto: m.texto, created_at: m.en })) })),
    ]);
  },
};
