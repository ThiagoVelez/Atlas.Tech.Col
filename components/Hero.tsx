import React, { useState } from 'react';
import Picture from './Picture';
import PixelMascot from './PixelMascot';
import ScrambleText from './ScrambleText';
import { Zap, ArrowRight, X, Share2, ExternalLink } from 'lucide-react';
import { PROJECTS_COUNT, TOOLS_COUNT } from '../content/estadisticas';
import { useCoffeeWorksApps } from '../utils/useCoffeeWorksApps';

const HERO_ANSWERS = [
  'Desarrolladora de software a medida.',
  'Startup tecnológico en crecimiento.',
  'Casa de desarrollo de software vibecoding.',
  'Implementación de uso de Inteligencia Artificial.',
  'Análisis de datos y dashboards en Power BI.',
  'Tecnología para el avance desde el Valle del Cauca.',
];

const Hero: React.FC = () => {
  const [showSocialModal, setShowSocialModal] = useState(false);
  // Las cifras se calculan solas (ver content/estadisticas.ts); las apps de CoffeeWorks se leen de GitHub.
  const coffeeWorksApps = useCoffeeWorksApps();
  return (
    <>
      <section
        id="inicio"
        className="relative isolate min-h-[calc(100vh-5rem)] flex items-center py-12 lg:py-20 bg-gradient-to-b from-white/30 via-white/10 to-transparent light-tech-grid overflow-hidden"
      >
        {/* Luces animadas flotantes y orbes de gradiente tecnológico en fondo claro */}
        <div className="absolute -top-10 left-1/4 -translate-x-1/2 w-[520px] h-[520px] bg-emerald-200/40 rounded-full blur-[110px] pointer-events-none animate-glow-a"></div>
        <div className="absolute top-1/3 right-10 w-[480px] h-[480px] bg-emerald-300/25 rounded-full blur-[120px] pointer-events-none animate-glow-b"></div>
        <div className="absolute -bottom-10 left-1/3 w-[360px] h-[360px] bg-emerald-100/60 rounded-full blur-[90px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Contenido textual izquierdo */}
            <div className="lg:col-span-7 flex flex-col items-start space-y-6 text-left">
              {/* Pregunta fija y respuestas que rotan con efecto scramble */}
              <div className="relative flex flex-col items-start gap-4 w-full max-w-2xl">
                <div className="absolute -inset-4 bg-gradient-to-r from-emerald-100/70 via-emerald-50/60 to-transparent blur-2xl rounded-3xl -z-10 animate-glow-a"></div>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold font-display leading-[1.05] tracking-tight text-slate-900">
                  <Zap
                    className="inline-block align-baseline w-7 h-7 sm:w-10 sm:h-10 lg:w-12 lg:h-12 mr-2 -mb-0.5 text-brand-emerald fill-brand-emerald"
                    aria-hidden="true"
                  />
                  ¿QUÉ ES <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
                    ATLAS TECH COL
                  </span>
                  ?
                </h1>
                <p className="flex items-start gap-3 text-xl sm:text-2xl lg:text-3xl font-display font-semibold text-slate-700 leading-snug">
                  <span className="text-brand-emerald select-none" aria-hidden="true">›</span>
                  <ScrambleText phrases={HERO_ANSWERS} />
                </p>
              </div>

              {/* Titular secundario */}
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display leading-[1.1] tracking-tight text-slate-900">
                SOLUCIONES EN{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
                  SOFTWARE
                </span>{' '}
                &amp; TECH
              </h2>

              {/* Subtítulo descriptivo con sede en La Unión, Valle */}
              <p className="text-base sm:text-lg text-slate-600 max-w-xl font-normal leading-relaxed">
                Impulsamos la innovación digital desde La Unión, Valle del Cauca y Colombia mediante ingeniería de software, análisis de datos y desarrollo seguro a medida.
              </p>

              {/* Botones de acción principales */}
              <div className="flex flex-wrap items-center gap-4 pt-2 w-full sm:w-auto">
                <a
                  href="/contacto"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald hover:shadow-lg transition-all duration-300 group"
                >
                  <span>Contactar Ahora</span>
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                </a>

                <a
                  href="/que-hacemos"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-semibold text-sm bg-white border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/40 text-slate-800 transition-all duration-300 shadow-sm"
                >
                  <span>Ver proyectos</span>
                </a>

                <button
                  onClick={() => setShowSocialModal(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-3.5 rounded-xl font-semibold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all duration-300 shadow-sm"
                  title="Ver red social oficial"
                >
                  <Share2 className="w-4 h-4 mr-2 text-slate-600" />
                  <span>Redes</span>
                </button>
              </div>

              {/* Datos verificables: cada uno se puede comprobar en Qué hacemos o en GitHub */}
              <a
                href="/que-hacemos"
                className="group grid grid-cols-3 gap-6 pt-6 border-t border-slate-200/90 w-full max-w-md"
                aria-label={`Ver proyectos: ${PROJECTS_COUNT} proyectos con código en GitHub, ${TOOLS_COUNT} herramientas para probar en este sitio y ${coffeeWorksApps} aplicaciones en CoffeeWorks`}
              >
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900">{PROJECTS_COUNT}</p>
                  <p className="text-xs text-slate-500 font-medium">Proyectos con código en GitHub</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-display text-emerald-600">{TOOLS_COUNT}</p>
                  <p className="text-xs text-slate-500 font-medium">Herramientas para probar aquí</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900">{coffeeWorksApps}</p>
                  <p className="text-xs text-slate-500 font-medium group-hover:text-brand-emeraldDark">Apps en la suite CoffeeWorks</p>
                </div>
              </a>
            </div>

            {/* Columna visual derecha: mascota con diálogo pixel art */}
            <div className="lg:col-span-5 relative flex justify-center">
              <PixelMascot />
            </div>
          </div>
        </div>
      </section>

      {/* Modal de Redes Sociales: Únicamente Instagram */}
      {showSocialModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setShowSocialModal(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-brand-border">
            <button
              onClick={() => setShowSocialModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <div className="w-14 h-14 bg-emerald-50 text-brand-emerald rounded-2xl flex items-center justify-center mb-4 border border-emerald-200">
                <Share2 className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold font-display text-slate-900 mb-1">Conéctate con Nosotros</h3>
              <p className="text-xs font-bold text-brand-emeraldDark uppercase tracking-wider">
                Canal Oficial Atlas Tech Col
              </p>
            </div>

            <div className="space-y-3">
              <a
                href="https://www.instagram.com/atlas.tech.col/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-2xl border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/30 transition-all group shadow-sm"
              >
                <Picture
                  src="/instagram-icon.png"
                  sizes="40px"
                  alt=""
                  className="w-10 h-10 object-contain group-hover:scale-105 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-slate-900 text-sm">Instagram</p>
                  <p className="text-xs text-slate-500">@atlas.tech.col</p>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-brand-emerald transition-colors" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Hero;
