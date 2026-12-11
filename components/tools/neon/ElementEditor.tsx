/**
 * Edición del elemento seleccionado en el tablero de Neón Studio 3D:
 * - Texto: cambiar lo escrito, elegir letras (una, varias o toda la frase) y cambiarles color o fuente.
 * - Ícono: elegir sus partes (por ejemplo el pan, la carne y la lechuga de la hamburguesa) y pintarlas.
 */
import React, { useMemo, useRef } from 'react';
import { CircleDot, X } from 'lucide-react';
import { NEON_COLORS, colorHex, colorLabel } from '../../../utils/neon/colors';
import { paintIconParts, replaceText, setTextContent, styleChars } from '../../../utils/neon/edit';
import { TEXT_STYLES, charColor, charStyle, textArc, textToPaths, textWidth } from '../../../utils/neon/font';
import { findRings, fitTextToRing } from '../../../utils/neon/frames';
import { iconLabel, iconUnitPaths, partColor } from '../../../utils/neon/icons';
import type { NeonColorId, NeonIcon, NeonText, Point } from '../../../utils/neon/types';
import type { NeonEditor } from './useNeonEditor';

const MAX_TEXT_CHARS = 60;

const toPoints = (pts: Point[]) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

const card =
  'absolute left-1/2 bottom-2 -translate-x-1/2 w-[min(97%,40rem)] max-h-[52%] overflow-y-auto rounded-xl bg-white/95 backdrop-blur shadow-xl border border-neutral-200 p-2.5 space-y-2';

const Swatches: React.FC<{ onPick: (c: NeonColorId) => void; current?: NeonColorId | null; label: string }> = ({ onPick, current, label }) => (
  <div className="grid grid-cols-10 gap-1.5" role="group" aria-label={label}>
    {NEON_COLORS.map((c) => (
      <button
        key={c.id}
        type="button"
        title={c.label}
        aria-label={`${label}: ${c.label}`}
        aria-pressed={current === c.id}
        onClick={() => onPick(c.id)}
        className={`h-6 rounded-md border-2 ${current === c.id ? 'border-neutral-900 ring-2 ring-brand-emerald ring-offset-1' : 'border-neutral-200'}`}
        style={{ background: c.hex, boxShadow: `0 0 8px ${c.hex}77` }}
      />
    ))}
  </div>
);

/** Muestra pequeña de una fuente ("Aa" dibujado con la misma fuente del neón). */
const FontSample: React.FC<{ style: NeonText['style'] }> = ({ style }) => {
  const paths = useMemo(() => textToPaths({ id: 's', content: 'Aa', x: 0, y: 0, sizeCm: 10, color: 'rojo', style }), [style]);
  const pts = paths.flat();
  const maxX = Math.max(1, ...pts.map((p) => p[0]));
  const maxY = Math.max(10, ...pts.map((p) => p[1]));
  return (
    <svg viewBox={`-1 -1 ${maxX + 2} ${maxY + 2}`} className="h-4 w-auto" fill="none" stroke="currentColor" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths.map((p, i) => (
        <polyline key={i} points={toPoints(p)} />
      ))}
    </svg>
  );
};

/** Lo que es igual en todas las posiciones elegidas, o null si cambia. */
const common = <T,>(values: T[]): T | null => (values.length && values.every((v) => v === values[0]) ? values[0] : null);

