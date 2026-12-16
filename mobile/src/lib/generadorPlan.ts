// Generador de planes por reglas (gratuito, sin conexión). Cuando haya presupuesto, la
// Edge Function `generar-plan` puede usar Claude con salida JSON y este generador queda como respaldo.
import { CATALOGO, cargaInicial, disponible, type EjercicioCat, type Patron } from './catalogo';
import { CONFIG } from './progresion';
import type { DiaPlan, EjercicioPlan, Perfil, Plan } from './tipos';
import { uid } from './uid';

type Plantilla = { nombre: string; patrones: Patron[]; variante: 0 | 1 };

const TORSO_A: Plantilla = { nombre: 'Torso A', patrones: ['empuje_h', 'remo', 'empuje_v', 'jalon_v', 'biceps'], variante: 0 };
const TORSO_B: Plantilla = { nombre: 'Torso B', patrones: ['jalon_v', 'empuje_h', 'remo', 'empuje_v', 'triceps'], variante: 1 };
const PIERNA_A: Plantilla = { nombre: 'Pierna A', patrones: ['sentadilla', 'bisagra', 'unilateral', 'isquio', 'gemelo'], variante: 0 };
const PIERNA_B: Plantilla = { nombre: 'Pierna B', patrones: ['bisagra', 'sentadilla', 'unilateral', 'gemelo'], variante: 1 };
const EMPUJE: Plantilla = { nombre: 'Empuje', patrones: ['empuje_h', 'empuje_v', 'empuje_h', 'triceps'], variante: 0 };
const TIRON: Plantilla = { nombre: 'Tirón', patrones: ['jalon_v', 'remo', 'remo', 'biceps'], variante: 0 };
const FB = (letra: string, variante: 0 | 1): Plantilla => ({
  nombre: `Cuerpo completo ${letra}`,
  patrones: letra === 'B' ? ['bisagra', 'jalon_v', 'empuje_v', 'unilateral', 'triceps'] : ['sentadilla', 'empuje_h', 'remo', 'bisagra', 'biceps'],
  variante,
});

const SPLITS: Record<number, { nombre: string; dias: Plantilla[]; semana: string[] }> = {
  2: { nombre: 'Cuerpo completo', dias: [FB('A', 0), FB('B', 0)], semana: ['Lun', 'Jue'] },
  3: { nombre: 'Cuerpo completo', dias: [FB('A', 0), FB('B', 0), FB('C', 1)], semana: ['Lun', 'Mié', 'Vie'] },
  4: { nombre: 'Torso / pierna', dias: [TORSO_A, PIERNA_A, TORSO_B, PIERNA_B], semana: ['Lun', 'Mar', 'Jue', 'Vie'] },
  5: { nombre: 'Torso / pierna + empuje / tirón', dias: [TORSO_A, PIERNA_A, EMPUJE, TIRON, PIERNA_B], semana: ['Lun', 'Mar', 'Mié', 'Vie', 'Sáb'] },
  6: { nombre: 'Empuje / tirón / pierna', dias: [EMPUJE, TIRON, PIERNA_A, { ...EMPUJE, variante: 1 }, { ...TIRON, variante: 1 }, PIERNA_B], semana: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] },
};

function candidatos(patron: Patron, p: Perfil): EjercicioCat[] {
  const molestiaHombro = /hombro/i.test(p.lesiones);
  const lista = CATALOGO.filter((e) => e.patron === patron && disponible(e, p.equipo) && !(molestiaHombro && e.hombroArriba));
  const prefiereCorporal = p.objetivo === 'calistenia' || p.lugar === 'casa';
  return lista.sort((a, b) => {
    const ca = a.ratio === 0 ? 1 : 0;
    const cb = b.ratio === 0 ? 1 : 0;
    if (prefiereCorporal && ca !== cb) return cb - ca; // peso corporal primero
    if (!prefiereCorporal && ca !== cb) return ca - cb; // cargas externas primero
    // Gimnasio: barra antes que máquina para fuerza; máquina antes para principiantes
    const peso = (e: EjercicioCat) => (e.equipo.includes('barra') ? (p.nivel === 'nuevo' ? 2 : 0) : e.equipo.includes('maquinas') ? 1 : 2);
    return peso(a) - peso(b);
  });
}

