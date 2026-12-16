import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Barra, Boton, BotonIcono, ICONOS, Icono, Pantalla } from '../components/ui';
import { PREGUNTAS_RAPIDAS } from '../lib/coach';
import { fmtKg } from '../lib/progresion';
import { useStore } from '../lib/store';
import { color, font, radius } from '../theme';

export default function Coach() {
  const { mensajes, preguntar, resolverPropuesta, coachActivo, setCoachActivo, perfil } = useStore();
  const insets = useSafeAreaInsets();
  const [borrador, setBorrador] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);

  const enviar = (t: string) => {
    const q = t.trim();
    if (!q) return;
    preguntar(q);
    setBorrador('');
  };

  if (!perfil) {
    return (
      <Pantalla>
        <Barra izquierda={<BotonIcono d={ICONOS.atras} etiqueta="Volver" onPress={() => router.back()} />} />
        <Text style={[s.texto, { padding: 20 }]}>Crea tu perfil primero para que el coach conozca tu objetivo y tu equipo.</Text>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <Barra
        izquierda={<BotonIcono d={ICONOS.atras} etiqueta="Cerrar coach" onPress={() => router.back()} />}
        centro={<Text style={s.marca}>COACH</Text>}
        derecha={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.suave}>Guía {coachActivo ? 'activa' : 'apagada'}</Text>
            <Switch accessibilityLabel="Guía del coach en las pantallas" value={coachActivo} onValueChange={setCoachActivo} trackColor={{ true: color.rojo, false: color.burdeosOscuro }} thumbColor={color.blanco} />
          </View>
        }
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 16, gap: 10 }}>
          {mensajes.map((m) => {
            const yo = m.rol === 'usuario';
            return (
              <View key={m.id} style={{ gap: 8, alignItems: yo ? 'flex-end' : 'flex-start' }}>
                <View style={[s.burbuja, yo ? s.yo : s.el]}>
                  <Text style={s.texto}>{m.texto}</Text>
                </View>
                {m.propuesta ? (
                  <View style={s.propuesta}>
                    <Text style={s.propTitulo}>{m.propuesta.titulo.toUpperCase()}</Text>
                    {m.propuesta.cambios?.map((c) => (
                      <View key={c.ejercicioId}>
                        <Text style={[s.suave, { textDecorationLine: 'line-through' }]}>{c.antes}</Text>
                        <Text style={s.texto}>{c.despues.nombre}, {c.despues.series} × {c.despues.repMin}–{c.despues.repMax}, {fmtKg(c.despues.carga)}{c.despues.carga > 0 && /mancuerna/i.test(c.despues.nombre) ? ' c/u' : ''}</Text>
                      </View>
                    ))}
                    <Text style={s.chico}>{m.propuesta.resumen}</Text>
                    {m.propuesta.estado === 'pendiente' ? (
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Boton titulo="Aplicar" style={{ flex: 1 }} onPress={() => resolverPropuesta(m.id, true)} />
                        <Boton titulo="Descartar" variante="contorno" style={{ flex: 1 }} onPress={() => resolverPropuesta(m.id, false)} />
                      </View>
                    ) : (
                      <Text style={[s.chico, { fontFamily: font.textoBold }]}>{m.propuesta.estado === 'aplicada' ? 'Aplicada' : 'Descartada'}</Text>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 16, paddingVertical: 8 }} keyboardShouldPersistTaps="handled">
          {PREGUNTAS_RAPIDAS.map((q) => (
            <Pressable key={q} accessibilityRole="button" onPress={() => enviar(q)} style={s.chip}><Text style={s.chipTexto}>{q}</Text></Pressable>
          ))}
        </ScrollView>
        <View style={[s.entrada, { paddingBottom: insets.bottom + 12 }]}>
          <TextInput
            accessibilityLabel="Mensaje para el coach"
            placeholder="Pregunta o pide un cambio al plan"
            placeholderTextColor={color.rosa}
            value={borrador}
            onChangeText={setBorrador}
            onSubmitEditing={() => enviar(borrador)}
            returnKeyType="send"
            style={s.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Enviar" onPress={() => enviar(borrador)} style={s.enviar}>
            <Icono d={ICONOS.enviar} ancho={2.4} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  marca: { fontFamily: font.condensada, fontSize: 26, color: color.rojo },
  suave: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  chico: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  texto: { fontFamily: font.texto, fontSize: 15, lineHeight: 21, color: color.blanco },
  burbuja: { maxWidth: '84%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.boton, borderWidth: 1, borderColor: color.negro },
  yo: { backgroundColor: color.rojo },
  el: { backgroundColor: color.burdeos },
  propuesta: { alignSelf: 'stretch', backgroundColor: color.burdeos, borderWidth: 1, borderColor: color.rosa, borderRadius: radius.tarjeta, padding: 14, gap: 10 },
  propTitulo: { fontFamily: font.condensada, fontSize: 28, lineHeight: 32, color: color.rojo },
  chip: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: radius.boton, borderWidth: 1, borderColor: color.borde },
  chipTexto: { fontFamily: font.texto, fontSize: 14, color: color.rosa },
  entrada: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 4 },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 14, borderRadius: radius.boton, borderWidth: 1, borderColor: color.negro, backgroundColor: color.burdeos, color: color.blanco, fontFamily: font.texto, fontSize: 15 },
  enviar: { width: 48, height: 48, borderRadius: radius.boton, backgroundColor: color.rojo, alignItems: 'center', justifyContent: 'center' },
});
