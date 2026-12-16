// Coach conversacional.
// Proveedor actual: "local" (reglas + glosario, sin costo y sin conexión).
// Cuando haya presupuesto, `coachRemoto` llama a la Edge Function `coach` (Claude) con el mismo contrato,
// y la app usa el remoto con el local como respaldo si falla.
import { CATALOGO, disponible } from './catalogo';
import { aEjercicioPlan, alternativasPara, nombreEquipo } from './generadorPlan';
import { GLOSARIO } from './glosario';
import type { Cambio, Equipo, Perfil, Plan, Propuesta } from './tipos';
import { uid } from './uid';

export type Contexto = { perfil: Perfil; plan: Plan | null; ultimaRecomendacion?: string };
export type Respuesta = { texto: string; propuesta?: Propuesta };

const EQUIPO_PALABRAS: [RegExp, Equipo][] = [
  [/mancuerna/i, 'mancuernas'],
  [/barra(?! de dominadas)|discos/i, 'barra'],
  [/m(á|a)quina|polea/i, 'maquinas'],
  [/dominadas/i, 'dominadas'],
  [/banda|liga/i, 'bandas'],
];

function propuestaCambios(titulo: string, resumen: string, cambios: Cambio[]): Respuesta {
  if (cambios.length === 0) return { texto: 'Revisé tu plan y no hace falta cambiar nada: todo lo que tienes ya se puede hacer así.' };
  return {
    texto: resumen,
    propuesta: { id: uid(), titulo, resumen: 'Mantengo series y rango de repeticiones. Puedes aplicar o descartar.', cambios, estado: 'pendiente' },
  };
}

function cambiosPorEquipo(ctx: Contexto, equipo: Equipo[]): { cambios: Cambio[]; sinReemplazo: string[] } {
  const perfil = { ...ctx.perfil, equipo };
  const out: Cambio[] = [];
  const sin: string[] = [];
  for (const d of ctx.plan?.dias ?? []) {
    for (const e of d.ejercicios) {
      const cat = CATALOGO.find((c) => c.nombre === e.nombre);
      if (!cat || disponible(cat, equipo)) continue;
      const alt = alternativasPara(e.nombre, perfil)[0];
      if (alt) out.push({ diaId: d.id, ejercicioId: e.id, antes: e.nombre, despues: { ...aEjercicioPlan(alt, perfil, e.series), id: e.id } });
      else if (!sin.includes(e.nombre)) sin.push(e.nombre);
    }
  }
  return { cambios: out, sinReemplazo: sin };
}

