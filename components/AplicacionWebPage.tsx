import React, { useState, useEffect, Suspense, lazy, useMemo } from 'react';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { normalizeText } from '../utils/text';
import {
  Search,
  Cpu,
  Database,
  Sprout,
  Briefcase,
  Atom,
  Calculator,
  AppWindow as AppWindowIcon,
  ShieldCheck,
  Layers,
  CheckCircle2,
  ArrowRight,
  QrCode,
  Percent,
  ImageDown,
  ClipboardList,
  FileText,
  FileSearch,
  Lightbulb,
  Signpost
} from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import ErrorBoundary from './ErrorBoundary';
import AppWindow, { AppBootScreen } from './AppWindow';
import { TOOL_ACTIONS, type ToolAction } from '../content/estadisticas';

// Lazy loading de las herramientas interactivas
const CPUSchedulerCalculator = lazy(() => import('./CPUSchedulerCalculator'));
const ETLTool = lazy(() => import('./ETLTool'));
const AgroTech360Tool = lazy(() => import('./AgroTech360Tool'));
const AdminEmpresasTool = lazy(() => import('./AdminEmpresasTool'));
const ScientificCalculatorTool = lazy(() => import('./ScientificCalculatorTool'));
const Chemistry3DTool = lazy(() => import('./Chemistry3DTool').then(module => ({ default: module.Chemistry3DTool })));
const QRGeneratorTool = lazy(() => import('./tools/QRGeneratorTool'));
const PriceCalculatorTool = lazy(() => import('./tools/PriceCalculatorTool'));
const ImageCompressorTool = lazy(() => import('./tools/ImageCompressorTool'));
const ProjectQuoteTool = lazy(() => import('./tools/ProjectQuoteTool'));
const QuotePdfTool = lazy(() => import('./tools/QuotePdfTool'));
const ATSFilterTool = lazy(() => import('./tools/ATSFilterTool'));
const NeonFlexTool = lazy(() => import('./tools/neon/NeonFlexTool'));
const AcrylicStudioTool = lazy(() => import('./tools/acrilico/AcrylicStudioTool'));

// La lista de herramientas vive en content/estadisticas.ts: de ahí sale también el contador del inicio.

const readToolFromUrl = (): ToolAction | null => {
  const app = new URLSearchParams(window.location.search).get('app');
  return (TOOL_ACTIONS as readonly string[]).includes(app ?? '') ? (app as ToolAction) : null;
};

/** Ruta de esta página. Las apps se abren con ?app=... para que Atrás cierre la ventana. */
const PAGE_PATH = '/aplicacion-web';

interface ServiceItem {
  id: string;
  title: string;
  category: 'productos' | 'ingenieria' | 'agro' | 'admin' | 'ciencia' | 'lite';
  /** true: producto completo listo para usar; false/undefined: demo. */
  product?: boolean;
  categoryLabel: string;
  badge?: string;
  description: string;
  features: string[];
  icon: React.ComponentType<{ className?: string; size?: number }>;
  color: string;
  action: ToolAction;
}

