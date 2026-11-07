import React, { useState, Suspense, lazy, useMemo } from 'react';
import {
  ArrowLeft,
  Search,
  Cpu,
  Database,
  Sprout,
  Briefcase,
  Atom,
  Calculator,
  ExternalLink,
  ShieldCheck,
  Layers,
  CheckCircle2,
  Loader2
} from 'lucide-react';

// Lazy loading de las herramientas interactivas
const CPUSchedulerCalculator = lazy(() => import('./CPUSchedulerCalculator'));
const ETLTool = lazy(() => import('./ETLTool'));
const AgroTech360Tool = lazy(() => import('./AgroTech360Tool'));
const AdminEmpresasTool = lazy(() => import('./AdminEmpresasTool'));
const ScientificCalculatorTool = lazy(() => import('./ScientificCalculatorTool'));
const Chemistry3DTool = lazy(() => import('./Chemistry3DTool').then(module => ({ default: module.Chemistry3DTool })));

interface ServiceItem {
  id: string;
  title: string;
  category: 'ingenieria' | 'agro' | 'admin' | 'ciencia' | 'lite';
  categoryLabel: string;
  badge?: string;
  description: string;
  features: string[];
  icon: React.ComponentType<{ className?: string; size?: number }>;
  color: string;
  action: 'agrotech' | 'calculator' | 'etl' | 'admin' | 'scientific' | 'chemistry';
}

const SERVICES_DATA: ServiceItem[] = [
  {
    id: 'quimica-3d',
    title: 'Química 3D - Simulador Molecular',
    category: 'ciencia',
    categoryLabel: 'Ciencia & Modelación 3D',
    badge: 'Interactivo 3D',
    description: 'Visualización tridimensional de estructuras moleculares, enlaces químicos covalentes, iónicos y aromáticos con cálculo estequiométrico y fichas técnicas.',
    features: ['Entorno 3D con Three.js', 'Tabla periódica completa', 'Cálculo de masa molar', 'Presets moleculares'],
    icon: Atom,
    color: 'bg-emerald-50 text-brand-emerald border-emerald-200',
    action: 'chemistry'
  },
  {
    id: 'agrotech-360',
    title: 'AgroTech 360',
    category: 'agro',
    categoryLabel: 'Sector Agropecuario',
    badge: 'Integral',
    description: 'Plataforma técnica para modelación matemática de crecimiento, agricultura de precisión, gestión pecuaria de biomasa, agroindustria y métricas ESG.',
    features: ['Modelación de Gompertz', 'Mapas de dosis variable', 'Gestión ganadera', 'Sistema experto fitopatológico'],
    icon: Sprout,
    color: 'bg-teal-50 text-teal-600 border-teal-200',
    action: 'agrotech'
  },
  {
    id: 'cpu-scheduler',
    title: 'Calculadora de Planificación de CPU',
    category: 'ingenieria',
    categoryLabel: 'Ingeniería de Sistemas',
    badge: 'Sistemas Operativos',
    description: 'Simulador algorítmico de planificación de procesos con ejecución interactiva de algoritmos FCFS, SJF, Round Robin y Prioridad con diagrama de Gantt.',
    features: ['Métricas de espera y retorno', 'Diagrama interactivo de Gantt', 'Comparativa multialgoritmo', 'Exportación a Excel'],
    icon: Cpu,
    color: 'bg-cyan-50 text-cyan-600 border-cyan-200',
    action: 'calculator'
  },
  {
    id: 'etl-data',
    title: 'Herramienta ETL de Datos',
    category: 'ingenieria',
    categoryLabel: 'Analítica & Datos',
    badge: 'Data Pipeline',
    description: 'Carga, perfilado estadístico, transformaciones avanzadas, limpieza de nulos y visualización interactiva de conjuntos de datos en CSV, Excel o JSON.',
    features: ['Diagnóstico de calidad automático', 'Transformación sin código', 'Gráficos dinámicos', 'Exportación multiformato'],
    icon: Database,
    color: 'bg-blue-50 text-blue-600 border-blue-200',
    action: 'etl'
  },
  {
    id: 'admin-empresas',
    title: 'Administración & Gestión Financiera',
    category: 'admin',
    categoryLabel: 'Gestión Empresarial',
    badge: 'Finanzas',
    description: 'Sistema administrativo integral: control de gastos categorizados, órdenes de compra con cálculo automatizado de IVA y tablero de KPIs en tiempo real.',
    features: ['Control de presupuestos', 'Órdenes de compra comerciales', 'KPIs financieros', 'Generación de reportes XLSX'],
    icon: Briefcase,
    color: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    action: 'admin'
  },
  {
    id: 'scientific-calc',
    title: 'Calculadora Científica & Graficador Lite',
    category: 'lite',
    categoryLabel: 'Herramientas Lite',
    badge: 'Utilidad Rápida',
    description: 'Herramienta de cálculo matemático avanzado: evaluación de funciones trigonométricas, cálculo matricial y graficador de curvas en tiempo real.',
    features: ['Evaluador algebraico rápido', 'Graficador de funciones cartesianas', 'Operaciones trigonométricas', 'Interfaz optimizada'],
    icon: Calculator,
    color: 'bg-amber-50 text-amber-600 border-amber-200',
    action: 'scientific'
  }
];

