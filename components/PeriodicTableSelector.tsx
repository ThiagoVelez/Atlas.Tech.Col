import React, { useState, useMemo } from 'react';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { normalizeText } from '../utils/text';
import { Search, X, Star } from 'lucide-react';
import { ELEMENTS_SORTED, COMMON_ELEMENTS, CATEGORY_COLORS, CATEGORY_NAMES, PERIODIC_TABLE_LAYOUT, ELEMENTS_BY_Z, ElementData, ElementCategory } from '../utils/elementDatabase';

interface PeriodicTableSelectorProps {
  onSelect: (symbol: string) => void;
  onClose: () => void;
  currentElement: string;
}

const CATEGORY_ORDER: ElementCategory[] = [
  'hydrogen','alkali','alkalineEarth','transitionMetal','postTransitionMetal',
  'metalloid','nonMetal','halogen','nobleGas','lanthanide','actinide'
];

export const PeriodicTableSelector: React.FC<PeriodicTableSelectorProps> = ({ onSelect, onClose, currentElement }) => {
  const [search, setSearch] = useState('');
  const [hovered, setHovered] = useState<ElementData | null>(null);

  // Autocompletado con debounce y sin distinguir tildes ("carbon" encuentra "Carbón").
  const debouncedSearch = useDebouncedValue(search, 200);
  const filtered = useMemo(() => {
    const q = normalizeText(debouncedSearch);
    if (!q) return null;
    return ELEMENTS_SORTED.filter(el =>
      normalizeText(el.symbol).startsWith(q) ||
      normalizeText(el.name).includes(q) ||
      el.Z.toString() === q
    ).slice(0, 20);
  }, [debouncedSearch]);

  const handleSelect = (symbol: string) => {
    onSelect(symbol);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-200">
        
        {/* Header */}
        <div className="flex items-center gap-4 p-5 border-b border-gray-100 bg-white">
          <div>
            <h2 className="text-slate-900 font-black text-xl">Tabla Periódica</h2>
            <p className="text-slate-500 text-sm">118 elementos · Haz clic para seleccionar</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar elemento..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 rounded-xl border border-slate-200 focus:outline-none focus:border-primary text-sm w-48"
                autoFocus
              />
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-all">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Hover info */}
        <div className="px-5 py-3 bg-slate-50 border-b border-gray-100 min-h-[60px] flex items-center gap-4">
          {hovered ? (
            <>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white text-sm shrink-0"
                style={{ backgroundColor: hovered.color === '#FFFFFF' ? '#e5e7eb' : hovered.color }}>
                {hovered.symbol}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-bold text-gray-900">{hovered.name}</span>
                  <span className="text-gray-500 text-sm">Z = {hovered.Z}</span>
                  <span className="text-gray-500 text-sm">Masa: {hovered.mass} g/mol</span>
                  {hovered.electronegativity && <span className="text-gray-500 text-sm">EN: {hovered.electronegativity}</span>}
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ backgroundColor: CATEGORY_COLORS[hovered.category].bg, color: CATEGORY_COLORS[hovered.category].text }}>
                    {CATEGORY_NAMES[hovered.category]}
                  </span>
                </div>
                <p className="text-gray-500 text-xs mt-0.5 truncate">{hovered.description}</p>
              </div>
            </>
          ) : (
            <p className="text-gray-400 text-sm">Pasa el cursor sobre un elemento para ver su información</p>
          )}
        </div>

        {/* Search results or table */}
        <div className="overflow-auto flex-1 p-4">
          {filtered ? (
            /* Resultados de búsqueda */
            <div>
              <p className="text-gray-500 text-xs mb-3 font-medium uppercase tracking-wide">Resultados ({filtered.length})</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {filtered.map(el => (
                  <ElementCell key={el.Z} el={el} current={currentElement} onSelect={handleSelect} onHover={setHovered} large />
                ))}
              </div>
            </div>
          ) : (
            /* Tabla periódica completa */
            <div className="space-y-1">
              {/* Favoritos */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Star size={14} className="text-amber-500" />
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Más usados</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_ELEMENTS.map(sym => {
                    const el = ELEMENTS_SORTED.find(e => e.symbol === sym);
                    if (!el) return null;
                    return <ElementCell key={sym} el={el} current={currentElement} onSelect={handleSelect} onHover={setHovered} />;
                  })}
                </div>
              </div>
              
              <div className="border-t border-gray-100 pt-4">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 block">Tabla Completa</span>
                {/* Tabla periódica layout */}
                <div className="overflow-x-auto">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(18, 1fr)', gap: '2px', minWidth: '700px' }}>
                    {PERIODIC_TABLE_LAYOUT.map((row, rowIdx) =>
                      row.map((z, colIdx) => {
                        if (z === 0) return <div key={`${rowIdx}-${colIdx}`} />;
                        if (z < 0) {
                          // Marcador de lantánidos/actínidos
                          return (
                            <div key={`${rowIdx}-${colIdx}`}
                              className="aspect-square rounded text-[7px] flex items-center justify-center bg-gray-100 text-gray-400 font-bold"
                              title={z === -57 ? 'Lantánidos 57-71' : 'Actínidos 89-103'}>
                              {z === -57 ? 'La' : 'Ac'}*
                            </div>
                          );
                        }
                        const el = ELEMENTS_BY_Z[z];
                        if (!el) return <div key={`${rowIdx}-${colIdx}`} />;
                        return <ElementCell key={el.Z} el={el} current={currentElement} onSelect={handleSelect} onHover={setHovered} small />;
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Leyenda de categorías */}
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ORDER.map(cat => (
              <span key={cat} className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[cat].bg, color: CATEGORY_COLORS[cat].text }}>
                {CATEGORY_NAMES[cat]}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Celda de elemento ─────────────────────────────────────────────────────
interface ElementCellProps {
  el: ElementData;
  current: string;
  onSelect: (s: string) => void;
  onHover: (el: ElementData | null) => void;
  small?: boolean;
  large?: boolean;
}

const ElementCell: React.FC<ElementCellProps> = ({ el, current, onSelect, onHover, small, large }) => {
  const isActive = el.symbol === current;
  const cats = CATEGORY_COLORS[el.category];
  const bgColor = el.color === '#FFFFFF' ? '#f3f4f6' : el.color;

  if (small) {
    return (
      <button
        onClick={() => onSelect(el.symbol)}
        onMouseEnter={() => onHover(el)}
        onMouseLeave={() => onHover(null)}
        className={`aspect-square rounded text-center transition-all hover:scale-110 hover:z-10 relative flex flex-col items-center justify-center
          ${isActive ? 'ring-2 ring-primary ring-offset-1 scale-110 z-10' : ''}`}
        style={{ backgroundColor: cats.bg, border: `1px solid ${cats.border}` }}
        title={`${el.name} (${el.symbol}) Z=${el.Z}`}
      >
        <span className="text-[8px] leading-none font-bold" style={{ color: cats.text }}>{el.Z}</span>
        <span className="text-[10px] leading-none font-black" style={{ color: cats.text }}>{el.symbol}</span>
      </button>
    );
  }

  if (large) {
    return (
      <button
        onClick={() => onSelect(el.symbol)}
        onMouseEnter={() => onHover(el)}
        onMouseLeave={() => onHover(null)}
        className={`p-3 rounded-xl text-left transition-all hover:scale-105 border-2
          ${isActive ? 'border-primary shadow-lg' : 'border-transparent hover:border-gray-200'}`}
        style={{ backgroundColor: cats.bg }}
      >
        <div className="text-xs text-gray-400 font-mono">{el.Z}</div>
        <div className="font-black text-lg leading-tight" style={{ color: cats.text }}>{el.symbol}</div>
        <div className="text-xs font-medium truncate" style={{ color: cats.text }}>{el.name}</div>
      </button>
    );
  }

  return (
    <button
      onClick={() => onSelect(el.symbol)}
      onMouseEnter={() => onHover(el)}
      onMouseLeave={() => onHover(null)}
      className={`px-3 py-2 rounded-xl text-left transition-all border-2 flex items-center gap-2
        ${isActive ? 'border-primary shadow-md scale-105' : 'border-transparent hover:border-gray-200 hover:shadow-sm'}`}
      style={{ backgroundColor: cats.bg }}
      title={el.description}
    >
      <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shrink-0"
        style={{ backgroundColor: bgColor, color: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
        {el.symbol}
      </div>
      <div>
        <div className="font-bold text-sm leading-tight" style={{ color: cats.text }}>{el.symbol}</div>
        <div className="text-xs text-gray-500 truncate max-w-[80px]">{el.name}</div>
      </div>
    </button>
  );
};
