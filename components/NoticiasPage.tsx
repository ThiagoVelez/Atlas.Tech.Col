import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import Picture from './Picture';
import Navbar from './Navbar';
import Footer from './Footer';
import { NEWS, formatNewsDate, isNewsVisible, type NewsItem } from '../content/noticias';

/** Hora actual, actualizada cada segundo (para la cuenta regresiva y la programación). */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
};

/** Copos de nieve en pixel art: posiciones fijas para que no cambien en cada render. */
const SNOW = [
  { left: 4, delay: 0, duration: 9, size: 6 },
  { left: 11, delay: 3.5, duration: 11, size: 4 },
  { left: 19, delay: 1.2, duration: 8, size: 8 },
  { left: 27, delay: 5, duration: 12, size: 4 },
  { left: 35, delay: 2.4, duration: 10, size: 6 },
  { left: 43, delay: 6.5, duration: 9, size: 4 },
  { left: 51, delay: 0.8, duration: 13, size: 6 },
  { left: 59, delay: 4.2, duration: 9, size: 8 },
  { left: 66, delay: 1.9, duration: 11, size: 4 },
  { left: 73, delay: 7, duration: 10, size: 6 },
  { left: 80, delay: 3, duration: 8, size: 4 },
  { left: 87, delay: 5.6, duration: 12, size: 8 },
  { left: 94, delay: 2, duration: 10, size: 6 },
];

/** Luces de la guirnalda (verde, blanco y negro, como el sitio). */
const LIGHTS = ['bg-brand-emerald', 'bg-white', 'bg-neutral-900', 'bg-emerald-300'];

/** Ícono en pixel art: cada letra del mapa es un pixel de un color (punto = vacío). */
const PixelIcon: React.FC<{ map: string[]; colors: Record<string, string>; size: number }> = ({ map, colors, size }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={(size * map.length) / map[0].length}
    viewBox={`0 0 ${map[0].length} ${map.length}`}
    shapeRendering="crispEdges"
    className="shrink-0"
  >
    {map.flatMap((row, y) =>
      [...row].map((cell, x) => (cell in colors ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors[cell]} /> : null)),
    )}
  </svg>
);

/** Regalo: caja verde, cinta blanca y moño. */
const GIFT = [
  '..k...k..',
  '.kwk.kwk.',
  '..kwkwk..',
  'kkkkwkkkk',
  'kgggwgggk',
  'kkkkwkkkk',
  '.kgdwgdk.',
  '.kggwggk.',
  '.kgdwgdk.',
  '.kkkkkkk.',
];
const GIFT_COLORS = { k: '#0a0a0a', g: '#00d26a', d: '#059669', w: '#ffffff' };

/** Corazón verde. */
const HEART = [
  '.kk.kk.',
  'kggkgwk',
  'kgggggk',
  'kgggggk',
  '.kgggk.',
  '..kgk..',
  '...k...',
];
const HEART_COLORS = { k: '#0a0a0a', g: '#00d26a', w: '#ffffff' };

const NEW_YEAR = Date.parse('2027-01-01T00:00:00-05:00');

const pad = (n: number) => String(n).padStart(2, '0');