export const ServiciosPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Estados para abrir modales interactivos
  const [showAgroTech, setShowAgroTech] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showETL, setShowETL] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showScientificCalc, setShowScientificCalc] = useState(false);
  const [showChemistry, setShowChemistry] = useState(false);

  const handleOpenTool = (action: ServiceItem['action']) => {
    switch (action) {
      case 'agrotech':
        setShowAgroTech(true);
        break;
      case 'calculator':
        setShowCalculator(true);
        break;
      case 'etl':
        setShowETL(true);
        break;
      case 'admin':
        setShowAdmin(true);
        break;
      case 'scientific':
        setShowScientificCalc(true);
        break;
      case 'chemistry':
        setShowChemistry(true);
        break;
    }
  };

  const filteredServices = useMemo(() => {
    return SERVICES_DATA.filter(service => {
      const matchesCategory = selectedCategory === 'todos' || service.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        service.title.toLowerCase().includes(q) || 
        service.description.toLowerCase().includes(q) || 
        service.categoryLabel.toLowerCase().includes(q) ||
        service.features.some(f => f.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const categories = [
    { id: 'todos', label: 'Todos los Servicios' },
    { id: 'ingenieria', label: 'Ingeniería & Datos' },
    { id: 'agro', label: 'Agropecuaria' },
    { id: 'admin', label: 'Gestión & Negocios' },
    { id: 'ciencia', label: 'Ciencia 3D' },
    { id: 'lite', label: 'Herramientas Lite' }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-brand-emerald/20 selection:text-brand-dark">
      {/* Header Sticky con Tema Blanco de Stitch */}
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
            <a href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-brand-border flex items-center justify-center p-1.5 shadow-sm">
                <img src="/LogoAC.png?v=1" alt="Atlas Tech Col Logo" className="w-full h-full object-contain" />
              </div>
              <span className="font-display font-extrabold text-xl text-slate-900 tracking-tight">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-500 font-semibold text-xs ml-0.5">Col</span>
              </span>
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600">
              <span className="w-2 h-2 rounded-full bg-brand-emerald"></span>
              <span>CATÁLOGO DE SERVICIOS</span>
            </div>
          </div>
        </div>
      </header>

      {/* Hero de Servicios con Fondo Digital Claro Stitch */}
      <section className="relative py-14 lg:py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 light-tech-grid border-b border-brand-border overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
            <Layers size={14} className="text-brand-emerald" />
            CENTRO UNIFICADO DE SOLUCIONES
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Nuestros Servicios &{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
              Herramientas Especializadas
            </span>
          </h1>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Accede al catálogo completo de aplicaciones e instrumentos tecnológicos diseñados para ingeniería, modelación molecular 3D, analítica de datos, gestión agropecuaria y finanzas corporativas.
          </p>

          {/* Barra de Búsqueda Interactiva */}
          <div className="max-w-xl mx-auto relative pt-4">
            <Search className="absolute left-4 top-[calc(50%+8px)] -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar servicio por nombre, tecnología o área..."
              className="w-full pl-11 pr-20 py-3.5 bg-white border border-brand-border rounded-2xl shadow-card-soft text-sm text-slate-800 focus:outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/20 transition-all placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-[calc(50%+8px)] -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 bg-slate-100 px-2 py-1 rounded-lg"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Filtros de Categoría */}
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto pt-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
                  selectedCategory === cat.id
                    ? 'bg-brand-emerald text-white shadow-glow-emerald'
                    : 'bg-white text-slate-600 hover:bg-slate-50 border border-brand-border'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grid de Servicios y Aplicaciones con estilo Stitch */}
      <main className="flex-grow py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between mb-8">
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            Mostrando <span className="font-bold text-slate-900">{filteredServices.length}</span> de {SERVICES_DATA.length} servicios disponibles
          </p>
          {selectedCategory !== 'todos' && (
            <button
              onClick={() => setSelectedCategory('todos')}
              className="text-xs font-bold text-brand-emeraldDark hover:underline"
            >
              Restablecer filtros
            </button>
          )}
        </div>

        {filteredServices.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-brand-border p-8 shadow-card-soft">
            <Search className="mx-auto text-slate-300 mb-4" size={48} />
            <h3 className="text-lg font-bold font-display text-slate-800 mb-2">No se encontraron servicios</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              No hay herramientas que coincidan con el término "{searchQuery}". Prueba seleccionando otra categoría o limpiando la búsqueda.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('todos'); }}
              className="px-6 py-2.5 bg-brand-emerald text-white font-bold rounded-xl text-sm hover:bg-emerald-600 shadow-glow-emerald transition-all"
            >
              Ver todos los servicios
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredServices.map((service) => {
              const IconComp = service.icon;
              return (
                <div
                  key={service.id}
                  className="bg-white rounded-3xl border border-brand-border hover:border-brand-emerald p-6 sm:p-8 flex flex-col justify-between shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 relative overflow-hidden group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-105 duration-300 shadow-sm ${service.color}`}>
                        <IconComp size={28} />
                      </div>
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-50 text-slate-700 border border-brand-border">
                        {service.badge || service.categoryLabel}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold font-display text-slate-900 mb-2.5 group-hover:text-brand-emerald transition-colors">
                      {service.title}
                    </h3>
                    
                    <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                      {service.description}
                    </p>

                    <div className="border-t border-slate-100 pt-4 mb-6">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 font-display">
                        Capacidades Principales
                      </p>
                      <ul className="space-y-1.5">
                        {service.features.map((feat, i) => (
                          <li key={i} className="text-xs text-slate-600 flex items-center gap-2">
                            <CheckCircle2 size={13} className="text-brand-emerald shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenTool(service.action)}
                    className="w-full py-3.5 px-4 bg-brand-emerald text-white hover:bg-emerald-600 font-bold text-sm rounded-xl shadow-glow-emerald hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2 group-hover:translate-y-[-1px]"
                  >
                    <span>Abrir Herramienta</span>
                    <ExternalLink size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer de la Página de Servicios con estilo Stitch */}
      <footer className="bg-white border-t border-brand-border py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Atlas Tech Col © 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <a href="/" className="hover:text-brand-emerald transition-colors">
              Página Principal
            </a>
            <span className="text-slate-300">•</span>
            <a href="/nosotros" target="_blank" rel="noopener noreferrer" className="hover:text-brand-emerald transition-colors">
              Nosotros
            </a>
            <span className="text-slate-300">•</span>
            <a href="/contacto" target="_blank" rel="noopener noreferrer" className="hover:text-brand-emerald transition-colors">
              Contacto y Soporte
            </a>
          </div>
        </div>
      </footer>

      {/* Modales Interactivos en Suspense */}
      <Suspense fallback={
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl flex flex-col items-center gap-4 shadow-2xl border border-brand-border">
            <Loader2 className="animate-spin text-brand-emerald w-10 h-10" />
            <p className="text-slate-600 font-semibold font-sans text-sm">Cargando herramienta...</p>
          </div>
        </div>
      }>
        {showAgroTech && <AgroTech360Tool isOpen={showAgroTech} onClose={() => setShowAgroTech(false)} />}
        {showCalculator && <CPUSchedulerCalculator onClose={() => setShowCalculator(false)} />}
        {showETL && <ETLTool isOpen={showETL} onClose={() => setShowETL(false)} />}
        {showAdmin && <AdminEmpresasTool isOpen={showAdmin} onClose={() => setShowAdmin(false)} />}
        {showScientificCalc && <ScientificCalculatorTool isOpen={showScientificCalc} onClose={() => setShowScientificCalc(false)} />}
        {showChemistry && <Chemistry3DTool isOpen={showChemistry} onClose={() => setShowChemistry(false)} />}
      </Suspense>
    </div>
  );
};

export default ServiciosPage;