const SERVICES_DATA: ServiceItem[] = [
  {
    id: 'filtro-ats',
    title: 'Filtro ATS para hojas de vida',
    category: 'productos',
    categoryLabel: 'En Línea',
    product: true,
    badge: 'Empleo',
    description: 'Sube tu hoja de vida y descubre si pasaría los filtros ATS que usan las empresas. Recibe un puntaje de 0 a 100 explicado, gráficas de tus puntos débiles y consejos concretos para mejorarla. Si quieres, Esmeralda (nuestra IA) te reescribe el perfil y los logros.',
    features: ['PDF, Word o texto', 'Puntaje honesto por categoría', 'Gráficas de barras y de radar', 'Mejoras con IA (opcional)', 'Informe en PDF'],
    icon: FileSearch,
    color: 'bg-emerald-50 text-brand-emerald border-emerald-200',
    action: 'ats'
  },
  {
    id: 'neon-flex',
    title: 'Neón Studio 3D',
    category: 'productos',
    categoryLabel: 'En Línea',
    product: true,
    badge: 'Interactivo 3D',
    description: 'Diseña carteles en neón flex y muéstrale al cliente cómo se verán sobre su pared o sobre su acrílico, de día y de noche, en 3D. Dibuja a mano, arma el cartel con fotos y texto o pídeselo a Esmeralda, y descarga un PDF con las vistas.',
    features: ['Plantillas de cartel profesional', 'Texto en arco y marcos con un clic', 'Calcar detalles de la foto', 'Curvas como vectores (nodos y manijas)', 'Tablero con asistente de trazo', 'Color y fuente por letra', 'Íconos pintados por partes', 'Neón sobre la foto del acrílico', 'Armar cartel con fotos y texto', 'PDF para el cliente'],
    icon: Lightbulb,
    color: 'bg-emerald-50 text-brand-emerald border-emerald-200',
    action: 'neon'
  },
  {
    id: 'acrilico-studio',
    title: 'Acrílico Studio 3D',
    category: 'productos',
    categoryLabel: 'En Línea',
    product: true,
    badge: 'Interactivo 3D',
    description: 'Arma carteles de acrílico y muéstrale al cliente cómo quedarán en su pared, en 3D, de día y de noche: placa redonda, rectangular, a la medida o letras sueltas, en espejo dorado, plateado, transparente o de color. Pegado a la pared, con separadores, en bandera o colgado del techo, de una o dos caras, y descarga un PDF con las vistas y la ficha.',
    features: ['Estilos de cartel listos', 'Placa redonda, rectangular u óvalo', 'Acrílico a la medida (silueta)', 'Letras sueltas en relieve', 'Espejo dorado, plateado y oro rosa', 'Pared, separadores, bandera o techo', 'Doble cara', 'Retroiluminado y caja de luz', 'Logo impreso', 'PDF con área para cotizar'],
    icon: Signpost,
    color: 'bg-emerald-50 text-brand-emerald border-emerald-200',
    action: 'acrilico'
  },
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
    product: true,
    badge: 'Sistemas Operativos',
    description: 'Simulador algorítmico de planificación de procesos con ejecución interactiva de algoritmos FCFS, SJF, Round Robin y Prioridad con diagrama de Gantt.',
    features: ['Métricas de espera y retorno', 'Diagrama interactivo de Gantt', 'Comparativa multialgoritmo', 'Exportación a Excel'],
    icon: Cpu,
    color: 'bg-green-50 text-green-700 border-green-200',
    action: 'calculator'
  },
  {
    id: 'etl-data',
    title: 'Herramienta ETL de Datos',
    category: 'ingenieria',
    categoryLabel: 'Analítica & Datos',
    product: true,
    badge: 'Data Pipeline',
    description: 'Carga, perfilado estadístico, transformaciones avanzadas, limpieza de nulos y visualización interactiva de conjuntos de datos en CSV, Excel o JSON.',
    features: ['Diagnóstico de calidad automático', 'Transformación sin código', 'Gráficos dinámicos', 'Exportación multiformato'],
    icon: Database,
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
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
    color: 'bg-green-50 text-green-600 border-green-200',
    action: 'admin'
  },
  {
    id: 'scientific-calc',
    title: 'Calculadora Científica & Graficador Lite',
    category: 'lite',
    categoryLabel: 'Herramientas Lite',
    product: true,
    badge: 'Utilidad Rápida',
    description: 'Herramienta de cálculo matemático avanzado: evaluación de funciones trigonométricas, cálculo matricial y graficador de curvas en tiempo real.',
    features: ['Evaluador algebraico rápido', 'Graficador de funciones cartesianas', 'Operaciones trigonométricas', 'Interfaz optimizada'],
    icon: Calculator,
    color: 'bg-amber-50 text-amber-600 border-amber-200',
    action: 'scientific'
  },
  {
    id: 'generador-qr',
    title: 'Generador de Códigos QR',
    category: 'lite',
    categoryLabel: 'Herramientas Lite',
    product: true,
    badge: 'Para negocios',
    description: 'Crea códigos QR para tu página, tu WhatsApp, la red WiFi del local o cualquier texto, y descárgalos listos para imprimir.',
    features: ['Enlace, WhatsApp, WiFi o texto', 'Colores personalizables', 'Descarga en PNG y SVG', 'Funciona sin conexión'],
    icon: QrCode,
    color: 'bg-slate-50 text-slate-800 border-slate-200',
    action: 'qr'
  },
  {
    id: 'calculadora-precios',
    title: 'Calculadora de Precios e IVA',
    category: 'admin',
    categoryLabel: 'Gestión Empresarial',
    product: true,
    badge: 'Emprendedores',
    description: 'A partir del costo y el margen que quieres ganar, calcula el precio de venta con IVA, la ganancia por unidad y cuántas unidades necesitas vender al mes para cubrir gastos.',
    features: ['IVA del 19%, 5% o exento', 'Margen sobre el precio de venta', 'Punto de equilibrio mensual', 'Valores en pesos colombianos'],
    icon: Percent,
    color: 'bg-rose-50 text-rose-600 border-rose-200',
    action: 'precios'
  },
  {
    id: 'compresor-webp',
    title: 'Compresor de Imágenes a WebP',
    category: 'lite',
    categoryLabel: 'Herramientas Lite',
    product: true,
    badge: 'Para tu web',
    description: 'Reduce el peso de tus fotos para tu página o tus redes. Las imágenes se procesan en tu propio navegador: no se suben a ningún servidor.',
    features: ['Varias imágenes a la vez', 'Calidad y tamaño ajustables', 'Compara el peso antes y después', 'Descarga individual'],
    icon: ImageDown,
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    action: 'webp'
  },
  {
    id: 'cotizador-web',
    title: 'Cotizador de Página Web',
    category: 'ingenieria',
    categoryLabel: 'Desarrollo Web',
    product: true,
    badge: 'Arma tu proyecto',
    description: 'Elige el tipo de sitio, las secciones y las funciones que necesitas, y envíanos el resumen para recibir una cotización a la medida.',
    features: ['Tipos de sitio y funciones', 'Resumen claro del alcance', 'Se envía al formulario de contacto', 'Sin registrarse'],
    icon: ClipboardList,
    color: 'bg-emerald-50 text-brand-emerald border-emerald-200',
    action: 'cotizador'
  },
  {
    id: 'cotizacion-pdf',
    title: 'Generador de Cotizaciones en PDF',
    category: 'admin',
    categoryLabel: 'Gestión Empresarial',
    product: true,
    badge: 'Documentos',
    description: 'Arma la cotización de tu negocio con tus datos, los productos, el IVA y el total, y guárdala en PDF para enviarla a tu cliente.',
    features: ['Productos y cantidades', 'IVA por producto', 'Totales automáticos', 'Guardar como PDF o imprimir'],
    icon: FileText,
    color: 'bg-teal-50 text-teal-600 border-teal-200',
    action: 'cotizacion'
  }
];