export const TextEditor: React.FC<{ editor: NeonEditor; text: NeonText }> = ({ editor, text }) => {
  const { design, set, parts, setParts, select } = editor;
  const anchor = useRef<number | null>(null);
  const letters = text.content.split('').map((ch, i) => ({ ch, i })).filter(({ ch }) => ch !== ' ');
  // Sin letras elegidas, los cambios van a toda la frase.
  const target = parts.length ? parts : letters.map((l) => l.i);
  const apply = (next: NeonText) => set(replaceText(design, next));
  const currentColor = common(target.map((i) => charColor(text, i)));
  const currentStyle = common(target.map((i) => charStyle(text, i)));

  const clickLetter = (i: number, e: React.MouseEvent) => {
    if (e.shiftKey && anchor.current !== null) {
      const [a, b] = [Math.min(anchor.current, i), Math.max(anchor.current, i)];
      setParts(letters.filter((l) => l.i >= a && l.i <= b).map((l) => l.i));
      return;
    }
    anchor.current = i;
    if (e.ctrlKey || e.metaKey) setParts(parts.includes(i) ? parts.filter((p) => p !== i) : [...parts, i].sort((x, y) => x - y));
    else setParts(parts.length === 1 && parts[0] === i ? [] : [i]);
  };

  return (
    <div className={card} role="dialog" aria-label="Editar texto">
      <div className="flex items-center gap-2">
        <input
          value={text.content}
          maxLength={MAX_TEXT_CHARS}
          onChange={(e) => {
            const content = e.target.value.replace(/\s+/g, ' ').slice(0, MAX_TEXT_CHARS);
            if (content.trim()) {
              setParts([]);
              apply(setTextContent(text, content));
            }
          }}
          // Al marcar letras con el mouse o el teclado dentro del campo, quedan elegidas para pintarlas.
          onSelect={(e) => {
            const el = e.currentTarget;
            const [a, b] = [el.selectionStart ?? 0, el.selectionEnd ?? 0];
            if (b > a) setParts(letters.filter((l) => l.i >= a && l.i < b).map((l) => l.i));
          }}
          aria-label="Texto del cartel"
          className="flex-1 min-w-0 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
        />
        <label className="flex items-center gap-1 text-xs text-neutral-600" title="Alto de las letras en cm">
          Alto
          <input
            type="number"
            min={2}
            max={100}
            defaultValue={Math.round(text.sizeCm)}
            key={`${text.id}-${Math.round(text.sizeCm)}`}
            onBlur={(e) => apply({ ...text, sizeCm: Math.min(100, Math.max(2, Number(e.target.value) || text.sizeCm)) })}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            aria-label="Alto de las letras (cm)"
            className="w-16 rounded-lg border-neutral-300 py-1.5 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
          />
          cm
        </label>
        <button type="button" onClick={() => select(null)} className="w-8 h-8 shrink-0 rounded-lg text-neutral-600 hover:bg-neutral-100 flex items-center justify-center" aria-label="Cerrar edición de texto">
          <X size={16} />
        </button>
      </div>
      <div>
        <div className="flex items-center gap-2 mb-1">
          <p className="flex-1 text-xs text-neutral-600">
            {parts.length ? `${parts.length} ${parts.length === 1 ? 'letra elegida' : 'letras elegidas'}` : 'Sin letras elegidas: los cambios van a toda la frase'}
            <span className="hidden sm:inline text-neutral-400"> · clic en una letra; Mayús para un tramo, Ctrl para sumar</span>
          </p>
          <button type="button" onClick={() => setParts([])} className="text-xs font-semibold text-neutral-700 hover:text-neutral-900">
            Toda la frase
          </button>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg bg-neutral-900 p-1.5" role="group" aria-label="Letras del texto">
          {text.content.split('').map((ch, i) =>
            ch === ' ' ? (
              <span key={i} className="w-2" aria-hidden />
            ) : (
              <button
                key={i}
                type="button"
                onClick={(e) => clickLetter(i, e)}
                aria-pressed={parts.includes(i)}
                aria-label={`Letra ${ch}, ${colorLabel(charColor(text, i))}`}
                className={`min-w-[1.6rem] h-7 px-1 rounded-md text-base font-bold ${parts.includes(i) ? 'bg-neutral-700 ring-2 ring-brand-emerald' : 'hover:bg-neutral-800'}`}
                style={{ color: colorHex(charColor(text, i)), textShadow: `0 0 6px ${colorHex(charColor(text, i))}` }}
              >
                {ch}
              </button>
            ),
          )}
        </div>
      </div>
      <div>
        <p className="text-xs text-neutral-600 mb-1">Color {parts.length ? 'de las letras elegidas' : 'de la frase'}</p>
        <Swatches label="Color de las letras" current={currentColor} onPick={(color) => apply(styleChars(text, target, { color }))} />
      </div>
      <div>
        <p className="text-xs text-neutral-600 mb-1">Fuente {parts.length ? 'de las letras elegidas' : 'de la frase'}</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1" role="group" aria-label="Fuente">
          {TEXT_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={currentStyle === s.id}
              onClick={() => apply(styleChars(text, target, { style: s.id }))}
              className={`flex items-center justify-center gap-1 rounded-lg border px-1 h-8 text-[11px] ${currentStyle === s.id ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100'}`}
            >
              <FontSample style={s.id} />
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <ArcControls editor={editor} text={text} apply={apply} />
    </div>
  );
};

type ArcSide = 'recto' | 'arriba' | 'abajo';
const ARC_SIDES: { id: ArcSide; label: string; hint: string }[] = [
  { id: 'recto', label: 'Recto', hint: 'Texto en línea recta' },
  { id: 'arriba', label: 'Arco arriba', hint: 'Curvo como la parte de arriba de un aro' },
  { id: 'abajo', label: 'Arco abajo', hint: 'Curvo como la parte de abajo de un aro' },
];

/** Grados de aro que ocupa el texto con el radio dado. */
const arcDegrees = (width: number, radius: number) => Math.round(((width / radius) * 180) / Math.PI);

/** Curva del texto: recto o en arco (arriba o abajo), cuánto se curva y ajustarlo a un aro del cartel. */
const ArcControls: React.FC<{ editor: NeonEditor; text: NeonText; apply: (t: NeonText) => void }> = ({ editor, text, apply }) => {
  const arc = textArc(text);
  const side: ArcSide = arc ? arc.side : 'recto';
  const width = Math.max(1, textWidth(text));
  const degrees = arc ? Math.min(330, arcDegrees(width, arc.radius)) : 120;
  const rings = findRings(editor.design);
  const setArc = (next: ArcSide, deg = degrees) => {
    if (next === 'recto') {
      const copy = { ...text };
      delete copy.arcCm;
      return apply(copy);
    }
    const radius = width / ((Math.max(20, deg) * Math.PI) / 180);
    apply({ ...text, arcCm: next === 'arriba' ? radius : -radius });
  };
  // El aro más chico que rodea al texto (o el más grande si ninguno lo rodea).
  const ring = (() => {
    const [cx, cy] = [text.x + width / 2, text.y + text.sizeCm / 2];
    const around = rings.filter((r) => Math.hypot(cx - r.cx, cy - r.cy) < r.r);
    return around.length ? around[around.length - 1] : rings[0];
  })();
  return (
    <div>
      <p className="text-xs text-neutral-600 mb-1">Curva del texto</p>
      <div className="grid grid-cols-3 gap-1" role="group" aria-label="Curva del texto">
        {ARC_SIDES.map((a) => (
          <button
            key={a.id}
            type="button"
            title={a.hint}
            aria-pressed={side === a.id}
            onClick={() => setArc(a.id)}
            className={`rounded-lg border h-8 text-[11px] ${side === a.id ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100'}`}
          >
            {a.label}
          </button>
        ))}
      </div>
      {side !== 'recto' && (
        <label className="mt-1.5 flex items-center gap-2 text-xs text-neutral-600">
          Curvatura
          <input
            type="range"
            min={20}
            max={330}
            step={5}
            value={degrees}
            onChange={(e) => setArc(side, Number(e.target.value))}
            aria-label="Curvatura del texto en grados"
            className="flex-1 accent-brand-emerald"
          />
          <span className="w-10 text-right tabular-nums">{degrees}°</span>
        </label>
      )}
      {ring && (
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          {(['arriba', 'abajo'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => apply(fitTextToRing(text, ring, s))}
              className="flex items-center justify-center gap-1 rounded-lg border border-neutral-300 h-8 text-[11px] text-neutral-800 hover:bg-neutral-100"
            >
              <CircleDot size={13} /> Ajustar al aro ({s})
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** Miniatura del ícono con la parte `part` resaltada en su color y el resto en gris. */
const PartThumb: React.FC<{ icon: NeonIcon; part: number }> = ({ icon, part }) => {
  const paths = iconUnitPaths(icon.icon);
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths.map((p, i) => (
        <polyline key={i} points={toPoints(p)} stroke={i === part ? colorHex(partColor(icon, i)) : '#525252'} strokeWidth={i === part ? 1.8 : 1} />
      ))}
    </svg>
  );
};

export const IconPartsEditor: React.FC<{ editor: NeonEditor; icon: NeonIcon }> = ({ editor, icon }) => {
  const { design, set, parts, setParts, select } = editor;
  const count = iconUnitPaths(icon.icon).length;
  const current = common((parts.length ? parts : Array.from({ length: count }, (_, i) => i)).map((i) => partColor(icon, i)));
  return (
    <div className={card} role="dialog" aria-label="Colores del ícono">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-sm font-bold text-neutral-900">
          Partes del ícono <span className="font-normal text-neutral-500">({iconLabel(icon.icon)})</span>
        </h3>
        <button type="button" onClick={() => select(null)} className="w-8 h-8 rounded-lg text-neutral-600 hover:bg-neutral-100 flex items-center justify-center" aria-label="Cerrar partes del ícono">
          <X size={16} />
        </button>
      </div>
      {count > 1 ? (
        <>
          <div className="flex items-center gap-2">
            <p className="flex-1 text-xs text-neutral-600">
              {parts.length ? `${parts.length} ${parts.length === 1 ? 'parte elegida' : 'partes elegidas'}` : 'Todo el ícono'} · toca las partes para elegirlas
            </p>
            <button type="button" onClick={() => setParts([])} className="text-xs font-semibold text-neutral-700 hover:text-neutral-900">
              Todo el ícono
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-lg bg-neutral-900 p-1.5" role="group" aria-label="Partes del ícono">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setParts(parts.includes(i) ? parts.filter((p) => p !== i) : [...parts, i].sort((a, b) => a - b))}
                aria-pressed={parts.includes(i)}
                aria-label={`Parte ${i + 1}, ${colorLabel(partColor(icon, i))}`}
                className={`rounded-md p-0.5 ${parts.includes(i) ? 'bg-neutral-700 ring-2 ring-brand-emerald' : 'hover:bg-neutral-800'}`}
              >
                <PartThumb icon={icon} part={i} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-xs text-neutral-600">Este ícono es un solo tubo. Para pintar por partes usa los íconos “de neón” (hamburguesa, perro caliente, papas fritas) o el helado por capas.</p>
      )}
      <div>
        <p className="text-xs text-neutral-600 mb-1.5">Color {parts.length ? 'de las partes elegidas' : 'de todo el ícono'}</p>
        <Swatches label="Color del ícono" current={current} onPick={(color) => set(paintIconParts(design, icon.id, color, parts))} />
      </div>
      <p className="text-[11px] text-neutral-500">También puedes usar la herramienta Pintar y tocar cada parte en el tablero.</p>
    </div>
  );
};
