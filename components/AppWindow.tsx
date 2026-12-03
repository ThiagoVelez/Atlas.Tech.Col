import React, { useEffect, useRef, useState } from 'react';
import { Lock, Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { normalizeText } from '../utils/text';

type IconType = React.ComponentType<{ className?: string; size?: number }>;

type WindowMode = 'normal' | 'maximized' | 'minimized';

interface AppWindowProps {
  title: string;
  icon: IconType;
  /** Clases de color del ícono (las mismas de la tarjeta). */
  tone: string;
  onClose: () => void;
  children: React.ReactNode;
}

const slugify = (text: string) =>
  normalizeText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Pantalla de arranque mientras se descarga el código de la app. */
export const AppBootScreen: React.FC<{ title: string; icon: IconType; tone: string }> = ({ title, icon: Icon, tone }) => (
  <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-gradient-to-b from-white to-slate-50" role="status" aria-live="polite">
    <span className={`app-boot-icon w-20 h-20 rounded-3xl border flex items-center justify-center shadow-sm ${tone}`}>
      <Icon size={38} />
    </span>
    <div className="text-center">
      <p className="font-display font-bold text-slate-900">{title}</p>
      <p className="text-xs text-slate-500 mt-1">Iniciando la aplicación…</p>
    </div>
    <div className="w-44 h-1.5 rounded-full bg-slate-200 overflow-hidden">
      <div className="app-boot-bar h-full w-1/3 rounded-full bg-brand-emerald" />
    </div>
  </div>
);

const controlClass =
  'w-10 sm:w-11 h-full flex items-center justify-center text-slate-500 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-emerald';

/**
 * Ventana estilo aplicación de escritorio que se abre dentro de la misma página: barra de título
 * con el nombre de la app, minimizar (queda en un dock abajo), maximizar a pantalla completa y cerrar.
 * Lo que la herramienta dibuja como capa "fija" queda contenido dentro de la ventana (ver index.css).
 */
const AppWindow: React.FC<AppWindowProps> = ({ title, icon: Icon, tone, onClose, children }) => {
  const [mode, setMode] = useState<WindowMode>('normal');
  const windowRef = useRef<HTMLElement>(null);
  const address = `atlas.app/${slugify(title)}`;

  // Al abrir: llevar la ventana a la vista y darle el foco (lectores de pantalla y teclado).
  useEffect(() => {
    const el = windowRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  }, []);

  // Pantalla completa: sin scroll de fondo; Escape vuelve al tamaño normal.
  useEffect(() => {
    if (mode !== 'maximized') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMode('normal');
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [mode]);

  const toggleMaximize = () => setMode((m) => (m === 'maximized' ? 'normal' : 'maximized'));
  const restore = () => {
    setMode('normal');
    requestAnimationFrame(() => windowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const maximized = mode === 'maximized';

  return (
    <>
      <section
        ref={windowRef}
        tabIndex={-1}
        aria-label={`Aplicación: ${title}`}
        className={`app-window flex flex-col bg-white overflow-hidden focus:outline-none ${
          maximized
            ? 'fixed inset-0 z-[60]'
            : 'relative mb-10 scroll-mt-20 sm:scroll-mt-24 rounded-2xl border border-slate-200 ring-1 ring-black/5 shadow-[0_30px_80px_-24px_rgba(15,23,42,0.35)]'
        } ${mode === 'minimized' ? 'hidden' : ''}`}
      >
        {/* Barra de título */}
        <header
          className="app-window-titlebar shrink-0 h-11 flex items-stretch bg-gradient-to-b from-slate-50 to-slate-100 border-b border-slate-200 select-none"
          onDoubleClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            toggleMaximize();
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1 pl-3 sm:pl-4">
            <span className={`w-7 h-7 shrink-0 rounded-lg border flex items-center justify-center ${tone}`}>
              <Icon size={15} />
            </span>
            <h2 className="text-sm font-bold text-slate-800 truncate">{title}</h2>
          </div>

          <div className="hidden md:flex items-center justify-center flex-1 min-w-0 px-3">
            <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-500 truncate">
              <Lock size={11} className="text-brand-emerald shrink-0" aria-hidden="true" />
              <span className="truncate">{address}</span>
            </span>
          </div>

          <div className="flex items-stretch justify-end flex-1">
            <button type="button" onClick={() => setMode('minimized')} aria-label="Minimizar" title="Minimizar" className={`${controlClass} hover:bg-slate-200/80`}>
              <Minus size={16} />
            </button>
            <button
              type="button"
              onClick={toggleMaximize}
              aria-label={maximized ? 'Restaurar tamaño' : 'Pantalla completa'}
              title={maximized ? 'Restaurar tamaño' : 'Pantalla completa'}
              className={`${controlClass} hover:bg-slate-200/80`}
            >
              {maximized ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
            <button type="button" onClick={onClose} aria-label="Cerrar aplicación" title="Cerrar" className={`${controlClass} hover:bg-rose-500 hover:text-white`}>
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Contenido de la app */}
        <div
          className={`app-window-body relative ${
            maximized ? 'flex-1 min-h-0' : 'h-[calc(100dvh-8.5rem)] sm:h-[min(78vh,860px)] min-h-[480px]'
          }`}
        >
          {children}
        </div>
      </section>

      {/* Dock: la app minimizada sigue abierta y conserva lo que estabas haciendo */}
      {mode === 'minimized' && (
        <div className="app-dock fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 pl-2 pr-1 py-1 rounded-2xl bg-slate-900/90 text-white shadow-2xl backdrop-blur-md max-w-[calc(100vw-2rem)]">
          <button
            type="button"
            onClick={restore}
            className="flex items-center gap-2.5 min-w-0 pl-1 pr-3 py-1.5 rounded-xl hover:bg-white/10 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
            aria-label={`Restaurar ${title}`}
          >
            <span className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center ${tone}`}>
              <Icon size={16} />
            </span>
            <span className="text-left min-w-0">
              <span className="block text-sm font-bold truncate">{title}</span>
              <span className="block text-[11px] text-emerald-300">Minimizada · toca para volver</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Cerrar ${title}`}
            className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-slate-300 hover:bg-rose-500 hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
};

export default AppWindow;
