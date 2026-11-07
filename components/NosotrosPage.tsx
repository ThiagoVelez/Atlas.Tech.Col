import React from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Target,
  Compass,
  Building2,
  Users,
  CheckCircle2,
  MapPin,
  TrendingUp,
  Award,
  Sparkles
} from 'lucide-react';
import CitiesCarousel from './CitiesCarousel';

export const NosotrosPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header de Navegación de la Página Nosotros */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
            >
              <ArrowLeft size={18} />
              <span>Volver al Inicio</span>
            </a>
            <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>
            <div className="flex items-center gap-2">
              <img src="/LogoAC.png?v=1" alt="Atlas Tech Col Logo" className="h-9 w-auto object-contain" />
              <span className="font-black text-gray-900 text-lg hidden md:inline">Atlas Tech Col</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-emerald-800 border border-primary/20">
              <ShieldCheck size={14} className="text-primary" />
              Identidad & Propósito
            </span>
          </div>
        </div>
      </header>

      {/* Hero Section Nosotros */}
      <section className="relative py-16 md:py-20 bg-white border-b border-gray-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4 uppercase tracking-wider">
              <Users size={14} /> Sobre Nuestra Organización
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-gray-900 tracking-tight leading-tight mb-6">
              Impulsando el ecosistema digital desde el corazón del Valle del Cauca.
            </h1>
            <p className="text-lg sm:text-xl text-gray-600 leading-relaxed font-normal mb-8">
              Atlas Tech Col nació con el compromiso de democratizar el acceso a ingeniería de software de alto nivel, soluciones cloud escalables y ciberseguridad para empresas en constante crecimiento en Colombia y la región.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-8 border-t border-gray-100">
            <div className="bg-slate-50 p-5 rounded-2xl border border-gray-100">
              <span className="text-3xl sm:text-4xl font-black text-primary block mb-1">100%</span>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Software Seguro</span>
            </div>
            <div className="bg-slate-50 p-5 rounded-2xl border border-gray-100">
              <span className="text-3xl sm:text-4xl font-black text-gray-900 block mb-1">6+</span>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Ciudades con Impacto</span>
            </div>
            <div className="bg-slate-50 p-5 rounded-2xl border border-gray-100">
              <span className="text-3xl sm:text-4xl font-black text-emerald-600 block mb-1">OWASP</span>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Estándares Aplicados</span>
            </div>
            <div className="bg-slate-50 p-5 rounded-2xl border border-gray-100">
              <span className="text-3xl sm:text-4xl font-black text-primary block mb-1">24/7</span>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Disponibilidad Cloud</span>
            </div>
          </div>
        </div>
      </section>

      {/* Misión y Visión */}
      <section className="py-16 md:py-24 bg-slate-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight mb-4">
              Misión, Visión y Principios
            </h2>
            <div className="w-16 h-1 bg-primary mx-auto rounded-full mb-4"></div>
            <p className="text-gray-600 text-base">
              Nuestros pilares fundamentales orientan cada desarrollo técnico y decisión arquitectónica.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
            {/* Tarjeta Misión */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-gray-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 border border-emerald-100">
                <Target size={28} />
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-4">Nuestra Misión</h3>
              <p className="text-gray-600 leading-relaxed text-base">
                Impulsar la modernización y soberanía digital en Colombia mediante la construcción de software robusto, arquitecturas seguras y análisis avanzado de datos, conectando capacidades de ingeniería con necesidades de negocio reales.
              </p>
            </div>

            {/* Tarjeta Visión */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-gray-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 border border-blue-100">
                <Compass size={28} />
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-4">Nuestra Visión</h3>
              <p className="text-gray-600 leading-relaxed text-base">
                Posicionarnos como el referente tecnológico líder en el suroccidente colombiano y Latinoamérica en desarrollo de software seguro, infraestructura cloud de alto rendimiento y soluciones de impacto sectorial tangible.
              </p>
            </div>
          </div>

          {/* Objetivos Estratégicos */}
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-gray-200 shadow-sm">
            <h3 className="text-2xl font-black text-gray-900 mb-8 text-center sm:text-left">
              Objetivos Estratégicos de Desarrollo
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border-l-2 border-emerald-500 pl-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Corto Plazo</span>
                <h4 className="font-bold text-gray-900 text-lg">Consolidación Regional</h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Despliegue de soluciones cloud en más de 20 empresas locales en Cali y el Valle del Cauca, priorizando agroindustria y comercio.
                </p>
              </div>

              <div className="border-l-2 border-primary pl-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Mediano Plazo</span>
                <h4 className="font-bold text-gray-900 text-lg">Expansión Nacional</h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Establecer presencia activa y soporte tecnológico en Bogotá, Medellín y el Eje Cafetero mediante alianzas estratégicas.
                </p>
              </div>

              <div className="border-l-2 border-blue-500 pl-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700">Largo Plazo</span>
                <h4 className="font-bold text-gray-900 text-lg">Ecosistema SaaS</h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Lanzamiento de plataformas SaaS modulares orientadas a agricultura de precisión, gestión financiera e interoperabilidad de datos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Presencia Regional / Ciudades */}
      <section className="py-16 md:py-24 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold mb-3 border border-blue-200">
              <MapPin size={13} /> Cobertura Territorial
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight mb-4">
              Presencia y Expansión en Colombia
            </h2>
            <p className="text-gray-600 text-base">
              Conectamos el talento y las necesidades de los principales centros económicos y de innovación del país.
            </p>
          </div>

          <CitiesCarousel />
        </div>
      </section>

      {/* Footer de la Página Nosotros */}
      <footer className="bg-white py-8 mt-auto border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            Atlas Tech Col © 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4">
            <a href="/" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Página Principal
            </a>
            <span className="text-gray-300">•</span>
            <a href="/servicios" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Servicios
            </a>
            <span className="text-gray-300">•</span>
            <a href="/contacto" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Contacto
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default NosotrosPage;
