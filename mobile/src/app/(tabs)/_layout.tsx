import { Redirect, router, Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ICONOS, Icono } from '../../components/ui';
import { useStore } from '../../lib/store';
import { color, font } from '../../theme';

const PESTANAS: { name: string; titulo: string; icono: string }[] = [
  { name: 'hoy', titulo: 'Hoy', icono: ICONOS.hoy },
  { name: 'plan', titulo: 'Plan', icono: ICONOS.plan },
  { name: 'progreso', titulo: 'Progreso', icono: ICONOS.progreso },
  { name: 'aprende', titulo: 'Aprende', icono: ICONOS.aprende },
];

export default function TabsLayout() {
  const { perfil } = useStore();
  const insets = useSafeAreaInsets();
  if (!perfil) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.vino } }}
      tabBar={({ state, navigateToTab }) => {
        const boton = (i: number) => {
          const ruta = state.routes[i];
          const p = PESTANAS.find((x) => x.name === ruta.name);
          if (!p) return null;
          const activa = state.index === i;
          return (
            <Pressable
              key={ruta.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              accessibilityLabel={p.titulo}
              onPress={() => navigateToTab(ruta.key)}
              style={s.tab}
            >
              <Icono d={p.icono} stroke={activa ? color.rojo : color.rosa} ancho={activa ? 2.4 : 2} />
              <Text style={[s.tabTexto, activa && { color: color.blanco }]}>{p.titulo}</Text>
            </Pressable>
          );
        };
        return (
          <View style={[s.barra, { bottom: insets.bottom + 10 }]} accessibilityRole="tablist">
            {boton(0)}
            {boton(1)}
            <Pressable accessibilityRole="button" accessibilityLabel="Abrir coach" onPress={() => router.push('/coach')} style={({ pressed }) => [s.coach, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Icono d={ICONOS.coach} size={24} ancho={2.2} />
            </Pressable>
            {boton(2)}
            {boton(3)}
          </View>
        );
      }}
    >
      {PESTANAS.map((p) => <Tabs.Screen key={p.name} name={p.name} options={{ title: p.titulo }} />)}
    </Tabs>
  );
}

const s = StyleSheet.create({
  barra: { position: 'absolute', left: 12, right: 12, height: 64, backgroundColor: color.negro, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  tab: { minWidth: 60, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabTexto: { fontFamily: font.textoMedio, fontSize: 11, color: color.rosa },
  coach: { width: 58, height: 58, marginTop: -30, borderRadius: 29, backgroundColor: color.rojo, borderWidth: 4, borderColor: color.vino, alignItems: 'center', justifyContent: 'center' },
});
