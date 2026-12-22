import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import type { Challenge } from 'altcha/types';
import type {} from 'altcha/types/react';
import { compactSolution, fetchChallenge } from '../utils/altcha';

/** 'off': la base de datos no tiene captcha y se puede seguir sin él. 'pending': falta resolverlo. */
export type CaptchaState = { status: 'off' | 'pending' } | { status: 'solved'; token: string };

/** Carga el widget solo cuando se abre el registro. Los cálculos van en un worker del propio sitio (CSP). */
const loadWidget = async () => {
  const [{ default: Pbkdf2Worker }] = await Promise.all([
    import('altcha/workers/pbkdf2?worker'),
    import('altcha/external'),
    import('altcha/altcha.css'),
  ]);
  await import('altcha/i18n/es-419');
  globalThis.$altcha.algorithms.set('PBKDF2/SHA-256', () => new Pbkdf2Worker());
};

/** Los retos vencen a los 10 minutos: se cambian un poco antes. */
const RENEW_MS = 9 * 60_000;

const CONFIG = {
  hideLogo: true,
  // No se recogen movimientos del mouse ni del teclado: solo cuenta el cálculo.
  humanInteractionSignature: false,
};

type Props = {
  onChange: (state: CaptchaState) => void;
  /** Al cambiar este número se pide un reto nuevo: cada envío del formulario gasta el anterior. */
  resetKey: number;
};

/** Casilla "No soy un robot" de ALTCHA. */
const Captcha: React.FC<Props> = ({ onChange, resetKey }) => {
  const notify = useRef(onChange);
  notify.current = onChange;
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [view, setView] = useState<'loading' | 'ready' | 'off' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const renew = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;
    setView('loading');
    notify.current({ status: 'pending' });
    (async () => {
      const next = await fetchChallenge();
      if (next) await loadWidget();
      if (!alive) return;
      setChallenge(next);
      setView(next ? 'ready' : 'off');
      if (next) timer = window.setTimeout(renew, RENEW_MS);
      else notify.current({ status: 'off' });
    })().catch(() => alive && setView('failed'));
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [attempt, resetKey, renew]);

  const expiresAt = challenge?.parameters.expiresAt;

  const attach = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      const onState = (e: Event) => {
        const { state, payload } = (e as CustomEvent<{ state: string; payload: string | null }>).detail;
        const token = state === 'verified' && payload ? compactSolution(payload, expiresAt) : null;
        notify.current(token ? { status: 'solved', token } : { status: 'pending' });
      };
      el.addEventListener('statechange', onState);
      return () => el.removeEventListener('statechange', onState);
    },
    [expiresAt],
  );

  if (view === 'off') return null;
  if (view === 'failed') {
    return (
      <p role="alert" className="text-xs text-rose-800">
        No pudimos cargar la verificación de seguridad.{' '}
        <button type="button" className="font-semibold underline" onClick={renew}>
          Reintentar
        </button>
      </p>
    );
  }
  if (view === 'loading' || !challenge) {
    return (
      <p role="status" aria-label="Cargando la verificación de seguridad" className="flex min-h-[64px] items-center">
        <Loader2 size={16} className="animate-spin text-slate-400" aria-hidden="true" />
      </p>
    );
  }
  return (
    <div key={challenge.parameters.nonce} className="atlas-captcha">
      <ShieldCheck size={18} className="atlas-captcha-shield" aria-hidden="true" />
      <altcha-widget
        ref={attach}
        language="es-419"
        configuration={JSON.stringify({ ...CONFIG, challenge: { ...challenge, parameters: { ...challenge.parameters, expiresAt: undefined } } })}
      />
    </div>
  );
};

export default Captcha;