export const AplicacionWebPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Herramienta abierta, sincronizada con la URL (?app=...) para que el botón
  // Atrás del navegador/celular cierre la herramienta en lugar de salir de la página.
  const [activeTool, setActiveTool] = useState<ToolAction | null>(readToolFromUrl);

  useEffect(() => {
    const onPopState = () => setActiveTool(readToolFromUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenTool = (action: ToolAction) => {
    window.history.pushState({ atlasTool: action }, '', `${PAGE_PATH}?app=${action}`);
    setActiveTool(action);
  };

  const handleCloseTool = () => {
    if (window.history.state?.atlasTool) {
      window.history.back();
    } else {
      // Se entró directamente con ?app=...: limpiar la URL sin salir de la página.
      window.history.replaceState({}, '', PAGE_PATH);
      setActiveTool(null);
    }
  };

  const activeService = activeTool ? SERVICES_DATA.find((service) => service.action === activeTool) : undefined;

  // El filtro espera a que el usuario deje de escribir (debounce) y no distingue tildes.
  const debouncedQuery = useDebouncedValue(searchQuery, 250);
  const filteredServices = useMemo(() => {
    const q = normalizeText(debouncedQuery);
    return SERVICES_DATA.filter(service => {
      // 'En Línea' agrupa todas las apps completas, sin importar su área.
      const matchesCategory = selectedCategory === 'todos' ||
        (selectedCategory === 'productos' ? !!service.product : service.category === selectedCategory);
      const matchesSearch = !q ||
        normalizeText(service.title).includes(q) ||
        normalizeText(service.description).includes(q) ||
        normalizeText(service.categoryLabel).includes(q) ||
        service.features.some(f => normalizeText(f).includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, debouncedQuery]);

  const categories = [
    { id: 'todos', label: 'Todas las apps' },
    { id: 'productos', label: 'En Línea' },
    { id: 'ingenieria', label: 'Ingeniería & Datos' },
    { id: 'agro', label: 'Agropecuaria' },
    { id: 'admin', label: 'Gestión & Negocios' },
    { id: 'ciencia', label: 'Ciencia 3D' },
    { id: 'lite', label: 'Herramientas Lite' }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-brand-emerald/20 selection:text-brand-dark">
      <Navbar />

      {/* Encabezado de la Aplicación Web */}
      <section className="relative py-14 lg:py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 light-tech-grid border-b border-brand-border overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
            <Layers size={14} className="text-brand-emerald" />
            APLICACIÓN WEB DE ATLAS TECH COL
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Prueba nuestras{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
              aplicaciones en línea
            </span>{' '}
          </h1>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            {SERVICES_DATA.length} aplicaciones que funcionan directamente en tu navegador, sin instalar nada: herramientas para tu negocio, analítica de datos, gestión agropecuaria, ingeniería y modelación molecular 3D.
          </p>
          <div className="max-w-2xl mx-auto grid sm:grid-cols-2 gap-2.5 text-left text-sm">
            <p className="flex items-start gap-2.5 rounded-xl border-2 border-brand-emerald bg-white px-4 py-3 text-neutral-700">
              <span className="shrink-0 px-2 py-0.5 rounded-md bg-brand-emerald text-white text-[11px] font-bold uppercase tracking-wider">En Línea</span>
              <span>App completa y funcionando de verdad, gratis.</span>
            </p>
            <p className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-white px-4 py-3 text-neutral-700">
              <span className="shrink-0 px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200 text-neutral-700 text-[11px] font-bold uppercase tracking-wider">Demo</span>
              <span>
                Versión de muestra. ¿La quieres completa para tu empresa? Mira nuestros{' '}
                <a href="/servicios" className="font-bold text-emerald-700 underline underline-offset-2">servicios</a>.
              </span>
            </p>
          </div>

          {/* Barra de Búsqueda Interactiva */}
          <div className="max-w-xl mx-auto relative pt-4">
            <Search className="absolute left-4 top-[calc(50%+8px)] -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar app por nombre, tecnología o área..."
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
        {/* App abierta: ventana estilo escritorio dentro de la misma página */}
        {activeService && (
          <AppWindow
            key={activeService.action}
            title={activeService.title}
            icon={activeService.icon}
            tone={activeService.color}
            onClose={handleCloseTool}
          >
            <ErrorBoundary key={activeService.action} label="No pudimos abrir esta aplicación" onClose={handleCloseTool}>
              <Suspense fallback={<AppBootScreen title={activeService.title} icon={activeService.icon} tone={activeService.color} />}>
          {activeTool === 'agrotech' && <AgroTech360Tool isOpen onClose={handleCloseTool} />}
          {activeTool === 'calculator' && <CPUSchedulerCalculator onClose={handleCloseTool} />}
          {activeTool === 'etl' && <ETLTool isOpen onClose={handleCloseTool} />}
          {activeTool === 'admin' && <AdminEmpresasTool isOpen onClose={handleCloseTool} />}
          {activeTool === 'scientific' && <ScientificCalculatorTool isOpen onClose={handleCloseTool} />}
          {activeTool === 'chemistry' && <Chemistry3DTool isOpen onClose={handleCloseTool} />}
          {activeTool === 'qr' && <QRGeneratorTool onClose={handleCloseTool} />}
          {activeTool === 'precios' && <PriceCalculatorTool onClose={handleCloseTool} />}
          {activeTool === 'webp' && <ImageCompressorTool onClose={handleCloseTool} />}
          {activeTool === 'cotizador' && <ProjectQuoteTool onClose={handleCloseTool} />}
          {activeTool === 'cotizacion' && <QuotePdfTool onClose={handleCloseTool} />}
          {activeTool === 'ats' && <ATSFilterTool onClose={handleCloseTool} />}
          {activeTool === 'neon' && <NeonFlexTool onClose={handleCloseTool} />}
          {activeTool === 'acrilico' && <AcrylicStudioTool onClose={handleCloseTool} />}
              </Suspense>
            </ErrorBoundary>
          </AppWindow>
        )}

        <div className="flex items-center justify-between mb-8">
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            Mostrando <span className="font-bold text-slate-900">{filteredServices.length}</span> de {SERVICES_DATA.length} aplicaciones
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
            <h3 className="text-lg font-bold font-display text-slate-800 mb-2">No se encontraron aplicaciones</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              No hay aplicaciones que coincidan con el término "{searchQuery}". Prueba seleccionando otra categoría o limpiando la búsqueda.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('todos'); }}
              className="px-6 py-2.5 bg-brand-emerald text-white font-bold rounded-xl text-sm hover:bg-emerald-600 shadow-glow-emerald transition-all"
            >
              Ver todas las apps
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredServices.map((service) => {
              const IconComp = service.icon;
              return (
                <div
                  key={service.id}
                  className={`bg-white rounded-3xl ${service.product ? 'border-2 border-brand-emerald' : 'border'} ${activeTool === service.action ? 'border-brand-emerald ring-2 ring-brand-emerald/25' : service.product ? '' : 'border-brand-border'} hover:border-brand-emerald p-6 sm:p-8 flex flex-col justify-between shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 relative overflow-hidden group`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-105 duration-300 shadow-sm ${service.color}`}>
                        <IconComp size={28} />
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        {service.product ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-emerald text-white text-[11px] font-bold uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                            En Línea
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-md bg-neutral-100 border border-neutral-200 text-neutral-700 text-[11px] font-bold uppercase tracking-wider">
                            Demo
                          </span>
                        )}
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-50 text-slate-700 border border-brand-border">
                          {service.badge || service.categoryLabel}
                        </span>
                      </div>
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
                    onClick={() => (activeTool === service.action ? document.querySelector<HTMLElement>('.app-window')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : handleOpenTool(service.action))}
                    className="w-full py-3.5 px-4 bg-brand-emerald text-white hover:bg-emerald-600 font-bold text-sm rounded-xl shadow-glow-emerald hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2 group-hover:translate-y-[-1px]"
                  >
                    <span>{activeTool === service.action ? 'Ir a la ventana' : service.product ? 'Usar app' : 'Abrir demo'}</span>
                    <AppWindowIcon size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Cierre: de la demo al proyecto real */}
      <section className="border-t border-brand-border bg-slate-50/70 light-dot-grid">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">
              ¿Quieres una de estas para tu empresa?
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Construimos la versión completa, con tus datos, tus usuarios y tus procesos. Cuéntanos qué necesitas.
            </p>
          </div>
          <a
            href="/servicios"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-colors shrink-0"
          >
            Ver servicios
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AplicacionWebPage;
