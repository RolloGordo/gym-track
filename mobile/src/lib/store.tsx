import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { responderLocal } from './coach';
import { generarPlan, seriesEnSemana } from './generadorPlan';
import { recomendarCarga } from './progresion';
import { cerrarSesion, entrarConGoogle } from './auth';
import { descargarDatos } from './descarga';
import { asegurarUsuario } from './supabase';
import { reiniciarCola, sync, vaciar } from './sync';
import type { EjercicioPlan, Evento, Mensaje, Perfil, Plan, Propuesta, Sesion, SerieLog } from './tipos';
import { uid } from './uid';

type Estado = {
  perfil: Perfil | null;
  plan: Plan | null;
  sesiones: Sesion[];
  series: SerieLog[];
  eventos: Evento[];
  mensajes: Mensaje[];
  coachActivo: boolean;
  pistasVistas: string[];
  ultimaRecomendacion: string;
  sincronizadoPara: string; // id de usuario de Supabase con el que ya se subió todo el historial
};

const INICIAL: Estado = { perfil: null, plan: null, sesiones: [], series: [], eventos: [], mensajes: [], coachActivo: true, pistasVistas: [], ultimaRecomendacion: '', sincronizadoPara: '' };
const CLAVE = 'gymtrack:estado:v1';

export type ResumenSesion = { ejercicio: string; motivo: string }[];

type Api = Estado & {
  listo: boolean;
  guardarPerfil: (p: Perfil) => void;
  iniciarSesion: (diaId: string) => string;
  sesionAbierta: (diaId: string) => Sesion | undefined;
  confirmarSerie: (s: Omit<SerieLog, 'id' | 'confirmadaEn' | 'corregida'>) => void;
  registrarEvento: (tipo: string, sesionId?: string, detalle?: Record<string, unknown>) => void;
  terminarSesion: (sesionId: string) => ResumenSesion;
  preguntar: (texto: string) => void;
  resolverPropuesta: (mensajeId: string, aplicar: boolean) => void;
  setCoachActivo: (v: boolean) => void;
  verPista: (id: string) => void;
  avanzarSemana: (n: number) => void;
  borrarTodo: () => Promise<void>;
  conectarGoogle: () => Promise<{ ok: boolean; mensaje?: string; recuperado?: boolean }>;
  salir: () => Promise<void>;
};

