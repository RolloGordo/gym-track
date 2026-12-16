// Recupera los datos de un usuario desde Supabase (p. ej. al entrar con Google en otro celular).
import { CATALOGO } from './catalogo';
import { supabase } from './supabase';
import type { DiaPlan, Mensaje, Perfil, Plan, Sesion, SerieLog } from './tipos';

export type DatosServidor = { perfil: Perfil; coachActivo: boolean; plan: Plan | null; sesiones: Sesion[]; series: SerieLog[]; mensajes: Mensaje[] };

type Fila = Record<string, any>;

export async function descargarDatos(userId: string): Promise<DatosServidor | null> {
  const { data: p, error } = await supabase.from('perfiles').select('*').eq('id', userId).maybeSingle();
  if (error || !p || !p.objetivo) return null;
  const perfil: Perfil = {
    nombre: p.nombre ?? '', objetivo: p.objetivo, lugar: p.lugar ?? 'gimnasio', equipo: p.equipo ?? [], diasSemana: p.dias_semana ?? 3,
    nivel: p.nivel ?? 'nuevo', alturaCm: Number(p.altura_cm ?? 0), pesoKg: Number(p.peso_kg ?? 0), edad: p.edad ?? 0, lesiones: p.lesiones ?? '',
  };

  let plan: Plan | null = null;
  const { data: planes } = await supabase.from('planes').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1);
  const pl = planes?.[0] as Fila | undefined;
  if (pl) {
    const { data: dias } = await supabase.from('plan_dias').select('*').eq('plan_id', pl.id).order('orden');
    const ids = (dias ?? []).map((d: Fila) => d.id);
    const { data: ejs } = ids.length ? await supabase.from('plan_ejercicios').select('*').in('plan_dia_id', ids).order('orden') : { data: [] };
    const diasPlan: DiaPlan[] = (dias ?? []).map((d: Fila) => ({
      id: d.id, diaSemana: d.dia_semana, nombre: d.nombre,
      ejercicios: (ejs ?? []).filter((e: Fila) => e.plan_dia_id === d.id).map((e: Fila) => ({
        id: e.id, nombre: e.ejercicio, series: e.series, repMin: e.rep_min, repMax: e.rep_max, descansoS: e.descanso_s, rirObjetivo: e.rir_objetivo,
        carga: Number(e.carga_kg), repsObjetivo: e.reps_objetivo, musculo: CATALOGO.find((c) => c.nombre === e.ejercicio)?.musculo ?? '',
      })),
    }));
    plan = { id: pl.id, nombre: pl.nombre, semanas: pl.semanas, semanaActual: pl.semana_actual, origen: pl.origen, justificacion: pl.justificacion ?? '', creadoEn: pl.created_at, dias: diasPlan };
  }

  const { data: ses } = await supabase.from('sesiones').select('*').eq('user_id', userId).order('inicio');
  const nombreDia = new Map(plan?.dias.map((d) => [d.id, d.nombre]) ?? []);
  const sesiones: Sesion[] = (ses ?? []).map((x: Fila) => ({ id: x.id, diaId: x.plan_dia_id ?? '', diaNombre: nombreDia.get(x.plan_dia_id) ?? '', semana: x.semana, inicio: x.inicio, fin: x.fin ?? undefined }));

  const { data: ser } = await supabase.from('series').select('*').eq('user_id', userId).order('confirmada_at').limit(5000);
  const series: SerieLog[] = (ser ?? []).map((x: Fila) => ({
    id: x.id, sesionId: x.sesion_id, ejercicioId: x.plan_ejercicio_id ?? '', ejercicio: x.ejercicio, numero: x.numero,
    cargaSugerida: Number(x.carga_sugerida ?? x.carga_kg), repsSugeridas: x.reps_sugeridas ?? x.reps, carga: Number(x.carga_kg), reps: x.reps, rir: x.rir ?? 2,
    corregida: x.corregida, confirmadaEn: x.confirmada_at,
  }));

  const { data: msj } = await supabase.from('coach_mensajes').select('*').eq('user_id', userId).order('created_at').limit(100);
  const mensajes: Mensaje[] = (msj ?? []).map((m: Fila) => ({ id: m.id, rol: m.rol, texto: m.texto, en: m.created_at }));

  return { perfil, coachActivo: p.coach_activo ?? true, plan, sesiones, series, mensajes };
}
