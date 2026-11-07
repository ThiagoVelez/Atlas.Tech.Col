import React, { useState, useEffect } from 'react';
import { Layers, Users, Mail, ArrowUpRight, ShieldCheck, Sparkles } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TechEvents from './components/TechEvents';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';
import ServiciosPage from './components/ServiciosPage';
import NosotrosPage from './components/NosotrosPage';
import ContactoPage from './components/ContactoPage';

const App = () => {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [hasActiveModal, setHasActiveModal] = useState(false);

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
    <div className="min-h-screen flex flex-col bg-white relative overflow-x-hidden">
      {/* Dynamic Background Layer - Optimized Performance */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
        {/* Large Primary Liquid Blob */}
        <div 
          className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-primary/5 animated-blob animate-liquid"
          style={{ animationDuration: '25s' }}
        ></div>
        
        {/* Soft Blue Secondary Blob */}
        <div 
          className="absolute bottom-[10%] right-[-10%] w-[50vw] h-[50vw] bg-blue-400/5 animated-blob animate-liquid"
          style={{ animationDuration: '30s', animationDirection: 'reverse', animationDelay: '-5s' }}
        ></div>

        {/* Center Accent Blob */}
        <div 
          className="absolute top-[30%] left-[40%] w-[40vw] h-[40vw] bg-primary/3 animated-blob animate-liquid"
          style={{ animationDuration: '22s', animationDelay: '-12s' }}
        ></div>

        {/* Subtle Static Gradient for depth */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0)_0%,rgba(255,255,255,0.8)_100%)]"></div>
      </div>

      <Navbar hideOnMobile={hasActiveModal} />
      
      <main className="flex-grow relative z-10">
        <section id="home">
          <Hero />
        </section>

        {/* Secciones de Acceso Rápido a Portales Dedicados */}
        <section className="py-12 md:py-16 bg-slate-50 border-y border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-emerald-800 border border-primary/20 mb-3">
                <ShieldCheck size={14} className="text-primary" />
                Arquitectura Modular
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 tracking-tight mb-3">
                Explora Nuestros Módulos Dedicados
              </h2>
              <p className="text-sm sm:text-base text-gray-600">
                Cada sección cuenta con su propio entorno y capacidades independientes para mayor agilidad y rendimiento.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {/* Tarjeta Portal Servicios */}
              <a
                href="/servicios"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-3xl p-8 border border-gray-200 hover:border-primary/50 shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Layers size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary transition-colors">
                      Servicios & Herramientas
                    </h3>
                    <ArrowUpRight size={18} className="text-gray-400 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed mb-6">
                    Catálogo de 6 soluciones interactivas: Química 3D, AgroTech 360, Planificación CPU, ETL, Gestión Empresarial y Calculadora Científica.
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>Abrir en nueva ventana</span>
                  <span className="material-icons text-sm">open_in_new</span>
                </div>
              </a>

              {/* Tarjeta Portal Nosotros */}
              <a
                href="/nosotros"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-3xl p-8 border border-gray-200 hover:border-primary/50 shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Users size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary transition-colors">
                      Quiénes Somos
                    </h3>
                    <ArrowUpRight size={18} className="text-gray-400 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed mb-6">
                    Misión, visión, principios arquitectónicos y expansión tecnológica en Cali, Bogotá, Medellín, Pereira, Armenia y Manizales.
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-blue-700">
                  <span>Abrir en nueva ventana</span>
                  <span className="material-icons text-sm">open_in_new</span>
                </div>
              </a>

              {/* Tarjeta Portal Contacto */}
              <a
                href="/contacto"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-3xl p-8 border border-gray-200 hover:border-primary/50 shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Mail size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary transition-colors">
                      Centro de Contacto
                    </h3>
                    <ArrowUpRight size={18} className="text-gray-400 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed mb-6">
                    Formulario seguro con emisión de tickets, canales directos de asesoría técnica y acuerdos de confidencialidad de datos.
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-purple-700">
                  <span>Abrir en nueva ventana</span>
                  <span className="material-icons text-sm">open_in_new</span>
                </div>
              </a>
            </div>
          </div>
        </section>
        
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
