import React, { useEffect, useRef, useState } from 'react';

const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEFXZ';

interface Glyph {
  char: string;
  settled: boolean;
}

interface ScrambleTextProps {
  phrases: string[];
  /** Tiempo que cada frase queda quieta antes de pasar a la siguiente (ms). */
  holdMs?: number;
  className?: string;
  scrambleClassName?: string;
}

const toGlyphs = (text: string): Glyph[] => [...text].map((char) => ({ char, settled: true }));

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Rota entre frases con un efecto "scramble": cada letra pasa por caracteres
 * aleatorios antes de asentarse en la letra de la siguiente frase.
 * El alto se reserva con la frase más larga para que el contenido de abajo no salte.
 */
const ScrambleText: React.FC<ScrambleTextProps> = ({
  phrases,
  holdMs = 2600,
  className = '',
  scrambleClassName = 'text-emerald-500',
}) => {
  const [glyphs, setGlyphs] = useState<Glyph[]>(() => toGlyphs(phrases[0] ?? ''));
  const indexRef = useRef(0);

  useEffect(() => {
    if (phrases.length < 2) return;
    let frameId = 0;
    let timeoutId = 0;
    let cancelled = false;

    const scrambleTo = (from: string, to: string) => {
      const length = Math.max(from.length, to.length);
      const queue = Array.from({ length }, (_, i) => {
        const start = Math.floor(Math.random() * 18);
        return {
          from: from[i] ?? '',
          to: to[i] ?? '',
          start,
          end: start + 8 + Math.floor(Math.random() * 22),
          current: '',
        };
      });
      let frame = 0;

      const tick = () => {
        if (cancelled) return;
        let done = 0;
        const next: Glyph[] = [];
        for (const item of queue) {
          if (frame >= item.end) {
            done++;
            if (item.to) next.push({ char: item.to, settled: true });
          } else if (frame >= item.start) {
            if (item.to === ' ') {
              next.push({ char: ' ', settled: true });
              continue;
            }
            if (!item.current || Math.random() < 0.28) {
              item.current = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            }
            next.push({ char: item.current, settled: false });
          } else if (item.from) {
            next.push({ char: item.from, settled: true });
          }
        }
        setGlyphs(next);
        if (done === queue.length) {
          timeoutId = window.setTimeout(advance, holdMs);
        } else {
          frame++;
          frameId = requestAnimationFrame(tick);
        }
      };
      tick();
    };

    const advance = () => {
      const from = phrases[indexRef.current];
      indexRef.current = (indexRef.current + 1) % phrases.length;
      const to = phrases[indexRef.current];
      if (prefersReducedMotion()) {
        setGlyphs(toGlyphs(to));
        timeoutId = window.setTimeout(advance, holdMs + 1400);
      } else {
        scrambleTo(from, to);
      }
    };

    timeoutId = window.setTimeout(advance, holdMs);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
    };
  }, [phrases, holdMs]);

  return (
    <span className={`relative grid ${className}`}>
      {/* Lista legible para lectores de pantalla; la animación se oculta */}
      <span className="sr-only">{phrases.join(' ')}</span>
      {phrases.map((phrase) => (
        <span key={phrase} aria-hidden="true" className="invisible col-start-1 row-start-1">
          {phrase}
        </span>
      ))}
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {glyphs.map((g, i) => (
          <span key={i} className={g.settled ? undefined : scrambleClassName}>
            {g.char}
          </span>
        ))}
      </span>
    </span>
  );
};

export default ScrambleText;
