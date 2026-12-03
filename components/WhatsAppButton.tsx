import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { whatsappLink } from '../content/negocio';

/** Logo de WhatsApp dibujado en SVG (sin cargar imágenes externas). */
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="currentColor">
    <path d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75A12.96 12.96 0 0 0 16.04 29C23.2 29 29.03 23.18 29.03 16S23.2 3 16.04 3Zm0 23.66c-1.96 0-3.88-.53-5.55-1.52l-.4-.24-3.96 1.04 1.06-3.86-.26-.4a10.62 10.62 0 0 1-1.63-5.68c0-5.88 4.79-10.66 10.68-10.66 5.88 0 10.66 4.78 10.66 10.66 0 5.88-4.78 10.66-10.6 10.66Zm5.85-7.98c-.32-.16-1.89-.93-2.18-1.04-.3-.1-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.58-.95-.85-1.59-1.9-1.78-2.21-.18-.32-.02-.5.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.53-.72-.54h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.09 1.3 3.3.16.21 2.25 3.43 5.44 4.81.76.33 1.35.52 1.81.67.76.24 1.46.2 2 .12.61-.09 1.89-.77 2.15-1.52.27-.74.27-1.38.19-1.52-.08-.13-.29-.21-.61-.37Z" />
  </svg>
);

/**
 * Botón flotante de WhatsApp. Si todavía no hay número configurado en content/negocio.ts,
 * en lugar de abrir el chat muestra un aviso de "próximamente" con el camino al formulario.
 */
const WhatsAppButton: React.FC = () => {
  const link = whatsappLink();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const buttonClass =
    'w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-900/20 flex items-center justify-center transition-transform hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300';

  if (link) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escríbenos por WhatsApp"
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 ${buttonClass}`}
      >
        <WhatsAppIcon className="w-8 h-8" />
      </a>
    );
  }

  return (
    <div ref={panelRef} className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp próximamente"
          className="w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-brand-border shadow-card-hover p-4 text-sm text-slate-600"
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <p className="font-display font-bold text-slate-900">WhatsApp muy pronto</p>
            <button
              onClick={() => setOpen(false)}
              className="p-1 -m-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="leading-relaxed mb-3">
            Estamos activando nuestro canal de WhatsApp. Mientras tanto, cuéntanos tu proyecto y te respondemos rápido.
          </p>
          <a
            href="/contacto"
            onClick={() => setOpen(false)}
            className="inline-flex w-full items-center justify-center px-4 py-2.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 transition-colors"
          >
            Ir al formulario de contacto
          </a>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="WhatsApp (próximamente)"
        className={buttonClass}
      >
        <WhatsAppIcon className="w-8 h-8" />
      </button>
    </div>
  );
};

export default WhatsAppButton;
