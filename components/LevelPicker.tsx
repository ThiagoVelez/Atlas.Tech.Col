/**
 * Selector del nivel de intensidad de Esmeralda (Bajo, Medio, Alto), junto al botón de enviar. Cada
 * nivel dice cuánto gasta; el servidor aplica el largo y el peso en el uso. Se recuerda en el navegador.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { DEFAULT_LEVEL, LEVELS, LEVEL_IDS, isLevel, type IALevel } from '../netlify/lib/ia/levels';

const STORAGE_KEY = 'atlas-ia-nivel';

const SHORT: Record<IALevel, string> = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' };
const BARS: Record<IALevel, number> = { bajo: 1, medio: 2, alto: 3 };

/** Tres barras de intensidad, como un medidor de señal. */
const Bars: React.FC<{ level: IALevel }> = ({ level }) => (
  <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
    {[1, 2, 3].map((n) => (
      <span key={n} className={`w-[3px] rounded-sm ${n <= BARS[level] ? 'bg-brand-emeraldDark' : 'bg-neutral-300'}`} style={{ height: `${4 + n * 3}px` }} />
    ))}
  </span>
);

/** Nivel guardado en este navegador; Medio si no hay o no se puede leer. */
export const useLevel = () => {
  const [level, setLevel] = useState<IALevel>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return isLevel(saved) ? saved : DEFAULT_LEVEL;
    } catch {
      return DEFAULT_LEVEL;
    }
  });
  const choose = (next: IALevel) => {
    setLevel(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* modo privado: solo dura esta visita */
    }
  };
  return [level, choose] as const;
};

export const LevelPicker: React.FC<{ level: IALevel; onChange: (level: IALevel) => void; disabled?: boolean }> = ({ level, onChange, disabled }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Nivel de intensidad: ${LEVELS[level].label}`}
        className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-brand-heading hover:bg-white disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
      >
        <Bars level={level} />
        <span className="hidden sm:inline">{SHORT[level]}</span>
        <ChevronDown size={14} aria-hidden="true" className={`text-brand-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" aria-label="Nivel de intensidad" className="absolute bottom-full right-0 z-40 mb-2 w-72 rounded-2xl border border-brand-border bg-white p-1.5 shadow-xl">
          <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-brand-muted">Intensidad de la IA</p>
          {LEVEL_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={id === level}
              onClick={() => {
                onChange(id);
                setOpen(false);
              }}
              className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-brand-surfaceSubtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark ${
                id === level ? 'bg-emerald-50/60' : ''
              }`}
            >
              <span className="mt-1">
                <Bars level={id} />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold text-brand-heading">{LEVELS[id].label}</span>
                <span className="block text-xs leading-snug text-brand-body">{LEVELS[id].hint}</span>
              </span>
              {id === level && <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-emeraldDark" />}
            </button>
          ))}
          <p className="px-3 pb-2 pt-1 text-[11px] leading-snug text-brand-muted">A más intensidad, respuestas más completas y más tokens descontados de tu uso del día y de la semana.</p>
        </div>
      )}
    </div>
  );
};

export default LevelPicker;
