import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, History, Loader2, LogOut, Lock, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import Picture from './Picture';
import { supabase } from '../utils/supabase';
import { useAuth } from '../utils/useAuth';
import { signOutAndClear } from '../utils/auth';
import { MAX_PASSWORD, MIN_PASSWORD, passwordProblem } from '../utils/passwordPolicy';
import { safeReturnPath } from '../utils/returnPath';
import { useCurrentSearch } from '../utils/router';

type Mode = 'login' | 'register' | 'forgot' | 'recovery';

const inputClass =
  'w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900';

/** Traduce los errores de Supabase Auth a mensajes claros, sin revelar si un correo existe. */
const friendlyError = (message: string) => {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Confirma tu correo con el enlace que te enviamos y vuelve a intentar.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
  if (m.includes('weak') || m.includes('pwned') || (m.includes('password') && m.includes('characters'))) {
    return 'Esa contraseña no es lo bastante segura. Usa al menos 12 caracteres y no una contraseña común o filtrada.';
  }
  if (m.includes('same password')) return 'La nueva contraseña debe ser distinta de la anterior.';
  return 'No pudimos completar la solicitud. Intenta de nuevo en un momento.';
};

/** Fuerza orientativa de 0 a 4 para la barra del registro. La regla que decide es passwordProblem. */
const passwordStrength = (password: string, email: string) => {
  if (!password) return 0;
  if (passwordProblem(password, email)) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  return 2 + Number(password.length >= 16) + Number(kinds >= 3);
};
const STRENGTH = [
  { label: '', bar: 'bg-slate-200' },
  { label: 'Débil', bar: 'bg-rose-500' },
  { label: 'Aceptable', bar: 'bg-amber-500' },
  { label: 'Buena', bar: 'bg-emerald-500' },
  { label: 'Excelente', bar: 'bg-emerald-600' },
];

/** Lo que dice la mascota en cada pantalla. */
const GREETING: Record<Mode, string> = {
  login: '¡HOLA DE NUEVO!',
  register: '¡BIENVENIDO!',
  forgot: 'TE AYUDO',
  recovery: 'CLAVE NUEVA',
};

