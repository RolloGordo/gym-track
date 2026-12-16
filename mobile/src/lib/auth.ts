// Inicio de sesión con Google mediante Supabase Auth (OAuth + PKCE).
// 1) Si el usuario es anónimo, se VINCULA su cuenta a Google: mismo id, no se pierde nada.
// 2) Si esa cuenta de Google ya existe (otro celular), se inicia sesión con ella y la app descarga sus datos.
import type { Session } from '@supabase/supabase-js';
import { getExpoGoProjectConfig, isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { asegurarUsuario, supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

// Dirección de regreso según dónde corre la app:
// Expo Go → exp(s)://<servidor>/--/auth · APK instalado → gymtrack://auth · web → http://<host>/auth
// Expo Go no puede abrir gymtrack://, así que ahí se usa la dirección de su servidor de desarrollo.
// (En Expo Go del SDK 58, Constants.executionEnvironment dice "bare", por eso se usa isRunningInExpoGo.)
function calcularRedirect(): string {
  if (Platform.OS !== 'web' && isRunningInExpoGo()) {
    const host = Constants.expoConfig?.hostUri ?? getExpoGoProjectConfig()?.debuggerHost ?? '';
    const seguro = /^exps:/.test(Constants.linkingUri ?? '') || /\.exp\.direct/.test(host);
    if (host) return `${seguro ? 'exps' : 'exp'}://${host.replace(/\/$/, '')}/--/auth`;
  }
  return Linking.createURL('auth');
}
export const redirectTo = calcularRedirect();

// Mientras dura el flujo, la ruta /auth no debe navegar ni canjear el código por su cuenta.
export let flujoEnCurso = false;
let alTerminar: (() => void)[] = [];
export function esperarFinDelFlujo(): Promise<void> {
  return flujoEnCurso ? new Promise((r) => alTerminar.push(r)) : Promise.resolve();
}
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type ResultadoGoogle =
  | { ok: true; usuarioCambio: boolean; userId: string }
  | { ok: false; mensaje: string };

function parametros(url: string): URLSearchParams {
  const [, resto = ''] = url.split('?');
  const [query, hash = ''] = resto.split('#');
  const p = new URLSearchParams(query);
  new URLSearchParams(hash || url.split('#')[1] || '').forEach((v, k) => p.set(k, v));
  return p;
}

// Completa el inicio de sesión con la URL de regreso (código PKCE o error).
export async function completarDesdeUrl(url: string): Promise<{ ok: boolean; error?: string }> {
  const p = parametros(url);
  const error = p.get('error_description') ?? p.get('error');
  if (error) return { ok: false, error: decodeURIComponent(error.replace(/\+/g, ' ')) };
  const code = p.get('code');
  if (code) {
    const { error: e } = await supabase.auth.exchangeCodeForSession(code);
    return e ? { ok: false, error: e.message } : { ok: true };
  }
  const access_token = p.get('access_token');
  const refresh_token = p.get('refresh_token');
  if (access_token && refresh_token) {
    const { error: e } = await supabase.auth.setSession({ access_token, refresh_token });
    return e ? { ok: false, error: e.message } : { ok: true };
  }
  return { ok: false, error: 'No llegó respuesta de Google.' };
}

async function abrir(url: string): Promise<{ ok: boolean; error?: string; cancelado?: boolean }> {
  // En Android, el navegador anterior puede tardar en cerrarse: se reintenta unas veces.
  for (let intento = 0; ; intento++) {
    try {
      const r = await WebBrowser.openAuthSessionAsync(url, redirectTo);
      if (r.type !== 'success') return { ok: false, cancelado: true };
      return completarDesdeUrl(r.url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!/already open/i.test(msg) || intento >= 4) return { ok: false, error: msg };
      await WebBrowser.dismissBrowser().catch(() => undefined); // puede que ya no hubiera navegador
      await pausa(700);
    }
  }
}

function traducir(msg?: string): string {
  if (!msg) return 'No se pudo iniciar sesión con Google. Intenta de nuevo.';
  if (/provider is not enabled|Unsupported provider/i.test(msg)) return 'El inicio con Google todavía no está activado en el servidor.';
  if (/manual linking/i.test(msg)) return 'Falta activar la vinculación de cuentas en el servidor.';
  if (/network|fetch/i.test(msg)) return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
  return msg;
}

export async function entrarConGoogle(): Promise<ResultadoGoogle> {
  flujoEnCurso = true;
  try {
    return await entrarConGoogleInterno();
  } catch (e) {
    return { ok: false, mensaje: traducir(e instanceof Error ? e.message : String(e)) };
  } finally {
    flujoEnCurso = false;
    const esperando = alTerminar;
    alTerminar = [];
    esperando.forEach((r) => r());
  }
}

async function entrarConGoogleInterno(): Promise<ResultadoGoogle> {
  if (__DEV__) console.log(`[auth] expoGo=${isRunningInExpoGo()} regreso=${redirectTo}`);
  const antes = await asegurarUsuario();
  const { data: s } = await supabase.auth.getSession();

  if (s.session?.user.is_anonymous) {
    const { data, error } = await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
    if (error) return { ok: false, mensaje: traducir(error.message) };
    const r = await abrir(data.url);
    if (r.ok) {
      const { data: u } = await supabase.auth.getUser();
      return { ok: true, usuarioCambio: u.user?.id !== antes, userId: u.user?.id ?? '' };
    }
    if (r.cancelado) return { ok: false, mensaje: 'Inicio de sesión cancelado.' };
    // La cuenta de Google ya pertenece a otro usuario: se entra con esa cuenta.
    if (!/already|exists|linked/i.test(r.error ?? '')) return { ok: false, mensaje: traducir(r.error) };
    await pausa(600); // dar tiempo a que Android cierre el navegador anterior
  }

  const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data.url) return { ok: false, mensaje: traducir(error?.message) };
  const r = await abrir(data.url);
  if (!r.ok) return { ok: false, mensaje: r.cancelado ? 'Inicio de sesión cancelado.' : traducir(r.error) };
  const { data: u } = await supabase.auth.getUser();
  return { ok: true, usuarioCambio: u.user?.id !== antes, userId: u.user?.id ?? '' };
}

export async function cerrarSesion() {
  await supabase.auth.signOut();
}

export type Cuenta = { conectado: boolean; anonimo: boolean; email?: string; nombre?: string };

export function useCuenta(): Cuenta {
  const [sesion, setSesion] = useState<Session | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);
  const u = sesion?.user;
  return {
    conectado: !!u,
    anonimo: !!u?.is_anonymous,
    email: u?.email ?? undefined,
    nombre: (u?.user_metadata?.full_name as string | undefined) ?? (u?.user_metadata?.name as string | undefined),
  };
}