export function aEjercicioPlan(e: EjercicioCat, p: Perfil, series: number): EjercicioPlan {
  return {
    id: uid(),
    nombre: e.nombre,
    musculo: e.musculo,
    series,
    repMin: CONFIG.repMin,
    repMax: CONFIG.repMax,
    descansoS: ['sentadilla', 'bisagra', 'empuje_h'].includes(e.patron) && e.ratio > 0 ? 120 : 90,
    rirObjetivo: p.nivel === 'nuevo' ? 3 : 2,
    carga: cargaInicial(e, p.pesoKg, p.nivel),
    repsObjetivo: CONFIG.repMin,
  };
}

export function alternativasPara(nombre: string, p: Perfil): EjercicioCat[] {
  const actual = CATALOGO.find((e) => e.nombre === nombre);
  if (!actual) return [];
  return candidatos(actual.patron, p).filter((e) => e.nombre !== nombre);
}

export function generarPlan(p: Perfil): Plan {
  const dias = Math.min(6, Math.max(2, p.diasSemana));
  const split = SPLITS[dias];
  const series = p.nivel === 'avanzado' ? 4 : 3;
  const diasPlan: DiaPlan[] = split.dias.map((t, i) => {
    const usados = new Set<string>();
    const ejercicios: EjercicioPlan[] = [];
    for (const patron of t.patrones) {
      const c = candidatos(patron, p).filter((e) => !usados.has(e.nombre));
      const e = c[Math.min(t.variante, c.length - 1)] ?? c[0];
      if (!e) continue;
      usados.add(e.nombre);
      const accesorio = ['biceps', 'triceps', 'gemelo', 'isquio'].includes(patron);
      ejercicios.push(aEjercicioPlan(e, p, accesorio ? Math.max(2, series - 1) : series));
    }
    return { id: uid(), diaSemana: split.semana[i], nombre: t.nombre, ejercicios };
  });

  const equipoTxt = p.equipo.length ? p.equipo.map(nombreEquipo).join(', ') : 'tu peso corporal';
  const extra =
    p.objetivo === 'grasa' || p.objetivo === 'cardio'
      ? ' Termina cada sesión con 10 a 15 minutos de cardio a ritmo moderado.'
      : p.objetivo === 'fuerza'
        ? ' Prioriza los primeros ejercicios del día: son los básicos donde más progresarás.'
        : '';
  const lesion = /hombro/i.test(p.lesiones) ? ' Quité los empujes por encima de la cabeza por tu molestia de hombro.' : '';
  return {
    id: uid(),
    nombre: split.nombre,
    semanas: 12,
    semanaActual: 1,
    origen: 'reglas',
    creadoEn: new Date().toISOString(),
    dias: diasPlan,
    justificacion: `${split.nombre} porque entrenas ${dias} días con ${equipoTxt}. Trabajas de ${CONFIG.repMin} a ${CONFIG.repMax} repeticiones: cuando hagas ${CONFIG.repMax} en todas las series, subo la carga entre 2.5 y 5 %. Las semanas 6 y 12 son de descarga.${extra}${lesion}`,
  };
}

export function seriesEnSemana(e: EjercicioPlan, semana: number): number {
  return semana === 6 || semana === 12 ? Math.max(1, e.series - 1) : e.series;
}

export function nombreEquipo(e: string): string {
  return ({ barra: 'barra y discos', mancuernas: 'mancuernas', maquinas: 'máquinas', dominadas: 'barra de dominadas', bandas: 'bandas', corporal: 'peso corporal' } as Record<string, string>)[e] ?? e;
}
