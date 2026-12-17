/**
 * Esmeralda (IA) en el Filtro ATS. Es opcional: el puntaje ya salió de las reglas en el dispositivo;
 * aquí, solo si la persona lo autoriza, se envía el texto de su CV SIN datos personales para pedir
 * un perfil profesional, logros reescritos y consejos a la medida. La IA no cambia el puntaje.
 */
import UsageMeter from '../UsageMeter';
import IALoginGate from '../IALoginGate';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, CircleAlert, Lock, Sparkles, Square } from 'lucide-react';
import { streamAI } from '../../utils/ia/chatClient';
import { renderText } from '../../utils/ia/renderText';
import { redactCV } from '../../utils/ats/redact';
import { MAX_CV_CHARS } from '../../netlify/lib/ia/ats';
import { COUNTRIES, EDUCATION_LEVELS, EXPERIENCE_LEVELS, JOB_AREAS, SCHEDULES } from '../../utils/ats/catalog';
import type { ATSOptions, ATSResult } from '../../utils/ats/analyze';
import type { ExtractedCV } from '../../utils/ats/extract';

type Phase = 'idle' | 'thinking' | 'writing' | 'done';

const labelOf = (list: readonly { value: string; label: string }[], value: string) => list.find((i) => i.value === value)?.label ?? '';

const Icon: React.FC<{ glowing?: boolean }> = ({ glowing }) => (
  <span className="relative inline-flex shrink-0 w-10 h-10">
    {glowing && <span aria-hidden="true" className="absolute -inset-1 rounded-full bg-brand-emerald/25 blur-md animate-pulse motion-reduce:animate-none" />}
    <picture className="relative">
      <source type="image/avif" srcSet="/esmeralda-96.avif" />
      <img src="/esmeralda-96.webp" width={40} height={40} alt="" className="block w-10 h-10" />
    </picture>
  </span>
);