/** Cuenta regresiva hasta el Año Nuevo (hora de Colombia). */
const Countdown: React.FC<{ now: number }> = ({ now }) => {
  const left = Math.max(0, NEW_YEAR - now);
  const parts = [
    { value: Math.floor(left / 86_400_000), label: 'días' },
    { value: Math.floor(left / 3_600_000) % 24, label: 'horas' },
    { value: Math.floor(left / 60_000) % 60, label: 'min' },
    { value: Math.floor(left / 1000) % 60, label: 'seg' },
  ];
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Faltan para el 2027</p>
      <div className="mt-2 flex gap-2.5" role="timer" aria-label={`Faltan ${parts[0].value} días y ${parts[1].value} horas para el 2027`}>
        {parts.map((part) => (
          <div key={part.label} className="pixel-chip bg-white px-2.5 py-1.5 min-w-[3.6rem] text-center" aria-hidden="true">
            <div className="font-pixel text-xl sm:text-2xl text-neutral-900 tabular-nums">{pad(part.value)}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{part.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Tarjeta navideña: mascota con gorro, nieve en pixel art, guirnalda y cuenta regresiva. */
const ChristmasCard: React.FC<{ item: NewsItem; now: number }> = ({ item, now }) => (
  <article
    aria-labelledby={`${item.id}-titulo`}
    className="relative overflow-hidden rounded-3xl border border-emerald-200 bg-gradient-to-b from-emerald-50 via-white to-white shadow-card-soft"
  >
    {/* Guirnalda de luces */}
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-neutral-900" />
    <div aria-hidden="true" className="absolute inset-x-0 top-1 flex justify-around px-3">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          className={`xmas-light block w-2.5 h-3.5 border-2 border-neutral-900 ${LIGHTS[i % LIGHTS.length]} ${i % 3 === 0 ? '' : 'hidden sm:block'}`}
          style={{ animationDelay: `${(i % 4) * 0.35}s` }}
        />
      ))}
    </div>

    {/* Nieve */}
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {SNOW.map((flake, i) => (
        <span
          key={i}
          className="pixel-snow absolute -top-3 bg-emerald-300/70"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
          }}
        />
      ))}
    </div>

    <div className="relative grid md:grid-cols-[minmax(0,300px)_1fr] gap-6 md:gap-10 items-center px-6 sm:px-10 pt-12 pb-8 sm:pb-10">
      <div className="relative w-52 sm:w-64 md:w-full mx-auto">
        <Picture
          src="/mascota-navidad.webp"
          sizes="(min-width: 768px) 300px, 256px"
          alt="La mascota de Atlas Tech Col con gorro de Navidad"
          className="w-full h-auto mix-blend-multiply mascot-bob"
          priority
        />
        <span
          aria-hidden="true"
          className="pixel-chip absolute bottom-[12%] -right-1 sm:right-0 bg-white px-2 py-1 font-pixel text-xs sm:text-sm text-emerald-700"
        >
          HO HO HO
        </span>
      </div>

      <div className="text-center md:text-left">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
          <span className="pixel-chip inline-flex items-center gap-2 bg-emerald-50 px-2.5 py-1 font-pixel text-xs sm:text-sm text-emerald-800 uppercase">
            <PixelIcon map={GIFT} colors={GIFT_COLORS} size={18} />
            {item.category}
          </span>
          <span className="text-xs text-neutral-500">{formatNewsDate(item)}</span>
        </div>

        <h2
          id={`${item.id}-titulo`}
          className="mt-4 text-3xl sm:text-5xl font-extrabold font-display text-neutral-900 tracking-tight leading-[1.1]"
        >
          ¡Feliz <span className="text-brand-emerald">Navidad</span> y feliz Año{' '}
          <span className="text-brand-emerald">Nuevo</span>!
        </h2>
        <p className="mt-3 text-lg sm:text-xl font-bold font-display text-neutral-800">
          les desea <span className="whitespace-nowrap">Atlas<span className="text-brand-emerald">Tech</span>Col</span>
        </p>

        <p className="mt-4 text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl mx-auto md:mx-0">{item.summary}</p>

        <div className="mt-6 flex flex-col gap-5 items-center md:items-start">
          {now < NEW_YEAR && <Countdown now={now} />}
          <p className="pixel-chip inline-flex items-center gap-2.5 bg-white px-3 py-2 font-pixel text-xs sm:text-sm text-neutral-900 leading-snug text-left">
            <PixelIcon map={HEART} colors={HEART_COLORS} size={21} />
            <span>
              Con cariño, el equipo de <span className="whitespace-nowrap">Atlas<span className="text-emerald-600">Tech</span>Col</span>
            </span>
          </p>
        </div>
      </div>
    </div>
  </article>
);

/** Tarjeta normal de una noticia (para las siguientes publicaciones). */
const NewsCard: React.FC<{ item: NewsItem }> = ({ item }) => (
  <article className="rounded-3xl border border-brand-border bg-white p-6 sm:p-8 shadow-card-soft">
    <div className="flex items-center gap-2">
      <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">{item.category}</span>
      <span className="text-xs text-neutral-500">{formatNewsDate(item)}</span>
    </div>
    <h2 className="mt-3 text-xl sm:text-2xl font-bold font-display text-neutral-900">{item.title}</h2>
    <p className="mt-2 text-neutral-600 leading-relaxed">{item.summary}</p>
  </article>
);

/** Cuando no hay noticias vigentes. */
const EmptyNews: React.FC = () => (
  <div className="rounded-3xl border border-brand-border bg-white p-8 sm:p-12 text-center">
    <Picture src="/mascota-atlas.webp" sizes="160px" alt="" className="w-32 sm:w-40 h-auto mx-auto mix-blend-multiply mascot-bob" />
    <h2 className="mt-4 text-2xl font-bold font-display text-neutral-900">Pronto publicaremos novedades</h2>
    <p className="mt-2 text-neutral-600 max-w-md mx-auto">
      Aquí contaremos los lanzamientos, proyectos y eventos de Atlas Tech Col.
    </p>
    <a
      href="/blog"
      className="mt-6 inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 transition-colors"
    >
      <BookOpen size={16} aria-hidden="true" />
      Mientras tanto, lee el blog
    </a>
  </div>
);

const NoticiasPage: React.FC = () => {
  const now = useNow();
  const visible = NEWS.filter((item) => isNewsVisible(item, now));

  return (
    <div className="min-h-screen bg-white text-neutral-700 flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-grow">
        <section className="border-b border-brand-border">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 sm:pt-16 sm:pb-10 text-center md:text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Noticias</p>
            <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold font-display text-neutral-900 tracking-tight">
              Lo nuevo en <span className="text-brand-emerald">AtlasTechCol</span>
            </h1>
            <p className="mt-3 text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto md:mx-0">
              Lanzamientos, proyectos, eventos y mensajes de nuestro equipo.
            </p>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
          {visible.length === 0 && <EmptyNews />}
          {visible.map((item) =>
            item.theme === 'navidad' ? <ChristmasCard key={item.id} item={item} now={now} /> : <NewsCard key={item.id} item={item} />,
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default NoticiasPage;
