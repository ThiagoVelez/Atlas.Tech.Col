import React, { useState, useEffect } from 'react';
import { Layers, Users, Mail, ArrowUpRight, ShieldCheck, Zap } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import CTA from './components/CTA';
import TechEvents from './components/TechEvents';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';
import ServiciosPage from './components/ServiciosPage';
import NosotrosPage from './components/NosotrosPage';
import ContactoPage from './components/ContactoPage';

const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [hasActiveModal] = useState(false);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Enrutamiento condicional a páginas dedicadas
  const isServiciosRoute = currentPath === '/servicios' || window.location.hash.startsWith('#/servicios');
  const isNosotrosRoute = currentPath === '/nosotros' || window.location.hash.startsWith('#/nosotros');
  const isContactoRoute = currentPath === '/contacto' || window.location.hash.startsWith('#/contacto');

  if (isServiciosRoute) {
    return <ServiciosPage />;
  }

  if (isNosotrosRoute) {
    return <NosotrosPage />;
  }

  if (isContactoRoute) {
    return <ContactoPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-700 relative overflow-x-hidden font-sans">
      <Navbar hideOnMobile={hasActiveModal} />
      
      <main className="flex-grow relative z-10">
        <section id="inicio">
          <Hero />
        </section>

        {/* Secciones de Acceso Rápido a Portales Dedicados con estilo Stitch */}
        <section className="py-16 md:py-24 bg-slate-50/70 border-y border-brand-border light-dot-grid relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm font-display">
                <ShieldCheck size={14} className="text-brand-emerald" />
                ARQUITECTURA MODULAR
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
                Explora Nuestros Módulos Dedicados
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Cada sección cuenta con su propio entorno y capacidades independientes para mayor agilidad, rendimiento y seguridad.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {/* Tarjeta Portal Servicios */}
              <a
                href="/servicios"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-brand-emerald shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-brand-emerald flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-emerald-100">
                    <Layers size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-brand-emerald transition-colors">
                      Servicios & Herramientas
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-brand-emerald group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    Catálogo de 6 soluciones interactivas: Química 3D, AgroTech 360, Planificación CPU, ETL, Gestión Empresarial y Calculadora Científica.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>Abrir en nueva ventana</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>

              {/* Tarjeta Portal Nosotros */}
              <a
                href="/nosotros"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-teal-400 shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-teal-100">
                    <Users size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-teal-600 transition-colors">
                      Quiénes Somos
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    Sede principal en La Unión (Valle), principios arquitectónicos y expansión tecnológica en Cali, Bogotá, Medellín, Pereira, Armenia y Manizales.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-teal-700">
                  <span>Abrir en nueva ventana</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>

              {/* Tarjeta Portal Contacto */}
              <a
                href="/contacto"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-emerald-500 shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-slate-200">
                    <Mail size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-brand-emerald transition-colors">
                      Centro de Contacto
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-brand-emerald group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    Formulario seguro con emisión de tickets, canales directos de asesoría técnica y acuerdos de confidencialidad de datos.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Abrir en nueva ventana</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>
            </div>
          </div>
        </section>

        {/* Sección Call to Action de Stitch */}
        <CTA />

        {/* Sección Eventos Tecnológicos */}
        <section id="eventos">
          <TechEvents />
        </section>
      </main>

      <Footer />
      <BackToTop hideOnMobile={hasActiveModal} />
    </div>
  );
};

export default App;