const Ctx = createContext<Api | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado>(INICIAL);
  const [listo, setListo] = useState(false);
  const ref = useRef(e);
  useLayoutEffect(() => { ref.current = e; }, [e]);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((raw) => { if (raw) setE({ ...INICIAL, ...JSON.parse(raw) }); })
      .finally(() => { setListo(true); void vaciar(); });
  }, []);

  // Si hay datos locales que nunca se subieron con el usuario actual (sin conexión, o cuenta nueva), se suben todos.
  useEffect(() => {
    if (!listo || !e.perfil) return;
    let vivo = true;
    void asegurarUsuario().then((id) => {
      const st = ref.current;
      if (!vivo || !id || !st.perfil || st.sincronizadoPara === id) return;
      void sync.todo({ ...st, perfil: st.perfil });
      setE((s) => ({ ...s, sincronizadoPara: id }));
    });
    return () => { vivo = false; };
  }, [listo, e.perfil, e.sincronizadoPara]);
  useEffect(() => { if (listo) void AsyncStorage.setItem(CLAVE, JSON.stringify(e)); }, [e, listo]);

  const set = useCallback((f: (s: Estado) => Partial<Estado>) => setE((s) => ({ ...s, ...f(s) })), []);

  const registrarEvento = useCallback((tipo: string, sesionId?: string, detalle?: Record<string, unknown>) => {
    const ev: Evento = { id: uid(), tipo, sesionId, detalle, en: new Date().toISOString() };
    set((s) => ({ eventos: [...s.eventos, ev] }));
    void sync.evento(ev);
  }, [set]);

  const guardarPerfil = useCallback((p: Perfil) => {
    const plan = generarPlan(p);
    const bienvenida: Mensaje = {
      id: uid(), rol: 'coach', en: new Date().toISOString(),
      texto: `Hola${p.nombre ? `, ${p.nombre}` : ''}. Soy tu coach: te acompaño mientras aprendes a usar GymTrack, te explico los términos raros y ajusto tu plan si lo necesitas. Puedes apagarme cuando quieras.`,
    };
    set((s) => ({ perfil: p, plan, mensajes: s.mensajes.length ? s.mensajes : [bienvenida] }));
    void sync.perfil(p, ref.current.coachActivo);
    void sync.plan(plan);
  }, [set]);

  const sesionAbierta = useCallback((diaId: string) => ref.current.sesiones.find((x) => x.diaId === diaId && !x.fin), []);

  const iniciarSesion = useCallback((diaId: string) => {
    const abierta = ref.current.sesiones.find((x) => x.diaId === diaId && !x.fin);
    if (abierta) return abierta.id;
    const dia = ref.current.plan?.dias.find((d) => d.id === diaId);
    const s: Sesion = { id: uid(), diaId, diaNombre: dia?.nombre ?? '', semana: ref.current.plan?.semanaActual ?? 1, inicio: new Date().toISOString() };
    set((st) => ({ sesiones: [...st.sesiones, s] }));
    void sync.sesion(s);
    return s.id;
  }, [set]);

  const confirmarSerie = useCallback((x: Omit<SerieLog, 'id' | 'confirmadaEn' | 'corregida'>) => {
    const serie: SerieLog = { ...x, id: uid(), confirmadaEn: new Date().toISOString(), corregida: x.reps !== x.repsSugeridas || x.carga !== x.cargaSugerida };
    set((s) => ({ series: [...s.series, serie] }));
    void sync.serie(serie);
    const ev: Evento = { id: uid(), sesionId: x.sesionId, serieId: serie.id, tipo: 'confirmar_serie', en: serie.confirmadaEn };
    set((s) => ({ eventos: [...s.eventos, ev] }));
    void sync.evento(ev);
  }, [set]);

  const terminarSesion = useCallback((sesionId: string): ResumenSesion => {
    const st = ref.current;
    const ses = st.sesiones.find((x) => x.id === sesionId);
    if (!ses || !st.plan) return [];
    const fin = new Date().toISOString();
    const resumen: ResumenSesion = [];
    const mapa = new Map<string, EjercicioPlan>();
    const dia = st.plan.dias.find((d) => d.id === ses.diaId);
    for (const ej of dia?.ejercicios ?? []) {
      const hechas = st.series.filter((s) => s.sesionId === sesionId && s.ejercicioId === ej.id);
      if (!hechas.length) continue;
      const cargaHecha = hechas[hechas.length - 1].carga;
      const r = recomendarCarga(hechas, cargaHecha, ej.repsObjetivo);
      mapa.set(ej.id, { ...ej, carga: r.carga, repsObjetivo: r.repsObjetivo });
      resumen.push({ ejercicio: ej.nombre, motivo: r.motivo });
      void sync.recomendacion({ id: uid(), ejercicioId: ej.id, sesionId, antes: cargaHecha, despues: r.carga, reps: r.repsObjetivo, regla: r.regla });
    }
    const plan: Plan = { ...st.plan, dias: st.plan.dias.map((d) => ({ ...d, ejercicios: d.ejercicios.map((x) => mapa.get(x.id) ?? x) })) };
    const sesion = { ...ses, fin };
    set((s) => ({
      plan,
      sesiones: s.sesiones.map((x) => (x.id === sesionId ? sesion : x)),
      ultimaRecomendacion: resumen.map((r) => `${r.ejercicio}: ${r.motivo}`).join(' '),
    }));
    void sync.sesion(sesion);
    void sync.plan(plan);
    return resumen;
  }, [set]);

  const preguntar = useCallback((texto: string) => {
    const st = ref.current;
    if (!st.perfil) return;
    const u: Mensaje = { id: uid(), rol: 'usuario', texto, en: new Date().toISOString() };
    const r = responderLocal(texto, { perfil: st.perfil, plan: st.plan, ultimaRecomendacion: st.ultimaRecomendacion });
    const c: Mensaje = { id: uid(), rol: 'coach', texto: r.texto, propuesta: r.propuesta, en: new Date().toISOString() };
    set((s) => ({ mensajes: [...s.mensajes, u, c] }));
    void sync.mensaje(u);
    void sync.mensaje(c);
  }, [set]);

  const resolverPropuesta = useCallback((mensajeId: string, aplicar: boolean) => {
    const st = ref.current;
    const m = st.mensajes.find((x) => x.id === mensajeId);
    const p: Propuesta | undefined = m?.propuesta;
    if (!p || p.estado !== 'pendiente' || !st.plan || !st.perfil) return;
    let plan = st.plan;
    let perfil = st.perfil;
    let texto = 'Sin cambios. Tu plan sigue igual.';
    if (aplicar && p.cambios) {
      plan = { ...plan, dias: plan.dias.map((d) => ({ ...d, ejercicios: d.ejercicios.map((x) => p.cambios!.find((c) => c.ejercicioId === x.id)?.despues ?? x) })) };
      texto = `Listo: apliqué ${p.cambios.length === 1 ? 'el cambio' : `los ${p.cambios.length} cambios`} a tu plan.`;
    }
    if (aplicar && p.nuevoPerfil) {
      perfil = { ...perfil, ...p.nuevoPerfil };
      plan = { ...generarPlan(perfil), semanaActual: plan.semanaActual };
      texto = 'Listo: tu plan nuevo ya está en la pestaña Plan.';
    }
    const resp: Mensaje = { id: uid(), rol: 'coach', texto, en: new Date().toISOString() };
    set((s) => ({
      plan, perfil,
      mensajes: [...s.mensajes.map((x) => (x.id === mensajeId ? { ...x, propuesta: { ...p, estado: aplicar ? 'aplicada' : 'descartada' } as Propuesta } : x)), resp],
    }));
    if (aplicar) { void sync.plan(plan); void sync.perfil(perfil, st.coachActivo); }
    void sync.mensaje(resp);
  }, [set]);

  const api = useMemo<Api>(() => ({
    ...e, listo, guardarPerfil, iniciarSesion, sesionAbierta, confirmarSerie, registrarEvento, terminarSesion, preguntar, resolverPropuesta,
    setCoachActivo: (v) => { set(() => ({ coachActivo: v })); if (ref.current.perfil) void sync.perfil(ref.current.perfil, v); },
    verPista: (id) => set((s) => ({ pistasVistas: s.pistasVistas.includes(id) ? s.pistasVistas : [...s.pistasVistas, id] })),
    avanzarSemana: (n) => set((s) => (s.plan ? { plan: { ...s.plan, semanaActual: Math.min(s.plan.semanas, Math.max(1, n)) } } : {})),
    borrarTodo: async () => { await AsyncStorage.removeItem(CLAVE); setE(INICIAL); },
    conectarGoogle: async () => {
      const r = await entrarConGoogle();
      if (!r.ok) return { ok: false, mensaje: r.mensaje };
      if (!r.usuarioCambio) return { ok: true }; // cuenta anónima vinculada: mismo usuario, mismos datos
      await reiniciarCola();
      const datos = await descargarDatos(r.userId);
      if (datos) {
        setE((s) => ({ ...INICIAL, ...datos, eventos: [], pistasVistas: s.pistasVistas, sincronizadoPara: r.userId }));
        return { ok: true, recuperado: true };
      }
      setE((s) => ({ ...s, sincronizadoPara: '' })); // cuenta de Google nueva: se sube lo local
      return { ok: true };
    },
    salir: async () => {
      await cerrarSesion();
      await reiniciarCola();
      await AsyncStorage.removeItem(CLAVE);
      setE(INICIAL);
    },
  }), [e, listo, guardarPerfil, iniciarSesion, sesionAbierta, confirmarSerie, registrarEvento, terminarSesion, preguntar, resolverPropuesta, set]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore fuera de StoreProvider');
  return v;
}

export { seriesEnSemana };
