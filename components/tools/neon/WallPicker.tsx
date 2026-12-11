/** Selector de pared con miniaturas reales y los créditos de cada foto. */
import { ImageOff, ImagePlus, Search } from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { CUSTOM_WALL_ID, FEATURED_WALL_COUNT, WALLS, searchWalls } from '../../../utils/neon/walls';

const PAGE = 12;

const thumbBox = 'w-full aspect-[4/3]';

/** Miniatura que, si la foto no carga, muestra un recuadro neutro en vez del ícono de imagen rota. */
const Thumb: React.FC<{ src: string }> = ({ src }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span data-thumb-fallback className={`${thumbBox} flex items-center justify-center bg-neutral-200 text-neutral-400`}>
        <ImageOff size={18} aria-hidden="true" />
      </span>
    );
  }
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`${thumbBox} object-cover bg-neutral-200`} />;
};

type Props = {
  value: string;
  onChange: (id: string) => void;
  /** Foto de la pared del cliente, si ya la subió. */
  customPhoto?: string;
  /** Subir una foto de la pared del cliente. */
  onUpload?: (file: File) => void;
};

export const WallPicker: React.FC<Props> = ({ value, onChange, customPhoto, onUpload }) => {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const results = useMemo(() => searchWalls(query), [query]);
  // La pared elegida siempre a la vista, aunque esté más abajo en la lista.
  const shown = useMemo(() => {
    const first = results.slice(0, limit);
    const picked = !query.trim() && value !== CUSTOM_WALL_ID && !first.some((w) => w.id === value) ? WALLS.find((w) => w.id === value) : undefined;
    return picked ? [picked, ...first.slice(0, -1)] : first;
  }, [results, limit, value, query]);
  return (
  <div className="space-y-2">
    <label className="relative block">
      <span className="sr-only">Buscar pared</span>
      <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(PAGE);
        }}
        placeholder="Buscar: blanco, ladrillo, madera, mármol..."
        className="w-full rounded-lg border-neutral-300 pl-8 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
      />
    </label>
    <p className="text-[11px] text-neutral-500">
      {query.trim()
        ? `${results.length.toLocaleString('es-CO')} paredes`
        : `${WALLS.length.toLocaleString('es-CO')} paredes. Busca por color o material.`}
    </p>
    {onUpload && (
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Foto de tu pared"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.target.value = '';
        }}
      />
    )}
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pared">
      {customPhoto && (
        <button
          type="button"
          role="radio"
          aria-checked={value === CUSTOM_WALL_ID}
          onClick={() => onChange(CUSTOM_WALL_ID)}
          className={`group text-left rounded-lg overflow-hidden border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald ${
            value === CUSTOM_WALL_ID ? 'border-brand-emerald' : 'border-transparent hover:border-neutral-300'
          }`}
        >
          <Thumb src={customPhoto} />
          <span className={`block px-1 py-1 text-[11px] leading-tight font-semibold truncate ${value === CUSTOM_WALL_ID ? 'text-neutral-900' : 'text-neutral-600'}`}>Tu pared</span>
        </button>
      )}
      {onUpload && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="text-left rounded-lg overflow-hidden border-2 border-dashed border-neutral-300 hover:border-brand-emerald focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
        >
          <span className={`${thumbBox} flex items-center justify-center bg-neutral-50 text-neutral-600`}>
            <ImagePlus size={20} aria-hidden="true" />
          </span>
          <span className="block px-1 py-1 text-[11px] leading-tight font-semibold truncate text-neutral-600">{customPhoto ? 'Cambiar foto' : 'Subir tu pared'}</span>
        </button>
      )}
      {shown.map((w) => {
        const active = w.id === value;
        return (
          <button
            key={w.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(w.id)}
            className={`group text-left rounded-lg overflow-hidden border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald ${
              active ? 'border-brand-emerald' : 'border-transparent hover:border-neutral-300'
            }`}
          >
            <Thumb src={w.thumb} />
            <span title={w.label} className={`block px-1 py-1 text-[11px] leading-tight font-semibold truncate ${active ? 'text-neutral-900' : 'text-neutral-600'}`}>{w.label}</span>
          </button>
        );
      })}
    </div>
    {results.length === 0 && <p className="text-xs text-neutral-500">No hay paredes con esa palabra. Prueba con un color (blanco, gris) o un material (ladrillo, madera).</p>}
    {results.length > limit && (
      <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="w-full text-xs font-semibold text-neutral-700 hover:text-neutral-900">
        Ver más paredes ({results.length - limit})
      </button>
    )}
    <details className="mt-2 text-[11px] text-neutral-500">
      <summary className="cursor-pointer hover:text-neutral-800">Créditos de las fotos</summary>
      <p className="mt-1.5">
        Las demás texturas son de{' '}
        <a href="https://ambientcg.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-emerald">
          ambientCG
        </a>{' '}
        (CC0, dominio público).
      </p>
      <ul className="mt-1.5 space-y-1">
        {WALLS.slice(0, FEATURED_WALL_COUNT).map((w) => (
          <li key={w.id}>
            {w.label}:{' '}
            <a href={w.credit.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-emerald">
              {w.credit.author}
            </a>
            , {w.credit.source}, {w.credit.license}
          </li>
        ))}
      </ul>
    </details>
  </div>
  );
};

export default WallPicker;
