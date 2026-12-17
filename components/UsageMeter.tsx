/**
 * Contador de uso de la IA en tokens, como el de ChatGPT, Gemini o Claude: un círculo con el porcentaje
 * usado que abre el panel "Uso" (hoy y, en Esmeralda, la semana, con su barra y cuándo se restablece).
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Gauge, RefreshCw, X } from 'lucide-react';
import { formatTokens, percent, resetLabel, usageSummary, useUsage, worstPercent, type UsageOff, type UsageTool, type UsageWindow } from '../utils/ia/usage';

/** Verde normal, ámbar cuando queda poco, rojo al llegar al tope. */
const tone = (p: number) => (p >= 100 ? '#e11d48' : p >= 80 ? '#d97706' : '#00b85c');

export const UsageRing: React.FC<{ value: number; size?: number; stroke?: number }> = ({ value, size = 36, stroke = 4 }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={tone(value)}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(100, value) / 100)}
        className="transition-[stroke-dashoffset] duration-700"
      />
    </svg>
  );
};

const Bar: React.FC<{ title: string; w: UsageWindow }> = ({ title, w }) => {
  const p = percent(w);
  return (
    <div className="space-y-1.5 rounded-xl border border-neutral-200 bg-white p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-neutral-900">{title}</p>
        <p className="text-xs text-neutral-500">{p}% usado</p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-label={`${title}: ${p}% usado`} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${p}%`, background: tone(p) }} />
      </div>
      <div className="space-y-0.5 text-[11px] text-neutral-500">
        <p className="whitespace-nowrap">
          {formatTokens(w.used)} de {formatTokens(w.limit)} tokens
        </p>
        <p>{resetLabel(w.resetAt)}</p>
      </div>
    </div>
  );
};

const OFF_TEXT: Record<UsageOff, string> = {
  config: 'El contador todavía no está activo en este sitio: falta conectar el servidor con la base de datos.',
  migracion: 'El contador todavía no está activo: falta preparar la base de datos.',
  supabase: 'No pudimos leer tu uso en este momento. Toca actualizar en un rato.',
  red: 'Sin conexión: no pudimos leer tu uso. Revisa tu internet y toca actualizar.',
};

type Props = {
  tool: UsageTool;
  /** Token de la sesión (obligatorio en Esmeralda). */
  accessToken?: string | null;
  /** Hacia dónde abre el panel. */
  align?: 'left' | 'right';
  className?: string;
};

export const UsageMeter: React.FC<Props> = ({ tool, accessToken, align = 'right', className = '' }) => {
  const { usage, off, refresh } = useUsage(tool, accessToken);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Sin sesión no se muestra nada. Con sesión pero sin datos, un círculo gris que explica por qué.
  if (!usage && !off) return null;
  const p = usage ? worstPercent(usage) : 0;

  return (
    <div ref={box} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={usage ? `Uso de la IA: ${p}% usado. Ver detalle` : 'Contador de uso no disponible. Ver detalle'}
        title="Uso de la IA"
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/80 shadow-sm ring-1 ring-neutral-200 transition hover:ring-brand-emerald focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
      >
        <UsageRing value={p} />
        <span className={`absolute inset-0 flex items-center justify-center text-[11px] font-bold ${usage ? 'text-neutral-900' : 'text-neutral-400'}`}>{usage ? p : '–'}</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Uso de la IA"
          className={`absolute top-12 z-50 w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-2xl border border-neutral-200 bg-[#f7faf8] p-4 shadow-xl ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-display text-base font-bold text-neutral-900">
              <Gauge size={17} className="text-brand-emeraldDark" aria-hidden="true" /> Uso
            </p>
            <div className="flex gap-1">
              <button type="button" onClick={() => void refresh()} aria-label="Actualizar" className="rounded-lg p-1.5 text-neutral-500 hover:bg-white hover:text-neutral-900">
                <RefreshCw size={15} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="rounded-lg p-1.5 text-neutral-500 hover:bg-white hover:text-neutral-900">
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
          {!usage && (
            <div className="space-y-2 rounded-xl bg-white p-3 text-sm text-neutral-700 ring-1 ring-neutral-200">
              <p>{OFF_TEXT[off ?? 'supabase']}</p>
              <p className="text-[11px] text-neutral-500">Código: uso-{off}</p>
            </div>
          )}
          {usage && <p className="rounded-xl bg-white p-3 text-sm text-neutral-700 ring-1 ring-neutral-200">{usageSummary(usage)}</p>}
          {usage && <Bar title="Hoy" w={usage.day} />}
          {usage?.week && (
            <>
              <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">Límite semanal</p>
              <Bar title="Esta semana" w={usage.week} />
            </>
          )}
          <p className="text-[11px] leading-snug text-neutral-500">
            Cada mensaje gasta tokens: lo que escribes, lo que la IA lee de la conversación y lo que responde. Las respuestas largas gastan más.
          </p>
        </div>
      )}
    </div>
  );
};

export default UsageMeter;
