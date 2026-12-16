import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

// Clave publicable: es pública por diseño; los datos están protegidos por Row Level Security.
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://uajmnipnnfdwbtlpxzjh.supabase.co';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_CUsCI_RT2lgy2IFwu_sYqw_G86B76Vl';

export const supabase = createClient(URL, KEY, {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce', // necesario para Google en el celular (código intercambiable, sin tokens en la URL)
  },
});

let usuario: Promise<string | null> | null = null;
let ultimoFallo = 0;

// Si la sesión cambia (Google, cerrar sesión), se olvida el usuario en caché.
supabase.auth.onAuthStateChange((_evento, sesion) => {
  usuario = sesion ? Promise.resolve(sesion.user.id) : null;
});

// Cuenta anónima por dispositivo; luego se puede vincular a Google sin perder datos.
export function asegurarUsuario(): Promise<string | null> {
  if (!usuario) {
    if (Date.now() - ultimoFallo < 60_000) return Promise.resolve(null);
    usuario = (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) return data.session.user.id;
      const { data: d, error } = await supabase.auth.signInAnonymously();
      if (error) {
        usuario = null;
        ultimoFallo = Date.now(); // reintentar en un minuto (p. ej. sin señal)
        return null;
      }
      return d.user?.id ?? null;
    })();
  }
  return usuario;
}
