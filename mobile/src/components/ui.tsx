import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStore } from '../lib/store';
import { color, font, radius } from '../theme';

export function Pantalla({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return <View style={[{ flex: 1, backgroundColor: color.vino, paddingTop: insets.top }, style]}>{children}</View>;
}

export function Barra({ izquierda, centro, derecha }: { izquierda?: ReactNode; centro?: ReactNode; derecha?: ReactNode }) {
  return (
    <View style={s.barra}>
      <View style={{ minWidth: 44 }}>{izquierda ?? <Text style={s.marca}>GYMTRACK</Text>}</View>
      {centro}
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{derecha}</View>
    </View>
  );
}

export function Titular({ ancho, condensado, tamano = 40 }: { ancho: string; condensado?: string; tamano?: number }) {
  return (
    <View accessibilityRole="header">
      <Text style={[s.ancho, { fontSize: tamano, lineHeight: tamano * 1.02 }]} adjustsFontSizeToFit numberOfLines={2}>{ancho.toUpperCase()}</Text>
      {condensado ? <Text style={[s.condensado, { fontSize: tamano * 1.05, lineHeight: tamano * 1.12 }]} adjustsFontSizeToFit numberOfLines={2}>{condensado.toUpperCase()}</Text> : null}
    </View>
  );
}

type BotonProps = { titulo: string; onPress?: () => void; variante?: 'lleno' | 'contorno'; style?: StyleProp<ViewStyle>; grande?: boolean; deshabilitado?: boolean; etiqueta?: string };
export function Boton({ titulo, onPress, variante = 'lleno', style, grande, deshabilitado, etiqueta }: BotonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        s.boton,
        variante === 'contorno' && s.contorno,
        grande && { minHeight: 56 },
        pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
        deshabilitado && { opacity: 0.45 },
        style,
      ]}
    >
      <Text style={[s.botonTexto, grande && { fontSize: 20 }]}>{titulo.toUpperCase()}</Text>
    </Pressable>
  );
}

export function Pastilla({ titulo, activa, onPress, style }: { titulo: string; activa?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!activa }} onPress={onPress} style={[s.pastilla, activa && s.pastillaOn, style]}>
      <Text style={[s.pastillaTexto, activa && { color: color.blanco }]}>{titulo}</Text>
    </Pressable>
  );
}

export function Tarjeta({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.tarjeta, style]}>{children}</View>;
}

export function T({ children, style, variante = 'texto' }: { children: ReactNode; style?: StyleProp<TextStyle>; variante?: 'texto' | 'suave' | 'titulo' | 'numero' | 'chico' }) {
  return <Text style={[s[variante], style]}>{children}</Text>;
}

export function Icono({ d, size = 22, stroke = color.blanco, ancho = 2 }: { d: string; size?: number; stroke?: string; ancho?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={ancho} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}
export const ICONOS = {
  atras: 'M15 5l-7 7 7 7',
  hoy: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 3v4M16 3v4',
  plan: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  coach: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
  progreso: 'M3 20h18M6 16l4-5 4 3 6-8',
  aprende: 'M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2zm0 0a2 2 0 0 0 2 2h14',
  check: 'M5 12l5 5 9-10',
  cerrar: 'M6 6l12 12M18 6L6 18',
  enviar: 'M5 12h14M13 6l6 6-6 6',
  flecha: 'M9 5l7 7-7 7',
  sube: 'M4 17l6-6 4 4 6-8M14 7h6v6',
};

export function BotonIcono({ d, onPress, etiqueta, colorIcono = color.blanco }: { d: string; onPress: () => void; etiqueta: string; colorIcono?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.icono, pressed && { opacity: 0.6 }]}>
      <Icono d={d} stroke={colorIcono} ancho={2.4} />
    </Pressable>
  );
}

// Pista del coach: aparece una vez por pantalla mientras la guía esté activa.
export function Pista({ id, children, accion }: { id: string; children: ReactNode; accion?: { titulo: string; onPress: () => void } }) {
  const { coachActivo, pistasVistas, verPista } = useStore();
  if (!coachActivo || pistasVistas.includes(id)) return null;
  return (
    <View style={s.pista} accessibilityRole="summary">
      <View style={{ flex: 1, gap: 8 }}>
        <Text style={s.pistaTexto}><Text style={{ fontFamily: font.textoBold }}>Coach: </Text>{children}</Text>
        {accion ? (
          <Pressable accessibilityRole="link" onPress={accion.onPress} hitSlop={8}>
            <Text style={[s.pistaTexto, { fontFamily: font.textoBold, textDecorationLine: 'underline' }]}>{accion.titulo}</Text>
          </Pressable>
        ) : null}
      </View>
      <BotonIcono d={ICONOS.cerrar} etiqueta="Ocultar consejo" colorIcono={color.vino} onPress={() => verPista(id)} />
    </View>
  );
}

const s = StyleSheet.create({
  barra: { marginHorizontal: 12, marginTop: 8, height: 52, backgroundColor: color.negro, borderRadius: radius.boton, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  marca: { fontFamily: font.condensada, fontSize: 24, color: color.rojo, letterSpacing: 0.5 },
  ancho: { fontFamily: font.ancha, color: color.rojo },
  condensado: { fontFamily: font.condensada, color: color.rojo },
  boton: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.boton, backgroundColor: color.rojo, borderWidth: 1, borderColor: color.rojo, alignItems: 'center', justifyContent: 'center' },
  contorno: { backgroundColor: 'transparent', borderColor: color.blanco },
  botonTexto: { fontFamily: font.condensada, fontSize: 18, color: color.blanco, letterSpacing: 0.6 },
  pastilla: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: radius.boton, borderWidth: 1, borderColor: color.borde },
  pastillaOn: { backgroundColor: color.rojo, borderColor: color.rojo },
  pastillaTexto: { fontFamily: font.textoMedio, fontSize: 15, color: color.rosa },
  tarjeta: { backgroundColor: color.burdeos, borderWidth: 1, borderColor: color.negro, borderRadius: radius.tarjeta, padding: 14 },
  texto: { fontFamily: font.texto, fontSize: 15, lineHeight: 21, color: color.blanco },
  suave: { fontFamily: font.texto, fontSize: 14, lineHeight: 20, color: color.rosa },
  titulo: { fontFamily: font.textoBold, fontSize: 16, color: color.blanco },
  numero: { fontFamily: font.condensada, fontSize: 36, lineHeight: 40, color: color.blanco },
  chico: { fontFamily: font.texto, fontSize: 12, lineHeight: 16, color: color.rosa },
  icono: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  pista: { backgroundColor: color.rosa, borderRadius: radius.boton, borderWidth: 1, borderColor: color.negro, paddingVertical: 12, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  pistaTexto: { fontFamily: font.texto, fontSize: 14, lineHeight: 20, color: color.vino },
});
