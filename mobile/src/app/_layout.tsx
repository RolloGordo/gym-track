import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Archivo_400Regular, Archivo_500Medium, Archivo_700Bold } from '@expo-google-fonts/archivo';
import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../lib/store';
import { color } from '../theme';

void SplashScreen.preventAutoHideAsync();

function Navegacion() {
  const { listo } = useStore();
  const [fuentes] = useFonts({ Anton_400Regular, ArchivoBlack_400Regular, Archivo_400Regular, Archivo_500Medium, Archivo_700Bold });
  const preparado = listo && fuentes;
  useEffect(() => { if (preparado) void SplashScreen.hideAsync(); }, [preparado]);
  if (!preparado) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.vino }, animation: 'slide_from_right' }}>
      <Stack.Screen name="coach" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}

export default function Raiz() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Navegacion />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
