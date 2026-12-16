import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { Barra, Boton, Pantalla, Pastilla, Tarjeta, Titular } from '../../components/ui';
import { epley } from '../../lib/glosario';
import { fmtKg, interaccionesPorSerie } from '../../lib/progresion';
import { useStore } from '../../lib/store';
import { color, font } from '../../theme';

export default function Progreso() {
  const { series, sesiones, eventos } = useStore();
  const { width } = useWindowDimensions();
  const ejercicios = useMemo(() => [...new Set(series.map((s) => s.ejercicio))], [series]);
  const [sel, setSel] = useState<string | null>(null);
  const actual = sel ?? ejercicios[0];

  const puntos = useMemo(() => {
    const porSesion = new Map<string, { carga: number; e1rm: number; en: string }>();
    for (const s of series.filter((x) => x.ejercicio === actual)) {
      const prev = porSesion.get(s.sesionId);
      const e1 = epley(s.carga, s.reps);
      if (!prev || s.carga > prev.carga) porSesion.set(s.sesionId, { carga: s.carga, e1rm: Math.max(e1, prev?.e1rm ?? 0), en: s.confirmadaEn });
    }
    return [...porSesion.values()].sort((a, b) => a.en.localeCompare(b.en)).slice(-10);
  }, [series, actual]);

  const terminadas = sesiones.filter((s) => s.fin);
  const idsTerminadas = new Set(terminadas.map((s) => s.id));
  const seriesT = series.filter((s) => idsTerminadas.has(s.sesionId));
  const interacciones = eventos.filter((e) => e.sesionId && idsTerminadas.has(e.sesionId) && e.tipo !== 'abrir_sesion' && e.tipo !== 'terminar_sesion').length;
  const corregidas = seriesT.filter((s) => s.corregida).length;

  if (!series.length) {
    return (
      <Pantalla>
        <Barra />
        <View style={{ padding: 20, gap: 16 }}>
          <Titular ancho="Progreso" condensado="(aún vacío)" tamano={40} />
          <Text style={s.texto}>Cuando registres tu primera sesión, aquí verás cómo sube tu carga y qué tan completo está tu historial.</Text>
          <Boton titulo="Ir a la sesión de hoy" onPress={() => router.push('/hoy')} />
        </View>
      </Pantalla>
    );
  }

  const W = Math.min(width - 68, 360);
  const H = 150;
  const vals = puntos.map((p) => p.carga);
  const lo = Math.min(...vals) - 2.5;
  const hi = Math.max(...vals) + 2.5;
  const xy = puntos.map((p, i) => ({ x: 36 + (puntos.length === 1 ? (W - 44) / 2 : (i * (W - 44)) / (puntos.length - 1)), y: 120 - ((p.carga - lo) / (hi - lo || 1)) * 100 }));
  const ultimo = puntos[puntos.length - 1];

  return (
    <Pantalla>
      <Barra derecha={<Text style={s.suave}>{terminadas.length} sesiones</Text>} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 110 }}>
        <Titular ancho="Progreso" condensado="(lo registrado)" tamano={40} />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {ejercicios.map((e) => <Pastilla key={e} titulo={e} activa={e === actual} onPress={() => setSel(e)} />)}
        </ScrollView>

        <Tarjeta>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
            <Text style={s.h2}>Carga por sesión</Text>
            <Text style={s.grande}>{fmtKg(ultimo?.carga ?? 0)}</Text>
          </View>
          <Svg width={W} height={H} accessibilityLabel={`${actual}: de ${fmtKg(puntos[0]?.carga ?? 0)} a ${fmtKg(ultimo?.carga ?? 0)} en ${puntos.length} sesiones`}>
            <Line x1={36} y1={20} x2={W} y2={20} stroke={color.burdeosOscuro} />
            <Line x1={36} y1={70} x2={W} y2={70} stroke={color.burdeosOscuro} />
            <Line x1={36} y1={120} x2={W} y2={120} stroke={color.borde} />
            <SvgText x={0} y={24} fill={color.rosa} fontSize={11}>{hi}</SvgText>
            <SvgText x={0} y={124} fill={color.rosa} fontSize={11}>{lo}</SvgText>
            {xy.length > 1 ? <Polyline points={xy.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={color.rojo} strokeWidth={3} strokeLinejoin="round" /> : null}
            {xy.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={4.5} fill={color.blanco} stroke={color.rojo} strokeWidth={2} />)}
          </Svg>
          {ultimo && ultimo.e1rm > 0 ? <Text style={s.suave}>Máximo estimado (1RM): {fmtKg(Math.round(ultimo.e1rm * 2) / 2)}</Text> : null}
        </Tarjeta>

        <Text style={s.h2}>Calidad de tu registro</Text>
        <View style={s.grid}>
          <Dato n={`${seriesT.length}`} t="series registradas en sesiones terminadas" />
          <Dato n={interaccionesPorSerie(interacciones, seriesT.length).toFixed(1)} t="toques por serie en promedio" />
          <Dato n={`${corregidas}`} t="series corregidas a mano" />
          <Dato n={`${terminadas.length}`} t="sesiones completas" />
        </View>
      </ScrollView>
    </Pantalla>
  );
}

function Dato({ n, t }: { n: string; t: string }) {
  return (
    <Tarjeta style={{ width: '48.5%' }}>
      <Text style={s.grande}>{n}</Text>
      <Text style={[s.suave, { marginTop: 4 }]}>{t}</Text>
    </Tarjeta>
  );
}

const s = StyleSheet.create({
  suave: { fontFamily: font.texto, fontSize: 13, lineHeight: 18, color: color.rosa },
  texto: { fontFamily: font.texto, fontSize: 15, lineHeight: 22, color: color.rosa },
  h2: { fontFamily: font.textoBold, fontSize: 15, color: color.blanco },
  grande: { fontFamily: font.condensada, fontSize: 30, lineHeight: 36, color: color.blanco },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
});
