
import React from 'react';

const CTA: React.FC = () => {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-white border-t border-gray-100">
      {/* Light Interactive Grid Background */}
      <div className="absolute inset-0 z-0">
        <div 
          className="absolute inset-0 opacity-40 grid-bg-light animate-[pulse_8s_infinite]"
        ></div>
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-white to-transparent"></div>
        <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-white to-transparent"></div>
        
        {/* Floating background decorative circles */}
        <div className="absolute top-20 right-[15%] w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-blob"></div>
        <div className="absolute bottom-10 left-[10%] w-72 h-72 bg-blue-500/5 rounded-full blur-3xl animate-blob" style={{ animationDelay: '3s' }}></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
        <div className="inline-block px-4 py-2 mb-8 rounded-full bg-primary/10 border border-primary/20 text-primary font-black text-xs tracking-widest uppercase animate-pulse">
          Alianza Tecnológica
        </div>
        <h2 className="text-4xl md:text-7xl font-black text-gray-900 mb-8 tracking-tighter leading-none">
          ¿Tu negocio está listo para<br/>el siguiente <span className="text-primary underline decoration-primary/20 underline-offset-8">nivel</span>?
        </h2>
        <p className="text-xl text-gray-600 mb-12 leading-relaxed font-medium max-w-2xl mx-auto">
          No somos solo desarrolladores, somos tus socios estratégicos en la era de la inteligencia artificial.
        </p>
        
        <div className="flex justify-center">
          <a 
            href="https://www.instagram.com/atlas.tech.col/"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-primary text-black px-12 py-5 rounded-2xl font-black text-xl hover:bg-opacity-90 transition-all neon-glow shadow-primary/40 flex items-center justify-center gap-3 group"
          >
            Empezar Ahora
            <span className="material-icons group-hover:rotate-45 transition-transform">rocket_launch</span>
          </a>
        </div>


      </div>
    </section>
  );
};

export default CTA;
