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
  Sparkles,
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
    color: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-emerald-600',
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
    color: 'from-green-500/10 to-emerald-500/10 border-green-500/30 text-green-600',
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
    color: 'from-blue-500/10 to-indigo-500/10 border-blue-500/30 text-blue-600',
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
    color: 'from-cyan-500/10 to-blue-500/10 border-cyan-500/30 text-cyan-600',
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
    color: 'from-purple-500/10 to-violet-500/10 border-purple-500/30 text-purple-600',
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
    color: 'from-amber-500/10 to-orange-500/10 border-amber-500/30 text-amber-600',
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
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Barra de Navegación de la Página de Servicios */}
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
              Plataforma Certificada
            </span>
          </div>
        </div>
      </header>

      {/* Hero de la Página de Servicios */}
      <section className="relative py-12 md:py-16 bg-gradient-to-b from-white to-slate-50 border-b border-gray-200 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:28px_28px] pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4 uppercase tracking-wider">
            <Layers size={14} /> Centro Unificado de Soluciones
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-gray-900 tracking-tight mb-4">
            Nuestros Servicios y Herramientas Especializadas
          </h1>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-gray-600 leading-relaxed mb-8">
            Accede al catálogo completo de aplicaciones e instrumentos tecnológicos diseñados para ingeniería, modelación molecular 3D, analítica de datos, gestión agropecuaria y finanzas corporativas.
          </p>

          {/* Barra de Búsqueda Interactiva */}
          <div className="max-w-xl mx-auto relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar servicio por nombre, tecnología o área..."
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-300 rounded-2xl shadow-sm text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 hover:text-gray-700"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Filtros de Categoría */}
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
                  selectedCategory === cat.id
                    ? 'bg-gray-900 text-white shadow-md'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grid de Servicios y Aplicaciones */}
      <main className="flex-grow py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between mb-8">
          <p className="text-sm font-semibold text-gray-500">
            Mostrando <span className="font-bold text-gray-900">{filteredServices.length}</span> de {SERVICES_DATA.length} servicios disponibles
          </p>
          {selectedCategory !== 'todos' && (
            <button
              onClick={() => setSelectedCategory('todos')}
              className="text-xs font-bold text-primary hover:underline"
            >
              Restablecer filtros
            </button>
          )}
        </div>

        {filteredServices.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
            <Search className="mx-auto text-gray-300 mb-4" size={48} />
            <h3 className="text-lg font-bold text-gray-800 mb-2">No se encontraron servicios</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              No hay herramientas que coincidan con el término "{searchQuery}". Prueba seleccionando otra categoría o limpiando la búsqueda.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('todos'); }}
              className="px-6 py-2.5 bg-primary text-black font-bold rounded-xl text-sm hover:bg-primary/90 transition-all shadow-sm"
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
                  className="bg-white rounded-3xl border border-gray-200 hover:border-primary/40 p-6 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 relative overflow-hidden group"
                >
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-110 duration-300 ${service.color}`}>
                        <IconComp size={28} />
                      </div>
                      <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200">
                        {service.badge || service.categoryLabel}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-gray-900 mb-2.5 group-hover:text-primary transition-colors">
                      {service.title}
                    </h3>
                    
                    <p className="text-sm text-gray-600 leading-relaxed mb-6">
                      {service.description}
                    </p>

                    <div className="border-t border-gray-100 pt-4 mb-6">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                        Capacidades Principales
                      </p>
                      <ul className="space-y-1.5">
                        {service.features.map((feat, i) => (
                          <li key={i} className="text-xs text-gray-600 flex items-center gap-2">
                            <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenTool(service.action)}
                    className="w-full py-3 px-4 bg-gray-900 hover:bg-primary hover:text-black text-white font-bold text-sm rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-sm group-hover:shadow-md"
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

      {/* Footer de la Página de Servicios */}
      <footer className="bg-white border-t border-gray-200 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            Atlas Tech Col © 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4">
            <a href="/" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Página Principal
            </a>
            <span className="text-gray-300">•</span>
            <a href="/#contacto" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Contacto y Soporte
            </a>
          </div>
        </div>
      </footer>

      {/* Modales Interactivos en Suspense */}
      <Suspense fallback={
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl flex flex-col items-center gap-4 shadow-xl">
            <Loader2 className="animate-spin text-primary w-10 h-10" />
            <p className="text-gray-600 font-medium font-sans">Cargando herramienta...</p>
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

