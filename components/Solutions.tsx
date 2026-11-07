import React, { useState, Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';

const CPUSchedulerCalculator = lazy(() => import('./CPUSchedulerCalculator'));
const ETLTool = lazy(() => import('./ETLTool'));
const AgroTech360Tool = lazy(() => import('./AgroTech360Tool'));
const AdminEmpresasTool = lazy(() => import('./AdminEmpresasTool'));
const ScientificCalculatorTool = lazy(() => import('./ScientificCalculatorTool'));
const Chemistry3DTool = lazy(() => import('./Chemistry3DTool').then(module => ({ default: module.Chemistry3DTool })));

const solutions = [
  {
    title: 'AgroTech 360',
    desc: 'Plataforma integral para modelación matemática, agricultura de precisión, gestión pecuaria, agroindustria y sostenibilidad.',
    icon: 'eco',
    action: 'agrotech',
    badge: null,
    area: { label: '🌾 Agropecuaria', color: 'bg-green-100 text-green-700 border-green-200' },
  },
  {
    title: 'Calculadora de Planificación CPU',
    desc: 'Herramienta educativa para calcular y visualizar algoritmos de planificación de procesos (FCFS, SJF, RR, Priority) con diagrama de Gantt y exportación a Excel.',
    icon: 'computer',
    action: 'calculator',
    badge: null,
    area: { label: '⚙️ Ingeniería', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  },
  {
    title: 'Herramienta ETL de Datos',
    desc: 'Carga, transforma y visualiza datos desde CSV, Excel o JSON. Incluye transformaciones, gráficos interactivos y exportación.',
    icon: 'analytics',
    action: 'etl',
    badge: null,
    area: { label: '⚙️ Ingeniería', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  },
  {
    title: 'Administración de Empresas',
    desc: 'Gestión financiera completa: registro de gastos con categorías, órdenes de compra con cálculo de IVA, KPIs en tiempo real y exportación a Excel.',
    icon: 'business_center',
    action: 'admin',
    badge: '¡NUEVO!',
    area: { label: '💼 Administración', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  },
];

const Solutions: React.FC<{ onModalStateChange?: (hasActiveModal: boolean) => void }> = ({ onModalStateChange }) => {
  const [showAgroTech, setShowAgroTech] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showETL, setShowETL] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showScientificCalc, setShowScientificCalc] = useState(false);
  const [showChemistry, setShowChemistry] = useState(false);

  const handleCardClick = (action: string | null) => {
    if (action === 'agrotech') {
      setShowAgroTech(true);
    } else if (action === 'calculator') {
      setShowCalculator(true);
    } else if (action === 'etl') {
      setShowETL(true);
    } else if (action === 'admin') {
      setShowAdmin(true);
    }
  };

  return (
    <>
      {/* --- Soluciones Dinámicas en 3D --- */}
      <section className="py-8 sm:py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-4 text-gray-900 tracking-tight">
              Soluciones Dinámicas en 3D
            </h2>
            <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
            <p className="text-gray-600 max-w-2xl mx-auto text-base sm:text-lg">
              Explora modelos interactivos y visualizaciones tridimensionales de vanguardia para llevar tus proyectos al siguiente nivel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-1 gap-6 sm:gap-8 max-w-3xl mx-auto">
            <div onClick={() => setShowChemistry(true)} className="group p-8 sm:p-10 rounded-3xl bg-white shadow-xl shadow-gray-200/50 border border-gray-200 flex flex-col items-center justify-center text-center hover:bg-primary/5 hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/20 transition-all duration-500 transform hover:-translate-y-2 cursor-pointer relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 bg-primary/10 rounded-2xl border border-primary/20 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                 <span className="material-icons text-4xl sm:text-5xl text-primary drop-shadow-sm">science</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors">Química 3D</h3>
              <p className="text-gray-500 text-sm leading-relaxed">Visualización de estructuras moleculares, enlaces y compuestos en entornos interactivos 3D para una mejor comprensión científica y análisis molecular avanzado.</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- Nuestras Soluciones --- */}
      <section className="py-16 sm:py-20 md:py-24 bg-gray-50 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-4 text-gray-900 tracking-tight">
              Nuestras Soluciones
            </h2>
            <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
            <p className="text-gray-600 max-w-2xl mx-auto text-base sm:text-lg">
              Tecnología de punta aplicada a necesidades reales de negocio.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Solution Cards */}
            {solutions.map((item, idx) => (
              <div 
                key={idx}
                onClick={() => handleCardClick(item.action)}
                className="group p-6 sm:p-8 rounded-2xl bg-white border border-gray-100 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer active:scale-95 min-h-[200px] flex flex-col relative overflow-hidden"
              >
                {/* Área label — esquina superior izquierda */}
                <span className={`absolute top-4 left-4 px-2.5 py-1 text-xs font-semibold rounded-full border ${item.area.color}`}>
                  {item.area.label}
                </span>

                {item.badge && (
                  <span className="absolute top-4 right-4 px-2.5 py-1 bg-indigo-600 text-white text-xs font-black rounded-full animate-pulse shadow-lg shadow-indigo-600/30">
                    {item.badge}
                  </span>
                )}
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gray-100 rounded-xl flex items-center justify-center mt-8 mb-6 sm:mb-8 group-hover:bg-primary transition-colors duration-500">
                  <span className="material-icons text-2xl sm:text-3xl text-gray-700 group-hover:text-black">
                    {item.icon}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-3 sm:mb-4 text-gray-900 pr-16">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6 leading-relaxed flex-grow">
                  {item.desc}
                </p>
                <div className="text-primary font-bold flex items-center text-sm group-hover:gap-2 transition-all">
                  Abrir herramienta <span className="material-icons text-sm ml-1">arrow_forward</span>
                </div>
              </div>
            ))}
          </div>

          {/* Soluciones Lite Section */}
          <div className="mt-24 text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-4 text-gray-900 tracking-tight">
              Soluciones Lite
            </h2>
            <div className="w-20 h-1.5 bg-primary mx-auto rounded-full mb-6"></div>
            <p className="text-gray-600 max-w-2xl mx-auto text-base sm:text-lg">
              Herramientas rápidas, específicas y ligeras para tareas puntuales.
            </p>
          </div>

          <div className="flex justify-center">
            {/* Calculadora Científica Card */}
            <div 
              onClick={() => setShowScientificCalc(true)}
              className="group p-6 sm:p-8 rounded-3xl bg-white border border-gray-200 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer active:scale-95 w-full max-w-2xl flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-2 h-full bg-primary"></div>
              
              <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-primary transition-colors duration-500">
                <span className="material-icons text-4xl text-primary group-hover:text-white transition-colors duration-500">calculate</span>
              </div>
              
              <div className="flex-1 text-center sm:text-left">
                <h3 className="text-xl sm:text-2xl font-bold mb-2 text-gray-900 group-hover:text-primary transition-colors">
                  Calculadora Científica y Graficador
                </h3>
                <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-4">
                  Resuelve operaciones complejas, funciones trigonométricas y visualiza el comportamiento de ecuaciones de forma gráfica en tiempo real.
                </p>
                <div className="text-primary font-bold flex items-center justify-center sm:justify-start text-sm group-hover:gap-2 transition-all">
                  Abrir herramienta Lite <span className="material-icons text-sm ml-1">open_in_new</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl flex flex-col items-center gap-4 shadow-xl">
            <Loader2 className="animate-spin text-primary w-10 h-10" />
            <p className="text-gray-600 font-medium font-sans">Cargando herramienta...</p>
          </div>
        </div>
      }>
        {showAgroTech && <AgroTech360Tool isOpen={showAgroTech} onClose={() => setShowAgroTech(false)} onModalStateChange={onModalStateChange} />}
        {showCalculator && <CPUSchedulerCalculator onClose={() => setShowCalculator(false)} onModalStateChange={onModalStateChange} />}
        {showETL && <ETLTool isOpen={showETL} onClose={() => setShowETL(false)} onModalStateChange={onModalStateChange} />}
        {showAdmin && <AdminEmpresasTool isOpen={showAdmin} onClose={() => setShowAdmin(false)} onModalStateChange={onModalStateChange} />}
        {showScientificCalc && <ScientificCalculatorTool isOpen={showScientificCalc} onClose={() => setShowScientificCalc(false)} onModalStateChange={onModalStateChange} />}
        {showChemistry && <Chemistry3DTool isOpen={showChemistry} onClose={() => setShowChemistry(false)} onModalStateChange={onModalStateChange} />}
      </Suspense>
    </>
  );
};

export default Solutions;
