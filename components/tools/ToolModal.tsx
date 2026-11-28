import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

type IconType = React.ComponentType<{ className?: string; size?: number }>;

interface ToolModalProps {
  title: string;
  subtitle: string;
  icon: IconType;
  /** Clases de color del ícono, p. ej. "bg-emerald-50 text-brand-emerald border-emerald-200". */
  tone: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Ancho máximo del panel en pantallas grandes. */
  width?: string;
}

/**
 * Ventana común de las herramientas rápidas: pantalla completa en celular, panel centrado
 * en computador, se cierra con Escape o con el botón, y bloquea el scroll de la página de fondo.
 */
export const ToolModal: React.FC<ToolModalProps> = ({ title, subtitle, icon: Icon, tone, onClose, children, width = 'sm:max-w-5xl' }) => {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Solo al abrir: enfocar, escuchar Escape y bloquear el scroll de fondo.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      className="tool-modal fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-stretch sm:items-center justify-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`tool-modal-panel bg-white w-full ${width} h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden`}
      >
        <header className="tool-modal-header shrink-0 flex items-center gap-3 sm:gap-4 px-4 sm:px-7 py-3.5 sm:py-5 border-b border-slate-200">
          <span className={`w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-2xl border flex items-center justify-center ${tone}`}>
            <Icon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg sm:text-2xl font-extrabold font-display text-slate-900 leading-tight truncate">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar herramienta"
            className="w-10 h-10 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <X size={20} />
          </button>
        </header>
        <div className="tool-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Piezas de formulario compartidas                                   */
/* ------------------------------------------------------------------ */

export const fieldClass =
  'w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-brand-emerald focus:bg-white focus:ring-2 focus:ring-brand-emerald/15 transition';

export const Field: React.FC<{ label: string; hint?: string; htmlFor?: string; children: React.ReactNode }> = ({
  label,
  hint,
  htmlFor,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700 mb-1.5">
      {label}
    </label>
    {children}
    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>
);

/** Selector de opciones tipo pestañas (botones con aria-pressed). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: NoInfer<T>; label: string }[];
  value: T;
  onChange: (v: NoInfer<T>) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 min-w-fit px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
            value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Números en pesos colombianos                                       */
/* ------------------------------------------------------------------ */

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

export const formatCOP = (n: number) => (Number.isFinite(n) ? cop.format(Math.round(n)) : '—');

/**
 * Convierte lo que la persona escribe ("1.500.000", "12,5", "$ 30.000") en número.
 * El punto se toma como separador de miles y la coma como decimal, como se escribe en Colombia.
 */
export const parseAmount = (raw: string): number => {
  const cleaned = raw.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
};

export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default ToolModal;