/** Cuenta de usuario: registro, inicio y cierre de sesión, y recuperar contraseña (Supabase Auth). */
export const CuentaPage: React.FC = () => {
  const { user, loading } = useAuth();
  const search = useCurrentSearch();
  const params = new URLSearchParams(search);
  // A dónde volver después de entrar (solo rutas internas; cualquier otra cosa se ignora).
  const next = safeReturnPath(params.get('volver'));
  const [mode, setMode] = useState<Mode>(params.get('modo') === 'registro' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // El enlace del correo de "recuperar contraseña" trae a esta página con una sesión temporal.
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('recovery');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Los enlaces "Registrarse" / "Iniciar sesión" del menú cambian el modo aunque ya se esté en /cuenta.
  useEffect(() => {
    setMode((current) => (current === 'recovery' ? current : new URLSearchParams(search).get('modo') === 'registro' ? 'register' : 'login'));
  }, [search]);

  // Con sesión y una ruta de retorno válida (por ejemplo /ia), se vuelve a ella sin pasos extra.
  useEffect(() => {
    if (user && !loading && mode !== 'recovery' && next) window.location.replace(next);
  }, [user, loading, mode, next]);

  const switchMode = (target: Mode) => {
    setMode(target);
    setError(null);
    setNotice(null);
    setPassword('');
    setShowPassword(false);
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
        setPassword('');
      } else if (mode === 'register') {
        const problem = passwordProblem(password, email);
        if (problem) {
          setError(problem);
          return;
        }
        const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo } });
        // "Ya registrado" no se muestra: daría a un extraño una forma de saber qué correos tienen cuenta.
        if (err && !/already|registered|exists/i.test(err.message)) throw err;
        setPassword('');
        if (data?.session) return;
        setNotice('Revisa tu correo: si podemos crear la cuenta, te llegará un enlace para confirmarla. Luego inicia sesión.');
      } else if (mode === 'forgot') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
        if (err) throw err;
        // Mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados.
        setNotice('Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva.');
      } else {
        const problem = passwordProblem(password, user?.email ?? '');
        if (problem) {
          setError(problem);
          return;
        }
        const { error: err } = await supabase.auth.updateUser({ password });
        if (err) throw err;
        // Cambiar la contraseña cierra las demás sesiones abiertas (por si alguien más había entrado).
        await supabase.auth.signOut({ scope: 'others' }).catch(() => {});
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
    await signOutAndClear();
    setEmail('');
    setPassword('');
    setError(null);
    setMode('login');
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
  const showStrength = mode === 'register' || mode === 'recovery';
  const strength = showStrength ? passwordStrength(password, mode === 'recovery' ? (user?.email ?? '') : email) : 0;
  const link = 'font-semibold text-brand-emeraldDark underline underline-offset-2 hover:text-emerald-800';
  const signedIn = Boolean(user) && mode !== 'recovery';

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
      <Navbar />
      <main className="flex-grow bg-gradient-to-b from-emerald-50/60 via-white to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid overflow-hidden rounded-3xl border border-brand-border bg-white shadow-xl shadow-emerald-900/5 md:grid-cols-[1fr_1.1fr]">
            {/* Panel de la mascota: arriba en celular, a la izquierda en PC. */}
            <aside className="relative flex flex-col items-center justify-center gap-5 overflow-hidden border-b border-brand-border bg-gradient-to-br from-emerald-50 via-white to-emerald-100/70 px-6 py-8 text-center text-slate-900 md:border-b-0 md:border-r md:py-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_1px_1px,rgba(16,185,129,0.35)_1px,transparent_0)] [background-size:22px_22px]"
              />
              <div className="relative w-32 sm:w-40 md:w-56">
                <Picture src="/mascota-atlas.webp" sizes="(min-width: 768px) 224px, 160px" alt="" className="w-full h-auto mix-blend-multiply mascot-bob" />
                <span aria-hidden="true" className="pixel-chip absolute -top-2 -right-6 z-10 bg-white px-2 py-1 font-pixel text-xs text-brand-emeraldDark">
                  {signedIn ? '¡A CHATEAR!' : GREETING[mode]}
                </span>
              </div>
              <div className="relative space-y-2">
                <p className="font-display text-xl font-extrabold tracking-tight md:text-2xl">Tu cuenta Atlas Tech Col</p>
                <ul className="mx-auto hidden max-w-xs space-y-2 text-left text-sm text-slate-600 md:block">
                  <li className="flex items-start gap-2">
                    <Sparkles size={16} className="mt-0.5 shrink-0 text-brand-emeraldDark" aria-hidden="true" />
                    Chatea con Esmeralda, nuestra IA.
                  </li>
                  <li className="flex items-start gap-2">
                    <History size={16} className="mt-0.5 shrink-0 text-brand-emeraldDark" aria-hidden="true" />
                    Tus conversaciones quedan guardadas para retomarlas.
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand-emeraldDark" aria-hidden="true" />
                    Solo tú puedes ver tu historial.
                  </li>
                </ul>
              </div>
            </aside>

            {/* Formulario */}
            <section className="space-y-6 px-5 py-8 sm:px-8 md:px-10 md:py-12">
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide font-display">
                  <UserRound size={14} aria-hidden="true" />
                  TU CUENTA
                </p>
                <h1 className="text-3xl font-extrabold font-display text-slate-900 tracking-tight">{signedIn ? 'Tu sesión' : titles[mode]}</h1>
                <p className="text-sm text-slate-600">
                  {mode === 'register'
                    ? 'Crea tu cuenta gratis para hablar con Esmeralda.'
                    : 'Con una cuenta, Esmeralda guarda tus conversaciones para que las retomes.'}
                </p>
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
            <div className="space-y-4 rounded-2xl border border-brand-border bg-slate-50/60 p-6 text-center">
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
            <form onSubmit={submit} className="space-y-4">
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
                  <div className="relative">
                    <input
                      id="cuenta-clave"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'login' ? undefined : MIN_PASSWORD}
                      maxLength={MAX_PASSWORD}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 hover:text-slate-800"
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  {showStrength && password && (
                    <div className="mt-2 flex items-center gap-2" aria-live="polite">
                      <div className="flex flex-1 gap-1" aria-hidden="true">
                        {[1, 2, 3, 4].map((i) => (
                          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength ? STRENGTH[strength].bar : 'bg-slate-200'}`} />
                        ))}
                      </div>
                      <span className="w-20 text-right text-xs font-semibold text-slate-600">{STRENGTH[strength].label}</span>
                    </div>
                  )}
                  {mode !== 'login' && (
                    <p className="mt-1 text-xs text-slate-500">
                      Mínimo {MIN_PASSWORD} caracteres. Mejor una frase larga; evita contraseñas comunes o que incluyan tu correo.
                    </p>
                  )}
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
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-emeraldDark px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition-colors hover:bg-emerald-700 disabled:opacity-60"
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
              <p className="flex items-start gap-2 border-t border-brand-border pt-4 text-xs text-slate-500">
                <Lock size={14} className="mt-0.5 shrink-0 text-brand-emeraldDark" aria-hidden="true" />
                <span>
                  Conexión cifrada (HTTPS). El inicio de sesión usa PKCE con SHA-256 y tu contraseña se guarda solo como hash bcrypt:
                  nadie, ni nosotros, puede leerla.
                </span>
              </p>
            </form>
          )}
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CuentaPage;