export const ATSAISection: React.FC<{
  cv: ExtractedCV;
  result: ATSResult;
  options: ATSOptions;
  /** Texto final de Esmeralda (para incluirlo en el PDF); null mientras no haya uno completo. */
  onText: (text: string | null) => void;
}> = ({ cv, result, options, onText }) => {
  const redacted = useMemo(() => redactCV(cv.text).slice(0, MAX_CV_CHARS), [cv.text]);
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const busy = phase === 'thinking' || phase === 'writing';

  const run = async () => {
    if (!consent || busy) return;
    setError(null);
    setText('');
    onText(null);
    setPhase('thinking');
    const controller = new AbortController();
    abortRef.current = controller;
    let full = '';
    let failed: string | null = null;
    const weak = [...result.categories]
      .filter((c) => c.measured && c.score < 70)
      .sort((a, b) => a.score - b.score)
      .map((c) => `${c.label} ${c.score}/100`);
    await streamAI(
      '/api/ats-ia',
      {
        consent: true,
        cv: redacted,
        context: {
          country: labelOf(COUNTRIES, options.country),
          area: labelOf(JOB_AREAS, options.area),
          title: options.jobTitle,
          schedule: labelOf(SCHEDULES, options.schedule),
          education: labelOf(EDUCATION_LEVELS, options.education),
          experience: labelOf(EXPERIENCE_LEVELS, options.experience),
          weak,
          missing: result.keywords.missing,
          tips: result.topTips,
        },
      },
      {
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === 'reasoning') setPhase('thinking');
          if (event.type === 'content') {
            full += event.text;
            setText(full);
            setPhase('writing');
          }
          if (event.type === 'error') failed = event.message;
        },
      },
    );
    abortRef.current = null;
    if (controller.signal.aborted) {
      setPhase(full ? 'done' : 'idle');
      return;
    }
    if (failed) setError(failed);
    setPhase(full ? 'done' : 'idle');
    if (full && !failed) onText(full);
  };

  return (
    <section className="relative rounded-3xl border border-emerald-200 bg-gradient-to-b from-emerald-50/70 to-white p-5 sm:p-7" aria-labelledby="ats-ia">
      <UsageMeter tool="ats" className="float-right ml-2" />
      <div className="flex items-start gap-3">
        <Icon glowing={busy} />
        <div className="flex-1">
          <h4 id="ats-ia" className="text-lg font-extrabold font-display text-neutral-900 flex flex-wrap items-center gap-2">
            Mejora tu hoja de vida con Esmeralda
            <span className="px-2 py-0.5 rounded-md bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-wider">IA · Opcional</span>
          </h4>
          <p className="mt-1 text-sm text-neutral-600">
            Te escribe un perfil profesional para el cargo que buscas, reescribe tus logros con verbos de acción y te da consejos para{' '}
            <strong>tu</strong> hoja de vida. Tu puntaje no cambia: sigue saliendo de las reglas de arriba.
          </p>
        </div>
      </div>

      {phase === 'idle' && !text && (
        <IALoginGate purpose="mejorar tu hoja de vida" className="mt-5">
        <div className="mt-5 space-y-4">
          <details className="group rounded-2xl border border-neutral-200 bg-white">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-neutral-800 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Lock size={14} className="text-emerald-700" />
                Ver exactamente lo que se enviaría
              </span>
              <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-neutral-200 px-4 py-3">
              <p className="text-xs text-neutral-500 mb-2">
                Quitamos tu nombre, correo, teléfono, enlaces, documento y otros datos personales. Revisa que no quede nada que no quieras compartir.
              </p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs text-neutral-700 font-sans leading-relaxed">{redacted}</pre>
            </div>
          </details>

          <label className="flex items-start gap-3 text-xs text-neutral-700 leading-relaxed cursor-pointer">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-brand-emerald focus:ring-brand-emerald" />
            <span>
              Autorizo, conforme a la Ley 1581 de 2012, enviar el texto de mi hoja de vida <strong>sin mis datos personales</strong> y las opciones que elegí a
              la IA de Atlas Tech Col, que usa OpenRouter y un modelo de terceros con servidores fuera de Colombia, <strong>solo para generar estas sugerencias</strong>.
              Entiendo que Atlas Tech Col no guarda el texto, que el proveedor del modelo gratuito puede registrarlo, y que puedo no usar esta opción. Ver la{' '}
              <a href="/privacidad" target="_blank" rel="noopener" className="font-bold text-emerald-700 underline underline-offset-2">
                política de tratamiento de datos
              </a>
              .
            </span>
          </label>

          <button
            type="button"
            onClick={run}
            disabled={!consent}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Sparkles size={16} />
            Mejorar con Esmeralda
          </button>
        </div>
        </IALoginGate>
      )}

      {(busy || text) && (
        <div className="mt-5 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5" aria-live="polite" aria-busy={busy}>
          {phase === 'thinking' && !text && <p className="text-sm text-neutral-600 animate-pulse motion-reduce:animate-none">Esmeralda está leyendo tu hoja de vida…</p>}
          {text && (
            <div className="break-words leading-relaxed text-sm text-neutral-800 space-y-3 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-neutral-900 [&_h3]:pt-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mt-1.5 [&_li::marker]:text-emerald-700 [&_strong]:text-neutral-900">
              {renderText(text)}
            </div>
          )}
          {busy && (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-white border border-neutral-200 text-neutral-800 hover:border-brand-emerald"
            >
              <Square size={13} />
              Detener
            </button>
          )}
          {phase === 'done' && (
            <p className="mt-4 pt-3 border-t border-neutral-200 text-xs text-neutral-500">
              La IA puede equivocarse. Revisa cada sugerencia, completa los espacios como [X %] con tus datos reales y no pongas nada que no hayas hecho.
              {!error && ' Estas sugerencias se incluyen en el PDF que descargues.'}
            </p>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-3 text-sm font-semibold text-neutral-900 flex flex-wrap items-start gap-2">
          <CircleAlert size={16} className="shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          {!busy && consent && (
            <button type="button" onClick={run} className="underline underline-offset-2 text-emerald-700">
              Intentar de nuevo
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default ATSAISection;
