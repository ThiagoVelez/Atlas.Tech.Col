import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BrainCircuit,
  Briefcase,
  Calculator,
  CheckCircle2,
  Code,
  Cpu,
  Database,
  GraduationCap,
  Globe,
  Layers,
  MessageSquare,
  MonitorSmartphone,
  PenTool,
  PlayCircle,
  Rocket,
  Sparkles,
  Sprout,
  Terminal,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import BackToTop from './BackToTop';

type IconType = React.ComponentType<{ className?: string; size?: number }>;

const AREAS: { icon: IconType; title: string; description: string; tags: string[]; tone: string }[] = [
  {
    icon: Globe,
    title: 'Páginas web & software web',
    description:
      'Sitios corporativos, landing pages y aplicaciones web completas: interfaz rápida y adaptable a cualquier pantalla, con su backend y API.',
    tags: ['React', 'TypeScript', 'Vite', 'Tailwind', 'Python · FastAPI'],
    tone: 'bg-emerald-50 text-brand-emerald border-emerald-200',
  },
  {
    icon: MonitorSmartphone,
    title: 'Aplicaciones de escritorio',
    description:
      'Programas para PC pensados para el trabajo diario: herramientas internas, utilidades y software que funciona sin depender del navegador.',
    tags: ['Kotlin', 'Rust', 'Interfaces nativas'],
    tone: 'bg-teal-50 text-teal-600 border-teal-200',
  },
  {
    icon: BrainCircuit,
    title: 'Inteligencia artificial',
    description:
      'Integración de modelos de IA en productos reales: asistentes, automatización de tareas y procesamiento de texto y documentos.',
    tags: ['Modelos de lenguaje', 'APIs de IA', 'Automatización'],
    tone: 'bg-violet-50 text-violet-600 border-violet-200',
  },
  {
    icon: Database,
    title: 'Datos & análisis',
    description:
      'Limpieza, transformación y visualización de datos para tomar decisiones: de un Excel desordenado a un tablero claro.',
    tags: ['ETL', 'CSV · Excel · JSON', 'Gráficos'],
    tone: 'bg-blue-50 text-blue-600 border-blue-200',
  },
];

const STACK: { group: string; items: string[] }[] = [
  { group: 'Lenguajes', items: ['Kotlin', 'Rust', 'TypeScript', 'JavaScript', 'Python'] },
  { group: 'Web', items: ['React', 'Vite', 'Tailwind CSS', 'FastAPI', 'APIs REST'] },
  { group: 'Gráficos & 3D', items: ['Three.js', 'React Three Fiber', 'Recharts'] },
  { group: 'IA & datos', items: ['Integración de LLMs', 'Pipelines ETL', 'Hojas de cálculo'] },
];

const PROJECTS: { icon: IconType; title: string; description: string; stack: string[]; app: string; tone: string }[] = [
  {
    icon: Atom,
    title: 'Química 3D',
    description: 'Simulador molecular en 3D con tabla periódica completa y cálculo de masa molar.',
    stack: ['Three.js', 'React'],
    app: 'chemistry',
    tone: 'bg-emerald-50 text-brand-emerald border-emerald-200',
  },
  {
    icon: Sprout,
    title: 'AgroTech 360',
    description: 'Plataforma agropecuaria: modelos de crecimiento, gestión ganadera y agricultura de precisión.',
    stack: ['React', 'Modelación matemática'],
    app: 'agrotech',
    tone: 'bg-teal-50 text-teal-600 border-teal-200',
  },
  {
    icon: Cpu,
    title: 'Planificador de CPU',
    description: 'Simulador de algoritmos FCFS, SJF, Round Robin y Prioridad con diagrama de Gantt.',
    stack: ['Algoritmos', 'Exportación Excel'],
    app: 'calculator',
    tone: 'bg-cyan-50 text-cyan-600 border-cyan-200',
  },
  {
    icon: Database,
    title: 'Herramienta ETL',
    description: 'Carga, perfilado y transformación de datos CSV, Excel o JSON con gráficos interactivos.',
    stack: ['Análisis de datos', 'Visualización'],
    app: 'etl',
    tone: 'bg-blue-50 text-blue-600 border-blue-200',
  },
  {
    icon: Briefcase,
    title: 'Gestión empresarial',
    description: 'Control de gastos, órdenes de compra con IVA y tablero de indicadores financieros.',
    stack: ['Dashboards', 'Reportes XLSX'],
    app: 'admin',
    tone: 'bg-indigo-50 text-indigo-600 border-indigo-200',
  },
  {
    icon: Calculator,
    title: 'Calculadora científica',
    description: 'Evaluador algebraico, cálculo matricial y graficador de funciones en tiempo real.',
    stack: ['math.js', 'Gráficas'],
    app: 'scientific',
    tone: 'bg-amber-50 text-amber-600 border-amber-200',
  },
];

