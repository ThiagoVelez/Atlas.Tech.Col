import React, { useEffect, useState, useMemo } from 'react';
import { Atom, AtomIcon, BarChart3, BookOpen, ChevronDown, Circle, CircleDot, FlaskConical, Link, Link2, Loader2, Plus, RefreshCw, Scale, Share2, Sparkles, Tag, Undo2, X } from 'lucide-react';
import { MoleculeSandbox3D } from './MoleculeSandbox3D';
import { useMoleculeStore, BondType, ModelType } from '../store/moleculeStore';
import { PeriodicTableSelector } from './PeriodicTableSelector';
import { MoleculeLibraryPanel } from './MoleculeLibraryPanel';
import { recognizeMolecule, getReadableFormula } from '../utils/moleculeRecognizer';
import { ELEMENTS_BY_SYMBOL } from '../utils/elementDatabase';

interface Chemistry3DToolProps {
  isOpen: boolean;
  onClose: () => void;
  onModalStateChange?: (hasActiveModal: boolean) => void;
}

const BOND_TYPES: { type: BondType; label: string; symbol: string; color: string; desc: string }[] = [
  { type: 'single',     label: 'Simple',     symbol: '—', color: '#64748b', desc: 'Enlace covalente simple (σ)' },
  { type: 'double',     label: 'Doble',      symbol: '=', color: '#3b82f6', desc: 'Dos pares de electrones compartidos' },
  { type: 'triple',     label: 'Triple',     symbol: '≡', color: '#8b5cf6', desc: 'Tres pares de electrones compartidos' },
  { type: 'aromatic',   label: 'Aromático',  symbol: '⬡', color: '#f59e0b', desc: 'Deslocalización electrónica (benceno)' },
  { type: 'ionic',      label: 'Iónico',     symbol: '~', color: '#ef4444', desc: 'Transferencia completa de electrones' },
  { type: 'coordinate', label: 'Coordinado', symbol: '→', color: '#10b981', desc: 'Un átomo dona ambos electrones (dativo)' },
];

const MODEL_TYPES: { type: ModelType; label: string; icon: React.ComponentType<{ size?: number; className?: string }>; desc: string }[] = [
  { type: 'ballAndStick', label: 'Bolas y palos',    icon: CircleDot, desc: 'Modelo clásico educativo' },
  { type: 'spaceFilling', label: 'Relleno espacial', icon: Circle, desc: 'Esferas de Van der Waals (CPK)' },
  { type: 'wireframe',    label: 'Esqueleto',        icon: Share2, desc: 'Solo estructura sin relleno' },
];

