import React, { useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Target,
  Compass,
  CheckCircle2,
  MapPin,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  Zap,
  TrendingUp,
  Award
} from 'lucide-react';

interface CityData {
  id: string;
  name: string;
  tag: string;
  role: string;
  image: string;
  title: string;
  description: string;
  detailedInfo: string;
  points: string[];
}

export const NosotrosPage: React.FC = () => {
  const [selectedCityId, setSelectedCityId] = useState<string>('la-union');

  const citiesData: CityData[] = [
    {
      id: 'la-union',
      name: 'La Unión',
      tag: 'Sede Principal',
      role: 'Sede Central Valle del Cauca',
      image: '/la-union.jpg',
      title: 'La Unión & Sede Central Valle',
      description: 'La Unión, Valle del Cauca, Colombia - Base de operaciones principal y núcleo de desarrollo de software.',
      detailedInfo: 'La Unión representa la sede principal y el corazón de Atlas Tech Col. Desde aquí articulamos el desarrollo de software seguro a medida, arquitectura cloud, soluciones agroindustriales y automatización con impacto directo en el tejido empresarial del suroccidente colombiano y todo el país.',
      points: ['Sede principal de operaciones', 'Ingeniería y arquitectura cloud', 'Desarrollo seguro a medida']
    },
    {
      id: 'cali',
      name: 'Cali',
      tag: 'Distrito Valle',
      role: 'Ecosistema Empresarial',
      image: '/cali.png',
      title: 'Cali & Hub Regional Valle',
      description: 'Capital del Valle del Cauca - Conexión estratégica empresarial y expansión comercial en el suroccidente.',
      detailedInfo: 'Cali constituye nuestro principal nodo de relacionamiento corporativo en el Valle del Cauca, facilitando la integración de soluciones digitales avanzadas con el sector productivo e industrial de la región.',
      points: ['Conexión corporativa regional', 'Ecosistema empresarial dinámico', 'Alianzas tecnológicas activas']
    },
    {
      id: 'medellin',
      name: 'Medellín',
      tag: 'Hub Antioquia',
      role: 'Capital de Innovación',
      image: '/medellin.png',
      title: 'Medellín & Hub Antioquia',
      description: 'Distrito de Ciencia, Tecnología e Innovación con ecosistema emprendedor líder en la región.',
      detailedInfo: 'Medellín se consolida como referente de evolución tecnológica en América Latina. Integramos soluciones cloud y arquitecturas distribuidas con su robusta red de startups y corporaciones en crecimiento.',
      points: ['Ecosistema de innovación líder', 'Comunidad tech de alto impacto', 'Alianzas tecnológicas activas']
    },
    {
      id: 'bogota',
      name: 'Bogotá',
      tag: 'Capital',
      role: 'Centro Económico Corporativo',
      image: '/bogota.png',
      title: 'Bogotá D.C. & Red Corporativa',
      description: 'Como capital y centro económico de Colombia, concentra las principales empresas del país.',
      detailedInfo: 'Como capital y centro económico de Colombia, Bogotá concentra las principales empresas del país y ofrece el mayor mercado para soluciones tecnológicas. Su diversidad empresarial y escala la hacen fundamental para nuestra estrategia de expansión nacional.',
      points: ['Mayor mercado empresarial', 'Centro económico nacional', 'Diversidad de industrias']
    },
    {
      id: 'pereira',
      name: 'Pereira',
      tag: 'Eje Cafetero',
      role: 'Nodo Estratégico',
      image: '/pereira.png',
      title: 'Pereira & Eje Cafetero',
      description: 'Corazón del Eje Cafetero - Hub tecnológico emergente con alta conectividad y demanda de soluciones cloud.',
      detailedInfo: 'Pereira emerge como un polo digital estratégico que une tradición productiva agroindustrial con digitalización avanzada, facilitando la adopción de tecnologías de automatización y gestión en la nube.',
      points: ['Ubicación geoestratégica', 'Demanda en modernización agroindustrial', 'Creciente talento técnico']
    },
    {
      id: 'armenia',
      name: 'Armenia',
      tag: 'Quindío',
      role: 'Cultura & Modernización',
      image: '/armenia.png',
      title: 'Armenia & Corredor Quindío',
      description: 'Fusión entre vocación cafetera, logística y aceleración de capacidades tecnológicas locales.',
      detailedInfo: 'Armenia impulsa la transformación digital en sectores de servicios, turismo y agricultura de valor agregado, donde nuestras plataformas modulares generan optimizaciones operacionales medibles.',
      points: ['Apertura a la innovación digital', 'Sector de servicios en expansión', 'Eficiencia y automatización']
    },
    {
      id: 'manizales',
      name: 'Manizales',
      tag: 'Caldas',
      role: 'Polo Académico & I+D',
      image: '/manizales.png',
      title: 'Manizales & Distrito Universitario',
      description: 'Epicentro universitario con alta generación de conocimiento técnico y talento especializado.',
      detailedInfo: 'Manizales se destaca por su sólida tradición académica e investigativa. Fomentamos vínculos de transferencia técnica para el desarrollo de software seguro y arquitectura de datos con estándares internacionales.',
      points: ['Tradición universitaria destacada', 'Semillero de talento en ingeniería', 'Investigación y desarrollo aplicada']
    }
  ];

  const activeCity = citiesData.find((c) => c.id === selectedCityId) || citiesData[0];

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-brand-emerald/20 selection:text-brand-dark">
      {/* Header Sticky con Tema Blanco de Stitch, Logo Agrandado y Col del mismo tamaño */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-brand-border/90 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shadow-sm"
            >
              <ArrowLeft size={16} />
              <span>Volver al Inicio</span>
            </a>
            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
            <a href="/" className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white border border-brand-border flex items-center justify-center p-2 shadow-sm">
                <img src="/LogoAC.png?v=1" alt="Atlas Tech Col Logo" className="w-full h-full object-contain scale-110" />
              </div>
              <span className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
              </span>
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600">
              <span className="w-2 h-2 rounded-full bg-brand-emerald"></span>
              <span>IDENTIDAD CORPORATIVA</span>
            </div>
          </div>
        </div>
      </header>

      {/* BEGIN: Nosotros Hero / Intro (Stitch Section con Sede en La Unión, Valle) */}
      <section className="py-16 lg:py-24 bg-slate-50 relative border-b border-brand-border light-tech-grid" id="nosotros">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Encabezado de Sección */}
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
              <ShieldCheck size={14} className="text-brand-emerald" />
              ORGANIZACIÓN & PROPÓSITO
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display text-slate-900 tracking-tight">
              Nosotros
            </h1>
            <p className="text-base sm:text-lg text-slate-600 font-medium">
              Startup Tecnológico con sede en <span className="text-slate-900 font-bold">La Unión, Valle del Cauca</span>, enfocado en{' '}
              <span className="text-brand-emeraldDark font-bold">Páginas Web</span>,{' '}
              <span className="text-brand-emeraldDark font-bold">Desarrollo de Apps en Kotlin</span> y{' '}
              <span className="text-brand-emeraldDark font-bold">Manejo de Software Web</span>
            </p>
          </div>

          {/* Contenido Principal con Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Texto Descriptivo con borde verde esmeralda */}
            <div className="lg:col-span-7 space-y-6">
              <div className="border-l-4 border-brand-emerald pl-6 space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 leading-tight">
                  Impulsando el ecosistema digital desde La Unión, Valle del Cauca.
                </h2>
                <p className="text-slate-600 leading-relaxed text-sm sm:text-base font-normal">
                  Atlas Tech Col nació en el municipio de La Unión, Valle del Cauca, con la misión de democratizar el acceso a tecnologías de vanguardia, automatización y soluciones de software seguras para empresas en crecimiento en el Valle del Cauca y Colombia.
                </p>
                <p className="text-slate-600 leading-relaxed text-sm sm:text-base font-normal">
                  Nuestro equipo combina experiencia en ingeniería de software con una visión estratégica de negocio para asegurar que cada arquitectura aporte escalabilidad y valor real.
                </p>
              </div>

              {/* Métricas en tarjetas limpias Stitch */}
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-6 rounded-2xl bg-white border border-brand-border shadow-card-soft">
                  <span className="text-3xl sm:text-4xl font-extrabold font-display text-brand-emerald block">2+</span>
                  <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 mt-1">Líneas Tecnológicas Principales</p>
                </div>
                <div className="p-6 rounded-2xl bg-white border border-brand-border shadow-card-soft">
                  <span className="text-3xl sm:text-4xl font-extrabold font-display text-teal-600 block">100%</span>
                  <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 mt-1">Desarrollo Seguro y Escalable</p>
                </div>
              </div>
            </div>

            {/* Muestra Visual Stitch */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl p-3.5 bg-white border border-brand-border relative overflow-hidden group shadow-card-soft hover:shadow-card-hover transition-all duration-300">
                <div className="relative rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3] flex items-center justify-center border border-slate-200">
                  <img
                    alt="Ecosistema digital y equipo de trabajo de Atlas Tech Col"
                    className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                    src="/LogoAC.png?v=1"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent flex items-end p-6">
                    <div className="text-white">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-emerald text-white mb-1.5">
                        Sede Principal: La Unión, Valle
                      </span>
                      <h3 className="font-display font-bold text-lg text-white">Ingeniería & Soluciones Cloud</h3>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEGIN: EsenciaSection (Misión y Visión con Estilo Stitch) */}
      <section className="py-20 lg:py-28 bg-white relative" id="esencia">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900">
              Nuestra Esencia
            </h2>
            <p className="text-slate-600 text-sm sm:text-base font-normal">
              Los valores y objetivos que nos impulsan a transformar el{' '}
              <span className="text-brand-emeraldDark font-semibold">ecosistema tecnológico</span> colombiano
            </p>
          </div>

          {/* Tarjetas duales Misión y Visión */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Tarjeta de Misión */}
            <div className="p-8 sm:p-10 rounded-3xl bg-slate-50/80 border border-brand-border hover:border-brand-emerald/40 hover:bg-white transition-all duration-300 relative group flex flex-col justify-between shadow-card-soft hover:shadow-card-hover">
              <div>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <Target size={28} />
                  </div>
                  <h3 className="text-2xl font-bold font-display text-slate-900">Nuestra Misión</h3>
                </div>
                <p className="text-slate-600 leading-relaxed text-base font-normal">
                  Impulsar la innovación tecnológica en Colombia mediante el desarrollo de{' '}
                  <span className="text-emerald-700 font-semibold">páginas web modernas, aplicaciones móviles en Kotlin y plataformas de software web</span>,
                  conectando soluciones digitales con necesidades reales de la industria y el comercio.
                </p>
              </div>
              <div className="pt-6 mt-6 border-t border-slate-200 flex items-center text-xs font-semibold text-slate-500">
                <span>Enfoque: Crecimiento y Automatización Segura</span>
              </div>
            </div>

            {/* Tarjeta de Visión */}
            <div className="p-8 sm:p-10 rounded-3xl bg-slate-50/80 border border-brand-border hover:border-teal-300 hover:bg-white transition-all duration-300 relative group flex flex-col justify-between shadow-card-soft hover:shadow-card-hover">
              <div>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
                    <Compass size={28} />
                  </div>
                  <h3 className="text-2xl font-bold font-display text-slate-900">Nuestra Visión</h3>
                </div>
                <p className="text-slate-600 leading-relaxed text-base font-normal">
                  Ser el referente líder en América Latina en{' '}
                  <span className="text-teal-700 font-semibold">páginas web de alto impacto, desarrollo de apps en Kotlin y software web escalable</span>,
                  transformando ideas en productos de alto impacto sectorial y escala internacional.
                </p>
              </div>
              <div className="pt-6 mt-6 border-t border-slate-200 flex items-center text-xs font-semibold text-slate-500">
                <span>Alcance: Valle del Cauca hacia toda LATAM</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEGIN: RoadmapSection (Objetivos Estratégicos con Estilo Stitch) */}
      <section className="py-20 lg:py-28 bg-slate-50 relative border-t border-brand-border" id="roadmap">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Encabezado */}
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <h2 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900">
              Objetivos Estratégicos
            </h2>
            <p className="text-slate-600 text-sm sm:text-base font-normal">
              Nuestra hoja de ruta hacia la excelencia tecnológica y el impacto sostenible
            </p>
          </div>

          {/* Tarjetas de 3 Fases */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Fase 1: Corto Plazo */}
            <div className="p-8 rounded-3xl bg-white border border-brand-border hover:border-amber-300 transition-all duration-300 flex flex-col justify-between shadow-card-soft hover:shadow-card-hover">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                    <Zap size={24} />
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                    Fase 1
                  </span>
                </div>
                <h3 className="text-xl font-bold font-display text-slate-900 mb-1">Corto Plazo</h3>
                <p className="text-xs font-semibold text-emerald-600 mb-6">2026 · 1 año</p>
                <ul className="space-y-4 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Implementar <strong className="text-slate-900">5 proyectos piloto</strong> en empresas locales</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Establecer alianzas con <strong className="text-slate-900">3 universidades</strong> de la región</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Capacitar a <strong className="text-slate-900">100+ profesionales</strong> en tecnologías cloud</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Desarrollar <strong className="text-slate-900">3 soluciones propias</strong> de automatización</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Fase 2: Mediano Plazo */}
            <div className="p-8 rounded-3xl bg-white border border-brand-border hover:border-teal-300 transition-all duration-300 flex flex-col justify-between shadow-card-soft hover:shadow-card-hover">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
                    <TrendingUp size={24} />
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                    Fase 2
                  </span>
                </div>
                <h3 className="text-xl font-bold font-display text-slate-900 mb-1">Mediano Plazo</h3>
                <p className="text-xs font-semibold text-teal-600 mb-6">2027-2029 · 3 años</p>
                <ul className="space-y-4 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                    <span>Consolidar presencia en <strong className="text-slate-900">5 ciudades principales</strong> de Colombia</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                    <span>Alcanzar <strong className="text-slate-900">50+ clientes activos</strong> con soluciones implementadas</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                    <span>Crear un <strong className="text-slate-900">hub de innovación</strong> tecnológica regional</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                    <span>Desarrollar <strong className="text-slate-900">plataforma SaaS</strong> de alta disponibilidad</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Fase 3: Largo Plazo (Destacada en Stitch) */}
            <div className="p-8 rounded-3xl bg-gradient-to-b from-emerald-50/50 to-white border-2 border-brand-emerald shadow-card-hover flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-brand-emerald text-white text-[10px] font-extrabold uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                Visión Regional
              </div>
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700">
                    <Award size={24} />
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Fase 3
                  </span>
                </div>
                <h3 className="text-xl font-bold font-display text-slate-900 mb-1">Largo Plazo</h3>
                <p className="text-xs font-semibold text-emerald-700 mb-6">2030+ · 5 años</p>
                <ul className="space-y-4 text-sm text-slate-700">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Ser el <strong className="text-slate-900">referente #1</strong> en ingeniería de software del suroccidente</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Expandir operaciones a <strong className="text-slate-900">mercados internacionales (LATAM)</strong></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Impactar <strong className="text-slate-900">200+ empresas</strong> con transformación digital</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Contribuir al <strong className="text-slate-900">ecosistema tech</strong> con investigación e innovación</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEGIN: ExpansionCiudadesSection (Sede Principal La Unión y Ciudades Meta) */}
      <section className="py-20 lg:py-28 bg-white relative border-t border-brand-border" id="expansion">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Badge y Título Principal */}
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 tracking-wider">
              SEDE PRINCIPAL & EXPANSIÓN
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900">
              Sede Principal & Ciudades <span className="text-brand-emerald">Meta</span>
            </h2>
            <p className="text-slate-600 text-sm sm:text-base font-normal">
              Con base operativa en La Unión, Valle del Cauca, llevando la transformación digital a toda Colombia
            </p>
          </div>

          {/* Selector de Ciudades en Grid con Tabs Reactivos */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mb-8">
            {citiesData.map((city) => {
              const isSelected = city.id === selectedCityId;
              return (
                <button
                  key={city.id}
                  onClick={() => setSelectedCityId(city.id)}
                  className={`p-3.5 rounded-2xl text-left transition-all group ${
                    isSelected
                      ? 'bg-white border-2 border-brand-emerald shadow-md'
                      : 'bg-slate-50 border border-brand-border hover:border-emerald-300'
                  }`}
                >
                  <div className={`text-xs font-medium ${isSelected ? 'text-emerald-700 font-bold' : 'text-slate-500'}`}>
                    {city.tag}
                  </div>
                  <div className={`text-base font-bold ${isSelected ? 'text-slate-900' : 'text-slate-800 group-hover:text-emerald-600'} transition-colors`}>
                    {city.name}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Ficha Visual Destacada (Imagen y Tarjeta Informativa) */}
          <div className="space-y-6">
            {/* Imagen Panorámica con Gradiente */}
            <div className="rounded-3xl overflow-hidden border border-brand-border bg-slate-900 shadow-card-soft relative max-h-[460px]">
              <img
                alt={`Conectividad en ${activeCity.name} - Atlas Tech Col`}
                className="w-full h-full object-cover object-[center_35%] min-h-[320px] max-h-[460px]"
                loading="lazy"
                src={activeCity.image}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/30 to-transparent"></div>
              <div className="absolute bottom-6 left-6 right-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-emerald-200 text-xs font-bold text-emerald-800 mb-2">
                  <MapPin size={12} className="text-emerald-600" />
                  {activeCity.role}
                </span>
                <h3 className="text-2xl sm:text-4xl font-extrabold font-display text-white">
                  {activeCity.title}
                </h3>
                <p className="text-slate-200 text-sm sm:text-base max-w-2xl mt-1 leading-relaxed">
                  {activeCity.description}
                </p>
              </div>
            </div>

            {/* Ficha de Información Detallada de Ciudad Seleccionada */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-brand-border shadow-card-soft">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 shrink-0">
                  <Building2 size={24} />
                </div>
                <div>
                  <h4 className="text-2xl font-bold font-display text-slate-900">
                    {activeCity.title}
                  </h4>
                  <p className="text-slate-600 text-sm mt-1 max-w-3xl leading-relaxed">
                    {activeCity.detailedInfo}
                  </p>
                </div>
              </div>

              {/* Puntos Clave de Mercado */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {activeCity.points.map((point, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white border border-brand-border text-xs font-semibold text-slate-700 shadow-sm"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald shrink-0"></span>
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer de la Página Nosotros con estilo Stitch */}
      <footer className="bg-white py-10 mt-auto border-t border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Atlas Tech Col © 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <a href="/" className="hover:text-brand-emerald transition-colors">
              Página Principal
            </a>
            <span className="text-slate-300">•</span>
            <a href="/servicios" target="_blank" rel="noopener noreferrer" className="hover:text-brand-emerald transition-colors">
              Servicios
            </a>
            <span className="text-slate-300">•</span>
            <a href="/contacto" target="_blank" rel="noopener noreferrer" className="hover:text-brand-emerald transition-colors">
              Contacto
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default NosotrosPage;
