import React from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, ChevronDown, PlayCircle } from 'lucide-react';
import type { Service } from '../content/servicios';
import { SERVICES } from '../content/servicios';
import { POSTS } from '../content/blog';
import ScheduleCallButton from './ScheduleCallButton';
import { ContactAboutLink, PageLayout, PRIMARY_BUTTON, SECONDARY_BUTTON, SERVICE_ICONS, SERVICE_TONES } from './serviceUi';

const ServiceDetailPage: React.FC<{ service: Service }> = ({ service }) => {
  const Icon = SERVICE_ICONS[service.icon];
  const related = POSTS.filter((p) => p.service === service.slug);
  const others = SERVICES.filter((s) => s.slug !== service.slug);
  const contactMessage = `Hola, me interesa el servicio de ${service.name}.\n\nMi negocio / proyecto: \nLo que necesito resolver: `;

  return (
    <PageLayout>
      {/* Encabezado */}
      <section className="relative py-14 sm:py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 light-tech-grid border-b border-brand-border overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <a href="/servicios" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-emeraldDark mb-8">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Todos los servicios
          </a>
          <div className="flex flex-col items-start gap-5">
            <span className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold tracking-wide ${SERVICE_TONES[service.icon]}`}>
              <Icon className="w-4 h-4" aria-hidden={true} />
              {service.name.toUpperCase()}
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display leading-[1.05] tracking-tight text-slate-900 max-w-4xl">
              {service.headline}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-3xl leading-relaxed">{service.intro}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <ContactAboutLink subject={service.contactSubject} message={contactMessage} className={`${PRIMARY_BUTTON} group`}>
                <span>Pedir cotización</span>
                <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </ContactAboutLink>
              <ScheduleCallButton className={SECONDARY_BUTTON} context={service.name} />
            </div>
          </div>
        </div>
      </section>

      {/* ¿Es para ti? */}
      <section className="py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1fr_1.2fr] gap-10 lg:gap-16">
          <div className="space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">¿Es para ti?</h2>
            <p className="text-slate-600 leading-relaxed">Este servicio encaja si te identificas con alguna de estas situaciones.</p>
          </div>
          <ul className="space-y-3">
            {service.forWho.map((item) => (
              <li key={item} className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-brand-border">
                <CheckCircle2 className="w-5 h-5 text-brand-emerald shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-slate-700">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Qué incluye */}
      <section className="py-14 sm:py-20 bg-slate-50/70 border-y border-brand-border light-dot-grid">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight mb-8">Qué incluye</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {service.deliverables.map((d) => (
              <div key={d.title} className="bg-white rounded-2xl p-6 border border-brand-border shadow-card-soft">
                <h3 className="font-display font-bold text-lg text-slate-900 mb-1.5">{d.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{d.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">Tecnologías</span>
            {service.stack.map((t) => (
              <span key={t} className="px-3 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-slate-700">
                {t}
              </span>
            ))}
          </div>
          {service.demo && (
            <a
              href={`/aplicacion-web?app=${service.demo.app}`}
              className="mt-8 inline-flex items-center gap-2 font-bold text-sm text-brand-emeraldDark hover:underline underline-offset-4"
            >
              <PlayCircle className="w-5 h-5" aria-hidden="true" />
              {service.demo.label}
            </a>
          )}
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="py-14 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight mb-6">Preguntas frecuentes</h2>
          <div className="space-y-3">
            {service.faq.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-brand-border bg-white open:shadow-card-soft">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-5 font-semibold text-slate-900">
                  {f.q}
                  <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180 shrink-0" aria-hidden="true" />
                </summary>
                <p className="px-5 pb-5 -mt-1 text-slate-600 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Artículos relacionados */}
      {related.length > 0 && (
        <section className="pb-14 sm:pb-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-xl font-extrabold font-display text-slate-900 mb-4">Para leer antes de decidir</h2>
            <ul className="space-y-3">
              {related.map((p) => (
                <li key={p.slug}>
                  <a
                    href={`/blog/${p.slug}`}
                    className="flex items-center justify-between gap-4 p-5 rounded-2xl border border-brand-border hover:border-brand-emerald bg-white transition-colors group"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-brand-emeraldDark">{p.title}</span>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-brand-emerald shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Cierre y otros servicios */}
      <section className="py-14 sm:py-20 bg-gradient-to-b from-slate-50 to-emerald-50/40 border-t border-brand-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-5 mb-14">
            <h2 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">Hablemos de tu proyecto</h2>
            <p className="text-slate-600 max-w-xl mx-auto">Te respondemos con una propuesta clara, por entregas y sin compromiso.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <ContactAboutLink subject={service.contactSubject} message={contactMessage} className={PRIMARY_BUTTON}>
                Pedir cotización
              </ContactAboutLink>
              <ScheduleCallButton className={SECONDARY_BUTTON} context={service.name} />
            </div>
          </div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Otros servicios</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {others.map((s) => {
              const OtherIcon = SERVICE_ICONS[s.icon];
              return (
                <a
                  key={s.slug}
                  href={`/servicios/${s.slug}`}
                  className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-brand-border hover:border-brand-emerald transition-colors group"
                >
                  <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${SERVICE_TONES[s.icon]}`}>
                    <OtherIcon className="w-4 h-4" aria-hidden={true} />
                  </span>
                  <span className="text-sm font-semibold text-slate-800 group-hover:text-brand-emeraldDark">{s.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </PageLayout>
  );
};

export default ServiceDetailPage;