export function responderLocal(pregunta: string, ctx: Contexto): Respuesta {
  const q = pregunta.trim();

  // 1. Seguridad primero: dolor o lesión
  if (/duele|dolor|lesi(ó|o)n|molestia/i.test(q)) {
    const hombro = /hombro/i.test(q);
    const base = 'No reemplazo a un profesional de salud: si el dolor es agudo, punzante o no se va, detente y consulta a un médico o fisioterapeuta.';
    if (hombro && ctx.plan) {
      const perfil = { ...ctx.perfil, lesiones: `${ctx.perfil.lesiones} hombro` };
      const cambios: Cambio[] = [];
      for (const d of ctx.plan.dias) for (const e of d.ejercicios) {
        const cat = CATALOGO.find((c) => c.nombre === e.nombre);
        if (!cat?.hombroArriba) continue;
        const alt = alternativasPara(e.nombre, perfil)[0] ?? CATALOGO.find((c) => c.nombre === 'Elevaciones laterales' && disponible(c, perfil.equipo));
        if (alt) cambios.push({ diaId: d.id, ejercicioId: e.id, antes: e.nombre, despues: { ...aEjercicioPlan(alt, perfil, e.series), id: e.id } });
      }
      return propuestaCambios('Cuidar el hombro', `${base} Mientras tanto, puedo quitar los empujes por encima de la cabeza:`, cambios);
    }
    return { texto: `${base} Dime qué zona te molesta (por ejemplo, "me duele el hombro") y ajusto los ejercicios que la cargan.` };
  }

  // 2. Cambio de equipo disponible
  if (/solo tengo|no tengo|sin (barra|m(á|a)quinas|gimnasio)|en casa|estoy de viaje/i.test(q)) {
    let equipo: Equipo[];
    if (/solo tengo/i.test(q)) {
      equipo = EQUIPO_PALABRAS.filter(([r]) => r.test(q)).map(([, e]) => e);
      if (/nada|mi cuerpo|peso corporal/i.test(q)) equipo = [];
    } else if (/no tengo|sin /i.test(q)) {
      const quitar = EQUIPO_PALABRAS.filter(([r]) => r.test(q)).map(([, e]) => e);
      equipo = ctx.perfil.equipo.filter((e) => !quitar.includes(e));
      if (/gimnasio/i.test(q)) equipo = equipo.filter((e) => e !== 'maquinas' && e !== 'barra');
    } else {
      equipo = ctx.perfil.equipo.filter((e) => e !== 'maquinas' && e !== 'barra');
    }
    const lista = equipo.length ? equipo.map(nombreEquipo).join(', ') : 'tu peso corporal';
    const { cambios, sinReemplazo } = cambiosPorEquipo(ctx, equipo);
    const aviso = sinReemplazo.length ? ` No tengo reemplazo para ${sinReemplazo.join(' ni ')} con ese equipo: sáltalo esta vez.` : '';
    return propuestaCambios('Ajuste por equipo', `Entendido: esta vez entrenas con ${lista}. Cambio los ejercicios que no puedes hacer.${aviso}`, cambios);
  }

  // 3. Cambiar número de días
  const dias = q.match(/(\d)\s*d(í|i)as/i);
  if (dias && /quiero|cambiar|entrenar|puedo|solo/i.test(q)) {
    const n = Math.min(6, Math.max(2, Number(dias[1])));
    return {
      texto: `Puedo rehacer tu plan para ${n} días por semana, manteniendo tu objetivo y tu equipo. Las cargas que ya registraste se conservan en tu historial.`,
      propuesta: { id: uid(), titulo: `Plan de ${n} días`, resumen: `Se genera un plan nuevo de ${n} días por semana.`, nuevoPerfil: { diasSemana: n }, estado: 'pendiente' },
    };
  }

  // 4. Cambiar un ejercicio concreto
  if (/cambia|reemplaza|no me gusta|otro ejercicio/i.test(q) && ctx.plan) {
    for (const d of ctx.plan.dias) for (const e of d.ejercicios) {
      const clave = e.nombre.toLowerCase().split(' ').slice(0, 2).join(' ');
      if (q.toLowerCase().includes(clave)) {
        const alt = alternativasPara(e.nombre, ctx.perfil)[0];
        if (!alt) return { texto: `No encontré otra opción para ${e.nombre} con tu equipo. Si consigues mancuernas o bandas, tengo más alternativas.` };
        return propuestaCambios(`Cambiar ${e.nombre}`, `Puedo cambiar ${e.nombre} por ${alt.nombre}, que trabaja lo mismo (${alt.musculo.toLowerCase()}):`, [
          { diaId: d.id, ejercicioId: e.id, antes: e.nombre, despues: { ...aEjercicioPlan(alt, ctx.perfil, e.series), id: e.id } },
        ]);
      }
    }
    return { texto: 'Dime qué ejercicio quieres cambiar, por ejemplo: "cambia la sentadilla con barra".' };
  }

  // 5. Por qué cambió la carga
  if (/por qu(é|e).*(carga|peso|sub|baj)/i.test(q)) {
    const regla = GLOSARIO.find((t) => t.clave === 'sobrecarga')!;
    return { texto: ctx.ultimaRecomendacion ? `${ctx.ultimaRecomendacion} ${regla.texto}` : regla.texto };
  }

  // 6. Uso de la app
  if (/c(ó|o)mo (registro|anoto|uso|funciona)|qu(é|e) hago/i.test(q)) {
    return { texto: 'En "Hoy" toca Empezar sesión. Cada serie viene precargada con la carga y repeticiones sugeridas: si hiciste eso, toca el visto y listo. Si no, ajusta las repeticiones con − y + antes de confirmar. Al terminar, la app calcula la carga de tu próxima sesión.' };
  }

  // 7. Glosario
  const t = GLOSARIO.find((g) => g.patrones.test(q));
  if (t) return { texto: t.texto };

  return {
    texto: 'Todavía no sé responder eso. Puedo explicarte términos (RIR, RPE, descarga), cambiar ejercicios por el equipo que tengas, ajustar los días de tu plan o explicarte por qué cambió tu carga.',
  };
}

export const PREGUNTAS_RAPIDAS = ['¿Qué es RIR?', '¿Por qué subió la carga?', 'Solo tengo mancuernas', 'Me duele el hombro', 'Quiero entrenar 3 días', '¿Cómo registro una serie?'];
