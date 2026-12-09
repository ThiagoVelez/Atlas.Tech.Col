import React, { useEffect, useRef, useState } from 'react';
import { Loader2, LogOut, UserRound } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { supabase } from '../utils/supabase';
import { useAuth } from '../utils/useAuth';

type Mode = 'login' | 'register' | 'forgot' | 'recovery';

const MIN_PASSWORD = 8;
const inputClass =
  'w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900';

/** Traduce los errores de Supabase Auth a mensajes claros, sin revelar si un correo existe. */
const friendlyError = (message: string) => {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Confirma tu correo con el enlace que te enviamos y vuelve a intentar.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
  if (m.includes('password') && m.includes('characters')) return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`;
  if (m.includes('same password')) return 'La nueva contraseña debe ser distinta de la anterior.';
  return 'No pudimos completar la solicitud. Intenta de nuevo en un momento.';
};

/** Cuenta de usuario: registro, inicio y cierre de sesión, y recuperar contraseña (Supabase Auth). */
export const CuentaPage: React.FC = () => {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // El enlace del correo de "recuperar contraseña" trae a esta página con una sesión temporal.
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('recovery');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setPassword('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    const redirectTo = `${window.location.origin}/cuenta`;
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
        window.location.assign('/ia');
      } else if (mode === 'register') {
        if (password.length < MIN_PASSWORD) throw new Error(`password characters`);
        const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo } });
        if (err) throw err;
        if (data.session) window.location.assign('/ia');
        else setNotice('Te enviamos un correo para confirmar tu cuenta. Abre el enlace y luego inicia sesión.');
      } else if (mode === 'forgot') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
        if (err) throw err;
        // Mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados.
        setNotice('Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva.');
      } else {
        if (password.length < MIN_PASSWORD) throw new Error(`password characters`);
        const { error: err } = await supabase.auth.updateUser({ password });
        if (err) throw err;
        setPassword('');
        setMode('login');
        setNotice('Listo, cambiamos tu contraseña.');
      }
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : ''));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setNotice('Cerraste sesión.');
  };

  const titles: Record<Mode, string> = {
    login: 'Iniciar sesión',
    register: 'Crear cuenta',
    forgot: 'Recuperar contraseña',
    recovery: 'Crea tu nueva contraseña',
  };
  const needsEmail = mode !== 'recovery';
  const needsPassword = mode !== 'forgot';
  const link = 'font-semibold text-brand-emeraldDark underline underline-offset-2 hover:text-emerald-800';

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
      <Navbar />
      <main className="flex-grow">
        <div className="max-w-md mx-auto px-4 sm:px-6 py-14 space-y-6">
          <div className="space-y-2 text-center">
            <p className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide font-display">
              <UserRound size={14} aria-hidden="true" />
              TU CUENTA
            </p>
            <h1 className="text-3xl font-extrabold font-display text-slate-900 tracking-tight">
              {user && mode !== 'recovery' ? 'Tu sesión' : titles[mode]}
            </h1>
            <p className="text-sm text-slate-600">Con una cuenta, Esmeralda guarda tus conversaciones para que las retomes.</p>
          </div>

          {!supabase ? (
            <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Las cuentas todavía no están activadas en este sitio.
            </p>
          ) : loading ? (
            <p className="flex justify-center py-8" role="status" aria-label="Cargando">
              <Loader2 className="animate-spin text-brand-emerald" aria-hidden="true" />
            </p>
          ) : user && mode !== 'recovery' ? (
            <div className="space-y-4 rounded-2xl border border-brand-border p-6 text-center">
              <p className="text-sm">
                Sesión iniciada como <strong className="break-all text-slate-900">{user.email}</strong>
              </p>
              <a href="/ia" className="block rounded-xl bg-brand-emeraldDark px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700">
                Ir a Esmeralda
              </a>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-2 rounded-xl border border-brand-border px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"
              >
                <LogOut size={16} aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4 rounded-2xl border border-brand-border p-6">
              <h2 className="sr-only">{titles[mode]}</h2>
              {mode === 'forgot' && <p className="text-sm">Escribe tu correo y te enviamos un enlace para crear una contraseña nueva.</p>}
              {needsEmail && (
                <div>
                  <label htmlFor="cuenta-correo" className="mb-1 block text-sm font-semibold text-slate-900">
                    Correo electrónico
                  </label>
                  <input
                    id="cuenta-correo"
                    type="email"
                    required
                    maxLength={120}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}
              {needsPassword && (
                <div>
                  <label htmlFor="cuenta-clave" className="mb-1 block text-sm font-semibold text-slate-900">
                    {mode === 'recovery' ? 'Contraseña nueva' : 'Contraseña'}
                  </label>
                  <input
                    id="cuenta-clave"
                    type="password"
                    required
                    minLength={mode === 'login' ? undefined : MIN_PASSWORD}
                    maxLength={72}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                  {mode !== 'login' && <p className="mt-1 text-xs text-slate-500">Mínimo {MIN_PASSWORD} caracteres.</p>}
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-dark px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                {titles[mode]}
              </button>

              <div className="flex flex-col items-center gap-1.5 text-sm">
                {mode === 'login' && (
                  <>
                    <button type="button" className={link} onClick={() => switchMode('forgot')}>
                      Olvidé mi contraseña
                    </button>
                    <button type="button" className={link} onClick={() => switchMode('register')}>
                      Crear una cuenta
                    </button>
                  </>
                )}
                {mode !== 'login' && (
                  <button type="button" className={link} onClick={() => switchMode('login')}>
                    Ya tengo cuenta: iniciar sesión
                  </button>
                )}
              </div>
              {mode === 'register' && (
                <p className="text-xs text-slate-500">
                  Al crear la cuenta aceptas el tratamiento de tus datos según la{' '}
                  <a href="/privacidad" className="underline">
                    política de privacidad
                  </a>
                  .
                </p>
              )}
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CuentaPage;
