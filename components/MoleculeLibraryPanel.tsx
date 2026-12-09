import React, { useMemo, useState } from 'react';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { normalizeText } from '../utils/text';
import { ChevronRight, Dna, FlaskConical, GraduationCap, Hexagon, Leaf, Search } from 'lucide-react';
import { MOLECULE_PRESETS, PRESET_CATEGORIES, PresetCategory, MoleculePreset, instantiatePreset } from '../utils/moleculePresets';
import { useMoleculeStore } from '../store/moleculeStore';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  general: FlaskConical,
  organic: Leaf,
  inorganic: Hexagon,
  biochemistry: Dna,
  advanced: GraduationCap,
};
const CategoryIcon: React.FC<{ id: string; size: number; className?: string }> = ({ id, size, className }) => {
  const Icon = CATEGORY_ICONS[id] ?? FlaskConical;
  return <Icon size={size} className={className} aria-hidden="true" />;
};

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; badge: string }> = {
  blue:   { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe', badge: '#3b82f6' },
  green:  { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0', badge: '#22c55e' },
  slate:  { bg: '#f8fafc', text: '#334155', border: '#cbd5e1', badge: '#64748b' },
  purple: { bg: '#faf5ff', text: '#7e22ce', border: '#e9d5ff', badge: '#a855f7' },
  amber:  { bg: '#fffbeb', text: '#92400e', border: '#fde68a', badge: '#f59e0b' },
};

const DIFFICULTY_COLORS: Record<string, string> = {
  básico:      '#22c55e',
  intermedio:  '#f59e0b',
  avanzado:    '#ef4444',
};

export const MoleculeLibraryPanel: React.FC = () => {
  const { loadPreset } = useMoleculeStore();
  const [activeCategory, setActiveCategory] = useState<PresetCategory>('general');
  const [search, setSearch] = useState('');
  const [loaded, setLoaded] = useState<string | null>(null);

  // Búsqueda con debounce: el campo responde al instante y la lista se filtra al dejar de escribir.
  const debouncedSearch = useDebouncedValue(search, 200);
  const filtered = useMemo(() => {
    const q = normalizeText(debouncedSearch);
    return MOLECULE_PRESETS.filter(p => {
      const matchCat = !q && p.category === activeCategory;
      const matchSearch = !!q && (
        normalizeText(p.name).includes(q) ||
        normalizeText(p.formula).includes(q) ||
        normalizeText(p.id).includes(q)
      );
      return matchCat || matchSearch;
    });
  }, [debouncedSearch, activeCategory]);

  const handleLoad = (preset: MoleculePreset) => {
    const { atoms, bonds } = instantiatePreset(preset);
    loadPreset(atoms, bonds);
    setLoaded(preset.id);
    setTimeout(() => setLoaded(null), 1500);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="relative mb-3">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar molécula..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition-all"
        />
      </div>

      {/* Category tabs */}
      {!debouncedSearch.trim() && (
        <div className="flex gap-1.5 flex-wrap mb-3">
          {PRESET_CATEGORIES.map(cat => {
            const c = COLOR_MAP[cat.color];
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
                style={{
                  backgroundColor: isActive ? c.badge : c.bg,
                  color: isActive ? '#fff' : c.text,
                  border: `1px solid ${isActive ? c.badge : c.border}`,
                }}
              >
                <CategoryIcon id={cat.id} size={14} />
                <span className="hidden sm:inline">{cat.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Molecule cards */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {filtered.length === 0 && (
          <div className="text-center text-gray-400 text-sm py-8">
            No se encontraron moléculas
          </div>
        )}
        {filtered.map(preset => {
          const cat = PRESET_CATEGORIES.find(c => c.id === preset.category)!;
          const c = COLOR_MAP[cat?.color ?? 'blue'];
          const isLoaded = loaded === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => handleLoad(preset)}
              className={`w-full text-left p-3 rounded-xl border-2 transition-all hover:shadow-md hover:scale-[1.01] active:scale-[0.99]
                ${isLoaded ? 'border-primary bg-primary/5' : 'border-gray-100 bg-white hover:border-gray-200'}`}
            >
              <div className="flex items-start gap-2">
                <CategoryIcon id={cat.id} size={18} className="shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-800 text-sm">{preset.name}</span>
                    <span className="font-mono text-gray-500 text-xs">{preset.formula}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full text-white font-bold"
                      style={{ backgroundColor: DIFFICULTY_COLORS[preset.difficulty] }}>
                      {preset.difficulty}
                    </span>
                  </div>
                  <p className="text-gray-400 text-xs mt-0.5 leading-relaxed line-clamp-2">{preset.description}</p>
                </div>
                <ChevronRight size={16} className={`shrink-0 mt-1 transition-colors ${isLoaded ? 'text-primary' : 'text-gray-300'}`} />
              </div>
              {isLoaded && (
                <div className="mt-2 text-primary text-xs font-bold flex items-center gap-1">
                  ✓ Cargada en el lienzo
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
