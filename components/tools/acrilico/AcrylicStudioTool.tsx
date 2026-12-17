/**
 * Acrílico Studio 3D (Aplicación Web, En Línea): el taller arma el cartel de acrílico del cliente
 * (placa redonda, rectangular, a la medida o letras sueltas), elige acabados, montaje (pared,
 * separadores, bandera o techo), doble cara y luz, lo ve en 3D sobre una pared real y entrega un PDF.
 * Reutiliza de Neón Studio 3D las paredes, el PDF y el acrílico a la medida.
 */
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  Box,
  AlignCenterHorizontal,
  Copy,
  Download,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Minus,
  Moon,
  PenLine,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Signpost,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import ConfirmDialog from '../neon/ConfirmDialog';
import NeonDialog from '../neon/NeonDialog';
import WallPicker from '../neon/WallPicker';
import { loadImageFile, photoToDataUrl } from '../../../utils/neon/image';
import { IMAGE_ACCEPT, decodeImageFile, prepareImage } from '../../../utils/acrilico/logoImage';
import { CUSTOM_WALL_ID, DEFAULT_CUSTOM_WALL_CM, MAX_CUSTOM_WALL_CM, MIN_CUSTOM_WALL_CM, clampWallWidth, designWall } from '../../../utils/neon/walls';
import { downloadPdfBlob, preloadRequestPdfLogo } from '../../../utils/requestPdf';
import {
  FONTS,
  HARDWARE,
  LED_COLORS,
  LETTER_THICKNESSES_MM,
  LIGHTINGS,
  LOGO_MODES,
  MATERIALS,
  MAX_MARGIN_CM,
  MIN_MARGIN_CM,
  MOUNTINGS,
  PLATE_SHAPES,
  PLATE_THICKNESSES_MM,
  RIMS,
  canBeDoubleSided,
  hasTwoFaces,
  clampLogoWidth,
  clampSize,
  clampTextHeight,
  defaultSign,
  isFittedShape,
  materialHex,
  newText,
  newTextId,
} from '../../../utils/acrilico/catalog';
import { loadFonts } from '../../../utils/acrilico/fontLoader';
import { textOutline, type GlyphFont } from '../../../utils/acrilico/glyphs';
import { boxSize, logoMode, normalizeRotation, signBox, type Fonts } from '../../../utils/acrilico/plate';
import { buildAcrylicPdf, signSizeLabel, type AcrylicPdfShots } from '../../../utils/acrilico/reportPdf';
import { MAX_TEXT_CHARS, MAX_TEXTS, loadSign, saveSign } from '../../../utils/acrilico/storage';
import { SIGN_TEMPLATES } from '../../../utils/acrilico/templates';
import type { AcrylicSign, FontId, LogoMode, MaterialId, SignLogo, SignText } from '../../../utils/acrilico/types';
import AcrylicBoard from './AcrylicBoard';
import type { AcrylicCapture, AcrylicMode } from './AcrylicScene3D';

const AcrylicScene3D = lazy(() => import('./AcrylicScene3D'));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const btn =
  'inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald disabled:opacity-40';
const input = 'w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald';

// ── Historial (deshacer / rehacer) ──────────────────────────────────────────

type History = { past: AcrylicSign[]; present: AcrylicSign; future: AcrylicSign[] };
type Action = { type: 'set'; sign: AcrylicSign } | { type: 'undo' } | { type: 'redo' };
const reducer = (s: History, a: Action): History => {
  switch (a.type) {
    case 'set':
      return a.sign === s.present ? s : { past: [...s.past, s.present].slice(-50), present: a.sign, future: [] };
    case 'undo':
      return s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s;
    case 'redo':
      return s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s;
  }
};
/** El cartel de ejemplo con el que arranca la app la primera vez. */
const factorySign = () => SIGN_TEMPLATES[0].build('blanca');
/** Tablero limpio (Restaurar): sin textos, placa ni imagen; pegado a una pared blanca. */
const blankSign = (): AcrylicSign => ({ ...defaultSign('blanca'), texts: [], plate: { ...defaultSign().plate, shape: 'ninguna' }, mounting: 'pared' });
const initial = (): History => {
  const saved = typeof window !== 'undefined' ? loadSign(window.localStorage) : null;
  return { past: [], present: saved ?? factorySign(), future: [] };
};

// ── Piezas del panel ────────────────────────────────────────────────────────

const Segment: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; label?: string; title?: string }> = ({ active, onClick, children, label, title }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    aria-label={label}
    title={title}
    className={`${btn} px-2.5 min-h-9 py-1.5 ${active ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white'}`}
  >
    {children}
  </button>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">{title}</h3>
    {children}
  </section>
);

const NumberField: React.FC<{ label: string; value: number; onCommit: (v: number) => void; min: number; max: number; step?: number; suffix?: string }> = ({
  label,
  value,
  onCommit,
  min,
  max,
  step = 1,
  suffix = 'cm',
}) => (
  <label className="block text-xs text-neutral-600">
    {label}
    <span className="mt-1 flex items-center gap-1.5">
      <input
        key={value}
        type="number"
        defaultValue={value}
        min={min}
        max={max}
        step={step}
        onBlur={(e) => onCommit(Number(e.target.value))}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        className={input}
      />
      <span className="text-neutral-500">{suffix}</span>
    </span>
  </label>
);

/**
 * Tamaño con deslizador (se ve al instante), botones para agrandar/encoger un 10 % y el número exacto.
 * El deslizador avanza en escala logarítmica para que sirva igual en 3 cm que en 300 cm.
 */
