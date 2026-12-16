import { router, useCanGoBack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Barra, Boton, BotonIcono, ICONOS, Pantalla, Pastilla, Titular } from '../components/ui';
import { useStore } from '../lib/store';
import type { Equipo, Lugar, Nivel, Objetivo, Perfil } from '../lib/tipos';
import { color, font, radius } from '../theme';

const OBJETIVOS: [Objetivo, string][] = [['masa', 'Masa muscular'], ['grasa', 'Reducir grasa'], ['fuerza', 'Fuerza / powerlifting'], ['calistenia', 'Calistenia'], ['cardio', 'Cardio y salud']];
const LUGARES: [Lugar, string][] = [['gimnasio', 'Gimnasio'], ['casa', 'En casa']];
const EQUIPOS: [Equipo, string][] = [['barra', 'Barra y discos'], ['mancuernas', 'Mancuernas'], ['maquinas', 'Máquinas'], ['dominadas', 'Barra de dominadas'], ['bandas', 'Bandas']];
const NIVELES: [Nivel, string][] = [['nuevo', 'Nuevo'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']];

function Campo({ etiqueta, valor, onChange, teclado = 'number-pad' }: { etiqueta: string; valor: string; onChange: (v: string) => void; teclado?: 'number-pad' | 'default' }) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={s.etiqueta}>{etiqueta}</Text>
      <TextInput accessibilityLabel={etiqueta} value={valor} onChangeText={onChange} keyboardType={teclado} style={s.input} placeholderTextColor={color.rosa} />
    </View>
  );
}

