import React, { useEffect } from 'react';
import { AppWindow, ArrowRight, BarChart3, Check, ClipboardList, Code2, Clock, MessageSquare, Palette, Rocket, Sparkles, Sprout, Users } from 'lucide-react';
import { OFFER } from '../content/oferta';
import { GENERAL_MESSAGE } from '../content/mensaje';
import { Packages, ServicesGrid } from './HomeSections';
import { PageLayout, PRIMARY_BUTTON, SECONDARY_BUTTON } from './serviceUi';

/** Enlaces viejos (/servicios?app=...) abren la app en su nueva página, Aplicación Web. */
const useLegacyAppRedirect = () => {
  useEffect(() => {
    const app = new URLSearchParams(window.location.search).get('app');
    if (app && /^[a-z]{2,20}$/.test(app)) window.location.replace(`/aplicacion-web?app=${app}`);
  }, []);
};

/** Llegar desde otra página a /servicios#trabaja-con-nosotros: la página se carga después del clic. */
const useScrollToHash = () => {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id || id.startsWith('/')) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120);
    return () => window.clearTimeout(t);
  }, []);
};

/** Áreas en las que buscaremos gente cuando abramos convocatorias. */
const ROLES = [
  { icon: Code2, title: 'Desarrollo web y apps', text: 'React, TypeScript, Kotlin y bases de datos.' },
  { icon: BarChart3, title: 'Datos y tableros', text: 'Power BI, Excel avanzado, SQL y limpieza de datos.' },
  { icon: Palette, title: 'Diseño y contenido', text: 'Interfaces, pixel art, redes y material para clientes.' },
  { icon: Sprout, title: 'AgroTech en campo', text: 'Acompañar fincas y asociaciones del Valle del Cauca.' },
];

