/**
 * Catálogo de íconos de línea (Tabler Icons, MIT) para poner en el cartel con un clic.
 * El ícono entra centrado, del color activo, y queda seleccionado para moverlo o cambiarle el tamaño.
 */
import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ICON_DATA } from '../../../utils/neon/iconData';
import { iconStartColors, searchIcons } from '../../../utils/neon/icons';
import { newElementId, type NeonEditor } from './useNeonEditor';

const PAGE = 30;

const IconPicker: React.FC<{ editor: NeonEditor }> = ({ editor }) => {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const results = useMemo(() => searchIcons(query), [query]);
  const shown = results.slice(0, limit);

  const add = (icon: string) => {
    const { design } = editor;
    const sizeCm = Math.round(Math.min(design.widthCm, design.heightCm) * 0.45);
    const id = newElementId();
    editor.set({
      ...design,
      icons: [...(design.icons ?? []), { id, icon, sizeCm, x: (design.widthCm - sizeCm) / 2, y: (design.heightCm - sizeCm) / 2, ...iconStartColors(icon, editor.color) }],
    });
    editor.setTool('seleccionar');
    editor.select(id);
  };

  return (
    <div className="space-y-2">
      <label className="relative block">
        <span className="sr-only">Buscar ícono</span>
        <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Buscar: comida, animales, navidad, café..."
          className="w-full rounded-lg border-neutral-300 pl-8 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
        />
      </label>
      <p className="text-[11px] text-neutral-500">
        {query.trim() ? `${results.length.toLocaleString('es-CO')} íconos` : `${results.length.toLocaleString('es-CO')} íconos. Busca en español por tema o por nombre.`}
      </p>
      {results.length === 0 ? (
        <p className="text-xs text-neutral-500">No hay íconos con ese nombre. Prueba con otra palabra o pídeselo a Esmeralda.</p>
      ) : (
        <div className="grid grid-cols-5 gap-1.5 rounded-lg border border-neutral-200 bg-white p-2" role="list" aria-label="Íconos">
          {shown.map((i) => (
            <button
              key={i.id}
              type="button"
              role="listitem"
              title={i.label}
              aria-label={`Agregar ícono: ${i.label}`}
              onClick={() => add(i.id)}
              className="flex aspect-square items-center justify-center rounded-md text-neutral-900 hover:bg-emerald-50 hover:text-brand-emerald focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {(ICON_DATA[i.id] ?? []).map((d, k) => (
                  <path key={k} d={d} />
                ))}
              </svg>
            </button>
          ))}
        </div>
      )}
      {results.length > limit && (
        <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="w-full text-xs font-semibold text-neutral-700 hover:text-neutral-900">
          Ver más íconos ({results.length - limit})
        </button>
      )}
      <p className="text-[11px] text-neutral-500">
        Los íconos “de neón” (hamburguesa, perro caliente, papas fritas) y el helado entran con sus colores y se pintan parte por parte. Íconos de{' '}
        <a href="https://tabler.io/icons" target="_blank" rel="noopener noreferrer" className="underline">
          Tabler Icons
        </a>{' '}
        (licencia MIT).
      </p>
    </div>
  );
};

export default IconPicker;
