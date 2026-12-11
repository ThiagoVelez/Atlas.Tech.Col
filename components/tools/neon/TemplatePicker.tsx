/**
 * Plantillas de cartel profesional: se escribe el nombre, la frase y se elige un ícono; cada plantilla
 * muestra cómo queda y con un clic pasa al tablero, lista para cambiar colores, textos o tamaño.
 */
import React, { useMemo, useState } from 'react';
import { LayoutTemplate, Search, X } from 'lucide-react';
import { colorHex, emptyDesign, isDesignEmpty } from '../../../utils/neon/colors';
import { designPaths } from '../../../utils/neon/geometry';
import { ICON_DATA } from '../../../utils/neon/iconData';
import { searchIcons } from '../../../utils/neon/icons';
import { keepMounting } from '../../../utils/neon/acrylic';
import { TEMPLATES, buildTemplate, type TemplateId } from '../../../utils/neon/templates';
import type { NeonDesign } from '../../../utils/neon/types';
import { newElementId, type NeonEditor } from './useNeonEditor';

const toPoints = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Vista previa del cartel en negro, con el brillo de cada color. */
const Preview: React.FC<{ design: NeonDesign }> = ({ design }) => {
  const paths = designPaths(design);
  const w = Math.max(design.widthCm * 0.012, 0.6);
  return (
    <svg viewBox={`0 0 ${design.widthCm} ${design.heightCm}`} className="w-full h-full" aria-hidden>
      <rect width={design.widthCm} height={design.heightCm} fill="#0a0a0a" />
      {paths.map((p, i) => (
        <polyline key={`g${i}`} points={toPoints(p.points)} fill="none" stroke={colorHex(p.color)} strokeOpacity={0.35} strokeWidth={w * 3} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {paths.map((p, i) => (
        <polyline key={i} points={toPoints(p.points)} fill="none" stroke={colorHex(p.color)} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
};

const QUICK_ICONS = ['pizza', 'beer', 'glass-cocktail', 'coffee', 'burger', 'scissors', 'heart', 'star', 'music', 'barbell', 'paw', 'flower'];

const TemplatePicker: React.FC<{ editor: NeonEditor; onClose: () => void; onDone: (msg: string) => void }> = ({ editor, onClose, onDone }) => {
  const { design } = editor;
  const [name, setName] = useState('');
  const [slogan, setSlogan] = useState('');
  const [icon, setIcon] = useState<string | null>('star');
  const [query, setQuery] = useState('');
  const width = design.basePhoto ? design.widthCm : Math.max(40, Math.min(150, design.widthCm));
  const icons = useMemo(() => (query.trim() ? searchIcons(query).slice(0, 12).map((i) => i.id) : QUICK_ICONS.filter((id) => ICON_DATA[id])), [query]);
  const previews = useMemo(() => {
    let k = 0;
    const id = () => `v${k++}`;
    return TEMPLATES.map((t) => ({ ...t, design: { ...emptyDesign(design.wallId), ...buildTemplate(t.id, { name, slogan, icon }, width, id) } as NeonDesign }));
  }, [name, slogan, icon, width, design.wallId]);

  const apply = (id: TemplateId) => {
    if (!isDesignEmpty(design) && !window.confirm('¿Reemplazar el cartel actual por la plantilla? Puedes deshacerlo con Ctrl+Z.')) return;
    const built = buildTemplate(id, { name, slogan, icon }, width, newElementId);
    const base = keepMounting(design, { ...emptyDesign(design.wallId), ...built });
    // Con la foto del acrílico la medida es la de la foto: la plantilla se centra en ella.
    const next: NeonDesign = design.basePhoto ? centerOn(base, built.widthCm, built.heightCm) : base;
    editor.set(next);
    editor.select(null);
    onDone('Plantilla lista: toca un texto con “Mover y editar” para cambiarlo, su color o su curva.');
  };

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 p-3" role="dialog" aria-modal="true" aria-label="Plantillas de cartel">
      <div className="w-full max-w-3xl max-h-full overflow-y-auto rounded-2xl bg-white p-4 shadow-xl space-y-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center">
            <LayoutTemplate size={17} />
          </span>
          <h3 className="flex-1 font-bold text-neutral-900">Plantillas de cartel profesional</h3>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg text-neutral-600 hover:bg-neutral-100 flex items-center justify-center" aria-label="Cerrar plantillas">
            <X size={18} />
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          <label className="text-sm text-neutral-700">
            Nombre del negocio
            <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Trino's Pizza" className="mt-1 w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald" />
          </label>
          <label className="text-sm text-neutral-700">
            Frase (opcional)
            <input value={slogan} maxLength={30} onChange={(e) => setSlogan(e.target.value)} placeholder="Desde 2010" className="mt-1 w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald" />
          </label>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <p className="text-sm text-neutral-700">Ícono</p>
            <label className="relative flex-1">
              <span className="sr-only">Buscar ícono</span>
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar: pizza, bar, café, barbería..." className="w-full rounded-lg border-neutral-300 pl-8 py-1.5 text-sm focus:border-brand-emerald focus:ring-brand-emerald" />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Ícono de la plantilla">
            <button type="button" role="radio" aria-checked={icon === null} onClick={() => setIcon(null)} className={`h-10 px-2 rounded-lg border text-xs ${icon === null ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100'}`}>
              Sin ícono
            </button>
            {icons.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={icon === id}
                title={id}
                aria-label={`Ícono ${id}`}
                onClick={() => setIcon(id)}
                className={`w-10 h-10 rounded-lg border flex items-center justify-center ${icon === id ? 'border-neutral-900 ring-2 ring-brand-emerald' : 'border-neutral-200 hover:bg-neutral-100'}`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {(ICON_DATA[id] ?? []).map((d, k) => (
                    <path key={k} d={d} />
                  ))}
                </svg>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {previews.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => apply(t.id)}
              className="group text-left rounded-xl border border-neutral-200 p-1.5 hover:border-brand-emerald focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
              aria-label={`Usar plantilla: ${t.label}`}
            >
              <div className="aspect-square rounded-lg overflow-hidden bg-neutral-950 flex items-center justify-center">
                <div className="w-full" style={{ aspectRatio: `${t.design.widthCm} / ${t.design.heightCm}` }}>
                  <Preview design={t.design} />
                </div>
              </div>
              <p className="mt-1 text-xs font-semibold text-neutral-900 group-hover:text-brand-emerald">{t.label}</p>
              <p className="text-[11px] text-neutral-500 leading-snug">{t.hint}</p>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-neutral-500">
          {design.basePhoto ? 'Tienes la foto del acrílico: la plantilla se acomoda centrada sobre ella.' : `El cartel queda de ${width} cm de ancho; luego lo cambias en “Tamaño del cartel”.`} Todo se puede editar después: textos, curva, colores, ícono y marco.
        </p>
      </div>
    </div>
  );
};

/** Corre la plantilla (armada en un cuadro de w x h) al centro del cartel de la foto, achicándola si no cabe. */
const centerOn = (d: NeonDesign, w: number, h: number): NeonDesign => {
  const f = Math.min(1, d.widthCm / w, d.heightCm / h);
  const dx = (d.widthCm - w * f) / 2;
  const dy = (d.heightCm - h * f) / 2;
  const tr = ([x, y]: [number, number]): [number, number] => [dx + x * f, dy + y * f];
  return {
    ...d,
    strokes: d.strokes.map((s) => ({ ...s, points: s.points.map(tr) })),
    texts: d.texts.map((t) => {
      const [x, y] = tr([t.x, t.y]);
      return { ...t, x, y, sizeCm: t.sizeCm * f, ...(t.arcCm ? { arcCm: t.arcCm * f } : {}) };
    }),
    icons: (d.icons ?? []).map((i) => {
      const [x, y] = tr([i.x, i.y]);
      return { ...i, x, y, sizeCm: i.sizeCm * f };
    }),
  };
};

export default TemplatePicker;
