
import React, { useEffect, useRef, useState } from 'react';

const projects = [
  {
    title: 'Calculadora de huella de carbono (GreenCotecnova)',
    category: 'Calculadora con IA',
    img: '/greencotecnova-project.jpg',
    desc: 'Calculadora de huella de carbono especializada para uso personal y empresarial'
  },
  {
    title: 'Gema Kopi Luwak',
    category: 'Gema para la Agroindustria colombiana',
    img: '/kopi-luwak-project.jpg',
    desc: 'Gema realizada en Gemini para ayudar en el sector de la Agroindustria colombiana, agropecuaria, avicultura, piscicultura y realización de cálculos.'
  },
  {
    title: 'Próximamente más Software',
    category: 'En Desarrollo',
    img: '/coming-soon-project.jpg',
    desc: 'Estamos trabajando en nuevas soluciones innovadoras para potenciar tu negocio.'
  }
];

const Projects: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entries[0].target);
        }
      },
      {
        threshold: 0.1,
      }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);

  return (
    <section 
      ref={sectionRef} 
      className="py-12 md:py-24 bg-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-16">
          <h2 className="text-3xl md:text-5xl font-black text-gray-900 mb-6">
            Nuestros Proyectos
          </h2>
          <p className="text-lg text-gray-600">
            Casos de éxito donde la tecnología transformó procesos tradicionales en ventajas competitivas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {projects.map((project, idx) => (
            <div 
              key={idx} 
              className={`group relative overflow-hidden rounded-2xl bg-white border border-gray-100 transition-all duration-700 transform ${
                isVisible 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-12'
              }`}
              style={{ transitionDelay: `${idx * 150}ms` }}
            >
              <div className="aspect-video overflow-hidden">
                <img 
                  src={project.img} 
                  alt={project.title} 
                  className="w-full h-full object-cover transition-all duration-500 scale-100 group-hover:scale-110"
                />
              </div>
              <div className="p-6">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-2 block">
                  {project.category}
                </span>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{project.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {project.desc}
                </p>
              </div>
              <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="mt-16 text-center">
          <button
            onClick={() => {
              const contactSection = document.getElementById('contacto');
              contactSection?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-3 px-8 py-4 bg-primary text-black font-bold text-lg rounded-xl hover:bg-primary/90 transition-all hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <span className="material-icons">chat</span>
            Contáctanos para Hablar de nuestras Herramientas
          </button>
        </div>
      </div>
    </section>
  );
};

export default Projects;
