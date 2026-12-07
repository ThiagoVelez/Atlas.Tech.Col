import React, { useLayoutEffect, useRef } from 'react';

type Props = {
  text: string;
  /** Fondo que se ve a través de las letras (cualquier valor de background-image). */
  mask: string;
  /** true: las letras entran una por una. false: quedan abajo y tenues, listas para entrar. */
  play: boolean;
  as?: 'h2' | 'h3';
  id?: string;
  className?: string;
};

/**
 * Título con split text (cada letra entra por separado) y text mask (las letras dejan ver un
 * degradado llamativo que se desplaza). El navegador no puede recortar un mismo fondo con el
 * texto de letras que se transforman por separado, así que cada letra pinta su propio pedazo
 * del degradado: aquí se mide dónde queda cada una y se le pasa en variables CSS (ver index.css).
 */
const SplitMaskText: React.FC<Props> = ({ text, mask, play, as: Tag = 'h3', id, className = '' }) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      el.style.setProperty('--w', `${el.offsetWidth}px`);
      el.style.setProperty('--h', `${el.offsetHeight}px`);
      // Las letras se miden respecto al título (que es su offsetParent por ser relative);
      // los transforms de la animación no cambian offsetLeft/offsetTop.
      el.querySelectorAll<HTMLElement>('.split-char').forEach((ch) => {
        ch.style.setProperty('--x', `${ch.offsetLeft}px`);
        ch.style.setProperty('--y', `${ch.offsetTop}px`);
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // Al cargar la tipografía cambian los anchos de las letras.
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => ro.disconnect();
  }, [text]);

  let index = 0;
  const words = text.split(' ');

  return (
    <Tag
      ref={ref}
      id={id}
      data-play={play ? 'true' : 'false'}
      className={`text-mask relative ${className}`}
      style={{ '--mask': mask } as React.CSSProperties}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <React.Fragment key={`${word}-${w}`}>
            {/* Cada palabra junta, para que el salto de línea no la parta. */}
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((char, c) => (
                <span key={c} className="split-char" style={{ '--i': index++ } as React.CSSProperties}>
                  {char}
                </span>
              ))}
            </span>
            {w < words.length - 1 && ' '}
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
};

export default SplitMaskText;
