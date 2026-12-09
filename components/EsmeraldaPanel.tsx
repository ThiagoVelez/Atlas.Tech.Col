/**
 * Caja con la respuesta de Esmeralda (IA): ícono, texto con formato seguro, estado de carga, error y
 * aviso de que la IA puede equivocarse. La usan las apps que piden algo puntual a la IA (Química 3D).
 */
import React from 'react';
import { CircleAlert } from 'lucide-react';
import { renderText } from '../utils/ia/renderText';

export const EsmeraldaIcon: React.FC<{ size?: number; glowing?: boolean }> = ({ size = 20, glowing }) => (
  <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
    {glowing && <span aria-hidden="true" className="absolute -inset-1 rounded-full bg-brand-emerald/25 blur-md animate-pulse motion-reduce:animate-none" />}
    <picture className="relative">
      <source type="image/avif" srcSet="/esmeralda-96.avif" />
      <img src="/esmeralda-96.webp" width={size} height={size} alt="" className="block" style={{ width: size, height: size }} />
    </picture>
  </span>
);

export const EsmeraldaAnswer: React.FC<{ text: string; busy: boolean; error: string | null; loadingLabel: string; compact?: boolean; onRetry?: () => void }> = ({
  text,
  busy,
  error,
  loadingLabel,
  compact,
  onRetry,
}) => (
  <div aria-live="polite" aria-busy={busy}>
    {busy && !text && <p className="text-slate-500 text-xs py-1 animate-pulse motion-reduce:animate-none">{loadingLabel}</p>}
    {text && (
      <div
        className={`break-words leading-relaxed text-slate-800 space-y-1.5 ${compact ? 'text-[11px]' : 'text-xs'} [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:pt-1.5 [&_h3]:text-[0.95em] [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_strong]:text-slate-900`}
      >
        {/* Los títulos "##" de la IA se muestran como h3 pequeños. */}
        {renderText(text)}
      </div>
    )}
    {error && (
      <p role="alert" className="mt-1.5 text-xs font-semibold text-slate-900 flex items-start gap-1.5">
        <CircleAlert size={13} className="shrink-0 mt-0.5" />
        <span className="flex-1">{error}</span>
        {onRetry && !busy && (
          <button type="button" onClick={onRetry} className="underline underline-offset-2 text-emerald-700">
            Reintentar
          </button>
        )}
      </p>
    )}
    {text && !busy && !error && <p className="mt-2 text-[10px] text-slate-500">Generado por IA: verifica los datos importantes.</p>}
  </div>
);
