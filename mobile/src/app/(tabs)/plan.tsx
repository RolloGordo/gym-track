import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Barra, Boton, ICONOS, Icono, Pantalla, Pista, Tarjeta, Titular } from '../../components/ui';
import { seriesEnSemana } from '../../lib/generadorPlan';
import { fmtKg } from '../../lib/progresion';
import { useStore } from '../../lib/store';
import { color, font, radius } from '../../theme';

export default function PlanPantalla() {
  const { plan, perfil, sesiones, avanzarSemana } = useStore();
  const [semana, setSemana] = useState(plan?.semanaActual ?? 1);
  const [abierto, setAbierto] = useState<string | null>(null);
  if (!plan || !perfil) return null;
  const descarga = semana === 6 || semana === 12;
  const hechas = new Set(sesiones.filter((s) => s.semana === semana && s.fin).map((s) => s.diaId));
  const nota = descarga ? 'Descarga: una serie menos para recuperar' : semana < plan.semanaActual ? 'Completada' : semana === plan.semanaActual ? 'En curso' : 'Próxima';

  return (
    <Pantalla>
      <Barra derecha={<Pressable accessibilityRole="button" onPress={() => router.push('/perfil')} hitSlop={8}><Text style={s.editar}>Editar perfil</Text></Pressable>} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 110 }}>
        <View style={{ gap: 8 }}>
          <Titular ancho="Tu plan" condensado={`(${plan.nombre.toLowerCase()})`} tamano={38} />
          <Text style={s.suave}>{plan.semanas} semanas, {plan.dias.length} días por semana</Text>
        </View>

        <Tarjeta style={{ flexDirection: 'row', gap: 12 }}>
          <View style={s.avatar}><Icono d={ICONOS.coach} size={18} ancho={2.2} /></View>
          <Text style={[s.texto, { flex: 1 }]}>{plan.justificacion}</Text>
        </Tarjeta>

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={s.h2}>Semana {semana}</Text>
            <Text style={s.suave}>{nota}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {Array.from({ length: plan.semanas }, (_, i) => i + 1).map((n) => (
              <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Semana ${n}`} accessibilityState={{ selected: n === semana }} onPress={() => setSemana(n)} style={[s.semana, n === semana && s.semanaOn]}>
                <Text style={[s.semanaTexto, n === semana && { color: color.blanco }]}>{n}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: 8 }}>
          {plan.dias.map((d) => {
            const open = abierto === d.id;
            return (
              <View key={d.id} style={s.dia}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setAbierto(open ? null : d.id)} style={s.diaCab}>
                  <Text style={s.dow}>{d.diaSemana.toUpperCase()}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.h2}>{d.nombre}{hechas.has(d.id) ? '  ✓' : ''}</Text>
                    <Text style={s.suave}>{d.ejercicios.length} ejercicios, {seriesEnSemana(d.ejercicios[0], semana)} series</Text>
                  </View>
                  <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}><Icono d={ICONOS.flecha} size={18} stroke={color.rosa} /></View>
                </Pressable>
                {open ? (
                  <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 8 }}>
                    {d.ejercicios.map((e) => (
                      <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <Text style={[s.texto, { flex: 1 }]}>{e.nombre}</Text>
                        <Text style={s.suave}>{seriesEnSemana(e, semana)} × {e.repMin}–{e.repMax}, {fmtKg(e.carga)}</Text>
                      </View>
                    ))}
                    {semana === plan.semanaActual ? <Boton titulo="Entrenar este día" style={{ marginTop: 6 }} onPress={() => router.push({ pathname: '/sesion/[diaId]', params: { diaId: d.id } })} /> : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <Pista id="plan-ajuste">si algo no te sirve (equipo, días, un ejercicio que no te gusta), pídemelo y te propongo el cambio antes de aplicarlo.</Pista>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Boton titulo="Pedir ajuste al coach" style={{ flex: 1.4 }} onPress={() => router.push('/coach')} />
          {semana !== plan.semanaActual ? <Boton titulo="Ir a esta semana" variante="contorno" style={{ flex: 1 }} onPress={() => avanzarSemana(semana)} /> : null}
        </View>
      </ScrollView>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  editar: { fontFamily: font.textoMedio, fontSize: 14, color: color.rosa, textDecorationLine: 'underline' },
  suave: { fontFamily: font.texto, fontSize: 13, color: color.rosa },
  texto: { fontFamily: font.texto, fontSize: 14, lineHeight: 20, color: color.blanco },
  h2: { fontFamily: font.textoBold, fontSize: 16, color: color.blanco },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.rojo, alignItems: 'center', justifyContent: 'center' },
  semana: { minWidth: 44, minHeight: 44, borderRadius: radius.boton, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' },
  semanaOn: { backgroundColor: color.rojo, borderColor: color.rojo },
  semanaTexto: { fontFamily: font.textoBold, fontSize: 15, color: color.rosa },
  dia: { backgroundColor: color.burdeos, borderWidth: 1, borderColor: color.negro, borderRadius: radius.tarjeta },
  diaCab: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 60 },
  dow: { width: 44, fontFamily: font.condensada, fontSize: 22, color: color.rojo },
});