/** Texto oscuro sobre colores claros del elemento (H, He, S...) y blanco sobre los oscuros. */
const swatchText = (hex?: string) => {
  const n = parseInt((hex ?? '#888888').replace('#', '').padEnd(6, '8').slice(0, 6), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? 'text-slate-800' : 'text-white';
};

function useMolecularAnalysis() {
  const { atoms, bonds } = useMoleculeStore();
  return useMemo(() => {
    if (atoms.length === 0) return null;
    const mass = atoms.reduce((sum, atom) => {
      const el = ELEMENTS_BY_SYMBOL[atom.type];
      return sum + (el?.mass ?? 0);
    }, 0);
    const counts: Record<string, number> = {};
    atoms.forEach(a => { counts[a.type] = (counts[a.type] ?? 0) + 1; });
    const C = counts['C'] ?? 0, H = counts['H'] ?? 0, N = counts['N'] ?? 0;
    const DoU = C > 0 ? (2 * C + 2 - H + N) / 2 : null;
    const bondTypeCounts: Record<string, number> = {};
    bonds.forEach(b => { bondTypeCounts[b.type] = (bondTypeCounts[b.type] ?? 0) + 1; });
    const dominantBond = Object.entries(bondTypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    const uniqueElements = Object.keys(counts);
    const isIonic = bonds.some(b => b.type === 'ionic');
    let polarity = 'Desconocida';
    if (isIonic) polarity = 'Iónico';
    else if (uniqueElements.length === 1) polarity = 'Apolar (homonuclear)';
    else if (uniqueElements.length > 1 && (counts['O'] || counts['N'] || counts['F'])) polarity = 'Polar';
    else polarity = 'Débilmente polar / apolar';
    return { mass: mass.toFixed(3), counts, DoU, dominantBond, polarity, atomCount: atoms.length, bondCount: bonds.length };
  }, [atoms, bonds]);
}

export const Chemistry3DTool: React.FC<Chemistry3DToolProps> = ({ isOpen, onClose, onModalStateChange }) => {
  const {
    atoms, bonds, activeElement, activeBondType, modelType,
    selectedAtomId, showLabels, clearAll, undo,
    setActiveElement, setActiveBondType, setModelType, setShowLabels,
  } = useMoleculeStore();

  const [showHelp, setShowHelp] = useState(false);
  const [showPeriodicTable, setShowPeriodicTable] = useState(false);
  const [sidebarSection, setSidebarSection] = useState<'build' | 'library' | 'analysis'>('build');

  const analysis = useMolecularAnalysis();
  const moleculeInfo = useMemo(() => recognizeMolecule(atoms), [atoms]);
  const formula = useMemo(() => getReadableFormula(atoms), [atoms]);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [cardAiLoading, setCardAiLoading] = useState(false);
  const [cardAiInfo, setCardAiInfo] = useState<{queHace: string, dondeSeEncuentra: string, datoCurioso: string} | null>(null);

  useEffect(() => { setCardAiInfo(null); }, [moleculeInfo?.name]);

  const fetchCardAiInfo = (name: string, fml: string) => {
    setCardAiLoading(true);
    const MOLECULE_INSIGHTS: Record<string, { queHace: string; dondeSeEncuentra: string; datoCurioso: string }> = {
      'Agua': {
        queHace: 'Solvente universal polar esencial para todos los procesos biológicos y reacciones celulares.',
        dondeSeEncuentra: 'Océanos, atmósfera, células vivas e hidrosfera terrestre.',
        datoCurioso: 'Es una de las pocas sustancias cuya forma sólida (hielo) es menos densa que su forma líquida.'
      },
      'Dióxido de Carbono': {
        queHace: 'Gas inorgánico lineal fijado por plantas en la fotosíntesis y subproducto de la respiración celular.',
        dondeSeEncuentra: 'Atmósfera terrestre, bebidas carbonatadas y emisiones industriales.',
        datoCurioso: 'Pasa directamente de estado sólido (hielo seco) a gaseoso a -78.5 °C sin pasar por líquido.'
      },
      'Metano': {
        queHace: 'Hidrocarburo alcano simple utilizado como principal componente del gas natural combustible.',
        dondeSeEncuentra: 'Yacimientos de gas, tracto digestivo de rumiantes y humedales.',
        datoCurioso: 'Es un gas de efecto invernadero 28 veces más potente que el CO2 en un horizonte de 100 años.'
      },
      'Etanol': {
        queHace: 'Alcohol primario utilizado como desinfectante antiséptico, solvente industrial y biocombustible.',
        dondeSeEncuentra: 'Fermentación de azúcares, bebidas alcohólicas y mezclas de combustible.',
        datoCurioso: 'Cruza fácilmente la barrera hematoencefálica y es metabolizado por la enzima alcohol deshidrogenasa.'
      },
      'Oxígeno': {
        queHace: 'Molécula diatómica comburente indispensable para la respiración celular aeróbica.',
        dondeSeEncuentra: '21% del volumen de la atmósfera terrestre.',
        datoCurioso: 'El oxígeno líquido tiene un tono azul pálido y presenta notable paramagnetismo.'
      }
    };

    const known = MOLECULE_INSIGHTS[name];
    if (known) {
      setCardAiInfo(known);
    } else {
      setCardAiInfo({
        queHace: `Estructura molecular con fórmula química ${fml}. Participa en reacciones estequiométricas según su configuración electrónica.`,
        dondeSeEncuentra: 'Compuestos químicos de laboratorio o procesos biológicos.',
        datoCurioso: `Su masa molar y distribución tridimensional de enlaces determinan sus propiedades químicas.`
      });
    }
    setCardAiLoading(false);
  };

  const handleAIAnalysis = () => {
    if (!formula || atoms.length === 0) return;
    setAiLoading(true);
    setAiInsight(null);
    setSidebarSection('analysis');

    const totalWeight = atoms.reduce((acc, a) => acc + (ELEMENTS_BY_SYMBOL[a.type]?.mass || 0), 0).toFixed(2);

    const insight = moleculeInfo
      ? `**Molécula identificada:** ${moleculeInfo.name} (${formula})\n\n` +
        `• **Masa Molar:** ~${totalWeight} g/mol\n` +
        `• **Enlaces configurados:** ${bonds.length} enlace(s) activos.\n` +
        `• **Aplicación:** Empleada en procesos químicos industriales y docencia científica.\n` +
        `• **Seguridad:** Manejar con indumentaria reglamentaria y campana extractora si aplica.`
      : `**Estructura Personalizada:** (${formula})\n\n` +
        `• **Masa Molar estimada:** ~${totalWeight} g/mol\n` +
        `• **Número de átomos:** ${atoms.length} en el espacio 3D.\n` +
        `• **Enlaces formados:** ${bonds.length} enlace(s).\n` +
        `• **Estado:** Geometría molecular calculada exitosamente.`;

    setTimeout(() => {
      setAiInsight(insight);
      setAiLoading(false);
    }, 200);
  };

  useEffect(() => {
    if (onModalStateChange) onModalStateChange(isOpen);
  }, [isOpen, onModalStateChange]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [undo]);

  if (!isOpen) return null;

  const activeElementData = ELEMENTS_BY_SYMBOL[activeElement];

  // ── Shared analysis panel content ──────────────────────────────────────────
  const AnalysisContent = ({ compact = false }: { compact?: boolean }) => (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {!compact && <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Análisis en Tiempo Real</p>}
      {atoms.length === 0 ? (
        <div className="text-center text-slate-500 text-sm py-6">
          <FlaskConical size={compact ? 24 : 32} className="mx-auto mb-2 opacity-30" />
          <p>Agrega átomos para ver el análisis</p>
        </div>
      ) : (
        <>
          {compact ? (
            <div className="flex gap-2 items-center">
              <div className="bg-white rounded-xl p-2.5 border border-slate-200 flex-1">
                <p className="text-slate-500 text-[10px] mb-0.5">Fórmula</p>
                <p className="text-slate-900 font-black text-lg font-mono">{formula || '—'}</p>
              </div>
              {moleculeInfo && (
                <div className="bg-white rounded-xl p-2.5 border border-slate-200 flex items-center gap-2 flex-1">
                  <FlaskConical size={24} className="shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="text-slate-900 font-bold text-xs">{moleculeInfo.name}</p>
                    <p className="text-slate-500 text-[10px]">{moleculeInfo.formula}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl p-3 border border-slate-200">
                <p className="text-slate-500 text-xs mb-1">Fórmula molecular</p>
                <p className="text-slate-900 font-black text-2xl font-mono">{formula || '—'}</p>
              </div>
              {moleculeInfo && (
                <div className="rounded-xl p-3 border-2" style={{ borderColor: '#10b981', backgroundColor: '#10b98120' }}>
                  <div className="flex items-center gap-2 mb-1">
                    <FlaskConical size={24} className="shrink-0 text-emerald-700" aria-hidden="true" />
                    <div>
                      <p className="text-slate-900 font-bold text-sm">{moleculeInfo.name}</p>
                      <p className="text-emerald-700 font-mono text-xs">{moleculeInfo.formula}</p>
                    </div>
                  </div>
                  <p className="text-slate-600 text-xs">{moleculeInfo.description}</p>
                </div>
              )}
            </>
          )}

          {analysis && (
            <div className={`grid gap-1.5 ${compact ? 'grid-cols-4' : 'grid-cols-2'}`}>
              {[
                { label: compact ? 'Átomos' : 'Átomos', value: analysis.atomCount, icon: Atom },
                { label: 'Enlaces', value: analysis.bondCount, icon: Link2 },
                { label: compact ? 'Masa' : 'Masa (g/mol)', value: analysis.mass, icon: Scale },
                { label: compact ? 'DoU' : 'Grado insaturación', value: analysis.DoU !== null ? (analysis.DoU % 1 === 0 ? analysis.DoU : '—') : '—', icon: RefreshCw },
              ].map(stat => (
                <div key={stat.label} className={`bg-white rounded-xl border border-slate-200 ${compact ? 'p-2 text-center' : 'p-2.5'}`}>
                  <stat.icon size={compact ? 16 : 18} className={`text-emerald-700 ${compact ? 'mx-auto' : ''}`} />
                  <div className={`text-slate-900 font-black ${compact ? 'text-sm' : 'text-lg'}`}>{stat.value}</div>
                  <div className={`text-slate-500 ${compact ? 'text-[9px]' : 'text-[10px]'}`}>{stat.label}</div>
                </div>
              ))}
            </div>
          )}

          {!compact && analysis && (
            <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-xs">Polaridad estimada</span>
                <span className="text-slate-900 text-xs font-bold">{analysis.polarity}</span>
              </div>
              {analysis.dominantBond && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 text-xs">Enlace dominante</span>
                  <span className="text-slate-900 text-xs font-bold capitalize">{analysis.dominantBond}</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2">
                <p className="text-slate-500 text-xs mb-1">Composición</p>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(analysis.counts).map(([el, count]) => (
                    <span key={el} className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-900 font-mono">{el}:{count}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className={compact ? '' : 'mt-4 border-t border-slate-200 pt-4'}>
            <button
              onClick={handleAIAnalysis}
              disabled={aiLoading || atoms.length === 0}
              className={`w-full flex items-center justify-center gap-2 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${compact ? 'py-2 text-sm' : 'py-3 shadow-[0_0_15px_rgba(16,185,129,0.2)]'}`}
              style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff' }}
            >
              {aiLoading ? <Loader2 size={compact ? 16 : 18} className="animate-spin" /> : <Sparkles size={compact ? 16 : 18} />}
              {aiLoading ? 'Analizando...' : 'Análisis Estructural'}
            </button>
            {aiInsight && (
              <div className={`bg-emerald-50 rounded-xl border border-emerald-200 text-slate-600 leading-relaxed ${compact ? 'mt-2 p-3 text-xs' : 'mt-3 p-4 text-sm shadow-lg'}`}>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Sparkles size={compact ? 12 : 14} className="text-emerald-700" />
                  <span className="font-bold text-emerald-700 text-[10px] uppercase tracking-wider">Reporte Químico</span>
                </div>
                <p className="whitespace-pre-line">{aiInsight}</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 font-sans">
      <div className="absolute inset-0 bg-gray-900/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full h-full sm:rounded-3xl shadow-2xl flex flex-col sm:flex-row overflow-hidden border border-slate-200"
        style={{ background: '#ffffff' }}>

        {/* ── SIDEBAR (desktop only) ─────────────────────────────────────────── */}
        <div className="hidden sm:flex w-[300px] flex-col shrink-0 border-r border-slate-200 bg-slate-50 z-30">

          <div className="p-4 border-b border-slate-200 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0 border border-primary/30">
              <AtomIcon size={20} className="text-emerald-600" />
            </div>
            <div>
              <h2 className="text-slate-900 font-black text-sm">Química 3D</h2>
              <p className="text-slate-500 text-xs">Simulador Molecular</p>
            </div>
          </div>

          <div className="flex flex-col border-b border-slate-200">
            {[
              { id: 'build',    icon: <Link size={16}/>,     label: 'Construir' },
              { id: 'library',  icon: <BookOpen size={16}/>, label: 'Biblioteca' },
              { id: 'analysis', icon: <BarChart3 size={16}/>,label: 'Análisis' },
            ].map(tab => (
              <button key={tab.id}
                onClick={() => setSidebarSection(tab.id as any)}
                className={`flex items-center gap-3 p-3 text-sm font-bold transition-all
                  ${sidebarSection === tab.id ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:text-slate-900 hover:bg-white'}`}
                style={{ borderLeft: sidebarSection === tab.id ? '3px solid #059669' : '3px solid transparent' }}>
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">

            {sidebarSection === 'build' && (
              <>
                <div>
                  <label className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2 block">Elemento Activo</label>
                  <button onClick={() => setShowPeriodicTable(true)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border-2 border-primary/40 bg-emerald-50 hover:bg-emerald-100 transition-all group">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border border-black/10 ${swatchText(activeElementData?.color)}`}
                      style={{ backgroundColor: activeElementData?.color === '#FFFFFF' ? '#e2e8f0' : (activeElementData?.color ?? '#888') }}>
                      {activeElement}
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-slate-900 font-bold text-sm truncate">{activeElementData?.name ?? activeElement}</p>
                      <p className="text-slate-500 text-xs">Z={activeElementData?.Z} · Clic para cambiar</p>
                    </div>
                    <ChevronDown size={16} className="text-slate-500 shrink-0 group-hover:text-slate-900 transition-colors" />
                  </button>
                </div>

                <div>
                  <label className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2 block">Tipo de Enlace</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BOND_TYPES.map(bt => (
                      <button key={bt.type} onClick={() => setActiveBondType(bt.type)} title={bt.desc}
                        className={`flex items-center gap-2 p-2 rounded-xl border-2 transition-all text-sm
                          ${activeBondType === bt.type ? 'text-slate-900 scale-[1.03] shadow-lg' : 'border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300 bg-white'}`}
                        style={{ borderColor: activeBondType === bt.type ? bt.color : undefined, backgroundColor: activeBondType === bt.type ? bt.color + '33' : undefined }}>
                        <span className="text-base font-black w-6 text-center" style={{ color: bt.color }}>{bt.symbol}</span>
                        <span className="font-medium text-xs">{bt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2 block">Visualización</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {MODEL_TYPES.map(mt => (
                      <button key={mt.type} onClick={() => setModelType(mt.type)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border-2 transition-all
                          ${modelType === mt.type ? 'border-primary bg-emerald-50 text-slate-900' : 'border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
                        <mt.icon size={18} className="w-8 shrink-0" />
                        <div className="text-left">
                          <p className="font-bold text-xs">{mt.label}</p>
                          <p className="text-slate-500 text-[10px]">{mt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2 block">Opciones</label>
                  <button onClick={() => setShowLabels(!showLabels)}
                    className={`flex items-center gap-2 w-full p-2.5 rounded-xl border-2 text-sm font-medium transition-all
                      ${showLabels ? 'border-primary/40 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
                    <Tag size={14} />
                    <span>Etiquetas de átomos</span>
                  </button>
                </div>
              </>
            )}

            {sidebarSection === 'library' && (
              <div className="h-full">
                <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-3">Moléculas Predefinidas</p>
                <MoleculeLibraryPanel />
              </div>
            )}

            {sidebarSection === 'analysis' && <AnalysisContent />}
          </div>

          <div className="p-4 border-t border-slate-200">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={undo}
                className="flex items-center justify-center gap-2 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-xl transition-all text-sm font-bold">
                <Undo2 size={16} /> <span>Deshacer</span>
              </button>
              <button onClick={clearAll}
                className="flex items-center justify-center gap-2 py-2.5 bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 hover:text-red-700 rounded-xl transition-all text-sm font-bold">
                <RefreshCw size={16} /> <span>Limpiar</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── CANVAS + MOBILE PANEL ─────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col" style={{ minHeight: 0 }}>

          {/* 3D Canvas */}
          <div className="flex-1 relative" style={{ minHeight: 0 }}>
            <MoleculeSandbox3D canAddAtoms={sidebarSection === 'build'} />

            {/* Stats overlay */}
            <div className="absolute top-3 left-3 z-10 pointer-events-none">
              <div className="bg-white/90 backdrop-blur border border-slate-200 shadow-sm px-3 py-1.5 rounded-xl text-slate-600 font-mono text-xs flex gap-3">
                <span className="inline-flex items-center gap-1"><Atom size={12} aria-hidden="true" /> {atoms.length}</span>
                <span className="inline-flex items-center gap-1"><Link2 size={12} aria-hidden="true" /> {bonds.length}</span>
                {formula && <span className="text-emerald-700 font-bold">{formula}</span>}
              </div>
            </div>

            {/* Molecule card — desktop only */}
            {atoms.length > 0 && (() => {
              const info = moleculeInfo;
              return (
                <div className="hidden sm:block absolute bottom-4 right-4 z-10 pointer-events-auto max-w-[320px] max-h-[70vh] overflow-y-auto">
                  {info ? (
                    <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
                      <div className="flex items-start gap-3">
                        <FlaskConical size={28} className="shrink-0 text-emerald-700" aria-hidden="true" />
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white mb-1 inline-block"
                            style={{ backgroundColor: info.badgeColor }}>{info.category}</span>
                          <p className="font-black text-slate-900 text-base leading-tight">{info.name}</p>
                          <p className="font-mono text-slate-500 text-sm">{info.formula}</p>
                        </div>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed">{info.description}</p>
                      <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200 flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                            <Sparkles size={12} /> Ficha Técnica
                          </span>
                          {!cardAiInfo && !cardAiLoading && (
                            <button onClick={() => fetchCardAiInfo(info.name, info.formula)}
                              className="text-[10px] bg-emerald-100 text-emerald-800 hover:bg-emerald-200 px-2 py-1 rounded transition-colors">
                              Cargar
                            </button>
                          )}
                        </div>
                        {cardAiLoading ? (
                          <div className="flex items-center gap-2 text-slate-500 text-xs py-2">
                            <Loader2 size={14} className="animate-spin" /> Consultando ficha técnica...
                          </div>
                        ) : cardAiInfo ? (
                          <div className="flex flex-col gap-2 text-xs">
                            <div>
                              <span className="text-slate-500 font-bold">¿Qué hace?</span>
                              <p className="text-slate-900 mt-0.5 leading-relaxed">{cardAiInfo.queHace}</p>
                            </div>
                            <div className="border-t border-slate-100 pt-2">
                              <span className="text-slate-500 font-bold">¿Dónde se encuentra?</span>
                              <p className="text-slate-900 mt-0.5 leading-relaxed">{cardAiInfo.dondeSeEncuentra}</p>
                            </div>
                            <div className="border-t border-slate-100 pt-2">
                              <span className="text-slate-500 font-bold">Dato curioso</span>
                              <p className="text-emerald-700 mt-0.5 leading-relaxed italic">{cardAiInfo.datoCurioso}</p>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white/90 backdrop-blur border border-slate-300 border-dashed rounded-2xl p-4 shadow-lg pointer-events-none">
                      <div className="flex items-center gap-2 mb-1">
                        <FlaskConical size={14} className="text-slate-500" />
                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Construyendo...</span>
                      </div>
                      <p className="font-mono font-black text-slate-900 text-xl">{formula}</p>
                      <p className="text-slate-500 text-xs mt-1">Molécula no identificada</p>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Selection hint */}
            {selectedAtomId && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
                <div className="bg-emerald-600 text-white px-4 py-2 rounded-full font-bold shadow-[0_5px_25px_rgba(16,185,129,0.4)] animate-pulse flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap">
                  <Plus size={16} /> Toca otro átomo · <span className="font-black capitalize">{activeBondType}</span>
                </div>
              </div>
            )}
          </div>

          {/* ── MOBILE BOTTOM PANEL (sm:hidden) ──────────────────────────────── */}
          <div className="sm:hidden flex flex-col shrink-0 bg-white border-t border-slate-200 z-30">

            {/* Tab bar */}
            <div className="flex border-b border-slate-200">
              {[
                { id: 'build',    icon: <Link size={15}/>,     label: 'Construir' },
                { id: 'library',  icon: <BookOpen size={15}/>, label: 'Biblioteca' },
                { id: 'analysis', icon: <BarChart3 size={15}/>,label: 'Análisis' },
              ].map(tab => (
                <button key={tab.id}
                  onClick={() => setSidebarSection(tab.id as any)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition-all border-b-2
                    ${sidebarSection === tab.id ? 'text-emerald-700 border-primary bg-emerald-50' : 'text-slate-500 border-transparent'}`}>
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Panel content — scrollable, max 38vh */}
            <div className="overflow-y-auto" style={{ maxHeight: '38vh' }}>

              {/* BUILD */}
              {sidebarSection === 'build' && (
                <div className="p-3 space-y-3">
                  <button onClick={() => setShowPeriodicTable(true)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl border-2 border-primary/40 bg-emerald-50 active:bg-emerald-100 transition-all">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-sm shrink-0 border border-black/10 ${swatchText(activeElementData?.color)}`}
                      style={{ backgroundColor: activeElementData?.color === '#FFFFFF' ? '#e2e8f0' : (activeElementData?.color ?? '#888') }}>
                      {activeElement}
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-slate-900 font-bold text-sm truncate">{activeElementData?.name ?? activeElement}</p>
                      <p className="text-slate-500 text-xs">Toca para cambiar elemento</p>
                    </div>
                    <ChevronDown size={16} className="text-slate-500 shrink-0" />
                  </button>

                  <div>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">Tipo de Enlace</p>
                    <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                      {BOND_TYPES.map(bt => (
                        <button key={bt.type} onClick={() => setActiveBondType(bt.type)}
                          className={`flex-shrink-0 flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-2 transition-all text-xs min-w-[56px]
                            ${activeBondType === bt.type ? 'text-slate-900 scale-[1.05] shadow-lg' : 'border-slate-200 text-slate-500 bg-white'}`}
                          style={{ borderColor: activeBondType === bt.type ? bt.color : undefined, backgroundColor: activeBondType === bt.type ? bt.color + '33' : undefined }}>
                          <span className="text-base font-black" style={{ color: bt.color }}>{bt.symbol}</span>
                          <span className="font-medium leading-tight text-center">{bt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">Visualización</p>
                    <div className="flex gap-2">
                      {MODEL_TYPES.map(mt => (
                        <button key={mt.type} onClick={() => setModelType(mt.type)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border-2 transition-all text-xs font-bold
                            ${modelType === mt.type ? 'border-primary bg-emerald-50 text-slate-900' : 'border-slate-200 text-slate-500 bg-white'}`}>
                          <mt.icon size={14} className="shrink-0" />
                          <span className="truncate">{mt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={undo}
                      className="flex-1 flex items-center justify-center gap-2 py-2 bg-white border border-slate-200 text-slate-500 rounded-xl text-xs font-bold">
                      <Undo2 size={14} /> Deshacer
                    </button>
                    <button onClick={clearAll}
                      className="flex-1 flex items-center justify-center gap-2 py-2 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-bold">
                      <RefreshCw size={14} /> Limpiar
                    </button>
                  </div>
                </div>
              )}

              {/* LIBRARY */}
              {sidebarSection === 'library' && (
                <div className="p-3">
                  <MoleculeLibraryPanel />
                </div>
              )}

              {/* ANALYSIS */}
              {sidebarSection === 'analysis' && (
                <div className="p-3 space-y-3">
                  {/* Molecule info card — mobile version */}
                  {atoms.length > 0 && moleculeInfo && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <FlaskConical size={24} className="shrink-0 text-emerald-700" aria-hidden="true" />
                        <div className="flex-1 min-w-0">
                          <span
                            className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white inline-block mb-0.5"
                            style={{ backgroundColor: moleculeInfo.badgeColor }}
                          >{moleculeInfo.category}</span>
                          <p className="font-black text-slate-900 text-sm leading-tight truncate">{moleculeInfo.name}</p>
                          <p className="font-mono text-slate-500 text-xs">{moleculeInfo.formula}</p>
                        </div>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed">{moleculeInfo.description}</p>
                      {/* AI card info for mobile */}
                      <div className="bg-emerald-50 rounded-xl p-2.5 border border-emerald-200">
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                            <Sparkles size={10} /> Ficha Técnica
                          </span>
                          {!cardAiInfo && !cardAiLoading && (
                            <button
                              onClick={() => fetchCardAiInfo(moleculeInfo.name, moleculeInfo.formula)}
                              className="text-[9px] bg-emerald-100 text-emerald-800 hover:bg-emerald-200 px-2 py-0.5 rounded transition-colors"
                            >Cargar</button>
                          )}
                        </div>
                        {cardAiLoading ? (
                          <div className="flex items-center gap-2 text-slate-500 text-xs py-1">
                            <Loader2 size={12} className="animate-spin" /> Consultando ficha técnica...
                          </div>
                        ) : cardAiInfo ? (
                          <div className="flex flex-col gap-1.5 text-xs">
                            <div>
                              <span className="text-slate-500 font-bold">¿Qué hace?</span>
                              <p className="text-slate-900 mt-0.5 leading-relaxed">{cardAiInfo.queHace}</p>
                            </div>
                            <div className="border-t border-slate-100 pt-1.5">
                              <span className="text-slate-500 font-bold">¿Dónde se encuentra?</span>
                              <p className="text-slate-900 mt-0.5 leading-relaxed">{cardAiInfo.dondeSeEncuentra}</p>
                            </div>
                            <div className="border-t border-slate-100 pt-1.5">
                              <span className="text-slate-500 font-bold">Dato curioso</span>
                              <p className="text-emerald-700 mt-0.5 leading-relaxed italic">{cardAiInfo.datoCurioso}</p>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}
                  <AnalysisContent compact={true} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Controls top-right */}
      <div className="fixed top-3 right-3 sm:top-6 sm:right-6 flex items-center gap-2 z-50">
        <button onClick={() => setShowHelp(true)}
          className="w-10 h-10 sm:w-11 sm:h-11 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 shadow-lg transition-all font-bold">
          ?
        </button>
        <button data-tool-close onClick={onClose}
          className="w-10 h-10 sm:w-11 sm:h-11 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 shadow-lg transition-all">
          <X size={20} />
        </button>
      </div>

      {/* Periodic Table Modal */}
      {showPeriodicTable && (
        <PeriodicTableSelector
          currentElement={activeElement}
          onSelect={(sym) => { setActiveElement(sym); }}
          onClose={() => setShowPeriodicTable(false)}
        />
      )}

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowHelp(false)} />
          <div className="relative bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-8 text-slate-900 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center border border-primary/30">
                <AtomIcon size={24} className="text-emerald-600" />
              </div>
              <div>
                <h2 className="font-black text-xl">Química 3D</h2>
                <p className="text-slate-500 text-sm">Guía de uso completa</p>
              </div>
              <button onClick={() => setShowHelp(false)}
                className="ml-auto w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              {[
                { step:'1', color:'#3b82f6', title:'Selecciona un elemento', desc:'Haz clic en el elemento activo del sidebar para abrir la Tabla Periódica completa con los 118 elementos.' },
                { step:'2', color:'#10b981', title:'Elige tipo de enlace', desc:'Selecciona entre enlace Simple, Doble, Triple, Aromático, Iónico o Coordinado antes de conectar átomos.' },
                { step:'3', color:'#8b5cf6', title:'Agrega átomos', desc:'Clic en el espacio vacío del lienzo para colocar átomos del elemento seleccionado.' },
                { step:'4', color:'#f59e0b', title:'Crea enlaces', desc:'Clic en un átomo para seleccionarlo (brilla). Luego clic en otro átomo para crear el enlace del tipo elegido.' },
                { step:'5', color:'#ef4444', title:'Carga moléculas', desc:'En "Biblioteca" encontrarás más de 60 moléculas prearmadas: orgánicas, inorgánicas, bioquímicas y avanzadas.' },
                { step:'6', color:'#64748b', title:'Analiza', desc:'La pestaña "Análisis" muestra fórmula, masa molecular, grado de insaturación, polaridad y más en tiempo real.' },
              ].map(s => (
                <div key={s.step} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-black text-sm shrink-0 mt-0.5"
                    style={{ backgroundColor: s.color }}>{s.step}</div>
                  <div>
                    <p className="font-bold text-sm">{s.title}</p>
                    <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => setShowHelp(false)}
              className="mt-8 w-full py-3 bg-emerald-600 text-white rounded-xl font-black text-sm hover:bg-emerald-700 transition-all shadow-md">
              ¡Entendido, a construir!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
