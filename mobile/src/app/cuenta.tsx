import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';
import { Barra, Boton, BotonIcono, ICONOS, Pantalla, Tarjeta, Titular } from '../components/ui';
import { useCuenta } from '../lib/auth';
import { useStore } from '../lib/store';
import { color, font } from '../theme';

export default function CuentaPantalla() {
  const cuenta = useCuenta();
  const { perfil, conectarGoogle, salir } = useStore();
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const conGoogle = cuenta.conectado && !cuenta.anonimo;

  const google = async () => {
    setMensaje('');
    setCargando(true);
    const r = await conectarGoogle();
    setCargando(false);
    setMensaje(r.ok ? (r.recuperado ? 'Listo: recuperé tu plan e historial de esa cuenta.' : 'Listo: tu cuenta quedó vinculada a Google.') : r.mensaje ?? 'No se pudo conectar.');
  };

  const cerrar = async () => {
    await salir();
    router.replace('/');
  };

  return (
    <Pantalla>
      <Barra izquierda={<BotonIcono d={ICONOS.atras} etiqueta="Volver" onPress={() => router.back()} />} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Titular ancho="Tu cuenta" condensado={perfil?.nombre ? `(${perfil.nombre})` : undefined} tamano={38} />

        <Tarjeta style={{ gap: 6 }}>
          <Text style={s.h2}>{cuenta.anonimo || !cuenta.conectado ? 'Sin cuenta de Google' : 'Conectado con Google'}</Text>
          <Text style={s.suave}>
            {cuenta.anonimo || !cuenta.conectado
              ? 'Tus datos se guardan en este celular y en el servidor, pero si cambias de teléfono no podrás recuperarlos. Vincula tu cuenta de Google para no perderlos.'
              : `${cuenta.nombre ? `${cuenta.nombre}, ` : ''}${cuenta.email ?? ''}. Tu plan e historial se recuperan al entrar con esta cuenta en otro celular.`}
          </Text>
        </Tarjeta>

        {cuenta.anonimo || !cuenta.conectado ? (
          <Boton titulo={cargando ? 'Conectando…' : 'Vincular con Google'} deshabilitado={cargando} onPress={google} />
        ) : null}
        {cargando ? <ActivityIndicator color={color.rosa} /> : null}
        {mensaje ? <Text style={s.mensaje} accessibilityLiveRegion="polite">{mensaje}</Text> : null}

        <Boton titulo="Editar mi perfil" variante="contorno" onPress={() => router.push('/perfil')} />

        {confirmarSalida ? (
          <Tarjeta style={{ gap: 10 }}>
            <Text style={s.texto}>
              {conGoogle
                ? 'Se borrarán los datos de este celular. Podrás recuperarlos entrando otra vez con Google.'
                : 'Tu cuenta no está vinculada a Google: si sales, no podrás recuperar este plan ni tu historial. Para conservarlos, primero toca "Vincular con Google".'}
            </Text>
            <Boton titulo={conGoogle ? 'Cerrar sesión' : 'Salir y borrar mis datos'} onPress={cerrar} />
            <Boton titulo="Cancelar" variante="contorno" onPress={() => setConfirmarSalida(false)} />
          </Tarjeta>
        ) : (
          <Boton titulo={conGoogle ? 'Cerrar sesión' : 'Salir y empezar de nuevo'} variante="contorno" onPress={() => setConfirmarSalida(true)} />
        )}
      </ScrollView>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  h2: { fontFamily: font.textoBold, fontSize: 16, color: color.blanco },
  suave: { fontFamily: font.texto, fontSize: 14, lineHeight: 20, color: color.rosa },
  texto: { fontFamily: font.texto, fontSize: 15, lineHeight: 21, color: color.blanco },
  mensaje: { fontFamily: font.textoBold, fontSize: 14, lineHeight: 20, color: color.blanco },
});
