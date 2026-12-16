// Casos equivalentes a CP01–CP15 del informe. Ejecutar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recomendarCarga, redondear, tasaError, interaccionesPorSerie, tiempoGestion } from './progresion.ts';

const s = (...reps: number[]) => reps.map((r) => ({ reps: r, rir: 2 }));

test('C2: 12 reps en todas las series sube 2.5 % redondeado a 0.5 kg', () => {
  const r = recomendarCarga(s(12, 12, 12), 40);
  assert.equal(r.regla, 'subir_carga');
  assert.equal(r.carga, 41);
  assert.equal(r.repsObjetivo, 8);
});
test('C2 con RIR >= 3 en todas: sube 5 %', () => {
  const r = recomendarCarga([{ reps: 12, rir: 3 }, { reps: 13, rir: 4 }, { reps: 12, rir: 3 }], 60);
  assert.equal(r.carga, 63);
});
test('límite: exactamente 12 cuenta como tope', () => {
  assert.equal(recomendarCarga(s(12, 12), 50).regla, 'subir_carga');
});
test('una serie con 11 no sube carga', () => {
  const r = recomendarCarga(s(12, 11, 12), 50, 10);
  assert.equal(r.regla, 'mantener_subir_reps');
  assert.equal(r.carga, 50);
  assert.equal(r.repsObjetivo, 11);
});
test('C3: ninguna serie llega a 8 baja 5 %', () => {
  const r = recomendarCarga(s(7, 6, 5), 60);
  assert.equal(r.regla, 'bajar_carga');
  assert.equal(r.carga, 57);
});
test('límite inferior: una serie con 8 mantiene', () => {
  assert.equal(recomendarCarga(s(8, 7, 6), 60).regla, 'mantener_subir_reps');
});
test('objetivo de reps no pasa de 12', () => {
  assert.equal(recomendarCarga(s(11, 10, 10), 60, 12).repsObjetivo, 12);
});
test('carga ligera: el redondeo no anula la subida (rama nueva <= carga)', () => {
  const r = recomendarCarga(s(12, 12, 12), 5);
  assert.ok(r.carga > 5);
  assert.equal(r.carga, 5.5);
});
test('peso corporal: sugiere variante más difícil', () => {
  const r = recomendarCarga(s(15, 14, 12), 0);
  assert.equal(r.regla, 'subir_carga');
  assert.equal(r.carga, 0);
});
test('sin series mantiene', () => {
  assert.equal(recomendarCarga([], 40).regla, 'mantener');
});
test('redondeo a 0.5 kg', () => {
  assert.equal(redondear(61.6), 61.5);
  assert.equal(redondear(61.8), 62);
});
test('indicadores: tasa de error, tiempo e interacciones', () => {
  assert.equal(tasaError(14, 2).toFixed(2), '14.29');
  assert.equal(tiempoGestion(1000, 69000), 68);
  assert.equal(interaccionesPorSerie(16, 15).toFixed(2), '1.07');
  assert.equal(tasaError(0, 0), 0);
});
