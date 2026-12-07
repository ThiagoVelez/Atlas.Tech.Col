import React, { useEffect } from 'react';
import { AppWindow, ArrowRight, Check, ClipboardList, Code2, MessageSquare, Rocket, Sparkles } from 'lucide-react';
import { OFFER, offerPrice } from '../content/oferta';
import { Packages, ServicesGrid } from './HomeSections';
import { PageLayout, PRIMARY_BUTTON, SECONDARY_BUTTON } from './serviceUi';

/** Enlaces viejos (/servicios?app=...) abren la app en su nueva página, Aplicación Web. */
const useLegacyAppRedirect = () => {
  useEffect(() => {
    const app = new URLSearchParams(window.location.search).get('app');
    if (app && /^[a-z]{2,20}$/.test(app)) window.location.replace(`/aplicacion-web?app=${app}`);
  }, []);
};

const PROCESS = [
  { icon: MessageSquare, title: 'Conversamos', text: 'Una llamada corta para entender tu negocio, qué necesitas y para cuándo.' },
  { icon: ClipboardList, title: 'Propuesta clara', text: 'Te enviamos alcance, entregas y precio por escrito. Sin compromiso.' },
  { icon: Code2, title: 'Construimos por entregas', text: 'Ves avances reales cada pocos días y pides ajustes sobre la marcha.' },
  { icon: Rocket, title: 'Publicamos y acompañamos', text: 'Lo dejamos funcionando, te explicamos cómo usarlo y seguimos disponibles.' },
];

/** Oferta principal destacada al inicio de Servicios. */
const FeaturedOffer: React.FC = () => {
  const price = offerPrice();
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
      <a
        href={`/${OFFER.slug}`}
        className="group block rounded-3xl bg-slate-900 text-white overflow-hidden shadow-card-hover border border-slate-800 hover:border-brand-emerald transition-colors"
      >
        <div className="grid lg:grid-cols-[1.3fr_1fr]">
          <div className="p-7 sm:p-10 space-y-5">
            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-emerald/15 border border-brand-emerald/30 text-xs font-bold text-emerald-300 tracking-wide">
              <Sparkles size={13} aria-hidden="true" />
              OFERTA PARA NEGOCIOS LOCALES
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight">{OFFER.headline}</h2>
            <p className="text-slate-300 leading-relaxed max-w-xl">{OFFER.intro}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
              <span className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white group-hover:bg-emerald-500 transition-colors">
                Ver qué incluye
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
              <span className="text-sm text-slate-300">
                {price ? (
                  <>
                    Precio fijo: <strong className="text-white">{price}</strong>
                  </>
                ) : (
                  'Precio fijo, sin sorpresas'
                )}
              </span>
            </div>
          </div>
          <ul className="p-7 sm:p-10 lg:border-l border-t lg:border-t-0 border-white/10 bg-white/[0.03] grid sm:grid-cols-2 lg:grid-cols-1 gap-3 content-center">
            {OFFER.includes.slice(0, 5).map((item) => (
              <li key={item.title} className="flex items-start gap-3 text-sm">
                <span className="w-5 h-5 rounded-full bg-brand-emerald/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={13} aria-hidden="true" />
                </span>
                <span className="text-slate-200">{item.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </a>
    </section>
  );
};

export const ServiciosPage: React.FC = () => {
  useLegacyAppRedirect();

  return (
    <PageLayout>
      {/* Encabezado */}
      <section className="pt-14 pb-20 lg:pt-20 lg:pb-24 bg-gradient-to-b from-slate-50 via-white to-white light-tech-grid border-b border-brand-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Servicios</p>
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

      <FeaturedOffer />

      <ServicesGrid />

      {/* Cómo trabajamos */}
      <section className="py-16 md:py-20 border-t border-brand-border" aria-labelledby="proceso-titulo">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto mb-12 space-y-3 text-center">
            <p className="text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Cómo trabajamos</p>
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
                  En Aplicación Web tienes once apps demo que funcionan en tu navegador: cotizaciones en PDF, códigos QR, precios e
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
    </PageLayout>
  );
};

export default ServiciosPage;
