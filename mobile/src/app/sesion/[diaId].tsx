import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Barra, Boton, BotonIcono, ICONOS, Icono, Pantalla, Pista, Tarjeta } from '../../components/ui';
import { seriesEnSemana } from '../../lib/generadorPlan';
import { fmtKg } from '../../lib/progresion';
import { useStore, type ResumenSesion } from '../../lib/store';
import { color, font, radius } from '../../theme';

type Borrador = { carga: number; reps: number; rir: number };

export default function SesionPantalla() {
  const { diaId } = useLocalSearchParams<{ diaId: string }>();
  const { plan, series, sesiones, iniciarSesion, confirmarSerie, registrarEvento, terminarSesion, coachActivo } = useStore();
  const insets = useSafeAreaInsets();
  const dia = plan?.dias.find((d) => d.id === diaId);
  const [idx, setIdx] = useState(0);
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [descanso, setDescanso] = useState(0);
  const [rirAyuda, setRirAyuda] = useState(false);
  const [resumen, setResumen] = useState<ResumenSesion | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!dia) return;
    const id = iniciarSesion(dia.id);
    registrarEvento('abrir_sesion', id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dia?.id]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  if (!plan || !dia) {
    return (
      <Pantalla>
        <Barra izquierda={<BotonIcono d={ICONOS.atras} etiqueta="Volver" onPress={() => router.back()} />} />
        <Text style={[s.texto, { padding: 20 }]}>No encontré esta sesión en tu plan.</Text>
      </Pantalla>
    );
  }

  const sesionId = sesiones.find((x) => x.diaId === dia.id && !x.fin)?.id ?? null;
  const ej = dia.ejercicios[idx];
  const total = seriesEnSemana(ej, plan.semanaActual);
  const hechas = series.filter((x) => x.sesionId === sesionId && x.ejercicioId === ej.id);
  const activa = hechas.length < total ? hechas.length : -1;
  const actual: Borrador = borrador ?? { carga: ej.carga, reps: ej.repsObjetivo, rir: ej.rirObjetivo };
  const ultimo = idx === dia.ejercicios.length - 1;

  const editar = (cambio: Partial<Borrador>, tipo: string) => {
    setBorrador({ ...actual, ...cambio });
    if (sesionId) registrarEvento(tipo, sesionId, { ejercicio: ej.nombre });
  };

  const iniciarDescanso = (seg: number) => {
    if (timer.current) clearInterval(timer.current);
    setDescanso(seg);
    timer.current = setInterval(() => {
      setDescanso((r) => {
        if (r <= 1 && timer.current) { clearInterval(timer.current); timer.current = null; }
        return Math.max(0, r - 1);
      });
    }, 1000);
  };

  const confirmar = () => {
    if (!sesionId || activa < 0) return;
    confirmarSerie({ sesionId, ejercicioId: ej.id, ejercicio: ej.nombre, numero: activa + 1, cargaSugerida: ej.carga, repsSugeridas: ej.repsObjetivo, carga: actual.carga, reps: actual.reps, rir: actual.rir });
    if (activa + 1 < total) iniciarDescanso(ej.descansoS);
    // Se conserva la carga elegida; reps y RIR vuelven a lo sugerido para que la siguiente serie siga siendo de un toque.
    setBorrador(actual.carga !== ej.carga ? { carga: actual.carga, reps: ej.repsObjetivo, rir: ej.rirObjetivo } : null);
  };

  const mover = (d: number) => {
    setIdx((i) => Math.min(dia.ejercicios.length - 1, Math.max(0, i + d)));
    setBorrador(null);
    setDescanso(0);
    if (timer.current) clearInterval(timer.current);
  };

  const terminar = () => {
    if (!sesionId) return;
    registrarEvento('terminar_sesion', sesionId);
    setResumen(terminarSesion(sesionId));
  };

  const filas = Array.from({ length: total }, (_, i) => {
    const h = hechas[i];
    if (h) return { n: i + 1, carga: h.carga, reps: h.reps, rir: h.rir, estado: 'hecha' as const, hora: new Date(h.confirmadaEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) };
    return { n: i + 1, carga: i === activa ? actual.carga : ej.carga, reps: i === activa ? actual.reps : ej.repsObjetivo, rir: i === activa ? actual.rir : ej.rirObjetivo, estado: i === activa ? ('activa' as const) : ('pendiente' as const), hora: '' };
  });

  const paso = ej.carga > 0 && ej.carga < 20 ? 1 : 2.5;
  const todasTope = hechas.length === total && hechas.every((h) => h.reps >= ej.repMax);

  return (
    <Pantalla>
      <Barra
        izquierda={<BotonIcono d={ICONOS.atras} etiqueta="Volver sin terminar" onPress={() => router.back()} />}
        centro={<Text style={s.h2}>{dia.nombre}</Text>}
        derecha={<Text style={s.suave}>{idx + 1} de {dia.ejercicios.length}</Text>}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 140 }}>
        <Text style={s.titulo} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={2}>{ej.nombre.toUpperCase()}</Text>

        <Tarjeta style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Icono d={ICONOS.sube} stroke={color.rosa} ancho={2.2} />
          <Text style={[s.texto, { flex: 1 }]}>
            Sugerido: {fmtKg(ej.carga)}, {ej.repsObjetivo} reps (rango {ej.repMin}–{ej.repMax}), RIR {ej.rirObjetivo}. Descanso {ej.descansoS} s.
          </Text>
        </Tarjeta>

        <View accessibilityRole="list" style={{ gap: 6 }}>
          <View style={[s.fila, { minHeight: 32 }]}>
            <Text style={[s.cab, { width: 30 }]}>#</Text>
            <Text style={[s.cab, { flex: 1.6, textAlign: 'center' }]}>kg</Text>
            <Text style={[s.cab, { flex: 1.2, textAlign: 'center' }]}>Reps</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Qué es RIR" onPress={() => { setRirAyuda(true); if (sesionId) registrarEvento('ayuda_rir', sesionId); }} style={{ flex: 0.8, alignItems: 'center', minHeight: 44, justifyContent: 'center' }}>
              <Text style={[s.cab, { textDecorationLine: 'underline' }]}>RIR ?</Text>
            </Pressable>
            <Text style={[s.cab, { width: 52, textAlign: 'center' }]}>Listo</Text>
          </View>
          {filas.map((f) => {
            const act = f.estado === 'activa';
            return (
              <View key={f.n} style={[s.fila, s.filaSerie, act && s.filaActiva, f.estado === 'hecha' && { borderColor: color.burdeos }]}>
                <Text style={[s.numSerie, act && { color: color.rojo }]}>{f.n}</Text>
                <View style={[s.celda, { flex: 1.6 }]}>
                  {act ? <Mini t="−" e="Menos carga" on={() => editar({ carga: Math.max(0, actual.carga - paso) }, 'editar_carga')} /> : null}
                  <Text style={s.valor} numberOfLines={1}>{f.carga > 0 ? f.carga : 'PC'}</Text>
                  {act ? <Mini t="+" e="Más carga" on={() => editar({ carga: actual.carga + paso }, 'editar_carga')} /> : null}
                </View>
                <View style={[s.celda, { flex: 1.2 }]}>
                  {act ? <Mini t="−" e="Una repetición menos" on={() => editar({ reps: Math.max(0, actual.reps - 1) }, 'editar_reps')} /> : null}
                  <Text style={s.valor}>{f.reps}</Text>
                  {act ? <Mini t="+" e="Una repetición más" on={() => editar({ reps: actual.reps + 1 }, 'editar_reps')} /> : null}
                </View>
                <Pressable disabled={!act} accessibilityRole="button" accessibilityLabel={`RIR ${f.rir}, tocar para cambiar`} onPress={() => editar({ rir: (actual.rir + 1) % 5 }, 'editar_rir')} style={[s.celda, { flex: 0.8 }]}>
                  <Text style={[s.valor, act && { textDecorationLine: 'underline' }]}>{f.rir}</Text>
                </Pressable>
                <View style={{ width: 52, alignItems: 'center' }}>
                  {act ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Confirmar serie ${f.n}`} onPress={confirmar} style={({ pressed }) => [s.ok, pressed && { transform: [{ scale: 0.92 }] }]}>
                      <Icono d={ICONOS.check} size={24} ancho={3} />
                    </Pressable>
                  ) : f.estado === 'hecha' ? (
                    <View style={{ alignItems: 'center' }}><Icono d={ICONOS.check} stroke={color.rosa} ancho={3} /><Text style={s.hora}>{f.hora}</Text></View>
                  ) : null}
                </View>
              </View>
            );
          })}
          <Text style={s.nota}>{activa >= 0 ? 'Si hiciste lo indicado, solo toca el visto. Si no, ajusta con − y + antes.' : 'Ejercicio completo. Pasa al siguiente.'}</Text>
        </View>

        {descanso > 0 ? (
          <View style={s.descanso} accessibilityLiveRegion="polite">
            <View>
              <Text style={[s.h2, { fontFamily: font.textoMedio }]}>Descanso</Text>
              <Text style={s.reloj}>{Math.floor(descanso / 60)}:{String(descanso % 60).padStart(2, '0')}</Text>
            </View>
            <Boton titulo="Saltar" variante="contorno" onPress={() => { setDescanso(0); if (timer.current) clearInterval(timer.current); }} />
          </View>
        ) : coachActivo ? (
          <Tarjeta style={{ backgroundColor: color.rosa }}>
            <Text style={[s.texto, { color: color.vino }]}>
              <Text style={{ fontFamily: font.textoBold }}>Coach: </Text>
              {hechas.length === total
                ? todasTope ? 'llegaste al tope del rango en todas las series: la próxima sesión subo la carga.' : 'bien registrado. Mantengo la carga y te pediré una repetición más la próxima vez.'
                : `si llegas a ${ej.repMax} repeticiones en todas las series, la próxima sesión subimos la carga.`}
            </Text>
          </Tarjeta>
        ) : null}

        <Pista id="sesion-un-toque">el visto rojo guarda la serie con la hora exacta. Tu historial se arma solo.</Pista>
      </ScrollView>

      <View style={[s.pie, { paddingBottom: insets.bottom + 14 }]}>
        <Boton titulo="Anterior" variante="contorno" deshabilitado={idx === 0} style={{ flex: 1 }} onPress={() => mover(-1)} />
        {ultimo ? <Boton titulo="Terminar sesión" style={{ flex: 1.6 }} onPress={terminar} /> : <Boton titulo="Siguiente ejercicio" style={{ flex: 1.6 }} onPress={() => mover(1)} />}
      </View>

      <Modal visible={rirAyuda} transparent animationType="slide" onRequestClose={() => setRirAyuda(false)}>
        <View style={s.velo}>
          <View style={[s.hoja, { paddingBottom: insets.bottom + 24 }]}>
            <Text style={s.hojaTitulo}>RIR (REPS EN RESERVA)</Text>
            <Text style={s.texto}>Cuántas repeticiones más podías hacer con buena técnica al terminar la serie. RIR 0 es el fallo; RIR 2 significa que te quedaban dos.</Text>
            <Text style={[s.texto, { color: color.rosa }]}>Toca el número de RIR en la serie activa para cambiarlo (0 a 4).</Text>
            <Boton titulo="Entendido" onPress={() => setRirAyuda(false)} />
          </View>
        </View>
      </Modal>

      <Modal visible={!!resumen} transparent animationType="slide" onRequestClose={() => router.replace('/hoy')}>
        <View style={s.velo}>
          <View style={[s.hoja, { paddingBottom: insets.bottom + 24 }]}>
            <Text style={s.hojaTitulo}>SESIÓN GUARDADA</Text>
            <Text style={[s.texto, { color: color.rosa }]}>Así queda tu próxima sesión:</Text>
            <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 10 }}>
              {(resumen ?? []).map((r) => (
                <View key={r.ejercicio}>
                  <Text style={s.h2}>{r.ejercicio}</Text>
                  <Text style={s.texto}>{r.motivo}</Text>
                </View>
              ))}
              {resumen && resumen.length === 0 ? <Text style={s.texto}>No registraste series en esta sesión, así que tu plan no cambia.</Text> : null}
            </ScrollView>
            <Boton titulo="Listo" onPress={() => router.replace('/hoy')} />
          </View>
        </View>
      </Modal>
    </Pantalla>
  );
}

function Mini({ t, e, on }: { t: string; e: string; on: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={e} onPress={on} hitSlop={4} style={({ pressed }) => [s.mini, pressed && { opacity: 0.5 }]}>
      <Text style={s.miniTexto}>{t}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  h2: { fontFamily: font.textoBold, fontSize: 15, color: color.blanco },
  suave: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  texto: { fontFamily: font.texto, fontSize: 14, lineHeight: 20, color: color.blanco },
  titulo: { fontFamily: font.ancha, fontSize: 32, lineHeight: 36, color: color.rojo },
  fila: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  filaSerie: { minHeight: 64, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: color.burdeosOscuro },
  filaActiva: { backgroundColor: color.burdeos, borderColor: color.rosa },
  cab: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  numSerie: { width: 30, fontFamily: font.condensada, fontSize: 26, color: color.rosa },
  celda: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44 },
  valor: { fontFamily: font.textoBold, fontSize: 17, color: color.blanco, minWidth: 26, textAlign: 'center' },
  mini: { width: 22, height: 44, alignItems: 'center', justifyContent: 'center' },
  miniTexto: { fontFamily: font.textoBold, fontSize: 20, color: color.rosa },
  ok: { width: 48, height: 48, borderRadius: radius.boton, backgroundColor: color.rojo, alignItems: 'center', justifyContent: 'center' },
  hora: { fontFamily: font.texto, fontSize: 10, color: color.rosa },
  nota: { fontFamily: font.texto, fontSize: 12, color: color.rosa, marginHorizontal: 6 },
  descanso: { backgroundColor: color.rojo, borderRadius: radius.boton, paddingVertical: 12, paddingLeft: 16, paddingRight: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reloj: { fontFamily: font.condensada, fontSize: 46, lineHeight: 52, color: color.blanco },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12, backgroundColor: color.vino, borderTopWidth: 1, borderTopColor: color.negro },
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  hoja: { backgroundColor: color.burdeos, borderTopLeftRadius: radius.hoja, borderTopRightRadius: radius.hoja, padding: 22, gap: 12 },
  hojaTitulo: { fontFamily: font.condensada, fontSize: 40, lineHeight: 46, color: color.rojo },
});
