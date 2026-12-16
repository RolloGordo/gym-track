import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Boton, Pantalla } from '../components/ui';
import { useStore } from '../lib/store';
import { color, font } from '../theme';

export default function Bienvenida() {
  const { perfil, conectarGoogle } = useStore();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  if (perfil && !cargando) return <Redirect href="/hoy" />;

  const google = async () => {
    setError('');
    setCargando(true);
    const r = await conectarGoogle();
    setCargando(false);
    if (!r.ok) { setError(r.mensaje ?? 'No se pudo iniciar sesión.'); return; }
    router.replace(r.recuperado ? '/hoy' : '/perfil');
  };
  return (
    <Pantalla>
      <View style={s.centro}>
        <Text style={s.marca}>GYMTRACK</Text>
        <Text style={s.ceja}>◂ TU PLAN LO ARMA LA APP ▸</Text>
        <Text style={s.ancho} adjustsFontSizeToFit numberOfLines={1} accessibilityRole="header">ENTRENA</Text>
        <Svg width={230} height={46} viewBox="0 0 230 46" style={{ marginVertical: 8 }}>
          <Rect x={6} y={20} width={218} height={6} rx={3} fill={color.rosa} />
          <Rect x={22} y={4} width={14} height={38} rx={4} fill={color.rojo} />
          <Rect x={38} y={10} width={10} height={26} rx={3} fill={color.rojo} />
          <Rect x={194} y={4} width={14} height={38} rx={4} fill={color.rojo} />
          <Rect x={182} y={10} width={10} height={26} rx={3} fill={color.rojo} />
        </Svg>
        <Text style={s.condensado} adjustsFontSizeToFit numberOfLines={1}>(CON DATOS)</Text>
        <Text style={s.texto}>
          Te armamos un plan según tu objetivo y el equipo que tienes. Cada serie llega precargada: solo confirmas, y la carga de la próxima sesión se ajusta sola.
        </Text>
        <Boton titulo="Crear mi plan" grande style={{ alignSelf: 'stretch', marginTop: 28 }} onPress={() => router.push('/perfil')} />
        <Boton titulo={cargando ? 'Conectando…' : 'Continuar con Google'} variante="contorno" deshabilitado={cargando} style={{ alignSelf: 'stretch', marginTop: 10 }} onPress={google} />
        {cargando ? <ActivityIndicator color={color.rosa} style={{ marginTop: 12 }} /> : null}
        {error ? <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        <Text style={s.nota}>Con Google recuperas tu plan e historial si cambias de celular.</Text>
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  marca: { fontFamily: font.condensada, fontSize: 28, color: color.rojo, marginBottom: 36, letterSpacing: 0.5 },
  ceja: { fontFamily: font.textoBold, fontSize: 14, color: color.rosa, letterSpacing: 0.6, marginBottom: 16 },
  ancho: { fontFamily: font.ancha, fontSize: 60, color: color.rojo, lineHeight: 66 },
  condensado: { fontFamily: font.condensada, fontSize: 58, color: color.rojo, lineHeight: 68 },
  texto: { fontFamily: font.texto, fontSize: 16, lineHeight: 23, color: color.rosa, textAlign: 'center', marginTop: 20, maxWidth: 320 },
  nota: { fontFamily: font.texto, fontSize: 13, lineHeight: 18, color: color.rosa, textAlign: 'center', marginTop: 12 },
  error: { fontFamily: font.textoBold, fontSize: 14, lineHeight: 20, color: color.blanco, textAlign: 'center', marginTop: 12 },
});
