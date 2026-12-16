// Ruta de regreso del inicio de sesión con Google (gymtrack://auth o /auth en web).
// Normalmente la ventana de Google se cierra sola y esta pantalla solo se ve un instante.
import { router, useGlobalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { completarDesdeUrl, esperarFinDelFlujo, flujoEnCurso } from '../lib/auth';
import { color, font } from '../theme';

// En web, esta página se abre en la ventana emergente de Google: avisa a la app y se cierra sola.
const enVentanaEmergente = WebBrowser.maybeCompleteAuthSession().type === 'success';

export default function Auth() {
  const params = useGlobalSearchParams<{ code?: string; error_description?: string }>();
  useEffect(() => {
    // Si el sistema abrió la app directamente con el código (sin pasar por la sesión del navegador).
    const q = new URLSearchParams();
    if (params.code) q.set('code', String(params.code));
    if (params.error_description) q.set('error_description', String(params.error_description));
    if (enVentanaEmergente) return;
    let activo = true;
    const salir = () => {
      if (!activo) return;
      if (router.canGoBack()) router.back();
      else router.replace('/');
    };
    if (flujoEnCurso) {
      // La pantalla que inició el flujo procesa el resultado; esta solo se cierra al terminar.
      void esperarFinDelFlujo().then(() => setTimeout(salir, 300));
      return () => { activo = false; };
    }
    const t = setTimeout(async () => {
      if (params.code) await completarDesdeUrl(`gymtrack://auth?${q.toString()}`);
      salir();
    }, 400);
    return () => { activo = false; clearTimeout(t); };
  }, [params.code, params.error_description]);
  return (
    <View style={{ flex: 1, backgroundColor: color.vino, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <ActivityIndicator color={color.rosa} />
      <Text style={{ fontFamily: font.texto, color: color.rosa, fontSize: 15 }}>Conectando con Google…</Text>
    </View>
  );
}
