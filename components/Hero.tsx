


import React, { useState, useRef, useEffect } from 'react';

const Hero: React.FC = () => {
  const [showSocialModal, setShowSocialModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    // Intentar reproducir el video con sonido al montar el componente
    if (videoRef.current && !hasPlayedRef.current) {
      // Primero intentar con sonido
      videoRef.current.muted = false;
      videoRef.current.play().catch(err => {
        // Si el navegador bloquea autoplay con sonido, intentar sin sonido
        console.log('Autoplay con sonido bloqueado, reproduciendo sin sonido:', err);
        if (videoRef.current) {
          videoRef.current.muted = true;
          setIsMuted(true);
          videoRef.current.play().catch(e => console.log('Video autoplay prevented:', e));
        }
      });
      hasPlayedRef.current = true;
    }
  }, []);




  return (
    <>
      <header className="relative py-20 flex items-center justify-center overflow-hidden bg-transparent">
        {/* Background layer inside component */}
        <div className="absolute inset-0 z-0">
          <div 
            className="absolute inset-0 opacity-[0.6]" 
            style={{ backgroundImage: 'radial-gradient(#e5e7eb 1.5px, transparent 1.5px)', backgroundSize: '30px 30px' }}
          ></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-[radial-gradient(circle_at_center,rgba(0,230,118,0.03)_0,transparent_70%)]"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center gap-12">
          {/* Text Content */}
          <div className="lg:w-1/2 text-center lg:text-left">
            <div className="inline-flex items-center px-4 py-1.5 rounded-full border border-primary/20 bg-white/50 backdrop-blur-sm mb-6 animate-fade-in">
              <span className="w-2 h-2 rounded-full bg-primary mr-2 animate-pulse"></span>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Tecnología del Futuro Hoy
              </span>
            </div>
            
            <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl xl:text-8xl font-black tracking-tighter leading-[0.95] mb-6 text-gray-900">
              SOLUCIONES EN<br />
              <span className="text-primary relative inline-block">
                SOFTWARE & TECH
              </span>
            </h1>
            
            <p className="text-base sm:text-lg md:text-xl text-gray-600 mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed font-medium">
              Impulsamos la innovación digital en el Valle del Cauca mediante ingeniería de software, arquitectura cloud y desarrollo seguro a medida.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <a 
                href="/servicios"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary text-black px-6 sm:px-8 py-3 sm:py-4 rounded font-bold text-base sm:text-lg hover:bg-opacity-90 transition-all neon-glow flex items-center justify-center group relative overflow-hidden min-h-[48px]"
              >
                <span className="relative z-10 flex items-center">
                  Explorar Servicios
                  <span className="material-icons ml-2 group-hover:translate-x-1 transition-transform">open_in_new</span>
                </span>
              </a>

              <a 
                href="/contacto"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300 px-6 sm:px-8 py-3 sm:py-4 rounded font-bold text-base sm:text-lg transition-all flex items-center justify-center group min-h-[48px]"
              >
                <span className="flex items-center">
                  Contactar Equipo
                  <span className="material-icons ml-2 group-hover:translate-x-1 transition-transform">arrow_forward</span>
                </span>
              </a>
            </div>

            <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-gray-100 flex justify-center lg:justify-start gap-6 sm:gap-8 md:gap-12 opacity-80">
              <div className="text-center lg:text-left">
                <p className="text-2xl sm:text-3xl font-black text-gray-900">100%</p>
                <p className="text-[10px] sm:text-xs uppercase tracking-widest font-bold text-gray-400">Escalable</p>
              </div>
              <div className="text-center lg:text-left">
                <p className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900">VALLE DEL CAUCA</p>
                <p className="text-[10px] sm:text-xs uppercase tracking-widest font-bold text-gray-400">Origen Local</p>
              </div>
            </div>
          </div>

          {/* Video Section */}
          <div className="w-full lg:w-1/2 relative mt-8 lg:mt-0 lg:ml-16 perspective-1000">
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl sm:shadow-2xl bg-white">
              <div className="relative rounded-xl sm:rounded-2xl overflow-hidden h-[280px] sm:h-[350px] md:h-[450px] lg:h-[500px] bg-gray-50">
                <video
                  ref={videoRef}
                  className="w-full h-full object-contain"
                  playsInline
                  style={{ 
                    filter: 'contrast(1.05) saturate(1.1) brightness(1.02)',
                  }}
                >
                  <source src="/videos/WhatsApp Video 2026-02-08 at 3.04.57 PM.mp4" type="video/mp4" />
                  Tu navegador no soporta el elemento de video.
                </video>
                <div className="absolute inset-0 bg-primary/3 mix-blend-overlay pointer-events-none"></div>
                
                {/* Unmute Button */}
                <button
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.muted = !videoRef.current.muted;
                      setIsMuted(videoRef.current.muted);
                    }
                  }}
                  className="absolute bottom-4 right-4 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full transition-all backdrop-blur-sm shadow-lg"
                  title={isMuted ? "Activar sonido" : "Desactivar sonido"}
                >
                  <span className="material-icons text-lg">
                    {isMuted ? 'volume_off' : 'volume_up'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
        }
        .perspective-1000 {
          perspective: 1000px;
        }
        .neon-glow {
          box-shadow: 0 0 20px rgba(0, 230, 118, 0.3);
        }
        .neon-glow:hover {
          box-shadow: 0 0 30px rgba(0, 230, 118, 0.5);
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
      `}</style>

      {/* Social Media Modal */}
      {showSocialModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setShowSocialModal(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl animate-[fadeIn_0.3s_ease-out]">
            <button 
              onClick={() => setShowSocialModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <span className="material-icons">close</span>
            </button>
            
            <div className="mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <span className="text-3xl">📱</span>
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-2">Contáctanos</h3>
              <p className="text-sm font-bold text-primary uppercase tracking-wider">Síguenos en Redes Sociales</p>
            </div>
            
            <div className="space-y-4">
              <a
                href="https://www.instagram.com/atlas.tech.col/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary/5 transition-all group"
              >
                <img 
                  src="/instagram-icon.png" 
                  alt="Instagram" 
                  className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-gray-900">Instagram</p>
                  <p className="text-sm text-gray-500">@atlas.tech.col</p>
                </div>
                <span className="material-icons text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all">arrow_forward</span>
              </a>

              <a
                href="https://www.threads.net/@atlas.tech.col"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary/5 transition-all group"
              >
                <img 
                  src="/threads-icon.png" 
                  alt="Threads" 
                  className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-gray-900">Threads</p>
                  <p className="text-sm text-gray-500">@atlas.tech.col</p>
                </div>
                <span className="material-icons text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all">arrow_forward</span>
              </a>

              <a
                href="https://www.pexels.com/es-es/@atlas-tech-col-2158642499/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary/5 transition-all group"
              >
                <img 
                  src="/pexels-icon.png" 
                  alt="Pexels" 
                  className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-gray-900">Pexels</p>
                  <p className="text-sm text-gray-500">Atlas Tech Col</p>
                </div>
                <span className="material-icons text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all">arrow_forward</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Hero;