const PROCESS: { icon: IconType; title: string; description: string }[] = [
  { icon: MessageSquare, title: 'Escuchar', description: 'Entender el problema, quién lo usará y qué resultado se espera.' },
  { icon: PenTool, title: 'Diseñar', description: 'Definir pantallas, arquitectura y la tecnología adecuada para el caso.' },
  { icon: Wrench, title: 'Construir', description: 'Desarrollo por entregas cortas, con avances que se pueden probar.' },
  { icon: Rocket, title: 'Entregar', description: 'Publicación, ajustes finales y acompañamiento después del lanzamiento.' },
];


const VIDEO_SRC = '/videos/' + encodeURIComponent('WhatsApp Video 2026-02-08 at 3.04.57 PM.mp4');

/** Video de presentación: arranca sin sonido y solo se reproduce cuando está en pantalla. */
const VideoShowcase: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
    if (!video.muted) video.play().catch(() => {});
  };

  return (
    <section className="py-14 sm:py-20 bg-slate-900 relative overflow-hidden">
      <div className="absolute -top-24 right-0 w-[420px] h-[420px] bg-emerald-500/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center relative">
        <div className="space-y-4 text-center lg:text-left">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-emerald-300 tracking-wide font-display">
            <PlayCircle size={14} /> EN ACCIÓN
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-white tracking-tight">
            Mira cómo trabajamos
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto lg:mx-0">
            Un vistazo a Atlas Tech Col: el día a día detrás de cada página web, aplicación y herramienta que construimos
            desde La Unión, Valle del Cauca.
          </p>
        </div>

        <div className="relative w-full max-w-[290px] sm:max-w-[320px] mx-auto rounded-[2.25rem] p-2.5 bg-slate-800 border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,210,106,0.35)]">
          <div className="relative rounded-[1.75rem] overflow-hidden bg-black aspect-[464/832]">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              muted
              loop
              playsInline
              preload="metadata"
            >
              <source src={VIDEO_SRC} type="video/mp4" />
              Tu navegador no soporta el elemento de video.
            </video>
            <button
              onClick={toggleSound}
              className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full transition-all backdrop-blur-sm shadow-lg"
              title={isMuted ? 'Activar sonido' : 'Desactivar sonido'}
              aria-label={isMuted ? 'Activar sonido' : 'Desactivar sonido'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const QueHacemosPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-hidden selection:bg-brand-emerald/20 selection:text-brand-dark">
      <Navbar />

      <main className="flex-grow">
        {/* Presentación */}
        <section className="relative py-14 sm:py-20 lg:py-24 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 light-tech-grid border-b border-brand-border overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-center relative z-10">
            <div className="space-y-6 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
                <Sparkles size={14} className="text-brand-emerald" />
                QUÉ HACEMOS
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display text-slate-900 tracking-tight leading-[1.05]">
                Hola, soy <span className="text-brand-emerald">Santiago</span>.
                <br className="hidden sm:block" /> Construyo software que se usa.
              </h1>
              <p className="max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-slate-600 leading-relaxed">
                Estudiante de Ingeniería de Sistemas y desarrollador detrás de Atlas Tech Col. He creado páginas web,
                aplicaciones de escritorio en Kotlin y Rust, y soluciones con inteligencia artificial. Aquí está lo que hago
                y algunos de los proyectos que puedes probar ahora mismo.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <a
                  href="#proyectos"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('proyectos')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-all"
                >
                  Ver proyectos
                  <ArrowRight size={16} />
                </a>
                <a
                  href="/contacto"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-white text-slate-800 border border-brand-border hover:border-brand-emerald hover:text-brand-emeraldDark transition-all"
                >
                  Hablemos de tu idea
                </a>
              </div>
            </div>

            {/* Tarjeta tipo editor con el perfil */}
            <div className="w-full max-w-lg mx-auto lg:max-w-none rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950/60">
                <span className="w-3 h-3 rounded-full bg-rose-400/80" />
                <span className="w-3 h-3 rounded-full bg-amber-400/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
                <span className="ml-2 inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                  <Terminal size={12} /> perfil.kt
                </span>
              </div>
              <pre className="p-4 sm:p-6 text-[12px] sm:text-sm leading-relaxed font-mono text-slate-300 overflow-x-auto">
                <code>
                  <span className="text-violet-300">data class</span> <span className="text-amber-200">Perfil</span>(
                  {'\n'}  <span className="text-sky-300">nombre</span> = <span className="text-emerald-300">"Santiago"</span>,
                  {'\n'}  <span className="text-sky-300">formacion</span> = <span className="text-emerald-300">"Ing. de Sistemas"</span>,
                  {'\n'}  <span className="text-sky-300">base</span> = <span className="text-emerald-300">"La Unión, Valle"</span>,
                  {'\n'}  <span className="text-sky-300">lenguajes</span> = <span className="text-violet-300">listOf</span>(
                  {'\n'}    <span className="text-emerald-300">"Kotlin"</span>, <span className="text-emerald-300">"Rust"</span>,
                  {'\n'}    <span className="text-emerald-300">"TypeScript"</span>, <span className="text-emerald-300">"Python"</span>
                  {'\n'}  ),
                  {'\n'}  <span className="text-sky-300">hace</span> = <span className="text-violet-300">listOf</span>(
                  {'\n'}    <span className="text-emerald-300">"Web"</span>, <span className="text-emerald-300">"Escritorio"</span>, <span className="text-emerald-300">"IA"</span>
                  {'\n'}  ),
                  {'\n'}  <span className="text-sky-300">disponible</span> = <span className="text-orange-300">true</span>
                  {'\n'})
                </code>
              </pre>
            </div>
          </div>
        </section>

        {/* Video de presentación (antes estaba en el inicio) */}
        <VideoShowcase />

        {/* Áreas de trabajo */}
        <section className="py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">Lo que hago</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Cuatro frentes de trabajo, desde la idea hasta un producto funcionando.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
            {AREAS.map((area) => {
              const Icon = area.icon;
              return (
                <article
                  key={area.title}
                  className="bg-white rounded-3xl border border-brand-border p-6 sm:p-8 shadow-card-soft hover:shadow-card-hover hover:border-brand-emerald transition-all duration-300"
                >
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center mb-5 ${area.tone}`}>
                    <Icon size={26} />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold font-display text-slate-900 mb-2">{area.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">{area.description}</p>
                  <div className="flex flex-wrap gap-2">
                    {area.tags.map((tag) => (
                      <span key={tag} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-brand-border text-[11px] font-semibold text-slate-700">
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Proyectos */}
        <section id="proyectos" className="py-14 sm:py-20 bg-slate-50/70 border-y border-brand-border light-dot-grid scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 sm:mb-12">
              <div className="max-w-2xl space-y-3">
                <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">Proyectos</h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Aplicaciones construidas por mí que funcionan dentro de este sitio. Ábrelas y pruébalas.
                </p>
              </div>
              <a href="/servicios" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-emeraldDark hover:underline self-start sm:self-auto">
                Ver catálogo completo <ArrowRight size={15} />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {PROJECTS.map((project) => {
                const Icon = project.icon;
                return (
                  <a
                    key={project.title}
                    href={`/servicios?app=${project.app}`}
                    className="group bg-white rounded-3xl border border-brand-border p-6 shadow-card-soft hover:shadow-card-hover hover:border-brand-emerald hover:-translate-y-1 transition-all duration-300 flex flex-col"
                  >
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${project.tone}`}>
                        <Icon size={24} />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                        Demo en vivo
                      </span>
                    </div>
                    <h3 className="text-lg font-bold font-display text-slate-900 group-hover:text-brand-emerald transition-colors mb-1.5">
                      {project.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-grow">{project.description}</p>
                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        {project.stack.map((s) => (
                          <span key={s} className="text-[11px] font-semibold text-slate-500">#{s.replace(/\s/g, '')}</span>
                        ))}
                      </div>
                      <ArrowRight size={16} className="shrink-0 text-slate-400 group-hover:text-brand-emerald group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* Stack y formación */}
        <section className="py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.4fr_1fr] gap-6 sm:gap-8">
          <div className="bg-white rounded-3xl border border-brand-border p-6 sm:p-8 shadow-card-soft">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center">
                <Code size={22} />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900">Herramientas que manejo</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {STACK.map((block) => (
                <div key={block.group}>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 font-display">{block.group}</p>
                  <div className="flex flex-wrap gap-2">
                    {block.items.map((item) => (
                      <span key={item} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-brand-border text-xs font-semibold text-slate-700">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 text-slate-300 rounded-3xl p-6 sm:p-8 shadow-card-soft flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-white/10 text-brand-emerald flex items-center justify-center">
                <GraduationCap size={22} />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">Formación</h2>
            </div>
            <p className="text-sm leading-relaxed mb-5">
              Estudiante de <strong className="text-white">Ingeniería de Sistemas</strong>. Combino la base académica —algoritmos,
              sistemas operativos, bases de datos— con proyectos reales construidos de principio a fin.
            </p>
            <ul className="space-y-2.5 text-sm mt-auto">
              {['Desarrollo web de extremo a extremo', 'Aplicaciones de escritorio en Kotlin y Rust', 'Integración de inteligencia artificial'].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-brand-emerald shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Proceso */}
        <section className="pb-14 sm:pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">Cómo trabajo</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">Un proceso simple y transparente, de la conversación al lanzamiento.</p>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROCESS.map((step, i) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="relative bg-white rounded-3xl border border-brand-border p-6 shadow-card-soft">
                  <span className="absolute top-5 right-6 font-display font-extrabold text-3xl text-slate-100">0{i + 1}</span>
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center mb-4">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-lg font-bold font-display text-slate-900 mb-1.5">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Llamado a la acción */}
        <section className="pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-8 sm:p-12 text-center text-white shadow-glow-emerald">
            <Layers className="mx-auto mb-4 opacity-90" size={32} />
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight mb-3">¿Tienes un proyecto en mente?</h2>
            <p className="max-w-xl mx-auto text-sm sm:text-base text-emerald-50 leading-relaxed mb-7">
              Una página web, una app de escritorio o una idea con IA: cuéntame qué necesitas y lo construimos.
            </p>
            <a
              href="/contacto"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-white text-emerald-700 hover:bg-emerald-50 transition-colors w-full sm:w-auto"
            >
              Contactar
              <ArrowRight size={16} />
            </a>
          </div>
        </section>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
};

export default QueHacemosPage;
