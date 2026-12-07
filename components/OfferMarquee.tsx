import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from './serviceUi';

/** Frases de la cinta grande: un mensaje general, para cualquier tipo de negocio. */
const HEADLINE = 'Tecnología a la medida de tu negocio';
const TAGLINE = 'Páginas web, apps y datos';

/** Lo que hacemos, en las píldoras de la cinta pequeña. */
const ITEMS = [
  'Páginas web',
  'Apps y software a medida',
  'Tableros de datos',
  'Automatización',
  'Inteligencia artificial',
  'Soluciones AgroTech',
  'Precio claro desde el inicio',
  'Acompañamiento después de entregar',
];

/**
 * Cada pista se pinta en dos mitades iguales (la animación avanza una mitad y vuelve a empezar).
 * Cada mitad repite su contenido para ser más ancha que pantallas grandes (hasta 2560 px) y no dejar huecos.
 */
const HALVES = [0, 1];
const REPEAT = [0, 1];

const BigItems: React.FC = () => (
  <>
    {HALVES.flatMap((h) => REPEAT.map((r) => h * 2 + r)).map((n) => (
      <React.Fragment key={n}>
        <span className="px-8 sm:px-14 text-slate-900">{HEADLINE}</span>
        <span className="px-8 sm:px-14 text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
          {TAGLINE}
        </span>
      </React.Fragment>
    ))}
  </>
);

const SmallItems: React.FC = () => (
  <>
    {HALVES.flatMap((h) => REPEAT.map((r) => h * 2 + r)).map((n) => (
      <React.Fragment key={n}>
        {ITEMS.map((item) => (
          <span
            key={`${n}-${item}`}
            className="mx-2 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-200 bg-emerald-50/70 text-sm font-semibold text-emerald-800 whitespace-nowrap"
          >
            <Check className="w-4 h-4 text-brand-emerald" aria-hidden="true" />
            {item}
          </span>
        ))}
      </React.Fragment>
    ))}
  </>
);

/**
 * Cinta en movimiento con lo que hace Atlas Tech Col, sobre fondo claro.
 * Cada pista lleva su contenido dos veces para dar la vuelta sin cortes (ver .marquee en index.css).
 * El movimiento se pausa al pasar el mouse y se detiene si el sistema pide menos animación.
 */
export const OfferMarquee: React.FC = () => (
  <section
    className="relative py-12 sm:py-16 border-y border-brand-border bg-gradient-to-b from-white via-emerald-50/40 to-white"
    aria-labelledby="cinta-titulo"
  >
    {/* Lo que leen los lectores de pantalla: la cinta es decorativa. */}
    <div className="sr-only">
      <h2 id="cinta-titulo">{HEADLINE}</h2>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>

    <p className="text-center text-xs font-bold tracking-wider uppercase text-emerald-700 font-display mb-6 sm:mb-8" aria-hidden="true">
      Para cualquier negocio
    </p>

    <div aria-hidden="true" className="space-y-4 sm:space-y-6">
      <div className="marquee">
        <div
          className="marquee-track items-center font-display font-extrabold tracking-tight text-4xl sm:text-6xl lg:text-7xl leading-tight whitespace-nowrap"
          style={{ '--marquee-duration': '55s' } as React.CSSProperties}
        >
          <BigItems />
        </div>
      </div>
      <div className="marquee">
        <div className="marquee-track items-center" data-reverse="" style={{ '--marquee-duration': '60s' } as React.CSSProperties}>
          <SmallItems />
        </div>
      </div>
    </div>

    <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 px-4">
      <a href="/contacto" className={`${PRIMARY_BUTTON} gap-2`}>
        Cotiza tu proyecto
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
      <a href="/servicios" className={SECONDARY_BUTTON}>
        Ver servicios
      </a>
    </div>
  </section>
);

export default OfferMarquee;
