import React, { useEffect, useState } from 'react';
import Picture from './Picture';

const MESSAGES = [
  '¡HOLA! BIENVENIDO A ATLAS TECH COL',
  'CREAMOS PÁGINAS WEB, APPS E IA',
  'TU IDEA + NUESTRO CÓDIGO = ÉXITO',
  '¿LISTO PARA EMPEZAR TU PROYECTO?',
];

const TYPE_MS = 45;
const HOLD_MS = 2200;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Texto que se escribe letra por letra, estilo cuadro de diálogo de juego retro. */
const useTypewriter = (messages: string[]) => {
  const [index, setIndex] = useState(0);
  const [chars, setChars] = useState(() => (prefersReducedMotion() ? messages[0].length : 0));

  useEffect(() => {
    const full = messages[index];
    if (prefersReducedMotion()) {
      setChars(full.length);
      const t = window.setTimeout(() => setIndex((i) => (i + 1) % messages.length), HOLD_MS + 1500);
      return () => window.clearTimeout(t);
    }
    if (chars < full.length) {
      const t = window.setTimeout(() => setChars((c) => c + 1), TYPE_MS);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setIndex((i) => (i + 1) % messages.length);
      setChars(0);
    }, HOLD_MS);
    return () => window.clearTimeout(t);
  }, [chars, index, messages]);

  return { text: messages[index].slice(0, chars), done: chars >= messages[index].length };
};

const CHIPS: { label: string; className: string; delay: string }[] = [
  { label: '</> WEB', className: 'top-[44%] left-0', delay: '0s' },
  { label: 'APPS', className: 'top-[52%] right-0', delay: '0.6s' },
  { label: 'IA ★', className: 'top-[84%] left-1 sm:left-3', delay: '1.2s' },
];

export const PixelMascot: React.FC = () => {
  const { text, done } = useTypewriter(MESSAGES);

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Halo verde detrás de la mascota */}
      <div className="absolute inset-x-6 top-10 bottom-24 rounded-full bg-emerald-200/50 blur-3xl pointer-events-none" />

      {/* Mascota */}
      <div className="relative px-6 sm:px-10">
        <Picture
          src="/mascota-atlas.webp"
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 360px, 80vw"
          priority
          alt="Mascota de Atlas Tech Col: un robot que sostiene un portátil y levanta el pulgar"
          className="relative w-full h-auto mascot-bob mix-blend-multiply"
        />

        {/* Etiquetas pixeladas flotantes */}
        {CHIPS.map((chip) => (
          <span
            key={chip.label}
            aria-hidden="true"
            style={{ animationDelay: chip.delay }}
            className={`pixel-chip pixel-float absolute ${chip.className} bg-white px-2 py-1 font-pixel text-[11px] sm:text-xs text-emerald-700 whitespace-nowrap`}
          >
            {chip.label}
          </span>
        ))}

        {/* Barra de "nivel" estilo videojuego */}
        <div
          aria-hidden="true"
          className="pixel-chip absolute top-[86%] right-1 sm:right-3 bg-slate-900 px-2 py-1.5 flex items-center gap-1.5"
        >
          <span className="font-pixel text-[11px] sm:text-xs text-emerald-300">LVL</span>
          <span className="flex gap-[2px]">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`block w-1.5 h-2.5 sm:w-2 sm:h-3 ${i < 4 ? 'bg-emerald-400' : 'bg-slate-600'}`} />
            ))}
          </span>
        </div>
      </div>

      {/* Cuadro de diálogo pixel art */}
      <div className="pixel-box relative -mt-2 bg-white px-4 py-4 sm:px-5 sm:py-5">
        <span className="absolute -top-3 left-4 bg-brand-emerald text-white font-pixel text-[11px] sm:text-xs px-2 py-0.5">
          ATLAS-BOT
        </span>
        {/* Texto completo para lectores de pantalla; la animación es solo visual */}
        <p className="sr-only">{MESSAGES.join('. ')}</p>
        <p aria-hidden="true" className="font-pixel text-sm sm:text-base leading-relaxed text-slate-900 min-h-[3.4em]">
          {text}
          {!done && <span className="pixel-caret text-brand-emerald">█</span>}
          {done && <span className="pixel-caret ml-1 text-brand-emerald">▼</span>}
        </p>
      </div>
    </div>
  );
};

export default PixelMascot;
