/**
 * Verificación en dos pasos, en /cuenta (a la izquierda, con la mascota a la derecha). Sirve al registrarse y al iniciar sesión:
 * - Sin app vinculada: QR para Google Authenticator o Microsoft Authenticator. Cada minuto se cambia por
 *   uno nuevo (con otra clave al azar), salvo mientras se escribe el código.
 * - Con la app ya vinculada: solo el campo del código (el QR no se vuelve a mostrar: quien sepa la
 *   contraseña no podría vincular su propio celular).
 * El código se comprueba en el servidor de Supabase.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { cleanCode, isValidCode, newEnrollment, secondsLeft, verifiedFactorId, verifyCode, type Enrollment } from '../utils/mfa';

const friendly = (message: string) => {
  const m = message.toLowerCase();
  if (m.includes('rate') || m.includes('too many')) return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
  if (m.includes('invalid') || m.includes('expired') || m.includes('code')) return 'El código no es correcto o ya cambió. Escribe el que muestra ahora tu app.';
  return 'No pudimos comprobar el código. Intenta de nuevo.';
};

type Props = {
  step: 'enroll' | 'verify';
  onCancel: () => void;
  /** Más compacto (celular). */
  compact?: boolean;
};

export const TwoStepPanel: React.FC<Props> = ({ step, onCancel, compact = false }) => {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingQr, setLoadingQr] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [showSecret, setShowSecret] = useState(false);
  const lock = useRef(false);

  const inFlight = useRef(false);
  const refreshQr = useCallback(async () => {
    // Un solo QR pedido a la vez: dos pedidos juntos dejarían una vinculación de más sin terminar.
    if (!supabase || inFlight.current) return;
    inFlight.current = true;
    setLoadingQr(true);
    try {
      const e = await newEnrollment(supabase);
      setEnrollment(e);
      setFactorId(e.factorId);
      setNow(Date.now());
    } catch (err) {
      setError(err instanceof Error && /rate|too many/i.test(err.message) ? 'Demasiados intentos. Espera unos minutos.' : 'No pudimos generar el QR. Intenta de nuevo.');
    } finally {
      inFlight.current = false;
      setLoadingQr(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    if (step === 'enroll') void refreshQr();
    else void verifiedFactorId(supabase).then(setFactorId);
  }, [step, refreshQr]);

  // Reloj del QR: cada minuto uno nuevo, salvo mientras se está escribiendo el código.
  useEffect(() => {
    if (step !== 'enroll') return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [step]);
  const left = enrollment ? secondsLeft(enrollment.createdAt, now) : 0;
  const paused = code.length > 0;
  useEffect(() => {
    if (step === 'enroll' && enrollment && left === 0 && !paused && !loadingQr && !busy) void refreshQr();
  }, [step, enrollment, left, paused, loadingQr, busy, refreshQr]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || lock.current || !factorId) return;
    if (!isValidCode(code)) return setError('Escribe los 6 dígitos que muestra tu app.');
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await verifyCode(supabase, factorId, code);
      // La sesión pasa a tener los dos pasos y la página se actualiza sola (useAuth).
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : ''));
      setCode('');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="dos-pasos-titulo" className={`w-full rounded-2xl border border-emerald-100 bg-white ${compact ? 'p-4' : 'p-5'} space-y-4 shadow-sm`}>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d9e8dd] text-brand-emeraldDark">
          <ShieldCheck size={17} aria-hidden="true" />
        </span>
        <div>
          <h2 id="dos-pasos-titulo" className="font-display text-base font-bold text-slate-900">
            Verificación en dos pasos
          </h2>
          <p className="text-xs text-slate-600">
            {step === 'enroll'
              ? 'Escanea el QR con Google Authenticator o Microsoft Authenticator y escribe el código de 6 dígitos que te muestra.'
              : 'Abre tu app de autenticación y escribe el código de 6 dígitos de AtlasTechCol.'}
          </p>
        </div>
      </div>

      {step === 'enroll' && (
        <div className="space-y-2">
          <div className="relative mx-auto flex h-44 w-44 items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
            {enrollment && !loadingQr ? (
              <img src={enrollment.qr} alt="Código QR para vincular tu app de autenticación" className="h-full w-full" />
            ) : (
              <Loader2 className="animate-spin text-brand-emerald" aria-label="Generando el QR" />
            )}
          </div>
          {enrollment && (
            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500" aria-live="polite">
              <RefreshCw size={12} aria-hidden="true" />
              {paused ? 'QR en pausa mientras escribes el código' : `Este QR cambia en ${left} s`}
            </p>
          )}
          {enrollment && (
            <div className="text-center">
              <button type="button" onClick={() => setShowSecret((v) => !v)} className="text-xs font-semibold text-brand-emeraldDark hover:underline">
                {showSecret ? 'Ocultar la clave' : '¿No puedes escanear? Escribe la clave'}
              </button>
              {showSecret && <p className="mt-1 break-all rounded-lg bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-800">{enrollment.secret}</p>}
            </div>
          )}
        </div>
      )}

      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="dos-pasos-codigo" className="block text-sm font-semibold text-slate-900">
          Código de tu app
        </label>
        {/* Seis cuadros a la vista; por debajo un solo campo real, así funcionan pegar el código y el autocompletado del celular. */}
        <div className="relative">
          <div className="grid grid-cols-6 gap-2" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => {
              const active = focused && (i === code.length || (code.length === 6 && i === 5));
              return (
                <span
                  key={i}
                  className={`flex h-12 items-center justify-center rounded-lg border bg-white font-mono text-xl font-semibold text-slate-900 transition-colors ${
                    active ? 'border-brand-emeraldDark ring-2 ring-emerald-100' : code[i] ? 'border-slate-300' : 'border-slate-200'
                  }`}
                >
                  {code[i] ?? (active ? <span className="h-5 w-px animate-pulse bg-slate-900" /> : '')}
                </span>
              );
            })}
          </div>
          <input
            id="dos-pasos-codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={7}
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSelect={(e) => {
              // El cursor siempre al final: se escribe y se borra en orden, cuadro por cuadro.
              const el = e.currentTarget;
              if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
            }}
            className="absolute inset-0 h-full w-full cursor-text rounded-lg bg-transparent text-base text-transparent caret-transparent opacity-0 focus:outline-none"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !factorId || code.length !== 6}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0f6b4c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0c5a40] disabled:opacity-60"
        >
          {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          Verificar
        </button>
        <button type="button" onClick={onCancel} className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800">
          Cancelar y salir
        </button>
      </form>
    </section>
  );
};

export default TwoStepPanel;
