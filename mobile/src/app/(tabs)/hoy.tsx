import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Barra, Boton, Pantalla, Pista, Tarjeta, Titular } from '../../components/ui';
import { seriesEnSemana } from '../../lib/generadorPlan';
import { fmtKg } from '../../lib/progresion';
import { useStore } from '../../lib/store';
import { color, font } from '../../theme';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function Hoy() {
  const { perfil, plan, sesiones, series } = useStore();
  if (!plan || !perfil) return null;

  const semana = plan.semanaActual;
  const hechasSemana = new Set(sesiones.filter((s) => s.semana === semana && s.fin).map((s) => s.diaId));
  const hoyDow = DIAS[new Date().getDay()];
  // Sesión sugerida: la de hoy si toca y no está hecha; si no, la siguiente pendiente de la semana.
  const dia = plan.dias.find((d) => d.diaSemana === hoyDow && !hechasSemana.has(d.id)) ?? plan.dias.find((d) => !hechasSemana.has(d.id));
  const abierta = dia ? sesiones.find((s) => s.diaId === dia.id && !s.fin) : undefined;
  const cumplidas = sesiones.filter((s) => s.fin).length;
  const programadas = plan.dias.length * semana;
  const ultimas = series.slice(-200);
  const historial = series.length ? Math.round((series.filter((s) => !s.corregida).length / series.length) * 100) : null;

  return (
    <Pantalla>
      <Barra
        derecha={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={s.semana}>Semana {semana} de {plan.semanas}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Tu cuenta" onPress={() => router.push('/cuenta')} hitSlop={6} style={s.avatar}>
              <Text style={s.avatarTexto}>{(perfil.nombre || 'Tú').charAt(0).toUpperCase()}</Text>
            </Pressable>
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 110 }}>
        {dia ? (
          <>
            <View style={{ gap: 10 }}>
              <Text style={s.saludo}>{perfil.nombre ? `Hola, ${perfil.nombre}. ` : ''}{dia.diaSemana === hoyDow ? 'Hoy toca:' : 'Tu próxima sesión:'}</Text>
              <Titular ancho={dia.nombre} condensado={`(${dia.diaSemana.toLowerCase()})`} tamano={46} />
            </View>
            <Tarjeta style={{ padding: 0 }}>
              {dia.ejercicios.map((e, i) => (
                <View key={e.id} style={[s.fila, i < dia.ejercicios.length - 1 && s.divisor]}>
                  <Text style={s.ejercicio} numberOfLines={1}>{e.nombre}</Text>
                  <Text style={s.dosis}>{seriesEnSemana(e, semana)} × {e.repsObjetivo}, {fmtKg(e.carga)}</Text>
                </View>
              ))}
            </Tarjeta>
            <Boton titulo={abierta ? 'Continuar sesión' : 'Empezar sesión'} grande onPress={() => router.push({ pathname: '/sesion/[diaId]', params: { diaId: dia.id } })} />
          </>
        ) : (
          <View style={{ gap: 12 }}>
            <Titular ancho="Semana" condensado="(completada)" tamano={46} />
            <Text style={s.saludo}>Hiciste todas las sesiones de la semana {semana}. Descansa y sigue en la próxima.</Text>
          </View>
        )}

        <Pista id="hoy-rir" accion={{ titulo: 'Explícame el RIR', onPress: () => router.push('/aprende') }}>
          en cada serie verás la columna RIR: cuántas repeticiones te quedaban antes de no poder más.
        </Pista>

        <Pressable accessibilityRole="link" onPress={() => router.push('/cuenta')} hitSlop={6} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={[s.saludo, { textDecorationLine: 'underline', fontSize: 14 }]}>Mi cuenta: conectar con Google o cerrar sesión</Text>
        </Pressable>

        <View style={s.grid}>
          <Tarjeta style={{ flex: 1 }}>
            <Text style={s.num}>{cumplidas}/{programadas}</Text>
            <Text style={s.label}>sesiones cumplidas</Text>
          </Tarjeta>
          <Tarjeta style={{ flex: 1 }}>
            <Text style={s.num}>{historial === null ? '—' : `${historial} %`}</Text>
            <Text style={s.label}>{ultimas.length ? 'series registradas sin corregir' : 'aún sin series registradas'}</Text>
          </Tarjeta>
        </View>
      </ScrollView>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  semana: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.burdeos, borderWidth: 1, borderColor: color.rosa, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { fontFamily: font.textoBold, fontSize: 15, color: color.blanco },
  saludo: { fontFamily: font.texto, fontSize: 16, color: color.rosa },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, gap: 10 },
  divisor: { borderBottomWidth: 1, borderBottomColor: color.burdeosOscuro },
  ejercicio: { fontFamily: font.textoMedio, fontSize: 15, color: color.blanco, flex: 1 },
  dosis: { fontFamily: font.texto, fontSize: 14, color: color.rosa },
  grid: { flexDirection: 'row', gap: 8 },
  num: { fontFamily: font.condensada, fontSize: 34, lineHeight: 40, color: color.blanco },
  label: { fontFamily: font.texto, fontSize: 13, color: color.rosa, marginTop: 4 },
});