const SizeControl: React.FC<{ label: string; value: number; min: number; max: number; onChange: (v: number) => void; what: string }> = ({ label, value, min, max, onChange, what }) => {
  const toSlider = (v: number) => Math.round((Math.log(v / min) / Math.log(max / min)) * 1000);
  const fromSlider = (n: number) => min * Math.pow(max / min, n / 1000);
  const step = (k: number) => onChange(Math.min(max, Math.max(min, value * k)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <div className="flex-1">
          <NumberField label={label} value={value} min={min} max={max} step={0.5} onCommit={(v) => onChange(Math.min(max, Math.max(min, v)))} />
        </div>
        <button type="button" onClick={() => step(1 / 1.1)} disabled={value <= min} className={`${btn} w-9 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`} aria-label={`Encoger ${what}`} title={`Encoger ${what}`}>
          <Minus size={15} />
        </button>
        <button type="button" onClick={() => step(1.1)} disabled={value >= max} className={`${btn} w-9 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`} aria-label={`Agrandar ${what}`} title={`Agrandar ${what}`}>
          <Plus size={15} />
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={1000}
        value={toSlider(value)}
        onChange={(e) => onChange(fromSlider(Number(e.target.value)))}
        aria-label={`Tamaño de ${what}`}
        className="w-full accent-brand-emerald"
      />
    </div>
  );
};

/** Giro del elemento: deslizador de -180° a 180°, pasos de 15° y botón para dejarlo recto. */
const RotationControl: React.FC<{ value: number | undefined; onChange: (deg: number) => void; what: string }> = ({ value, onChange, what }) => {
  const deg = normalizeRotation(value);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <p className="flex-1 text-xs text-neutral-600">
          Giro <span className="font-semibold text-neutral-800">{deg}°</span>
        </p>
        <button type="button" onClick={() => onChange(normalizeRotation(deg - 15))} className={`${btn} w-9 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`} aria-label={`Girar ${what} 15° a la izquierda`} title="Girar 15° a la izquierda">
          <RotateCcw size={15} />
        </button>
        <button type="button" onClick={() => onChange(normalizeRotation(deg + 15))} className={`${btn} w-9 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`} aria-label={`Girar ${what} 15° a la derecha`} title="Girar 15° a la derecha">
          <RotateCw size={15} />
        </button>
        <button type="button" onClick={() => onChange(0)} disabled={!deg} className={`${btn} h-9 px-2.5 border border-neutral-300 text-xs text-neutral-700 hover:bg-neutral-100`} title={`Dejar ${what} recto`}>
          Recto
        </button>
      </div>
      <input type="range" min={-180} max={180} step={1} value={deg} onChange={(e) => onChange(Number(e.target.value))} aria-label={`Giro de ${what} en grados`} className="w-full accent-brand-emerald" />
    </div>
  );
};

/** Con giro 0 no se guarda el campo (el cartel queda igual que antes de existir el giro). */
const withRotation = <T extends { rotation?: number },>(item: T, deg: number): T => {
  const { rotation: _r, ...rest } = item;
  const r = normalizeRotation(deg);
  return (r ? { ...rest, rotation: r } : rest) as T;
};

/** Muestras de acabado (con selector de color cuando es 'color'). */
const MaterialPicker: React.FC<{ value: MaterialId; color?: string; onChange: (m: MaterialId, color?: string) => void; label: string }> = ({ value, color, onChange, label }) => (
  <div className="space-y-1.5">
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {MATERIALS.map((m) => {
        const active = m.id === value;
        const hex = materialHex(m.id, m.id === 'color' ? color : undefined);
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={active}
            title={m.label}
            aria-label={m.label}
            onClick={() => onChange(m.id, m.id === 'color' ? color ?? m.hex : undefined)}
            className={`w-8 h-8 rounded-full border-2 ${active ? 'border-brand-emerald ring-2 ring-emerald-100' : 'border-neutral-200 hover:border-neutral-400'}`}
            style={{
              background: m.metal
                ? `linear-gradient(135deg, #ffffff 0%, ${hex} 45%, #ffffff 80%, ${hex} 100%)`
                : m.id === 'transparente'
                  ? 'repeating-conic-gradient(#e5e5e5 0% 25%, #ffffff 0% 50%) 50% / 10px 10px'
                  : hex,
            }}
          />
        );
      })}
    </div>
    <p className="text-[11px] text-neutral-500">
      {MATERIALS.find((m) => m.id === value)?.label}
      {value === 'color' && (
        <input
          type="color"
          value={materialHex('color', color)}
          onChange={(e) => onChange('color', e.target.value)}
          aria-label="Color del acrílico"
          className="ml-2 align-middle w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
        />
      )}
    </p>
  </div>
);

