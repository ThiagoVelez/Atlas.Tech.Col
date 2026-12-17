
import React from 'react';
import { Rocket, Star, Target, TrendingUp, Zap } from 'lucide-react';

const MissionVision: React.FC = () => {
  return (
    <section className="py-12 md:py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-black text-gray-900 mb-4">
            Nuestra Esencia
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Los valores y objetivos que nos impulsan a transformar el <span className="text-primary font-bold">ecosistema tecnológico</span> colombiano
          </p>
        </div>

        {/* Vision & Mission Cards */}
        <div className="grid md:grid-cols-2 gap-8 mb-16">
          {/* Mission Card */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5 rounded-3xl blur-xl group-hover:blur-2xl transition-all"></div>
            <div className="relative bg-white/80 backdrop-blur-lg border border-gray-200/50 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-500">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                  <Target size={30} className="text-emerald-700" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-black text-gray-900">Nuestra Misión</h3>
              </div>
              <p className="text-gray-700 leading-relaxed text-lg">
                Impulsar la innovación tecnológica en Colombia mediante el desarrollo de <span className="font-bold text-primary">páginas web modernas, análisis de datos con Power BI y plataformas de software web</span>, conectando soluciones inteligentes con necesidades reales.
              </p>
            </div>
          </div>

          {/* Vision Card */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5 rounded-3xl blur-xl group-hover:blur-2xl transition-all"></div>
            <div className="relative bg-white/80 backdrop-blur-lg border border-gray-200/50 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-500">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                  <Rocket size={30} className="text-emerald-700" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-black text-gray-900">Nuestra Visión</h3>
              </div>
              <p className="text-gray-700 leading-relaxed text-lg">
                Ser el referente líder en América Latina en <span className="font-bold text-primary">soluciones de software web, inteligencia de datos e inteligencia artificial</span>, transformando ideas en productos de alto impacto.
              </p>
            </div>
          </div>
        </div>

        {/* Strategic Objectives Section */}
        <div className="mt-20">
          <div className="text-center mb-12">
            <h3 className="text-3xl md:text-5xl font-black text-gray-900 mb-4">
              Objetivos Estratégicos
            </h3>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Nuestra hoja de ruta hacia la excelencia tecnológica y el impacto sostenible
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Short Term Objectives */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 rounded-3xl blur-lg group-hover:blur-xl transition-all"></div>
              <div className="relative bg-white border border-emerald-200/50 rounded-3xl p-6 shadow-lg hover:shadow-xl transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                    <Zap size={24} className="text-emerald-700" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xl font-black text-gray-900">Corto Plazo</h4>
                    <p className="text-sm text-gray-500 font-medium">2026 - 1 año</p>
                  </div>
                </div>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Implementar <span className="font-semibold">5 proyectos piloto</span> en empresas locales</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Establecer alianzas con <span className="font-semibold">3 universidades</span> de la región</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Capacitar a <span className="font-semibold">100+ profesionales</span> en tecnologías cloud</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Desarrollar <span className="font-semibold">3 soluciones propias</span> de automatización</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Medium Term Objectives */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-teal-500/10 to-teal-500/5 rounded-3xl blur-lg group-hover:blur-xl transition-all"></div>
              <div className="relative bg-white border border-teal-200/50 rounded-3xl p-6 shadow-lg hover:shadow-xl transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-teal-500/10 rounded-xl flex items-center justify-center">
                    <TrendingUp size={24} className="text-emerald-700" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xl font-black text-gray-900">Mediano Plazo</h4>
                    <p className="text-sm text-gray-500 font-medium">2027-2029 - 3 años</p>
                  </div>
                </div>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Consolidar presencia en <span className="font-semibold">5 ciudades principales</span> de Colombia</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Alcanzar <span className="font-semibold">50+ clientes activos</span> con soluciones implementadas</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Crear un <span className="font-semibold">hub de innovación</span> tecnológica en Cali</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Desarrollar <span className="font-semibold">plataforma SaaS</span> de alta disponibilidad</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Long Term Objectives */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5 rounded-3xl blur-lg group-hover:blur-xl transition-all"></div>
              <div className="relative bg-white border border-primary/30 rounded-3xl p-6 shadow-lg hover:shadow-xl transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Star size={24} className="text-emerald-700" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xl font-black text-gray-900">Largo Plazo</h4>
                    <p className="text-sm text-gray-500 font-medium">2030+ - 5 años</p>
                  </div>
                </div>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Ser el <span className="font-semibold">referente #1</span> en ingeniería de software del suroccidente colombiano</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Expandir operaciones a <span className="font-semibold">mercados internacionales</span> (LATAM)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Impactar <span className="font-semibold">200+ empresas</span> con transformación digital</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1 flex-shrink-0">✓</span>
                    <span className="text-base">Contribuir al <span className="font-semibold">ecosistema tech</span> con investigación e innovación</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MissionVision;
