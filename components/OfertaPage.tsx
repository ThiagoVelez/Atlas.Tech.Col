import React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Clock,
  Globe,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { OFFER, offerPrice } from '../content/oferta';
import { ContactAboutLink, PageLayout, PRIMARY_BUTTON, SECONDARY_BUTTON } from './serviceUi';

const INCLUDE_ICONS: LucideIcon[] = [Globe, MapPin, MessageCircle, BadgeCheck, Search, Lock];

const CONTACT_MESSAGE =
  'Hola, quiero la oferta "Tu negocio en línea en 7 días".\n\nNombre del negocio:\nMunicipio:\n¿Ya tienes página web o ficha de Google? (sí/no):\n¿Qué vendes u ofreces?:';

/** Botón principal: abre el formulario con el asunto y un mensaje base ya escritos. */
const CtaButton: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <ContactAboutLink
    subject={OFFER.contactSubject}
    message={CONTACT_MESSAGE}
    notice="Completa los datos de tu negocio y envíalo. Te respondemos con el precio y una muestra."
    className={`${PRIMARY_BUTTON} gap-2 ${className}`}
  >
    {children}
  </ContactAboutLink>
);

/** Celular de ejemplo con la página de un negocio ficticio (solo ilustración). */
const PhoneMockup: React.FC = () => (
  <div className="relative mx-auto w-[260px] sm:w-[290px]" aria-hidden="true">
    <div className="absolute -inset-10 bg-emerald-200/50 blur-3xl rounded-full" />
    <div className="relative rounded-[2.6rem] bg-slate-900 p-3 shadow-2xl">
      <div className="rounded-[2rem] overflow-hidden bg-white">
        <div className="h-6 bg-white flex items-center justify-center">
          <span className="w-20 h-4 rounded-full bg-slate-900" />
        </div>
        <div className="bg-gradient-to-br from-amber-700 to-amber-500 px-5 pt-6 pb-8 text-white">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-80">La Unión, Valle</p>
          <p className="mt-1 font-display font-extrabold text-xl leading-tight">Panadería El Trigal</p>
          <p className="mt-1 text-xs opacity-90">Pan artesanal recién horneado desde las 5:00 a. m.</p>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white text-amber-800 px-3 py-1.5 text-[11px] font-bold">
            <MessageCircle size={12} /> Pedir por WhatsApp
          </span>
        </div>
        <div className="px-4 py-4 space-y-3 bg-white">
          <div className="grid grid-cols-3 gap-2">
            {['bg-amber-100', 'bg-orange-100', 'bg-yellow-100'].map((c) => (
              <span key={c} className={`h-14 rounded-xl ${c}`} />
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 p-3 space-y-1.5">
            <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
              <Clock size={11} className="text-emerald-600" /> Abierto hoy · 5:00 a. m. – 8:00 p. m.
            </p>
            <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
              <MapPin size={11} className="text-emerald-600" /> Calle 14 # 13-20, centro
            </p>
            <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
              <Phone size={11} className="text-emerald-600" /> 300 000 0000
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1">
              <Star size={11} className="text-amber-500 fill-amber-500" /> 4,8 en Google
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">“El mejor pan de la zona.”</p>
          </div>
        </div>
      </div>
    </div>
    <p className="relative mt-4 text-center text-xs text-slate-500">Ejemplo ilustrativo</p>
  </div>
);

export const OfertaPage: React.FC = () => {
  const price = offerPrice();

  return (
    <PageLayout>
      {/* Encabezado */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-[1.15fr_1fr] gap-12 items-center">
          <div className="space-y-6 text-center lg:text-left">
            <p className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm">
              <MapPin size={13} className="text-brand-emerald" aria-hidden="true" />
              PARA NEGOCIOS DEL VALLE DEL CAUCA
            </p>
            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold font-display text-slate-900 tracking-tight leading-[1.05]">
              Tu negocio en Google y en WhatsApp en{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
                {OFFER.days} días
              </span>
            </h1>
            <p className="text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">{OFFER.intro}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <CtaButton>
                Quiero mi página
                <ArrowRight size={16} aria-hidden="true" />
              </CtaButton>
              <a href="#incluye" className={SECONDARY_BUTTON}>
                Ver qué incluye
              </a>
            </div>
            <ul className="flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2 text-sm text-slate-600">
              {['Precio fijo', 'Lista en 7 días', 'Queda a tu nombre'].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check size={15} className="text-brand-emerald" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <PhoneMockup />
        </div>
      </section>

      {/* Qué incluye */}
      <section id="incluye" className="py-16 md:py-24 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto mb-12 space-y-3 text-center">
            <p className="pixel-eyebrow text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Qué incluye</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
              Todo lo que necesitas para que te encuentren
            </h2>
            <p className="text-slate-600 leading-relaxed">
              La mayoría de tus clientes te buscan primero en el celular. Esto hace que te encuentren, confíen y te escriban.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {OFFER.includes.map((item, i) => {
              const Icon = INCLUDE_ICONS[i % INCLUDE_ICONS.length];
              return (
                <div key={item.title} className="rounded-3xl border border-brand-border bg-white p-6 shadow-card-soft">
                  <span className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center mb-5">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className="font-display font-bold text-lg text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Para quién */}
      <section className="py-14 bg-slate-50/70 border-y border-brand-border light-dot-grid">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">Ideal para</h2>
          <ul className="flex flex-wrap justify-center gap-2.5">
            {OFFER.forWho.map((who) => (
              <li key={who} className="px-4 py-2 rounded-full bg-white border border-brand-border text-sm font-semibold text-slate-700 shadow-sm">
                {who}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Proceso */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto mb-12 space-y-3 text-center">
            <p className="pixel-eyebrow text-xs font-bold tracking-wider text-emerald-700 uppercase font-display">Cómo funciona</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">De la conversación a publicada en {OFFER.days} días</h2>
          </div>
          <ol className="grid md:grid-cols-4 gap-5 relative">
            {OFFER.steps.map((step) => (
              <li key={step.day} className="rounded-3xl border border-brand-border bg-white p-6 shadow-card-soft">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{step.day}</p>
                <h3 className="mt-2 font-display font-bold text-lg text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Precio y lo que necesitamos */}
      <section className="pb-16 md:pb-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 flex flex-col">
            <p className="text-xs font-bold tracking-wider uppercase text-emerald-300">Precio</p>
            {price ? (
              <>
                <p className="mt-3 font-display font-extrabold text-4xl sm:text-5xl">{price}</p>
                <p className="mt-2 text-slate-300">Pago único. Sin mensualidades obligatorias.</p>
              </>
            ) : (
              <>
                <p className="mt-3 font-display font-extrabold text-3xl sm:text-4xl">Precio fijo, sin sorpresas</p>
                <p className="mt-2 text-slate-300">
                  Escríbenos con los datos de tu negocio y te enviamos el precio y una muestra de cómo se vería tu página.
                </p>
              </>
            )}
            <ul className="mt-6 space-y-2.5 text-sm text-slate-200 flex-grow">
              {OFFER.includes.map((item) => (
                <li key={item.title} className="flex gap-2.5">
                  <Check size={16} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  {item.title}
                </li>
              ))}
            </ul>
            <CtaButton className="mt-8 w-full">
              {price ? 'Quiero mi página' : 'Pedir precio y muestra'}
              <ArrowRight size={16} aria-hidden="true" />
            </CtaButton>
          </div>
          <div className="rounded-3xl border border-brand-border bg-white p-8 sm:p-10 shadow-card-soft">
            <p className="text-xs font-bold tracking-wider uppercase text-emerald-700">Lo que necesitamos de ti</p>
            <h2 className="mt-3 font-display font-extrabold text-2xl text-slate-900">Solo la información de tu negocio</h2>
            <ul className="mt-6 space-y-3 text-slate-700">
              {OFFER.youProvide.map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center shrink-0">
                    <Check size={14} aria-hidden="true" />
                  </span>
                  <span className="text-sm leading-relaxed pt-0.5">{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-slate-500 leading-relaxed">
              ¿No tienes buenas fotos? Te decimos cómo tomarlas con tu celular para que se vean profesionales.
            </p>
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="py-16 md:py-20 bg-slate-50/70 border-t border-brand-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold font-display text-slate-900 tracking-tight text-center mb-10">Preguntas frecuentes</h2>
          <div className="space-y-3">
            {OFFER.faq.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-brand-border bg-white p-5 shadow-sm open:shadow-card-soft">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-bold text-slate-900">
                  {item.q}
                  <ChevronDown size={18} className="text-slate-400 transition-transform group-open:rotate-180 shrink-0" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-slate-600 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Cierre */}
      <section className="py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
            ¿Listo para que te encuentren?
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Cuéntanos de tu negocio. Te respondemos con el precio y una muestra, sin compromiso.
          </p>
          <CtaButton>
            Quiero mi página
            <ArrowRight size={16} aria-hidden="true" />
          </CtaButton>
        </div>
      </section>
    </PageLayout>
  );
};

export default OfertaPage;
