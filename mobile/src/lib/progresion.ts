// Algoritmo de recomendación de carga (variable independiente de la tesis).
// Parámetros fijos antes de la intervención (Tabla 1): IND2 rango 8–12 reps, IND3 incremento 2.5–5 %.
// Es determinista: la IA nunca decide la carga.

export const CONFIG = {
  repMin: 8,
  repMax: 12,
  incrementoBase: 0.025, // 2.5 %
  incrementoFacil: 0.05, // 5 % cuando todas las series terminaron con RIR >= 3
  reduccion: 0.05, // 5 %
  redondeoKg: 0.5,
} as const;

export type SerieRegistrada = { reps: number; rir?: number | null };

export type Recomendacion = {
  carga: number;
  repsObjetivo: number;
  regla: 'subir_carga' | 'bajar_carga' | 'mantener_subir_reps' | 'mantener';
  motivo: string;
};

export function redondear(kg: number, paso: number = CONFIG.redondeoKg): number {
  return Math.round(kg / paso) * paso;
}

export function recomendarCarga(
  series: SerieRegistrada[],
  carga: number,
  repsObjetivo: number = CONFIG.repMin,
): Recomendacion {
  if (series.length === 0) {
    return { carga, repsObjetivo, regla: 'mantener', motivo: 'Sin series registradas: se mantiene la carga.' };
  }
  const todasArriba = series.every((s) => s.reps >= CONFIG.repMax);
  const ningunaLlega = series.every((s) => s.reps < CONFIG.repMin);

  if (todasArriba) {
    if (carga <= 0) {
      // Peso corporal: no hay carga que subir; se pide una variante más difícil.
      return { carga: 0, repsObjetivo: CONFIG.repMin, regla: 'subir_carga', motivo: `Hiciste ${CONFIG.repMax} o más en todas las series: pasa a una variante más difícil.` };
    }
    const facil = series.every((s) => (s.rir ?? 0) >= 3);
    const pct = facil ? CONFIG.incrementoFacil : CONFIG.incrementoBase;
    let nueva = redondear(carga * (1 + pct));
    if (nueva <= carga) nueva = carga + CONFIG.redondeoKg; // cargas ligeras: el redondeo no puede anular la subida
    return {
      carga: nueva,
      repsObjetivo: CONFIG.repMin,
      regla: 'subir_carga',
      motivo: `Hiciste ${CONFIG.repMax} o más en todas las series: sube a ${fmtKg(nueva)} (+${Math.round(pct * 1000) / 10} %).`,
    };
  }
  if (ningunaLlega) {
    const nueva = Math.max(0, redondear(carga * (1 - CONFIG.reduccion)));
    return { carga: nueva, repsObjetivo: CONFIG.repMin, regla: 'bajar_carga', motivo: `Ninguna serie llegó a ${CONFIG.repMin}: baja a ${fmtKg(nueva)} para trabajar en el rango.` };
  }
  const objetivo = Math.min(CONFIG.repMax, repsObjetivo + 1);
  return { carga, repsObjetivo: objetivo, regla: 'mantener_subir_reps', motivo: `Mantén ${fmtKg(carga)} y busca ${objetivo} repeticiones por serie.` };
}

export function fmtKg(kg: number): string {
  if (kg <= 0) return 'peso corporal';
  return `${Number.isInteger(kg) ? kg : kg.toFixed(1)} kg`;
}

// Indicadores de la variable dependiente (ecuaciones 1, 3 y 4 del capítulo 5).
export function tasaError(seriesEjecutadas: number, seriesConError: number): number {
  return seriesEjecutadas === 0 ? 0 : (seriesConError / seriesEjecutadas) * 100;
}
export function tiempoGestion(inicio: number, fin: number): number {
  return Math.max(0, (fin - inicio) / 1000);
}
export function interaccionesPorSerie(interacciones: number, series: number): number {
  return series === 0 ? 0 : interacciones / series;
}
