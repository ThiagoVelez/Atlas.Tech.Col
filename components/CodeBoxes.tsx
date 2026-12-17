/**
 * Código de 6 dígitos en cuadros separados. A la vista son seis cuadros; por debajo hay un solo campo
 * real, así funcionan pegar el código y el autocompletado del celular.
 */
import React, { useState } from 'react';
import { cleanCode } from '../utils/mfa';

type Props = { id: string; value: string; onChange: (code: string) => void; describedBy?: string };

export const CodeBoxes: React.FC<Props> = ({ id, value, onChange, describedBy }) => {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <div className="grid grid-cols-6 gap-2" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => {
          const active = focused && (i === value.length || (value.length === 6 && i === 5));
          return (
            <span
              key={i}
              className={`flex h-12 items-center justify-center rounded-lg border bg-white font-mono text-xl font-semibold text-slate-900 transition-colors ${
                active ? 'border-brand-emeraldDark ring-2 ring-emerald-100' : value[i] ? 'border-slate-300' : 'border-slate-200'
              }`}
            >
              {value[i] ?? (active ? <span className="h-5 w-px animate-pulse bg-slate-900" /> : '')}
            </span>
          );
        })}
      </div>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={7}
        value={value}
        aria-describedby={describedBy}
        onChange={(e) => onChange(cleanCode(e.target.value))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSelect={(e) => {
          // El cursor siempre al final: se escribe y se borra en orden, cuadro por cuadro.
          const el = e.currentTarget;
          if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
        }}
        className="absolute inset-0 h-full w-full cursor-text rounded-lg bg-transparent text-base text-transparent caret-transparent opacity-0 focus:outline-none"
      />
    </div>
  );
};

export default CodeBoxes;
