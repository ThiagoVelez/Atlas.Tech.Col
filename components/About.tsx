
import React from 'react';

const About: React.FC = () => {
  return (
    <section className="py-12 md:py-24 bg-gray-50 overflow-hidden border-y border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-black text-gray-900 mb-4">
            Nosotros
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Startup Tecnológico con sede en La Unión (Valle), enfocado en <span className="text-primary font-bold">Páginas Web</span>, <span className="text-primary font-bold">Análisis de Datos con Power BI</span> y <span className="text-primary font-bold">Manejo de Software Web</span>
          </p>
        </div>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row items-start gap-12 mb-16">
          <div className="lg:w-1/2 relative">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl"></div>
            <div className="relative z-10 border-l-4 border-primary pl-8">
              <h3 className="text-3xl md:text-4xl font-black text-gray-900 mb-6 leading-tight">
                Impulsando el ecosistema digital desde el corazón del Valle.
              </h3>
              <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                Atlas Tech Col nació con la misión de democratizar el acceso a tecnologías de vanguardia, automatización y soluciones de software seguras para empresas en crecimiento en el Valle del Cauca.
              </p>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Nuestro equipo combina experiencia en ingeniería de software con una visión estratégica de negocio para asegurar que cada línea de código aporte valor real.
              </p>
              
              <div className="grid grid-cols-1 gap-8">
                <div>
                  <p className="text-4xl font-black text-primary">2</p>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Tecnologías</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="lg:w-1/2 grid grid-cols-2 gap-4">
            <div className="space-y-4 pt-12">
              <img src="/about-tech-1.webp" className="rounded-2xl w-full h-64 object-cover hover:scale-105 transition-all duration-700 shadow-lg" alt="AI Technology Workspace" />
              <img src="/about-pereira.webp" className="rounded-2xl w-full h-40 object-cover hover:scale-105 transition-all duration-700 shadow-lg" alt="Pereira Tech Innovation" />
            </div>
            <div className="space-y-4">
              <img src="/about-medellin.webp" className="rounded-2xl w-full h-40 object-cover hover:scale-105 transition-all duration-700 shadow-lg" alt="Medellín Tech City" />
              <img src="/about-tech-2.webp" className="rounded-2xl w-full h-64 object-cover hover:scale-105 transition-all duration-700 shadow-lg" alt="Tech Collaboration" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