export default function PerfilPantalla() {
  const { perfil, guardarPerfil } = useStore();
  const insets = useSafeAreaInsets();
  const puedeVolver = useCanGoBack();
  const [nombre, setNombre] = useState(perfil?.nombre ?? '');
  const [objetivo, setObjetivo] = useState<Objetivo>(perfil?.objetivo ?? 'masa');
  const [lugar, setLugar] = useState<Lugar>(perfil?.lugar ?? 'gimnasio');
  const [equipo, setEquipo] = useState<Equipo[]>(perfil?.equipo ?? ['barra', 'mancuernas', 'maquinas']);
  const [dias, setDias] = useState(perfil?.diasSemana ?? 4);
  const [nivel, setNivel] = useState<Nivel>(perfil?.nivel ?? 'intermedio');
  const [altura, setAltura] = useState(String(perfil?.alturaCm ?? ''));
  const [peso, setPeso] = useState(String(perfil?.pesoKg ?? ''));
  const [edad, setEdad] = useState(String(perfil?.edad ?? ''));
  const [lesiones, setLesiones] = useState(perfil?.lesiones ?? '');

  const pesoN = Number(peso.replace(',', '.'));
  const valido = pesoN >= 30 && pesoN <= 250;

  const elegirLugar = (l: Lugar) => {
    setLugar(l);
    if (l === 'casa') setEquipo((e) => e.filter((x) => x !== 'maquinas'));
  };
  const alternar = (e: Equipo) => setEquipo((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : [...xs, e]));

  const enviar = () => {
    const p: Perfil = {
      nombre: nombre.trim(), objetivo, lugar, equipo, diasSemana: dias, nivel,
      alturaCm: Number(altura) || 0, pesoKg: pesoN, edad: Number(edad) || 0, lesiones: lesiones.trim(),
    };
    guardarPerfil(p);
    router.replace('/plan');
  };

  return (
    <Pantalla>
      <Barra
        izquierda={puedeVolver ? <BotonIcono d={ICONOS.atras} etiqueta="Volver" onPress={() => router.back()} /> : undefined}
        centro={<Text style={s.paso}>{perfil ? 'Editar perfil' : 'Paso 1 de 2'}</Text>}
      />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Titular ancho="Tu punto" condensado="(de partida)" tamano={38} />

        <Campo etiqueta="¿Cómo te llamas?" valor={nombre} onChange={setNombre} teclado="default" />

        <View style={s.bloque}>
          <Text style={s.h2}>¿Qué quieres lograr?</Text>
          <View style={s.fila}>{OBJETIVOS.map(([k, t]) => <Pastilla key={k} titulo={t} activa={objetivo === k} onPress={() => setObjetivo(k)} />)}</View>
        </View>

        <View style={s.bloque}>
          <Text style={s.h2}>¿Dónde entrenas?</Text>
          <View style={[s.fila, { flexWrap: 'nowrap' }]}>{LUGARES.map(([k, t]) => <Pastilla key={k} titulo={t} activa={lugar === k} onPress={() => elegirLugar(k)} style={{ flex: 1, alignItems: 'center' }} />)}</View>
        </View>

        <View style={s.bloque}>
          <Text style={s.h2}>¿Con qué equipo cuentas?</Text>
          <Text style={s.ayuda}>Tu peso corporal siempre cuenta. Marca todo lo que tengas.</Text>
          <View style={s.fila}>{EQUIPOS.filter(([k]) => lugar === 'gimnasio' || k !== 'maquinas').map(([k, t]) => <Pastilla key={k} titulo={t} activa={equipo.includes(k)} onPress={() => alternar(k)} />)}</View>
        </View>

        <View style={[s.fila, { flexWrap: 'nowrap', gap: 12 }]}>
          <View style={[s.bloque, { flex: 1 }]}>
            <Text style={s.h2}>Días por semana</Text>
            <View style={s.stepper}>
              <BotonIcono d="M6 12h12" etiqueta="Menos días" colorIcono={color.rosa} onPress={() => setDias((d) => Math.max(2, d - 1))} />
              <Text style={s.stepperN} accessibilityLiveRegion="polite">{dias}</Text>
              <BotonIcono d="M12 6v12M6 12h12" etiqueta="Más días" colorIcono={color.rosa} onPress={() => setDias((d) => Math.min(6, d + 1))} />
            </View>
          </View>
        </View>

        <View style={s.bloque}>
          <Text style={s.h2}>Experiencia entrenando</Text>
          <View style={[s.fila, { flexWrap: 'nowrap' }]}>{NIVELES.map(([k, t]) => <Pastilla key={k} titulo={t} activa={nivel === k} onPress={() => setNivel(k)} style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6 }} />)}</View>
        </View>

        <View style={[s.fila, { flexWrap: 'nowrap', gap: 8 }]}>
          <Campo etiqueta="Altura (cm)" valor={altura} onChange={setAltura} />
          <Campo etiqueta="Peso (kg)" valor={peso} onChange={setPeso} />
          <Campo etiqueta="Edad" valor={edad} onChange={setEdad} />
        </View>

        <Campo etiqueta="¿Alguna lesión o molestia? (opcional)" valor={lesiones} onChange={setLesiones} teclado="default" />
      </ScrollView>
      <View style={[s.pie, { paddingBottom: insets.bottom + 16 }]}>
        {!valido ? <Text style={[s.ayuda, { marginBottom: 8 }]}>Escribe tu peso para calcular las cargas iniciales.</Text> : null}
        <Boton titulo={perfil ? 'Guardar y rehacer mi plan' : 'Generar mi plan'} grande deshabilitado={!valido} onPress={enviar} />
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  paso: { fontFamily: font.texto, fontSize: 14, color: color.rosa },
  bloque: { gap: 10 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  h2: { fontFamily: font.textoBold, fontSize: 16, color: color.blanco },
  ayuda: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  etiqueta: { fontFamily: font.texto, fontSize: 14, color: color.rosa },
  input: { minHeight: 48, paddingHorizontal: 12, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: color.negro, backgroundColor: color.burdeos, color: color.blanco, fontFamily: font.textoBold, fontSize: 18 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.burdeos, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: color.negro, maxWidth: 200 },
  stepperN: { fontFamily: font.condensada, fontSize: 28, color: color.blanco },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 14, backgroundColor: color.vino, borderTopWidth: 1, borderTopColor: color.negro },
});
