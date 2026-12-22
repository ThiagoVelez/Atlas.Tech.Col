import React, { useEffect, useRef, useState } from 'react';
import { AtSign, Check, Eye, EyeOff, History, Loader2, Lock, LogOut, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import Picture from './Picture';
import TwoStepPanel from './TwoStepPanel';
import CodeBoxes from './CodeBoxes';
import Captcha, { type CaptchaState } from './Captcha';
import { isValidCode, verifiedFactorId, verifyCode } from '../utils/mfa';
import PixelGlassBackground from './PixelGlassBackground';
import { supabase } from '../utils/supabase';
import { useAuth } from '../utils/useAuth';
import { signOutAndClear } from '../utils/auth';
import { MAX_PASSWORD, MIN_PASSWORD, passwordProblem } from '../utils/passwordPolicy';
import { safeReturnPath } from '../utils/returnPath';
import { useCurrentSearch } from '../utils/router';
import { isCaptchaError } from '../utils/altcha';
import { emailReturn } from '../utils/emailReturn';
import { normalizeUsername, usernameAvailable, usernameProblem } from '../utils/profile';

type Mode = 'login' | 'register' | 'forgot' | 'recovery';

const inputClass =
  'h-11 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-emeraldDark focus:outline-none focus:ring-2 focus:ring-emerald-100';

/** Traduce los errores de Supabase Auth a mensajes claros, sin revelar si un correo existe. */
const friendlyError = (message: string) => {
  const m = message.toLowerCase();
  if (isCaptchaError(m)) return 'No pudimos comprobar que eres una persona. Marca de nuevo la casilla de verificación e intenta otra vez.';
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
  login: '¡Hola de nuevo!',
  register: '¡Bienvenido!',
  forgot: 'Te ayudo',
  recovery: 'Clave nueva',
};

/** Cuenta de usuario: registro, inicio y cierre de sesión, y recuperar contraseña (Supabase Auth). */
export const CuentaPage: React.FC = () => {
  const { user, loading, pendingUser, pending } = useAuth();
  // En pantallas anchas el panel de dos pasos va a la izquierda y la mascota pasa a la derecha;
  // en el celular (donde la mascota es una franja arriba) en lugar del formulario.
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const search = useCurrentSearch();
  const params = new URLSearchParams(search);
  // A dónde volver después de entrar (solo rutas internas; cualquier otra cosa se ignora).
  const next = safeReturnPath(params.get('volver'));
  const [mode, setMode] = useState<Mode>(params.get('modo') === 'registro' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  /** Disponibilidad del nombre de usuario en el registro (null: sin revisar o sin la migración de perfiles). */
  const [nameFree, setNameFree] = useState<boolean | null>(null);
  const [nameChecking, setNameChecking] = useState(false);
  const [password, setPassword] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [twoStepError, setTwoStepError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  /** Cuenta recién creada o recién confirmada: aún no tiene app vinculada, así que no se le pide el código. */
  const [firstLogin, setFirstLogin] = useState(false);
  // Referencia y no estado: enviar justo al terminar la verificación debe ver ya la solución.
  const captchaRef = useRef<CaptchaState>({ status: 'pending' });
  const [captchaReset, setCaptchaReset] = useState(0);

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

  // Enlace del correo abierto sin que quedara la sesión (otro navegador, o enlace vencido): se explica cómo seguir.
  useEffect(() => {
    if (loading) return;
    const back = emailReturn(window.location.search);
    if (!back) return;
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (user || pendingUser) return;
    setFirstLogin(true);
    if (back === 'opened') {
      setNotice('Abriste el enlace de tu correo. Si era para confirmar tu cuenta, ya está lista: inicia sesión y te mostramos el QR. Si era para cambiar tu contraseña, ábrelo en el mismo navegador donde lo pediste.');
    } else {
      setError('Ese enlace venció o ya se usó. Si ya confirmaste tu cuenta, inicia sesión. Si querías cambiar tu contraseña, pide otro enlace.');
    }
  }, [loading, user, pendingUser]);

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
        if (loginCode && !isValidCode(loginCode)) {
          setError('El código de tu app tiene 6 dígitos. Escríbelo completo o déjalo vacío.');
          return;
        }
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
        setPassword('');
        // Si ya vinculó su app y escribió el código, el segundo paso se hace aquí mismo.
        const code = loginCode;
        setLoginCode('');
        setTwoStepError(null);
        if (code) {
          const factorId = await verifiedFactorId(supabase);
          if (factorId) {
            try {
              await verifyCode(supabase, factorId, code);
            } catch {
              setTwoStepError('El código no es correcto o ya cambió. Escribe el que muestra ahora tu app.');
            }
          } else {
            setTwoStepError('Todavía no tienes la app vinculada: escanea el QR y escribe el código que te muestre.');
          }
        }
      } else if (mode === 'register') {
        const clean = normalizeUsername(username);
        const nameIssue = usernameProblem(clean);
        if (nameIssue) {
          setError(`Nombre de usuario: ${nameIssue}`);
          return;
        }
        if (nameFree === false) {
          setError('Ese nombre de usuario ya está en uso. Prueba con otro.');
          return;
        }
        const problem = passwordProblem(password, email);
        if (problem) {
          setError(problem);
          return;
        }
        const captcha = captchaRef.current;
        if (captcha.status === 'pending') {
          setError('Marca la casilla de verificación antes de continuar.');
          return;
        }
        // Cada solución sirve una sola vez: pase lo que pase con este envío, el siguiente necesita otra.
        setCaptchaReset((n) => n + 1);
        // El nombre va en los datos del registro: la base de datos crea el perfil con él (migración 20260107).
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo, data: { username: clean, ...(captcha.status === 'solved' ? { altcha: captcha.token } : {}) } },
        });
        // "Ya registrado" no se muestra: daría a un extraño una forma de saber qué correos tienen cuenta.
        if (err && !/already|registered|exists/i.test(err.message)) throw err;
        setPassword('');
        if (data?.session) return;
        setFirstLogin(true);
        setMode('login');
        setNotice('Revisa tu correo (también el spam): si podemos crear la cuenta, te llegará un enlace para confirmarla. Después de abrirlo, inicia sesión aquí y te mostramos el QR.');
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

  // Revisa si el nombre de usuario está libre mientras se escribe (con una pausa, para no consultar por letra).
  useEffect(() => {
    setNameFree(null);
    const clean = normalizeUsername(username);
    if (mode !== 'register' || usernameProblem(clean)) return setNameChecking(false);
    setNameChecking(true);
    let alive = true;
    const id = window.setTimeout(async () => {
      const free = await usernameAvailable(clean);
      if (!alive) return;
      setNameFree(free);
      setNameChecking(false);
    }, 450);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [username, mode]);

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
  const link = 'font-semibold text-brand-emeraldDark hover:underline';
  const primaryButton =
    'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0f6b4c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0c5a40] disabled:opacity-60';
  const signedIn = Boolean(user) && mode !== 'recovery';
  // Entró con la contraseña y falta el código de la app (o vincularla): aún no cuenta como sesión.
  const twoStep = !signedIn && mode !== 'recovery' && pendingUser && pending ? pending : null;
  const cancelTwoStep = async () => {
    await signOutAndClear();
    setPassword('');
    setTwoStepError(null);
    setNotice(null);
    setMode('login');
  };
  const greeting = signedIn ? '¡A chatear!' : twoStep ? 'Un paso más' : GREETING[mode];

  return (
    <div className="relative flex h-dvh overflow-hidden bg-white font-sans text-slate-700">
      {/* Fondo de píxeles con vidrio líquido en toda la pantalla. */}
      <PixelGlassBackground />
      {/* Panel de la marca y la mascota. En celular queda como una franja compacta arriba. */}
      <div className="relative flex h-full w-full flex-col md:flex-row">
        <aside className="flex shrink-0 flex-row items-center justify-between border-b border-white/70 bg-white/55 px-5 py-4 backdrop-blur-md md:bg-transparent md:backdrop-blur-none md:h-full md:w-[42%] md:flex-col md:items-stretch md:justify-start md:overflow-y-auto md:border-b-0 md:px-10 md:py-8 lg:px-12">
          <a href="/" aria-label="Atlas Tech Col: ir al inicio" className="flex w-fit items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-emerald-100">
              <Picture src="/logo-simbolo.png" sizes="40px" priority alt="" className="h-full w-full object-contain" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-sm font-extrabold text-slate-900">AtlasTechCol</span>
              <span className="block whitespace-nowrap text-xs font-medium text-slate-500">Startup tecnológico</span>
            </span>
          </a>

          {/* Celular: la mascota y su saludo, a la derecha del logo. */}
          <div className="flex items-center gap-2 md:hidden" aria-hidden="true">
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm">{greeting}</span>
            <Picture src="/mascota-atlas.webp" sizes="64px" alt="" className="h-16 w-auto mascot-sway" />
          </div>

          <div className="hidden flex-1 flex-col justify-center gap-6 py-4 md:flex">
            {/* Con la verificación en dos pasos la mascota se pasa al lado derecho y aquí queda el QR. */}
            {!(twoStep && wide) && (
            <div className="liquid-glass relative mx-auto w-full max-w-sm overflow-hidden rounded-3xl p-2">
              <div className="relative overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-b from-[#e9f7ef] to-[#f4fbf7]">
              <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-emeraldDark" aria-hidden="true" />
                {greeting}
              </span>
              <Picture
                src="/mascota-atlas.webp"
                sizes="(min-width: 1024px) 384px, 40vw"
                alt="La mascota de Atlas Tech Col con su portátil"
                className={`mx-auto h-auto ${twoStep ? 'max-h-[22vh]' : 'max-h-[38vh]'} w-auto mascot-sway pb-5 pt-12`}
              />
              </div>
            </div>
            )}
            {twoStep && wide ? (
              <div className="mx-auto w-full max-w-sm">
                <TwoStepPanel step={twoStep} onCancel={cancelTwoStep} initialError={twoStepError} />
              </div>
            ) : (
            <div className="liquid-glass mx-auto w-full max-w-sm space-y-4 rounded-3xl p-5">
              <p className="font-display text-xl font-bold text-slate-900">Tu cuenta AtlasTechCol</p>
              <ul className="space-y-3 text-sm text-slate-600">
                {[
                  { icon: Sparkles, text: 'Chatea con Esmeralda, nuestra IA.' },
                  { icon: History, text: 'Tus conversaciones quedan guardadas para retomarlas.' },
                  { icon: ShieldCheck, text: 'Solo tú puedes ver tu historial.' },
                ].map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#d9e8dd] text-brand-emeraldDark">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            )}
          </div>
        </aside>

        {/* Formulario */}
        <div className="relative flex min-h-0 flex-1">
        {/* Centrado con márgenes automáticos (no items-center): si el formulario es más alto que la
            pantalla, empieza arriba y se desplaza completo, sin cortar el título. */}
        <main className="relative flex min-h-0 flex-1 items-start justify-center overflow-y-auto overscroll-contain px-5 py-6 sm:px-8">
          <section className={`liquid-glass my-auto w-full rounded-3xl p-5 sm:p-8 space-y-6`}>
            {twoStep && wide && (
              <div className="relative -mx-2 -mt-2 overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-b from-[#e9f7ef]/80 to-white/30">
                <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-emeraldDark" aria-hidden="true" />
                  {greeting}
                </span>
                <Picture
                  src="/mascota-atlas.webp"
                  sizes="(min-width: 1024px) 384px, 40vw"
                  alt="La mascota de Atlas Tech Col con su portátil"
                  className="mx-auto h-auto max-h-[30vh] w-auto mascot-sway pb-4 pt-12"
                />
              </div>
            )}
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-[#d9e8dd] px-2.5 py-1 text-xs font-semibold text-emerald-900">
                <UserRound size={12} aria-hidden="true" />
                Tu cuenta
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">{signedIn ? 'Tu sesión' : twoStep ? 'Verificación en dos pasos' : titles[mode]}</h1>
              <p className="text-sm text-slate-600">
                {mode === 'register'
                  ? 'Crea tu cuenta gratis para hablar con Esmeralda.'
                  : mode === 'forgot'
                    ? 'Escribe tu correo y te enviamos un enlace para crear una contraseña nueva.'
                    : 'Con una cuenta, Esmeralda guarda tus conversaciones para que las retomes.'}
              </p>
            </div>

            {!supabase ? (
              <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Las cuentas todavía no están activadas en este sitio.
              </p>
            ) : loading ? (
              <p className="flex justify-center py-8" role="status" aria-label="Cargando">
                <Loader2 className="animate-spin text-brand-emerald" aria-hidden="true" />
              </p>
            ) : twoStep ? (
              wide ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-700">
                    Contraseña correcta para <strong className="break-all text-slate-900">{pendingUser?.email}</strong>. Para entrar falta el segundo paso:{' '}
                    {twoStep === 'enroll' ? 'escanea el QR de la izquierda con tu app de autenticación y escribe el código.' : 'escribe a la izquierda el código de tu app de autenticación.'}
                  </p>
                  <p className="text-xs text-slate-500">Así, aunque alguien conozca tu contraseña, no puede entrar sin tu celular.</p>
                </div>
              ) : (
                <TwoStepPanel step={twoStep} onCancel={cancelTwoStep} initialError={twoStepError} compact />
              )
            ) : signedIn && user ? (
              <div className="space-y-4">
                <p className="text-sm">Ya iniciaste sesión. Desde tu perfil cambias tu nombre, tu foto y tu portada, y administras tu cuenta.</p>
                <a href="/perfil" className={primaryButton}>
                  <UserRound size={16} aria-hidden="true" />
                  Ver mi perfil
                </a>
                <a
                  href="/ia"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold hover:bg-slate-50"
                >
                  <Sparkles size={16} aria-hidden="true" />
                  Ir a Esmeralda
                </a>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold hover:bg-slate-50"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Cerrar sesión
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <h2 className="sr-only">{titles[mode]}</h2>
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label htmlFor="cuenta-usuario" className="block text-sm font-semibold text-slate-900">
                      Nombre de usuario
                    </label>
                    <div className="relative">
                      <AtSign size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                      <input
                        id="cuenta-usuario"
                        type="text"
                        required
                        maxLength={21}
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="tu_nombre"
                        value={username}
                        onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())}
                        aria-describedby="cuenta-usuario-ayuda"
                        className={`${inputClass} pl-10 pr-10`}
                      />
                      {nameChecking && <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-slate-400" aria-hidden="true" />}
                      {!nameChecking && nameFree && <Check size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-emeraldDark" aria-hidden="true" />}
                    </div>
                    <p id="cuenta-usuario-ayuda" className="text-xs text-slate-500" aria-live="polite">
                      {username && usernameProblem(normalizeUsername(username))
                        ? usernameProblem(normalizeUsername(username))
                        : nameFree === false
                          ? 'Ese nombre ya está en uso.'
                          : nameFree
                            ? 'Disponible. Así te verán en tu perfil.'
                            : 'Así te verán los demás en lugar de tu correo. Lo puedes cambiar luego.'}
                    </p>
                  </div>
                )}
                {needsEmail && (
                  <div className="space-y-1.5">
                    <label htmlFor="cuenta-correo" className="block text-sm font-semibold text-slate-900">
                      Correo electrónico
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                      <input
                        id="cuenta-correo"
                        type="email"
                        required
                        maxLength={120}
                        autoComplete="email"
                        placeholder="tu@correo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>
                )}
                {needsPassword && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="cuenta-clave" className="block text-sm font-semibold text-slate-900">
                        {mode === 'recovery' ? 'Contraseña nueva' : 'Contraseña'}
                      </label>
                      {mode === 'login' && (
                        <button type="button" className="text-xs font-semibold text-brand-emeraldDark hover:underline" onClick={() => switchMode('forgot')}>
                          Olvidé mi contraseña
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                      <input
                        id="cuenta-clave"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={mode === 'login' ? undefined : MIN_PASSWORD}
                        maxLength={MAX_PASSWORD}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputClass} pl-10 pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800"
                      >
                        {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                      </button>
                    </div>
                    {showStrength && password && (
                      <div className="flex items-center gap-2 pt-1" aria-live="polite">
                        <div className="flex flex-1 gap-1" aria-hidden="true">
                          {[1, 2, 3, 4].map((i) => (
                            <span key={i} className={`h-1 flex-1 rounded-full ${i <= strength ? STRENGTH[strength].bar : 'bg-slate-200'}`} />
                          ))}
                        </div>
                        <span className="w-20 text-right text-xs font-semibold text-slate-600">{STRENGTH[strength].label}</span>
                      </div>
                    )}
                    {mode !== 'login' && <p className="text-xs text-slate-500">Mínimo {MIN_PASSWORD} caracteres. Mejor una frase larga.</p>}
                  </div>
                )}

                {mode === 'register' && (
                  <div className="space-y-2 rounded-xl border border-emerald-100 bg-white/70 p-3">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <ShieldCheck size={15} className="text-brand-emeraldDark" aria-hidden="true" />
                      Verificación en dos pasos obligatoria
                    </p>
                    <ol className="space-y-1.5 text-xs text-slate-600">
                      {[
                        'Crea tu cuenta con tu correo y contraseña.',
                        'Abre el enlace que te enviamos al correo.',
                        'Inicia sesión y escanea el QR con Google o Microsoft Authenticator.',
                        'Escribe el código de 6 dígitos que te muestre la app.',
                      ].map((text, i) => (
                        <li key={text} className="flex items-start gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d9e8dd] text-[11px] font-bold text-emerald-900">{i + 1}</span>
                          <span className="pt-0.5">{text}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="text-[11px] text-slate-500">El QR aparece al iniciar sesión por primera vez, después de confirmar tu correo.</p>
                  </div>
                )}

                {mode === 'login' && !firstLogin && (
                  <div className="space-y-1.5">
                    <label htmlFor="cuenta-codigo" className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <ShieldCheck size={15} className="text-brand-emeraldDark" aria-hidden="true" />
                      Código de verificación en dos pasos
                    </label>
                    <CodeBoxes id="cuenta-codigo" value={loginCode} onChange={setLoginCode} describedBy="cuenta-codigo-ayuda" />
                    <p id="cuenta-codigo-ayuda" className="text-xs text-slate-500">
                      <strong className="text-slate-700">¿Primera vez? Déjalo vacío</strong>: al iniciar sesión te mostramos el QR. Si ya vinculaste tu app, escribe su código de 6 dígitos.
                    </p>
                  </div>
                )}

                {mode === 'register' && <Captcha onChange={(state) => (captchaRef.current = state)} resetKey={captchaReset} />}

                {error && (
                  <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                    {error}
                  </p>
                )}
                {notice && (
                  <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                    {notice}
                  </p>
                )}

                <button type="submit" disabled={busy} className={primaryButton}>
                  {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                  {titles[mode]}
                </button>

                {mode === 'register' && (
                  <p className="text-xs text-slate-500">
                    Al crear la cuenta aceptas el tratamiento de tus datos según la{' '}
                    <a href="/privacidad" className="underline">
                      política de privacidad
                    </a>
                    .
                  </p>
                )}

                <p className="border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
                  {mode === 'login' ? (
                    <>
                      ¿Aún no tienes cuenta?{' '}
                      <button type="button" className={link} onClick={() => switchMode('register')}>
                        Crear una cuenta
                      </button>
                    </>
                  ) : mode === 'register' ? (
                    <>
                      ¿Ya tienes cuenta?{' '}
                      <button type="button" className={link} onClick={() => switchMode('login')}>
                        Iniciar sesión
                      </button>
                    </>
                  ) : (
                    <button type="button" className={link} onClick={() => switchMode('login')}>
                      Volver a iniciar sesión
                    </button>
                  )}
                </p>
              </form>
            )}
          </section>
        </main>
        </div>
      </div>
    </div>
  );
};

export default CuentaPage;
