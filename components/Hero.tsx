import React, { useState, useRef, useEffect } from 'react';
import {
  Zap,
  ArrowRight,
  ShieldCheck,
  Cloud,
  Volume2,
  VolumeX,
  X,
  Share2,
  ExternalLink
} from 'lucide-react';

const Hero: React.FC = () => {
  const [showSocialModal, setShowSocialModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    // Intentar reproducir el video con sonido al montar el componente
    if (videoRef.current && !hasPlayedRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(err => {
        // Si el navegador bloquea autoplay con sonido, continuar sin sonido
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
      <section
        id="inicio"
        className="relative min-h-[calc(100vh-5rem)] flex items-center py-12 lg:py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 light-tech-grid overflow-hidden"
      >
        {/* Luces animadas flotantes y orbes de gradiente tecnológico en fondo claro */}
        <div className="absolute -top-10 left-1/4 -translate-x-1/2 w-[520px] h-[520px] bg-emerald-200/40 rounded-full blur-[110px] pointer-events-none animate-glow-a"></div>
        <div className="absolute top-1/3 right-10 w-[480px] h-[480px] bg-cyan-200/40 rounded-full blur-[120px] pointer-events-none animate-glow-b"></div>
        <div className="absolute -bottom-10 left-1/3 w-[360px] h-[360px] bg-emerald-100/60 rounded-full blur-[90px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Contenido textual izquierdo */}
            <div className="lg:col-span-7 flex flex-col items-start space-y-6 text-left">
              {/* Badge superior de tecnología */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm">
                <Zap className="w-4 h-4 text-brand-emerald fill-brand-emerald" />
                <span>DESARROLLO DE SOFTWARE A MEDIDA</span>
              </div>

              {/* Titular principal con glow animado */}
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-emerald-100/70 via-cyan-100/60 to-transparent blur-2xl rounded-3xl -z-10 animate-glow-a"></div>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold font-display leading-[1.08] tracking-tight text-slate-900">
                  SOLUCIONES <br />
                  EN{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
                    SOFTWARE
                  </span>{' '}
                  <br />
                  <span className="text-slate-900">&amp; TECH</span>
                </h1>
              </div>

              {/* Subtítulo descriptivo */}
              <p className="text-base sm:text-lg text-slate-600 max-w-xl font-normal leading-relaxed">
                Impulsamos la innovación digital en el Valle del Cauca y Colombia mediante ingeniería de software, arquitectura cloud y desarrollo seguro a medida.
              </p>

              {/* Botones de acción principales */}
              <div className="flex flex-wrap items-center gap-4 pt-2 w-full sm:w-auto">
                <a
                  href="/contacto"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald hover:shadow-lg transition-all duration-300 group"
                >
                  <span>Contactar Ahora</span>
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                </a>

                <a
                  href="/nosotros"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-semibold text-sm bg-white border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/40 text-slate-800 transition-all duration-300 shadow-sm"
                >
                  <span>Conocer Empresa</span>
                </a>

                <button
                  onClick={() => setShowSocialModal(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-3.5 rounded-xl font-semibold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all duration-300 shadow-sm"
                  title="Ver redes sociales"
                >
                  <Share2 className="w-4 h-4 mr-2 text-slate-600" />
                  <span>Redes</span>
                </button>
              </div>

              {/* Métricas de confianza en grid */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200/90 w-full max-w-md">
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900">100%</p>
                  <p className="text-xs text-slate-500 font-medium">Arquitectura Cloud</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-display text-emerald-600">+20</p>
                  <p className="text-xs text-slate-500 font-medium">Proyectos Activos</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900">99.9%</p>
                  <p className="text-xs text-slate-500 font-medium">Disponibilidad SLA</p>
                </div>
              </div>
            </div>

            {/* Columna visual derecha (Composición con Video Preservado y Badges Stitch) */}
            <div className="lg:col-span-5 relative flex justify-center">
              <div className="relative w-full max-w-lg rounded-3xl p-3.5 bg-gradient-to-b from-white via-slate-50 to-emerald-50/30 shadow-card-soft border border-brand-border">
                {/* Badge Superior Flotante: Cloud Architecture */}
                <div className="absolute -top-3 -right-3 bg-white border border-emerald-200 shadow-card-hover rounded-xl p-2.5 flex items-center gap-2 backdrop-blur-md animate-float z-20">
                  <div className="w-6 h-6 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <Cloud className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-900">Cloud Architecture</span>
                </div>

                {/* Contenedor del Video con dimensiones y comportamiento preservados */}
                <div className="relative rounded-2xl overflow-hidden h-[280px] sm:h-[350px] md:h-[450px] lg:h-[500px] bg-slate-900 flex items-center justify-center border border-slate-200/70 shadow-inner">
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
                  
                  <div className="absolute inset-0 bg-primary/5 mix-blend-overlay pointer-events-none"></div>

                  {/* Botón de Silencio / Sonido interactivo */}
                  <button
                    onClick={() => {
                      if (videoRef.current) {
                        videoRef.current.muted = !videoRef.current.muted;
                        setIsMuted(videoRef.current.muted);
                      }
                    }}
                    className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full transition-all backdrop-blur-sm shadow-lg z-30"
                    title={isMuted ? 'Activar sonido' : 'Desactivar sonido'}
                    aria-label={isMuted ? 'Activar sonido' : 'Desactivar sonido'}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  {/* Badge Flotante en video: Ingeniería Segura */}
                  <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl p-3 flex items-center justify-between shadow-md z-20">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Ingeniería Segura</h4>
                        <p className="text-[11px] text-slate-500">Valle del Cauca, Colombia</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                      Activo
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modal de Redes Sociales (Sin Emojis, con Lucide Icons) */}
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
                Canales Oficiales Atlas Tech Col
              </p>
            </div>

            <div className="space-y-3">
              <a
                href="https://www.instagram.com/atlas.tech.col/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-2xl border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/30 transition-all group shadow-sm"
              >
                <img
                  src="/instagram-icon.png"
                  alt="Instagram"
                  className="w-9 h-9 object-contain group-hover:scale-105 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-slate-900 text-sm">Instagram</p>
                  <p className="text-xs text-slate-500">@atlas.tech.col</p>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-brand-emerald transition-colors" />
              </a>

              <a
                href="https://www.threads.net/@atlas.tech.col"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-2xl border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/30 transition-all group shadow-sm"
              >
                <img
                  src="/threads-icon.png"
                  alt="Threads"
                  className="w-9 h-9 object-contain group-hover:scale-105 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-slate-900 text-sm">Threads</p>
                  <p className="text-xs text-slate-500">@atlas.tech.col</p>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-brand-emerald transition-colors" />
              </a>

              <a
                href="https://www.pexels.com/es-es/@atlas-tech-col-2158642499/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-2xl border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/30 transition-all group shadow-sm"
              >
                <img
                  src="/pexels-icon.png"
                  alt="Pexels"
                  className="w-9 h-9 object-contain group-hover:scale-105 transition-transform"
                />
                <div className="flex-1">
                  <p className="font-bold text-slate-900 text-sm">Pexels</p>
                  <p className="text-xs text-slate-500">Atlas Tech Col</p>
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
