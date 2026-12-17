import React from 'react';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import ScheduleCallButton from './ScheduleCallButton';

export const CTA: React.FC = () => {
  return (
    <section className="py-24 bg-gradient-to-b from-slate-50 to-emerald-50/40 relative light-dot-grid border-t border-b border-brand-border overflow-hidden">
      {/* Glow central decorativo */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-100/40 via-green-100/30 to-emerald-100/40 pointer-events-none"></div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-8">
        {/* Tag de Alianza */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-emerald-300 text-xs font-bold text-emerald-800 tracking-wide shadow-sm">
          <ShieldCheck className="w-4 h-4 text-brand-emerald" />
          <span>ALIANZA TECNOLÓGICA</span>
        </div>

        {/* Título de Alto Impacto */}
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-slate-900 tracking-tight leading-tight">
          ¿Tu negocio está listo para el siguiente{' '}
          <span className="text-brand-emerald underline decoration-emerald-300 decoration-4 underline-offset-8">
            nivel
          </span>
          ?
        </h2>

        {/* Subtítulo */}
        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
          No somos solo desarrolladores, somos tus socios estratégicos en la era de la inteligencia digital y los datos.
        </p>

        {/* Botón de Acción Principal hacia /contacto */}
        <div className="pt-4 flex flex-wrap justify-center gap-4">
          <a
            href="/contacto"
            className="inline-flex items-center justify-center px-10 py-4 rounded-2xl font-extrabold text-base bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5 group"
          >
            <span>Empezar Ahora</span>
            <ArrowRight className="w-5 h-5 ml-2.5 transition-transform group-hover:translate-x-1" />
          </a>
          <ScheduleCallButton className="inline-flex items-center justify-center px-8 py-4 rounded-2xl font-bold text-base bg-white border border-brand-border hover:border-brand-emerald text-slate-800 shadow-sm transition-all duration-300" />
        </div>
      </div>
    </section>
  );
};

export default CTA;