/** Vista previa de una fuente con la palabra del cliente (el contorno real, no una fuente del sistema). */
const FontPreview: React.FC<{ font?: GlyphFont; id: FontId; text: string }> = ({ font, id, text }) => {
  const d = useMemo(() => {
    if (!font) return null;
    const o = textOutline(font, id, text || 'Abc', 10);
    if (!o.polys.length) return null;
    return { d: o.polys.map((p) => `M${p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`).join(''), w: o.widthCm };
  }, [font, id, text]);
  if (!d) return <span className="h-6 block" />;
  return (
    <svg viewBox={`${-d.w / 2 - 1} -6 ${d.w + 2} 12`} className="h-6 w-full" aria-hidden="true">
      <path d={d.d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
};

const TextEditor: React.FC<{ text: SignText; fonts: Fonts; onChange: (t: SignText) => void; onDelete: () => void; onDuplicate: () => void }> = ({
  text,
  fonts,
  onChange,
  onDelete,
  onDuplicate,
}) => (
  <div className="space-y-3 rounded-xl border border-neutral-200 p-3">
    <label className="block text-xs text-neutral-600">
      Texto
      <input value={text.text} maxLength={MAX_TEXT_CHARS} onChange={(e) => onChange({ ...text, text: e.target.value })} className={`${input} mt-1`} />
    </label>
    <div>
      <p className="text-xs text-neutral-600 mb-1">Fuente</p>
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Fuente">
        {FONTS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={text.font === f.id}
            title={`${f.label} (${f.kind})`}
            onClick={() => onChange({ ...text, font: f.id })}
            className={`rounded-lg border px-1.5 pt-1.5 pb-1 text-neutral-900 ${text.font === f.id ? 'border-brand-emerald bg-emerald-50' : 'border-neutral-200 hover:border-neutral-400'}`}
          >
            <FontPreview font={fonts.get(f.id)} id={f.id} text={text.text.slice(0, 10)} />
            <span className="block text-[10px] text-neutral-500 truncate">{f.label}</span>
          </button>
        ))}
      </div>
    </div>
    <SizeControl label="Alto de las letras" what="el texto" value={text.heightCm} min={2} max={150} onChange={(v) => onChange({ ...text, heightCm: clampTextHeight(v) })} />
    <RotationControl what="el texto" value={text.rotation} onChange={(deg) => onChange(withRotation(text, deg))} />
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => onChange({ ...text, x: 0 })} className={`${btn} self-end h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`} title="Centrar el texto a lo ancho del cartel">
        <AlignCenterHorizontal size={15} /> Centrar
      </button>
      <label className="block text-xs text-neutral-600">
        Espesor
        <select value={text.thicknessMm} onChange={(e) => onChange({ ...text, thicknessMm: Number(e.target.value) })} className={`${input} mt-1`}>
          {LETTER_THICKNESSES_MM.map((t) => (
            <option key={t} value={t}>
              {t} mm
            </option>
          ))}
        </select>
      </label>
    </div>
    <MaterialPicker label="Acabado de las letras" value={text.material} color={text.color} onChange={(material, color) => onChange({ ...text, material, ...(color ? { color } : {}) })} />
    <div className="flex gap-2">
      <button type="button" onClick={onDuplicate} className={`${btn} flex-1 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`}>
        <Copy size={15} /> Duplicar
      </button>
      <button type="button" onClick={onDelete} className={`${btn} flex-1 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`}>
        <Trash2 size={15} /> Quitar
      </button>
    </div>
  </div>
);

// ── Imagen del cliente ──────────────────────────────────────────────────────

const TINTS = ['#111111', '#ffffff', '#c99a3a', '#00d26a', '#e11d48', '#2563eb', '#f59e0b', '#7c3aed'];

const withoutTone = (l: SignLogo): SignLogo => {
  const { tint: _t, grayscale: _g, ...rest } = l;
  return rest;
};

/** Color de la imagen impresa: tal cual, en blanco y negro o pintada de un solo color (si el cliente quiere otro). */
const ToneEditor: React.FC<{ logo: SignLogo; hasForm: boolean; onChange: (tone: Pick<SignLogo, 'tint' | 'grayscale'>) => void }> = ({ logo, hasForm, onChange }) => {
  const current = logo.tint ? 'tint' : logo.grayscale ? 'bn' : 'original';
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-neutral-600">Color de la imagen</p>
      <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Color de la imagen">
        <Segment active={current === 'original'} onClick={() => onChange({})}>
          <span className="text-[11px]">Original</span>
        </Segment>
        <Segment active={current === 'bn'} onClick={() => onChange({ grayscale: true })}>
          <span className="text-[11px]">Blanco y negro</span>
        </Segment>
        <Segment
          active={current === 'tint'}
          onClick={() => hasForm && onChange({ tint: logo.tint ?? TINTS[0] })}
          title={hasForm ? 'Pinta todo el dibujo de un solo color' : 'Necesita un dibujo separado del fondo (logo o ilustración)'}
        >
          <span className={`text-[11px] ${hasForm ? '' : 'opacity-40'}`}>Un color</span>
        </Segment>
      </div>
      {current === 'tint' && (
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Color para pintar la imagen">
          {TINTS.map((hex) => (
            <button
              key={hex}
              type="button"
              role="radio"
              aria-checked={logo.tint === hex}
              aria-label={`Color ${hex}`}
              onClick={() => onChange({ tint: hex })}
              className={`w-7 h-7 rounded-full border-2 ${logo.tint === hex ? 'border-brand-emerald ring-2 ring-emerald-100' : 'border-neutral-200 hover:border-neutral-400'}`}
              style={{ background: hex }}
            />
          ))}
          <input
            type="color"
            value={logo.tint ?? TINTS[0]}
            onChange={(e) => onChange({ tint: e.target.value })}
            aria-label="Otro color"
            title="Otro color"
            className="w-8 h-7 p-0 border-0 bg-transparent cursor-pointer"
          />
        </div>
      )}
    </div>
  );
};