/** Trabaja con nosotros: aún sin convocatorias abiertas, con cartel de "Próximamente". */
const WorkWithUs: React.FC = () => (
  <section id="trabaja-con-nosotros" className="py-16 md:py-20 scroll-mt-24" aria-labelledby="trabaja-titulo">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2rem] liquid-glass p-7 sm:p-10 lg:p-12">
        <div className="pixel-strip absolute inset-x-0 top-0 opacity-80" aria-hidden="true" />
        <div className="grid lg:grid-cols-5 gap-10 items-start">
          <div className="lg:col-span-2 space-y-5">
            <span className="pixel-badge inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider">
              <Clock size={14} className="text-brand-emerald" aria-hidden="true" />
              Próximamente
            </span>
            <p className="pixel-eyebrow text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Trabaja con nosotros</p>
            <h2 id="trabaja-titulo" className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
              Construye tecnología desde el Valle
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Estamos preparando nuestras primeras convocatorias para practicantes y freelancers. Muy pronto podrás postularte
              desde aquí.
            </p>
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 lg:max-w-xs">
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-slate-200 text-slate-500 cursor-not-allowed whitespace-nowrap"
              >
                <Users size={16} aria-hidden="true" />
                Postulaciones muy pronto
              </button>
              <a href="/contacto" className={`${SECONDARY_BUTTON} gap-2 whitespace-nowrap`}>
                Avísame cuando abran
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <ul className="lg:col-span-3 grid sm:grid-cols-2 gap-4" aria-label="Áreas en las que buscaremos personas">
            {ROLES.map((role) => (
              <li key={role.title} className="relative rounded-2xl border border-white/90 bg-white/60 p-5">
                <span className="absolute right-4 top-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Pronto</span>
                <span className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center mb-4">
                  <role.icon size={18} aria-hidden="true" />
                </span>
                <h3 className="font-display font-bold text-slate-900 mb-1">{role.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{role.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </section>
);

const PROCESS = [
  { icon: MessageSquare, title: 'Conversamos', text: 'Una llamada corta para entender tu negocio, qué necesitas y para cuándo.' },
  { icon: ClipboardList, title: 'Propuesta clara', text: 'Te enviamos alcance, entregas y precio por escrito. Sin compromiso.' },
  { icon: Code2, title: 'Construimos por entregas', text: 'Ves avances reales cada pocos días y pides ajustes sobre la marcha.' },
  { icon: Rocket, title: 'Publicamos y acompañamos', text: 'Lo dejamos funcionando, te explicamos cómo usarlo y seguimos disponibles.' },
];

/**
 * Tarjeta destacada al inicio de Servicios, sobre fondo claro como el resto del sitio.
 * Muestra el mismo mensaje general que la cinta del inicio (content/mensaje.ts).
 */
const FeaturedMessage: React.FC = () => (
  <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10" aria-labelledby="mensaje-titulo">
    <div className="rounded-3xl bg-white border border-brand-border shadow-card-hover overflow-hidden">
      <div className="grid lg:grid-cols-[1.3fr_1fr]">
        <div className="p-7 sm:p-10 space-y-5">
          <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 tracking-wide uppercase">
            <Sparkles size={13} aria-hidden="true" />
            {GENERAL_MESSAGE.eyebrow}
          </p>
          <h2 id="mensaje-titulo" className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-slate-900">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
              {GENERAL_MESSAGE.tagline}
            </span>{' '}
            para hacer crecer tu negocio
          </h2>
          <p className="text-slate-600 leading-relaxed max-w-xl">
            Desde tu primera página web hasta software a la medida, tableros de datos e inteligencia artificial. Te decimos el
            precio antes de empezar y seguimos contigo después de entregar.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <a href="/contacto" className={`${PRIMARY_BUTTON} gap-2`}>
              Cotiza tu proyecto
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a href="/servicios#servicios-titulo" className={SECONDARY_BUTTON}>
              Ver todos los servicios
            </a>
          </div>
        </div>
        <div className="p-7 sm:p-10 lg:border-l border-t lg:border-t-0 border-brand-border bg-gradient-to-b from-emerald-50/60 to-white space-y-5 content-center">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {GENERAL_MESSAGE.services.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={13} aria-hidden="true" />
                </span>
                <span className="text-slate-800 font-medium">{item}</span>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-2 pt-1">
            {GENERAL_MESSAGE.promises.map((item) => (
              <li
                key={item}
                className="inline-flex items-center px-3 py-1.5 rounded-full border border-emerald-200 bg-white text-xs font-semibold text-emerald-800"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </section>
);

export const ServiciosPage: React.FC = () => {
  useLegacyAppRedirect();
  useScrollToHash();

  return (
    <PageLayout>
      {/* Encabezado */}
      <section className="pt-14 pb-20 lg:pt-20 lg:pb-24 bg-gradient-to-b from-white/30 via-white/10 to-transparent light-tech-grid border-b border-white/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <p className="pixel-eyebrow text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Servicios</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Tecnología a la medida de{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">tu negocio</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Páginas web, tableros de datos, automatización y software para el campo. Desde La Unión, Valle del Cauca, para negocios
            de toda Colombia.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <a href={`/${OFFER.slug}`} className={`${PRIMARY_BUTTON} gap-2`}>
              {OFFER.shortName}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a href="/contacto" className={SECONDARY_BUTTON}>
              Cotizar otro proyecto
            </a>
          </div>
        </div>
      </section>

      <FeaturedMessage />

      <ServicesGrid />

      {/* Cómo trabajamos */}
      <section className="py-16 md:py-20 border-t border-brand-border" aria-labelledby="proceso-titulo">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto mb-12 space-y-3 text-center">
            <p className="pixel-eyebrow text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Cómo trabajamos</p>
            <h2 id="proceso-titulo" className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
              Claro desde el primer día
            </h2>
          </div>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROCESS.map((step, i) => (
              <li key={step.title} className="rounded-3xl border border-brand-border bg-white p-6 shadow-card-soft">
                <div className="flex items-center justify-between mb-5">
                  <span className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center">
                    <step.icon size={20} aria-hidden="true" />
                  </span>
                  <span className="font-display font-extrabold text-3xl text-slate-200" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 mb-2">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Packages />

      {/* Demos en Aplicación Web */}
      <section className="py-14 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-brand-border bg-white shadow-card-soft p-7 sm:p-10 flex flex-col md:flex-row md:items-center gap-6 justify-between">
            <div className="flex items-start gap-4">
              <span className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <AppWindow size={22} aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900">Prueba antes de decidir</h2>
                <p className="text-slate-600 leading-relaxed">
                  En Aplicación Web tienes apps que funcionan en tu navegador: cotizaciones en PDF, códigos QR, precios e
                  IVA, datos, AgroTech y más.
                </p>
              </div>
            </div>
            <a href="/aplicacion-web" className={`${SECONDARY_BUTTON} gap-2 shrink-0`}>
              Abrir Aplicación Web
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <WorkWithUs />
    </PageLayout>
  );
};

export default ServiciosPage;
