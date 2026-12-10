/** Selector de pared con miniaturas reales y los créditos de cada foto. */
import React from 'react';
import { WALLS } from '../../../utils/neon/walls';

export const WallPicker: React.FC<{ value: string; onChange: (id: string) => void }> = ({ value, onChange }) => (
  <div>
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pared">
      {WALLS.map((w) => {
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
            <img src={w.thumb} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover bg-neutral-200" />
            <span className={`block px-1 py-1 text-[11px] leading-tight font-semibold truncate ${active ? 'text-neutral-900' : 'text-neutral-600'}`}>{w.label}</span>
          </button>
        );
      })}
    </div>
    <details className="mt-2 text-[11px] text-neutral-500">
      <summary className="cursor-pointer hover:text-neutral-800">Créditos de las fotos</summary>
      <ul className="mt-1.5 space-y-1">
        {WALLS.map((w) => (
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

export default WallPicker;