/** Sube una imagen (casi cualquier formato) y la vuelve acrílico: impresa, impresa y cortada o con su forma. */
const ImageSection: React.FC<{ sign: AcrylicSign; set: (s: AcrylicSign) => void; setSelectedId: (id: string | null) => void; onError: (msg: string) => void }> = ({
  sign,
  set,
  setSelectedId,
  onError,
}) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const p = sign.plate;
  const l = sign.logo;
  const setLogo = (patch: Partial<SignLogo>) => l && set({ ...sign, logo: { ...l, ...patch } });

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const img = prepareImage(await decodeImageFile(file));
      const hasPlate = p.shape !== 'ninguna';
      // Al cambiar la imagen se conserva lo elegido; la primera vez, encima de los textos y sin taparlos.
      const textTop = sign.texts.filter((t) => t.text.trim()).reduce((m, t) => Math.min(m, t.y - t.heightCm / 2), Infinity);
      const fixed = !isFittedShape(p.shape);
      let widthCm = l?.widthCm ?? clampLogoWidth(fixed ? Math.min(p.widthCm, p.heightCm) * 0.45 : 30);
      if (!l && fixed && Number.isFinite(textTop)) {
        const room = textTop + p.heightCm / 2 - 8;
        if (room > 10) widthCm = clampLogoWidth(Math.min(widthCm, room / img.aspect));
      }
      const h = widthCm * img.aspect;
      let y = Number.isFinite(textTop) ? textTop - h / 2 - 3 : 0;
      if (fixed) y = Math.max(y, -p.heightCm / 2 + h / 2 + 4);
      const mode: LogoMode = l?.mode ?? (hasPlate ? 'impreso' : img.shape ? 'relieve' : 'cortado');
      const { shape: _s, outline: _o, ...prev } = l ?? ({} as Partial<SignLogo>);
      set({
        ...sign,
        logo: {
          material: 'negro',
          thicknessMm: 5,
          x: 0,
          y: Math.round(y * 2) / 2,
          ...prev,
          mode,
          widthCm,
          src: img.src,
          aspect: img.aspect,
          ...(img.shape && img.outline ? { shape: img.shape, outline: img.outline } : {}),
        },
      });
      setSelectedId('logo');
    } catch (err) {
      onError(err instanceof Error && err.message.length > 20 ? err.message : 'No pudimos abrir esa imagen. Prueba con JPEG, PNG o WEBP.');
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const mode = logoMode(sign);
  const hasForm = !!l?.shape?.length;
  return (
    <Section title="Imagen o logo">
      <input ref={fileInput} type="file" accept={IMAGE_ACCEPT} className="sr-only" aria-label="Subir imagen" onChange={(e) => pick(e.target.files?.[0])} />
      {!l ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            className={`${btn} w-full h-10 border border-dashed border-neutral-400 text-neutral-700 hover:border-brand-emerald disabled:opacity-60`}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />} {busy ? 'Preparando la imagen…' : 'Subir imagen'}
          </button>
          <p className="text-[11px] text-neutral-500">JPEG, PNG, WEBP, GIF, BMP, SVG, AVIF, HEIC (iPhone) o TIFF. Se vuelve acrílico según lo que elijas abajo.</p>
        </>
      ) : (
        <div className="rounded-xl border border-neutral-200 p-3 space-y-3">
          <div className="flex items-center gap-2">
            <img src={l.src} alt="" className="w-12 h-12 object-contain rounded bg-[repeating-conic-gradient(#e5e5e5_0%_25%,#fff_0%_50%)] bg-[length:12px_12px]" />
            <p className="flex-1 text-xs text-neutral-600">
              {hasForm ? 'Ya separamos el dibujo del fondo.' : 'No se distingue un dibujo del fondo: se usa la imagen entera, en rectángulo.'} Arrástrala en el tablero; con la manija de la esquina se agranda o encoge y con la de arriba se gira.
            </p>
          </div>
          <div>
            <p className="text-xs text-neutral-600 mb-1">Cómo se hace en acrílico</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Cómo se hace la imagen">
              {LOGO_MODES.map((m) => {
                const disabled = (m.id === 'impreso' && p.shape === 'ninguna') || (m.id === 'relieve' && !hasForm);
                return (
                  <Segment key={m.id} active={mode === m.id} onClick={() => !disabled && setLogo({ mode: m.id })} title={disabled ? (m.id === 'impreso' ? 'Necesita una placa' : 'La imagen no tiene un dibujo separable') : m.hint}>
                    <span className={`text-[11px] leading-tight ${disabled ? 'opacity-40' : ''}`}>{m.label}</span>
                  </Segment>
                );
              })}
            </div>
            <p className="text-[11px] text-neutral-500 mt-1">
              {mode === 'impreso' && 'Impresión UV a color directamente sobre la placa.'}
              {mode === 'cortado' && (hasForm ? 'Impresa a color sobre acrílico y cortada siguiendo la silueta del dibujo.' : 'Impresa a color sobre una pieza rectangular de acrílico.')}
              {mode === 'relieve' && 'Cortada en el acrílico que elijas con la forma exacta del dibujo, como las letras.'}
            </p>
          </div>
          {mode === 'relieve' ? (
            <MaterialPicker label="Acabado de la pieza" value={l.material} color={l.color} onChange={(material, color) => setLogo({ material, ...(color ? { color } : {}) })} />
          ) : (
            <ToneEditor logo={l} hasForm={hasForm} onChange={(tone) => l && set({ ...sign, logo: { ...withoutTone(l), ...tone } })} />
          )}
          <SizeControl label="Ancho" what="la imagen" value={l.widthCm} min={3} max={300} onChange={(v) => setLogo({ widthCm: clampLogoWidth(v) })} />
          <RotationControl what="la imagen" value={l.rotation} onChange={(deg) => set({ ...sign, logo: withRotation(l, deg) })} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setLogo({ x: 0 })} className={`${btn} self-end h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`} title="Centrar la imagen a lo ancho del cartel">
              <AlignCenterHorizontal size={15} /> Centrar
            </button>
            {mode !== 'impreso' ? (
              <label className="block text-xs text-neutral-600">
                Espesor
                <select value={l.thicknessMm} onChange={(e) => setLogo({ thicknessMm: Number(e.target.value) })} className={`${input} mt-1`}>
                  {LETTER_THICKNESSES_MM.map((t) => (
                    <option key={t} value={t}>
                      {t} mm
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="text-[11px] text-neutral-500 self-end pb-2">Alto: {Math.round(l.widthCm * l.aspect * 10) / 10} cm</p>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={`${btn} flex-1 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />} Cambiar
            </button>
            <button
              type="button"
              onClick={() => {
                const { logo: _l, ...rest } = sign;
                set(rest);
                setSelectedId(null);
              }}
              className={`${btn} flex-1 h-9 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`}
            >
              <Trash2 size={15} /> Quitar
            </button>
          </div>
        </div>
      )}
    </Section>
  );
};

// ── Panel lateral ───────────────────────────────────────────────────────────

type PanelProps = {
  sign: AcrylicSign;
  set: (s: AcrylicSign) => void;
  fonts: Fonts;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  onError: (msg: string) => void;
};

const SidePanel: React.FC<PanelProps> = ({ sign, set, fonts, selectedId, setSelectedId, onError }) => {
  const selected = sign.texts.find((t) => t.id === selectedId) ?? null;
  const p = sign.plate;
  const setPlate = (patch: Partial<AcrylicSign['plate']>) => set({ ...sign, plate: { ...p, ...patch } });
  const updateText = (t: SignText) => set({ ...sign, texts: sign.texts.map((x) => (x.id === t.id ? t : x)) });
  const addText = () => {
    if (sign.texts.length >= MAX_TEXTS) return onError(`Hasta ${MAX_TEXTS} textos por cartel.`);
    const last = sign.texts[sign.texts.length - 1];
    const t = newText({ text: 'Nuevo texto', font: last?.font ?? 'josefin', material: last?.material ?? 'negro', color: last?.color, heightCm: 8, y: last ? last.y + last.heightCm + 4 : 0 });
    set({ ...sign, texts: [...sign.texts, t] });
    setSelectedId(t.id);
  };
  return (
    <div className="p-4 space-y-6">
      <Section title="Textos">
        <div className="flex flex-wrap gap-1.5">
          {sign.texts.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`max-w-full truncate rounded-lg border px-2.5 h-8 text-xs font-semibold ${t.id === selectedId ? 'border-brand-emerald bg-emerald-50 text-neutral-900' : 'border-neutral-200 text-neutral-700 hover:border-neutral-400'}`}
            >
              {t.text.trim() || 'Sin texto'}
            </button>
          ))}
          <button type="button" onClick={addText} className={`${btn} h-8 px-2.5 text-xs border border-dashed border-neutral-400 text-neutral-700 hover:border-brand-emerald`}>
            <Plus size={14} /> Texto
          </button>
        </div>
        {selected ? (
          <TextEditor
            text={selected}
            fonts={fonts}
            onChange={updateText}
            onDelete={() => {
              set({ ...sign, texts: sign.texts.filter((t) => t.id !== selected.id) });
              setSelectedId(null);
            }}
            onDuplicate={() => {
              if (sign.texts.length >= MAX_TEXTS) return onError(`Hasta ${MAX_TEXTS} textos por cartel.`);
              const copy = { ...selected, id: newTextId(), y: selected.y + selected.heightCm + 3 };
              set({ ...sign, texts: [...sign.texts, copy] });
              setSelectedId(copy.id);
            }}
          />
        ) : (
          <p className="text-[11px] text-neutral-500">Toca un texto (aquí o en el tablero) para cambiar la fuente, el tamaño, el giro, el color y el acabado. En el tablero se arrastra para moverlo; con la manija de la esquina se agranda o encoge y con la de arriba se gira.</p>
        )}
      </Section>

      <Section title="Placa de acrílico">
        <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Forma de la placa">
          {PLATE_SHAPES.map((s) => (
            <Segment key={s.id} active={p.shape === s.id} onClick={() => setPlate({ shape: s.id, ...(s.id === 'circulo' ? { heightCm: p.widthCm } : {}) })} title={s.hint}>
              <span className="text-xs">{s.label}</span>
            </Segment>
          ))}
        </div>
        <p className="text-[11px] text-neutral-500">{PLATE_SHAPES.find((s) => s.id === p.shape)?.hint}</p>
        {!isFittedShape(p.shape) && (
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              label={p.shape === 'circulo' ? 'Diámetro' : 'Ancho'}
              value={p.widthCm}
              min={10}
              max={400}
              onCommit={(v) => setPlate(p.shape === 'circulo' ? { widthCm: clampSize(v), heightCm: clampSize(v) } : { widthCm: clampSize(v) })}
            />
            {p.shape !== 'circulo' && <NumberField label="Alto" value={p.heightCm} min={10} max={400} onCommit={(v) => setPlate({ heightCm: clampSize(v) })} />}
          </div>
        )}
        {(p.shape === 'ajustado' || p.shape === 'silueta') && (
          <div>
            <p className="text-xs text-neutral-600 mb-1">Margen alrededor de las letras</p>
            <div className="grid grid-cols-4 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Margen del acrílico">
              {Array.from({ length: MAX_MARGIN_CM - MIN_MARGIN_CM + 1 }, (_, i) => MIN_MARGIN_CM + i).map((m) => (
                <Segment key={m} active={p.marginCm === m} onClick={() => setPlate({ marginCm: m })} label={`Margen de ${m} cm`}>
                  <span className="text-xs">{m} cm</span>
                </Segment>
              ))}
            </div>
          </div>
        )}
        {p.shape !== 'ninguna' && (
          <>
            <MaterialPicker label="Acabado de la placa" value={p.material} color={p.color} onChange={(material, color) => setPlate({ material, ...(color ? { color } : {}) })} />
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs text-neutral-600">
                Espesor
                <select value={p.thicknessMm} onChange={(e) => setPlate({ thicknessMm: Number(e.target.value) })} className={`${input} mt-1`}>
                  {PLATE_THICKNESSES_MM.map((t) => (
                    <option key={t} value={t}>
                      {t} mm
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs text-neutral-600">
                Canto
                <select value={p.rim} onChange={(e) => setPlate({ rim: e.target.value as AcrylicSign['plate']['rim'] })} className={`${input} mt-1`}>
                  {RIMS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}
      </Section>

      <ImageSection sign={sign} set={set} setSelectedId={setSelectedId} onError={onError} />

      <Section title="Montaje">
        <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Montaje">
          {MOUNTINGS.map((m) => (
            <Segment key={m.id} active={sign.mounting === m.id} onClick={() => set({ ...sign, mounting: m.id })} title={m.hint}>
              <span className="text-xs leading-tight">{m.label}</span>
            </Segment>
          ))}
        </div>
        <p className="text-[11px] text-neutral-500">{MOUNTINGS.find((m) => m.id === sign.mounting)?.hint}</p>
        {canBeDoubleSided(sign.mounting) && (
          <div>
            <label className={`flex items-center gap-2 text-sm ${p.shape === 'ninguna' ? 'text-neutral-400' : 'text-neutral-800'}`}>
              <input
                type="checkbox"
                checked={hasTwoFaces(sign)}
                disabled={p.shape === 'ninguna'}
                onChange={(e) => set({ ...sign, doubleSided: e.target.checked })}
                className="rounded border-neutral-300 text-brand-emerald focus:ring-brand-emerald disabled:opacity-40"
              />
              Doble cara (se lee por los dos lados)
            </label>
            {p.shape === 'ninguna' && (
              <p className="text-[11px] text-neutral-500 mt-1">Las letras sueltas son una sola pieza: por detrás se leen al revés. Para doble cara elige una placa (por ejemplo Silueta, que sigue la forma de las letras).</p>
            )}
          </div>
        )}
        {sign.mounting !== 'pared' && (
          <div>
            <p className="text-xs text-neutral-600 mb-1">Herrajes</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Color de los herrajes">
              {HARDWARE.map((h) => (
                <Segment key={h.id} active={sign.hardware === h.id} onClick={() => set({ ...sign, hardware: h.id })}>
                  <span className="w-3 h-3 rounded-full border border-neutral-300" style={{ background: h.hex }} />
                  <span className="text-xs">{h.label}</span>
                </Segment>
              ))}
            </div>
          </div>
        )}
      </Section>

      <Section title="Iluminación">
        <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Iluminación">
          {LIGHTINGS.map((l) => (
            <Segment
              key={l.id}
              active={sign.lighting === l.id}
              onClick={() =>
                set({
                  ...sign,
                  lighting: l.id,
                  // La caja de luz necesita placa: si eran letras sueltas, se les da una redonda.
                  ...(l.id === 'caja' && p.shape === 'ninguna' ? { plate: { ...p, shape: 'circulo' as const } } : {}),
                })
              }
              title={l.hint}
            >
              <span className="text-xs leading-tight">{l.label}</span>
            </Segment>
          ))}
        </div>
        <p className="text-[11px] text-neutral-500">{LIGHTINGS.find((l) => l.id === sign.lighting)?.hint}. Míralo en la Vista 3D de noche.</p>
        {sign.lighting !== 'ninguna' && (
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Color del LED">
            {LED_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                role="radio"
                aria-checked={sign.ledColor === c.hex}
                title={c.label}
                aria-label={c.label}
                onClick={() => set({ ...sign, ledColor: c.hex })}
                className={`w-7 h-7 rounded-full border-2 ${sign.ledColor === c.hex ? 'border-brand-emerald ring-2 ring-emerald-100' : 'border-neutral-200'}`}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title="Pared">
        <WallPicker
          value={sign.wallId}
          onChange={(wallId) => set({ ...sign, wallId })}
          customPhoto={sign.wallPhoto}
          onUpload={async (file) => {
            try {
              const { dataUrl } = photoToDataUrl(await loadImageFile(file));
              set({ ...sign, wallId: CUSTOM_WALL_ID, wallPhoto: dataUrl, wallPhotoWidthCm: sign.wallPhotoWidthCm ?? DEFAULT_CUSTOM_WALL_CM });
            } catch {
              onError('No pudimos abrir esa foto. Prueba con una imagen JPG o PNG.');
            }
          }}
        />
        {sign.wallId === CUSTOM_WALL_ID && sign.wallPhoto && (
          <NumberField
            label="Ancho real que se ve en tu foto"
            value={designWall(sign).widthCm}
            min={MIN_CUSTOM_WALL_CM}
            max={MAX_CUSTOM_WALL_CM}
            onCommit={(v) => set({ ...sign, wallPhotoWidthCm: clampWallWidth(v) })}
          />
        )}
      </Section>
    </div>
  );
};

// ── App ─────────────────────────────────────────────────────────────────────

const AcrylicStudioTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [history, dispatch] = useReducer(reducer, undefined, initial);
  const sign = history.present;
  const set = useCallback((s: AcrylicSign) => dispatch({ type: 'set', sign: s }), []);
  const [fonts, setFonts] = useState<Fonts>(new Map());
  const [fontsFailed, setFontsFailed] = useState(false);
  const [tab, setTab] = useState<'tablero' | '3d'>('tablero');
  const [mode, setMode] = useState<AcrylicMode>('dia');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [negocio, setNegocio] = useState('');
  const [cliente, setCliente] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  /** Cartel que muestra la vista 3D solo mientras se captura el PDF (la versión a la medida). */
  const [captureSign, setCaptureSign] = useState<AcrylicSign | null>(null);
  const captureRef = useRef<AcrylicCapture | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  const flash = useCallback((text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice((n) => (n === text ? null : n)), 4500);
  }, []);

  const [restoreOpen, setRestoreOpen] = useState(false);
  const restore = () => setRestoreOpen(true);
  /** Restaurar: deja el tablero limpio (sin textos, placa, imagen ni pared propia). Se puede deshacer. */
  const doRestore = () => {
    setRestoreOpen(false);
    set(blankSign());
    setSelectedId(null);
    setCaptureSign(null);
    setTab('tablero');
    setMode('dia');
    flash('Tablero limpio: empieza tu diseño.');
  };

  useEffect(() => {
    let alive = true;
    loadFonts(FONTS.map((f) => f.id)).then((m) => {
      if (!alive) return;
      setFonts(m);
      if (m.size < FONTS.length) setFontsFailed(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => saveSign(window.localStorage, sign), 400);
    return () => window.clearTimeout(id);
  }, [sign]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        dispatch({ type: 'redo' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ready = fonts.size > 0;
  const isEmpty = !sign.texts.some((t) => t.text.trim()) && !sign.logo && sign.plate.shape === 'ninguna';
  const sizeLabel = ready && !isEmpty ? signSizeLabel(sign, fonts) : '';

  const downloadPdf = async () => {
    if (isEmpty) return flash('Agrega un texto o una placa antes de descargar el PDF.');
    setPdfBusy(true);
    const previous = { tab, mode };
    try {
      const logo = preloadRequestPdfLogo();
      setTab('3d');
      for (let i = 0; i < 100 && !captureRef.current; i++) await wait(100);
      if (!captureRef.current) throw new Error('sin vista 3D');
      setMode('dia');
      await wait(600);
      const dia = await captureRef.current!('frente');
      const angulo = await captureRef.current!('angulo');
      let noche: AcrylicPdfShots['noche'];
      if (sign.lighting !== 'ninguna') {
        setMode('noche');
        await wait(500);
        noche = await captureRef.current!('frente');
      }
      // Además, cómo queda con acrílico a la medida (silueta de las letras), si no lo lleva ya.
      let medida: AcrylicPdfShots['medida'];
      if (sign.plate.shape !== 'silueta' && sign.texts.some((t) => t.text.trim())) {
        const fitted: AcrylicSign = {
          ...sign,
          plate: { ...sign.plate, shape: 'silueta', material: sign.plate.shape === 'ninguna' ? 'transparente' : sign.plate.material },
          ...(sign.lighting === 'caja' ? { lighting: 'ninguna' as const } : {}),
        };
        setCaptureSign(fitted);
        setMode('dia');
        await wait(800);
        medida = { dia: await captureRef.current!('frente'), sign: fitted };
      }
      const pdf = buildAcrylicPdf({ sign, fonts, wallLabel: designWall(sign).label, negocio, cliente }, { dia, noche, angulo, medida }, await logo);
      downloadPdfBlob(pdf, `cartel-acrilico-${new Date().toISOString().slice(0, 10)}.pdf`);
      setPdfOpen(false);
    } catch {
      flash('No pudimos generar el PDF. Intenta de nuevo.');
    } finally {
      setCaptureSign(null);
      setMode(previous.mode);
      setTab(previous.tab);
      setPdfBusy(false);
    }
  };

  const panel = <SidePanel sign={sign} set={set} fonts={fonts} selectedId={selectedId} setSelectedId={setSelectedId} onError={flash} />;
  const { w: boxW, h: boxH } = useMemo(() => (ready ? boxSize(signBox(sign, fonts)) : { w: 0, h: 0 }), [ready, sign, fonts]);

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-neutral-900/60">
      <div className="flex flex-col w-full h-full bg-white">
        {/* Barra superior */}
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-3 sm:px-4 py-2 border-b border-neutral-200">
          <span className="hidden sm:flex w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-brand-emerald items-center justify-center">
            <Signpost size={17} />
          </span>
          <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl">
            <Segment active={tab === 'tablero'} onClick={() => setTab('tablero')}>
              <PenLine size={16} /> Diseño
            </Segment>
            <Segment active={tab === '3d'} onClick={() => setTab('3d')}>
              <Box size={16} /> Vista 3D
            </Segment>
          </div>
          {tab === 'tablero' ? (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => dispatch({ type: 'undo' })} disabled={!history.past.length} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Deshacer" title="Deshacer (Ctrl+Z)">
                <Undo2 size={17} />
              </button>
              <button type="button" onClick={() => dispatch({ type: 'redo' })} disabled={!history.future.length} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Rehacer" title="Rehacer (Ctrl+Y)">
                <Redo2 size={17} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl">
                <Segment active={mode === 'dia'} onClick={() => setMode('dia')}>
                  <Sun size={16} /> Día
                </Segment>
                <Segment active={mode === 'noche'} onClick={() => setMode('noche')}>
                  <Moon size={16} /> Noche
                </Segment>
              </div>
              <button type="button" onClick={() => resetRef.current?.()} className={`${btn} h-9 px-2.5 text-neutral-700 hover:bg-neutral-100`} title="Vista de frente">
                <RotateCcw size={16} /> <span className="hidden md:inline">De frente</span>
              </button>
            </div>
          )}
          <div className="flex-1" />
          {sizeLabel && <span className="hidden md:inline text-xs font-semibold text-neutral-600">{sizeLabel}</span>}
          <button
            type="button"
            onClick={restore}
            aria-label="Restaurar: empezar un diseño nuevo desde cero"
            title="Restaurar: borra el diseño guardado y empieza uno nuevo desde cero"
            className={`${btn} h-9 px-3 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`}
          >
            <RotateCcw size={16} /> <span className="hidden sm:inline">Restaurar</span>
          </button>
          <button type="button" onClick={() => setTemplatesOpen(true)} className={`${btn} h-9 px-3 border border-neutral-900 text-neutral-900 hover:bg-neutral-100`} title="Estilos de cartel">
            <LayoutTemplate size={16} /> <span className="hidden sm:inline">Estilos</span>
          </button>
          <button type="button" onClick={() => setPdfOpen(true)} disabled={!ready} className={`${btn} h-9 px-3 bg-brand-emerald text-white hover:brightness-95`}>
            <Download size={16} /> PDF
          </button>
          <button type="button" data-tool-close onClick={onClose} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex">
          <aside className="hidden lg:block w-80 shrink-0 border-r border-neutral-200 overflow-y-auto">{panel}</aside>
          <main className="flex-1 min-w-0 flex flex-col">
            {mobilePanel && <div className="lg:hidden flex-1 min-h-0 overflow-y-auto">{panel}</div>}
            <div className={`relative flex-1 min-h-0 ${mobilePanel ? 'hidden lg:block' : ''}`}>
              {!ready ? (
                <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-neutral-500">
                  <Loader2 size={18} className="animate-spin text-brand-emerald" /> Cargando las fuentes…
                </div>
              ) : tab === 'tablero' ? (
                <AcrylicBoard
                  sign={sign}
                  fonts={fonts}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onMoveText={(id, x, y) => set({ ...sign, texts: sign.texts.map((t) => (t.id === id ? { ...t, x, y } : t)) })}
                  onMoveLogo={(x, y) => sign.logo && set({ ...sign, logo: { ...sign.logo, x, y } })}
                  onResizeText={(id, heightCm) => set({ ...sign, texts: sign.texts.map((t) => (t.id === id ? { ...t, heightCm: clampTextHeight(heightCm) } : t)) })}
                  onResizeLogo={(widthCm) => sign.logo && set({ ...sign, logo: { ...sign.logo, widthCm: clampLogoWidth(widthCm) } })}
                  onRotateText={(id, deg) => set({ ...sign, texts: sign.texts.map((t) => (t.id === id ? withRotation(t, deg) : t)) })}
                  onRotateLogo={(deg) => sign.logo && set({ ...sign, logo: withRotation(sign.logo, deg) })}
                />
              ) : (
                <div className="absolute inset-0 bg-neutral-950">
                  <Suspense
                    fallback={
                      <div className="absolute inset-0 flex items-center justify-center text-neutral-300 text-sm gap-2">
                        <Loader2 size={18} className="animate-spin text-brand-emerald" /> Preparando la vista 3D…
                      </div>
                    }
                  >
                    <AcrylicScene3D sign={captureSign ?? sign} fonts={fonts} mode={mode} captureRef={captureRef} resetRef={resetRef} />
                  </Suspense>
                  <p className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-black/60 text-[11px] text-neutral-200 pointer-events-none whitespace-nowrap">
                    Arrastra para girar · Rueda o pellizco para acercar
                  </p>
                </div>
              )}
              {ready && tab === 'tablero' && isEmpty && (
                <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
                  <div className="max-w-xs rounded-2xl border border-dashed border-neutral-300 bg-white/90 px-5 py-4 text-center">
                    <p className="text-sm font-semibold text-neutral-800">Tablero limpio</p>
                    <p className="mt-1 text-xs text-neutral-500">Agrega un texto, elige una placa o sube una imagen en el panel. También puedes empezar con un estilo listo en Estilos.</p>
                  </div>
                </div>
              )}
              {ready && tab === 'tablero' && !isEmpty && (
                <p className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 border border-neutral-200 text-[11px] text-neutral-600">
                  Cartel de {Math.round(boxW)} x {Math.round(boxH)} cm
                </p>
              )}
              {fontsFailed && (
                <p className="absolute top-3 right-3 max-w-xs px-3 py-2 rounded-lg bg-white border border-neutral-200 text-xs text-neutral-700">Algunas fuentes no cargaron. Revisa tu conexión y vuelve a abrir la app.</p>
              )}
              {notice && (
                <p role="status" className="absolute top-12 right-3 max-w-xs px-3 py-2 rounded-lg bg-neutral-900 text-white text-xs shadow-lg">
                  {notice}
                </p>
              )}
            </div>
            <div className="lg:hidden shrink-0 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setMobilePanel(!mobilePanel)}
                aria-expanded={mobilePanel}
                className={`w-full h-10 text-sm font-semibold ${mobilePanel ? 'text-neutral-900 border-t-2 border-brand-emerald' : 'text-neutral-600'}`}
              >
                {mobilePanel ? 'Volver al cartel' : 'Textos, placa, montaje, luz y pared'}
              </button>
            </div>
          </main>
        </div>
      </div>

      {restoreOpen && (
        <ConfirmDialog
          title="¿Restaurar Acrílico Studio 3D?"
          message={
            <>
              Se borra el diseño guardado (textos, placa, imagen y foto de pared) y el tablero queda limpio para empezar uno nuevo.
              <span className="block mt-1.5 text-xs text-neutral-500">Si te arrepientes, puedes deshacer con Ctrl+Z.</span>
            </>
          }
          confirmLabel="Restaurar"
          onConfirm={doRestore}
          onCancel={() => setRestoreOpen(false)}
        />
      )}

      {templatesOpen && (
        <NeonDialog label="Estilos de cartel" onClose={() => setTemplatesOpen(false)}>
          <div className="w-full max-w-2xl max-h-full overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-neutral-900">Estilos de cartel</h3>
              <button type="button" onClick={() => setTemplatesOpen(false)} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-neutral-500 mb-4">Empieza con un estilo y cámbiale el texto, los colores, la medida y el montaje. Se reemplaza el diseño actual (puedes deshacer).</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {SIGN_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    const next = t.build(sign.wallId);
                    set({ ...next, ...(sign.wallPhoto ? { wallPhoto: sign.wallPhoto, wallPhotoWidthCm: sign.wallPhotoWidthCm } : {}) });
                    setSelectedId(next.texts[0]?.id ?? null);
                    setTemplatesOpen(false);
                    flash('Estilo aplicado. Cambia el texto por la marca del cliente.');
                  }}
                  className="text-left rounded-xl border border-neutral-200 p-3 hover:border-brand-emerald focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald"
                >
                  <span className="block text-sm font-semibold text-neutral-900">{t.label}</span>
                  <span className="block text-xs text-neutral-500 mt-0.5">{t.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </NeonDialog>
      )}

      {pdfOpen && (
        <NeonDialog label="Descargar PDF" onClose={() => !pdfBusy && setPdfOpen(false)}>
          <form
            className="w-full max-w-sm max-h-full overflow-y-auto rounded-2xl bg-white p-5 shadow-xl space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              downloadPdf();
            }}
          >
            <h3 className="font-bold text-neutral-900">PDF para el cliente</h3>
            <p className="text-xs text-neutral-500">
              Incluye las vistas de día{sign.lighting !== 'ninguna' ? ', de noche' : ''} y en ángulo, cómo queda con acrílico a la medida y la ficha del cartel (medidas, materiales, montaje y área para cotizar). Los dos campos son opcionales.
            </p>
            <label className="block text-sm text-neutral-700">
              Nombre del negocio
              <input value={negocio} maxLength={60} onChange={(e) => setNegocio(e.target.value)} className={`${input} mt-1`} />
            </label>
            <label className="block text-sm text-neutral-700">
              Nombre del cliente
              <input value={cliente} maxLength={60} onChange={(e) => setCliente(e.target.value)} className={`${input} mt-1`} />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setPdfOpen(false)} disabled={pdfBusy} className={`${btn} h-10 px-4 text-neutral-700 hover:bg-neutral-100`}>
                Cancelar
              </button>
              <button type="submit" disabled={pdfBusy} className={`${btn} h-10 px-4 bg-brand-emerald text-white`}>
                {pdfBusy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {pdfBusy ? 'Generando…' : 'Descargar'}
              </button>
            </div>
          </form>
        </NeonDialog>
      )}
    </div>
  );
};

export default AcrylicStudioTool;
