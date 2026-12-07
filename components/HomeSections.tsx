import React from 'react';
import { ArrowRight, ArrowUpRight, Check, Github, Quote, Sprout, Tractor, WifiOff, Calculator, LineChart } from 'lucide-react';
import { SERVICES } from '../content/servicios';
import { CASE_STUDIES } from '../content/casos';
import { PACKAGES, packageFromPrice } from '../content/paquetes';
import { TESTIMONIALS } from '../content/negocio';
import { POSTS } from '../content/blog';
import { OFFER } from '../content/oferta';
import ScheduleCallButton from './ScheduleCallButton';
import { ContactAboutLink, PRIMARY_BUTTON, SECONDARY_BUTTON, SERVICE_ICONS, SERVICE_TONES } from './serviceUi';

const SectionHeader: React.FC<{ eyebrow: string; title: string; text?: string; center?: boolean }> = ({ eyebrow, title, text, center = true }) => (
  <div className={`max-w-2xl mb-12 space-y-3 ${center ? 'mx-auto text-center' : ''}`}>
    <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">{eyebrow}</p>
    <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">{title}</h2>
    {text && <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{text}</p>}
  </div>
);

/** Oferta principal para negocios locales, justo después del encabezado del inicio. */
export const OfferBand: React.FC = () => (
  <section className="py-10 sm:py-14" aria-labelledby="oferta-inicio">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <a
        href={`/${OFFER.slug}`}
        className="group grid md:grid-cols-[1fr_auto] gap-6 items-center rounded-3xl bg-slate-900 text-white p-7 sm:p-10 border border-slate-800 hover:border-brand-emerald shadow-card-hover transition-colors"
      >
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-wider uppercase text-emerald-300">Oferta para negocios locales</p>
          <h2 id="oferta-inicio" className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight">
            {OFFER.headline}
          </h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
            {['Página web', 'Ficha de Google Maps', 'Botón de WhatsApp', 'Dominio a tu nombre', 'Precio fijo'].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <span className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white group-hover:bg-emerald-500 transition-colors whitespace-nowrap">
          Ver la oferta
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </a>
    </div>
  </section>
);

/** Tarjetas que llevan a cada página de servicio (también ayudan a Google a descubrirlas). */
export const ServicesGrid: React.FC = () => (
  <section className="py-16 md:py-24" aria-labelledby="servicios-titulo">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto mb-12 space-y-3 text-center">
        <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Servicios</p>
        <h2 id="servicios-titulo" className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
          Lo que podemos construir para ti
        </h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">Elige un servicio para ver qué incluye, para quién es y cómo trabajamos.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {SERVICES.map((s) => {
          const Icon = SERVICE_ICONS[s.icon];
          return (
            <a
              key={s.slug}
              href={`/servicios/${s.slug}`}
              className="group bg-white rounded-3xl p-6 border border-brand-border hover:border-brand-emerald shadow-card-soft hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 flex flex-col"
            >
              <span className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-5 ${SERVICE_TONES[s.icon]}`}>
                <Icon className="w-6 h-6" aria-hidden={true} />
              </span>
              <h3 className="font-display font-bold text-lg text-slate-900 group-hover:text-brand-emeraldDark mb-2">{s.name}</h3>
              <p className="text-sm text-slate-600 leading-relaxed flex-grow">{s.short}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                Ver servicio <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          );
        })}
      </div>
    </div>
  </section>
);

/** Casos de proyectos reales y, si existen, testimonios reales de clientes. */
export const CaseStudies: React.FC = () => (
  <section className="py-16 md:py-24 bg-white relative overflow-hidden border-y border-brand-border">
    <div className="absolute -top-24 right-0 w-[420px] h-[420px] bg-emerald-100/60 rounded-full blur-[110px] pointer-events-none" aria-hidden="true"></div>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-2xl mb-12 space-y-3">
        <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Casos</p>
        <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">Problemas reales, software que funciona</h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Tres proyectos con su código publicado: qué problema resuelven y qué hace el sistema.
        </p>
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        {CASE_STUDIES.map((c) => (
          <article key={c.id} className="rounded-3xl bg-white border border-brand-border shadow-card-soft hover:shadow-card-hover hover:border-emerald-300 transition-all duration-300 p-6 sm:p-7 flex flex-col">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">{c.sector}</p>
            <h3 className="font-display font-bold text-xl text-slate-900 mb-4">{c.name}</h3>
            <dl className="space-y-4 text-sm leading-relaxed flex-grow">
              <div>
                <dt className="font-semibold text-slate-900 mb-1">Reto</dt>
                <dd className="text-slate-600">{c.challenge}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900 mb-1">Solución</dt>
                <dd className="text-slate-600">{c.solution}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900 mb-1.5">Lo que logra</dt>
                <dd>
                  <ul className="space-y-1.5">
                    {c.results.map((r) => (
                      <li key={r} className="flex gap-2 text-slate-700">
                        <Check className="w-4 h-4 text-brand-emerald shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">{c.note}</span>
              <a
                href={c.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-brand-emeraldDark shrink-0"
              >
                <Github className="w-4 h-4" aria-hidden="true" /> Código
              </a>
            </div>
          </article>
        ))}
      </div>

      {TESTIMONIALS.length > 0 && (
        <div className="mt-14 grid md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="rounded-3xl bg-slate-50 border border-brand-border text-slate-700 p-7">
              <Quote className="w-6 h-6 text-brand-emerald mb-3" aria-hidden="true" />
              <blockquote className="text-base leading-relaxed text-slate-800">“{t.quote}”</blockquote>
              <figcaption className="mt-4 text-sm">
                <span className="font-bold text-slate-900">{t.name}</span>
                <span className="text-slate-500"> · {t.role}{t.city ? ` · ${t.city}` : ''}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <a href="/que-hacemos" className="mt-10 inline-flex items-center gap-2 text-sm font-bold text-brand-emeraldDark hover:underline underline-offset-4">
        Ver todos los proyectos <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </div>
  </section>
);

/** Paquetes de referencia. Muestran "Desde $X" solo cuando hay precios configurados. */
export const Packages: React.FC = () => (
  <section className="py-16 md:py-24 bg-slate-50/70 border-y border-brand-border light-dot-grid" id="paquetes">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="Paquetes"
        title="Encuentra el punto de partida"
        text="Cada proyecto se cotiza a medida, pero estos paquetes te ayudan a ubicarte. La cotización no tiene costo."
      />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {PACKAGES.map((p) => {
          const price = packageFromPrice(p.id);
          return (
            <div
              key={p.id}
              className={`relative rounded-3xl p-6 flex flex-col bg-white ${
                p.highlight ? 'border-2 border-brand-emerald shadow-card-hover' : 'border border-brand-border shadow-card-soft'
              }`}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-6 px-3 py-1 rounded-full bg-brand-emerald text-white text-[11px] font-bold tracking-wide">
                  RECOMENDADO
                </span>
              )}
              <h3 className="font-display font-bold text-xl text-slate-900">{p.name}</h3>
              <p className="text-sm text-slate-600 mt-1.5 mb-5 leading-relaxed">{p.forWho}</p>
              <p className="font-display font-extrabold text-2xl text-slate-900 mb-5">{price ?? 'Cotización sin costo'}</p>
              <ul className="space-y-2 text-sm text-slate-700 flex-grow">
                {p.includes.map((i) => (
                  <li key={i} className="flex gap-2">
                    <Check className="w-4 h-4 text-brand-emerald shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{i}</span>
                  </li>
                ))}
              </ul>
              <ContactAboutLink
                subject="Desarrollo de Páginas Web & Software Web"
                message={`Hola, me interesa el paquete "${p.name}".\n\nMi negocio: \nLo que necesito: `}
                className={`mt-6 w-full ${p.highlight ? PRIMARY_BUTTON : SECONDARY_BUTTON}`}
              >
                Cotizar este paquete
              </ContactAboutLink>
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-center text-sm text-slate-600">
        ¿Quieres armarlo tú mismo?{' '}
        <a href="/aplicacion-web?app=cotizador" className="font-bold text-brand-emeraldDark hover:underline underline-offset-4">
          Usa el cotizador en línea
        </a>{' '}
        o{' '}
        <ScheduleCallButton className="inline-flex items-center font-bold text-brand-emeraldDark hover:underline underline-offset-4" label="agenda una llamada gratis" />
        .
      </p>
    </div>
  </section>
);

const AGRO_POINTS = [
  { icon: WifiOff, title: 'Funciona sin señal', text: 'Registros en el lote que se sincronizan al volver la conexión.' },
  { icon: Calculator, title: 'Costo por lote y por animal', text: 'Sabes cuánto te cuesta producir y qué deja ganancia.' },
  { icon: Tractor, title: 'Cultivos y ganadería', text: 'Labores, pesajes, sanidad, cosechas y producción.' },
  { icon: LineChart, title: 'Tableros para la asociación', text: 'Información de varios productores en un solo lugar.' },
];

/** Franja de la línea AgroTech Valle. */
export const AgroTechBand: React.FC = () => (
  <section className="py-16 md:py-24 bg-gradient-to-br from-lime-50 via-white to-emerald-50 border-b border-brand-border overflow-hidden">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
      <div className="space-y-5">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lime-100 border border-lime-300 text-xs font-bold text-lime-800 tracking-wide">
          <Sprout className="w-4 h-4" aria-hidden="true" /> AGROTECH VALLE
        </span>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-slate-900 tracking-tight leading-tight">
          Software hecho para el campo del Valle del Cauca
        </h2>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          Nacimos en La Unión, entre cultivos y fincas. Por eso tenemos una línea propia para el sector agropecuario: herramientas simples para
          productores, fincas y asociaciones.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <a href="/servicios/agrotech" className={`${PRIMARY_BUTTON} group`}>
            Conocer AgroTech Valle
            <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </a>
          <a href="/aplicacion-web?app=agrotech" className={SECONDARY_BUTTON}>
            Probar la demo gratis
          </a>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {AGRO_POINTS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-white rounded-2xl p-5 border border-lime-200 shadow-card-soft">
            <Icon className="w-6 h-6 text-lime-700 mb-3" aria-hidden="true" />
            <h3 className="font-display font-bold text-slate-900 mb-1">{title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const dateFormat = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const formatPostDate = (iso: string) => dateFormat.format(new Date(`${iso}T00:00:00Z`));

/** Últimos artículos del blog. */
export const LatestPosts: React.FC = () => (
  <section className="py-16 md:py-24">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Blog</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">Guías para decidir mejor</h2>
        </div>
        <a href="/blog" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-emeraldDark hover:underline underline-offset-4">
          Ver todos los artículos <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>
      <PostGrid posts={POSTS.slice(0, 3)} />
    </div>
  </section>
);

export const PostGrid: React.FC<{ posts: typeof POSTS }> = ({ posts }) => (
  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
    {posts.map((p) => (
      <a
        key={p.slug}
        href={`/blog/${p.slug}`}
        className="group rounded-3xl border border-brand-border bg-white p-6 sm:p-7 hover:border-brand-emerald shadow-card-soft hover:shadow-card-hover transition-all flex flex-col"
      >
        <div className="flex flex-wrap gap-2 mb-4">
          {p.tags.map((t) => (
            <span key={t} className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold">
              {t}
            </span>
          ))}
        </div>
        <h3 className="font-display font-bold text-xl text-slate-900 group-hover:text-brand-emeraldDark leading-snug mb-3">{p.title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed flex-grow">{p.description}</p>
        <p className="mt-5 text-xs text-slate-500">
          <time dateTime={p.date}>{formatPostDate(p.date)}</time> · {p.readMinutes} min de lectura
        </p>
      </a>
    ))}
  </div>
);
