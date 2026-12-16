import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Barra, Boton, Pantalla, Tarjeta, Titular } from '../../components/ui';
import { GLOSARIO } from '../../lib/glosario';
import { useStore } from '../../lib/store';
import { color, font, radius } from '../../theme';

const RIR_TEXTO = [
  'Llegaste al fallo: no podías hacer ni una más. Úsalo poco, cansa mucho.',
  'Te quedaba una. Muy cerca del límite: bueno para las últimas series.',
  'Te quedaban dos. La zona ideal para la mayoría de tus series.',
  'Te quedaban tres. Sirve, aunque al principio solemos subestimar cuánto nos queda.',
  'Te quedaban cuatro o más. Fue fácil: probablemente toca subir carga.',
];

export default function Aprende() {
  const { coachActivo, setCoachActivo } = useStore();
  const [rir, setRir] = useState(2);
  const [abierto, setAbierto] = useState<string | null>('sobrecarga');
  const terminos = GLOSARIO.filter((t) => t.clave !== 'rir');

  return (
    <Pantalla>
      <Barra derecha={<Text style={s.suave}>{GLOSARIO.length} términos</Text>} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 110 }}>
        <Titular ancho="Aprende" condensado="(sin jerga)" tamano={40} />

        <Tarjeta style={{ gap: 10 }}>
          <Text style={s.h2}>RIR: ¿cuántas te quedaban?</Text>
          <Text style={s.suave}>Toca un número para ver qué significa.</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[0, 1, 2, 3, 4].map((n) => (
              <Pressable key={n} accessibilityRole="button" accessibilityLabel={`RIR ${n}`} accessibilityState={{ selected: rir === n }} onPress={() => setRir(n)} style={[s.rir, rir === n && s.rirOn]}>
                <Text style={[s.rirTexto, rir === n && { color: color.blanco }]}>{n === 4 ? '4+' : n}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[s.texto, { minHeight: 44 }]} accessibilityLiveRegion="polite">{RIR_TEXTO[rir]}</Text>
        </Tarjeta>

        <View style={s.lista}>
          {terminos.map((t, i) => {
            const open = abierto === t.clave;
            return (
              <View key={t.clave} style={i < terminos.length - 1 && { borderBottomWidth: 1, borderBottomColor: color.burdeosOscuro }}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setAbierto(open ? null : t.clave)} style={s.termino}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.h2}>{t.nombre}</Text>
                    {!open ? <Text style={s.suave}>{t.corto}</Text> : null}
                  </View>
                  <Text style={s.signo}>{open ? '−' : '+'}</Text>
                </Pressable>
                {open ? <Text style={[s.texto, { paddingHorizontal: 14, paddingBottom: 14, color: color.rosa }]}>{t.texto}</Text> : null}
              </View>
            );
          })}
        </View>

        <Pressable accessibilityRole="link" onPress={() => router.push('/coach')}>
          <Text style={[s.h2, { textDecorationLine: 'underline', color: color.rosa }]}>¿Otra duda? Pregúntale al coach</Text>
        </Pressable>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: coachActivo }} onPress={() => setCoachActivo(!coachActivo)} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={s.suave}>Consejos del coach en las pantallas: {coachActivo ? 'activados (tocar para apagar)' : 'apagados (tocar para activar)'}</Text>
        </Pressable>
        <Boton titulo="Mi cuenta y sesión" variante="contorno" onPress={() => router.push('/cuenta')} />
      </ScrollView>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  suave: { fontFamily: font.texto, fontSize: 13, lineHeight: 18, color: color.rosa },
  texto: { fontFamily: font.texto, fontSize: 15, lineHeight: 22, color: color.blanco },
  h2: { fontFamily: font.textoBold, fontSize: 16, color: color.blanco },
  rir: { flex: 1, minHeight: 48, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' },
  rirOn: { backgroundColor: color.rojo, borderColor: color.rojo },
  rirTexto: { fontFamily: font.condensada, fontSize: 24, color: color.rosa },
  lista: { backgroundColor: color.burdeos, borderWidth: 1, borderColor: color.negro, borderRadius: radius.tarjeta },
  termino: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  signo: { fontFamily: font.textoBold, fontSize: 22, color: color.rojo },
});
