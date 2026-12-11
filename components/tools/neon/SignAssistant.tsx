/**
 * "Armar cartel" de Neón Studio 3D: el local o el cliente sube fotos (un logo, un dibujo hecho a
 * mano), escribe lo que debe decir el cartel, y la herramienta lo arma:
 * - Con fotos y texto: cada foto se traza como neón en el navegador (trace.ts) y se reparte con el texto.
 *   La foto misma (sin su fondo liso) se imprime en el acrílico, debajo de su neón.
 * - Con solo una descripción: Esmeralda (la IA) dibuja el cartel con íconos y texto.
 * Todo queda en el tablero para retocarlo, y se puede deshacer.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import NeonDialog from './NeonDialog';
import { ImagePlus, Loader2, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { NEON_COLORS, colorHex, isDesignEmpty } from '../../../utils/neon/colors';
import { buildSign, type SignLayout } from '../../../utils/neon/assistant';
import { requestNeonDrawing } from '../../../utils/neon/aiClient';
import { keepMounting } from '../../../utils/neon/acrylic';
import { TEXT_STYLES } from '../../../utils/neon/font';
import { composePrint, loadImageFile, suggestedLogoMode, traceLogo, type LogoTraceMode, type PrintPlacement } from '../../../utils/neon/image';
import { pathsBox } from '../../../utils/neon/trace';
import type { NeonColorId, Point, TextStyle } from '../../../utils/neon/types';
import { MAX_PROMPT_CHARS } from '../../../netlify/lib/ia/neon';
import type { NeonEditor } from './useNeonEditor';

type Detail = 'bajo' | 'medio' | 'alto';
const DETAIL_PX: Record<Detail, number> = { bajo: 200, medio: 320, alto: 480 };
const MAX_LOGOS = 3;

type Logo = {
  id: string;
  name: string;
  preview: string;
  img: HTMLImageElement;
  mode: LogoTraceMode;
  detail: Detail;
  invert: boolean;
  color: NeonColorId;
  /** Imprimir la foto en el acrílico, debajo del neón. */
  print: boolean;
};

const MODES: readonly { id: LogoTraceMode; label: string; hint: string }[] = [
  { id: 'silueta', label: 'Silueta', hint: 'Un tubo por el borde de afuera del logo.' },
  { id: 'bordes', label: 'Bordes', hint: 'Un tubo por el borde de cada parte del dibujo.' },
  { id: 'centro', label: 'Línea central', hint: 'Un tubo por el medio de cada línea (dibujos a mano).' },
];

type Traced ={ paths: Point[][]; width: number; height: number };

const toPoints = (pts: Point[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald disabled:opacity-40';
const field = 'w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald';

const ColorRow: React.FC<{ value: NeonColorId; onChange: (c: NeonColorId) => void; label: string }> = ({ value, onChange, label }) => (
  <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={label}>
    {NEON_COLORS.map((c) => (
      <button
        key={c.id}
        type="button"
        role="radio"
        aria-checked={value === c.id}
        aria-label={`${label}: ${c.label}`}
        title={c.label}
        onClick={() => onChange(c.id)}
        className={`w-6 h-6 rounded-md border-2 ${value === c.id ? 'border-neutral-900 ring-2 ring-brand-emerald ring-offset-1' : 'border-neutral-200'}`}
        style={{ background: c.hex }}
      />
    ))}
  </div>
);

/** Caminos trazados de una foto con sus opciones (se recalculan solo cuando cambian). */
const useTrace = (logo: Logo): Traced =>
  useMemo(() => {
    try {
      return traceLogo(logo.img, DETAIL_PX[logo.detail], logo.mode, logo.invert || undefined);
    } catch {
      return { paths: [] as Point[][], width: 1, height: 1 };
    }
  }, [logo.img, logo.detail, logo.mode, logo.invert]);

const LogoCard: React.FC<{ logo: Logo; onChange: (l: Logo) => void; onRemove: () => void; onTraced: (t: Traced) => void }> = ({ logo, onChange, onRemove, onTraced }) => {
  const traced = useTrace(logo);
  useEffect(() => {
    onTraced(traced);
  }, [traced, onTraced]);
  const box = pathsBox(traced.paths);
  return (
    <div className="rounded-xl border border-neutral-200 p-2.5 space-y-2">
      <div className="flex items-center gap-2">
        <p className="flex-1 truncate text-xs font-semibold text-neutral-800">{logo.name}</p>
        <button type="button" onClick={onRemove} className="w-7 h-7 rounded-md text-neutral-600 hover:bg-neutral-100 flex items-center justify-center" aria-label={`Quitar ${logo.name}`}>
          <Trash2 size={14} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <img src={logo.preview} alt="" className="h-28 w-full object-contain rounded-lg bg-neutral-50 border border-neutral-200" />
        <div className="h-28 rounded-lg bg-neutral-900 flex items-center justify-center overflow-hidden">
          {box ? (
            <svg viewBox={`${box.x - 4} ${box.y - 4} ${box.w + 8} ${box.h + 8}`} className="w-full h-full" fill="none" stroke={colorHex(logo.color)} strokeWidth={Math.max(box.w, box.h) / 70} strokeLinecap="round" strokeLinejoin="round" aria-label="Así queda en neón">
              {logo.print && <image href={logo.preview} x={0} y={0} width={traced.width} height={traced.height} preserveAspectRatio="none" opacity={0.55} />}
              {traced.paths.map((p, i) => (
                <polyline key={i} points={toPoints(p)} />
              ))}
            </svg>
          ) : (
            <p className="px-2 text-center text-[11px] text-neutral-300">No se encontró un dibujo claro. Prueba Invertir o más detalle.</p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Cómo trazar">
        {MODES.map((m) => (
          <button key={m.id} type="button" title={m.hint} aria-pressed={logo.mode === m.id} onClick={() => onChange({ ...logo, mode: m.id })} className={`${btn} h-8 text-xs ${logo.mode === m.id ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white'}`}>
            {m.label}
          </button>
        ))}
      </div>
      <p className="-mt-1 text-[11px] text-neutral-500">{MODES.find((m) => m.id === logo.mode)?.hint} Si falta algo, lo dibujas después con el lápiz en el tablero.</p>
      <div className="flex items-center gap-2 text-xs text-neutral-600">
        <span>Detalle</span>
        <div className="flex gap-1 p-0.5 bg-neutral-100 rounded-lg" role="group" aria-label="Detalle">
          {(['bajo', 'medio', 'alto'] as const).map((d) => (
            <button key={d} type="button" aria-pressed={logo.detail === d} onClick={() => onChange({ ...logo, detail: d })} className={`px-2 h-7 rounded-md capitalize ${logo.detail === d ? 'bg-neutral-900 text-white' : 'hover:bg-white'}`}>
              {d}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={logo.invert} onChange={(e) => onChange({ ...logo, invert: e.target.checked })} className="rounded border-neutral-300 text-brand-emerald focus:ring-brand-emerald" />
          Invertir
        </label>
      </div>
      <label className="flex items-center gap-1.5 text-xs text-neutral-700 cursor-pointer">
        <input type="checkbox" checked={logo.print} onChange={(e) => onChange({ ...logo, print: e.target.checked })} className="rounded border-neutral-300 text-brand-emerald focus:ring-brand-emerald" />
        Imprimir la foto en el acrílico, debajo del neón
      </label>
      <ColorRow label="Color del logo" value={logo.color} onChange={(color) => onChange({ ...logo, color })} />
    </div>
  );
};

export const SignAssistant: React.FC<{ editor: NeonEditor; onClose: () => void; onDone: (msg: string) => void }> = ({ editor, onClose, onDone }) => {
  const { design } = editor;
  const input = useRef<HTMLInputElement>(null);
  const [logos, setLogos] = useState<Logo[]>([]);
  const traced = useRef(new Map<string, Traced>());
  const [lines, setLines] = useState('');
  const [style, setStyle] = useState<TextStyle>('recta');
  const [color, setColor] = useState<NeonColorId>(editor.color);
  const [layout, setLayout] = useState<SignLayout>('arriba');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState<'local' | 'ia' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => logos.forEach((l) => URL.revokeObjectURL(l.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => abortRef.current?.abort(), []);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    setError(null);
    const room = MAX_LOGOS - logos.length;
    const added: Logo[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      try {
        const img = await loadImageFile(file);
        added.push({
          id: Math.random().toString(36).slice(2, 10),
          name: file.name,
          preview: URL.createObjectURL(file),
          img,
          // Un logo relleno (un escudo) se ve mejor por el contorno; un dibujo de líneas, por el centro.
          mode: suggestedLogoMode(img),
          detail: 'medio',
          invert: false,
          print: true,
          color: NEON_COLORS[(logos.length + added.length + 3) % NEON_COLORS.length].id,
        });
      } catch {
        setError(`No pudimos abrir ${file.name}. Prueba con JPG, PNG o SVG.`);
      }
    }
    if (files.length > room) setError(`Se pueden usar hasta ${MAX_LOGOS} fotos por cartel.`);
    setLogos((l) => [...l, ...added]);
    if (input.current) input.current.value = '';
  };

  const confirmReplace = () => isDesignEmpty(design) || window.confirm('Se reemplaza el cartel actual por el armado (puedes deshacerlo). ¿Seguir?');

  const buildLocal = async () => {
    const textLines = lines.split('\n');
    const usable = logos.map((l) => {
      const t = traced.current.get(l.id);
      return { paths: t?.paths ?? [], color: l.color, size: t ? { w: t.width, h: t.height } : undefined };
    });
    if (!usable.some((l) => l.paths.length) && !textLines.some((l) => l.trim())) {
      setError('Sube una foto o escribe el texto del cartel.');
      return;
    }
    if (!confirmReplace()) return;
    setBusy('local');
    const { strokes, texts, logoRects } = buildSign({ widthCm: design.widthCm, heightCm: design.heightCm, logos: usable, lines: textLines, style, color, layout });
    const placements: PrintPlacement[] = logos.flatMap((l, i) => {
      const r = logoRects[i];
      return l.print && r ? [{ img: l.img, ...r }] : [];
    });
    let basePhoto: string | null = null;
    try {
      basePhoto = await composePrint(design.widthCm, design.heightCm, placements, design.basePhoto);
    } catch {
      setError('No pudimos imprimir la foto en el acrílico; el neón sí quedó armado.');
    }
    // La foto impresa va en el acrílico: si el cartel estaba sin lámina, se le pone.
    editor.set({ ...design, strokes, texts, icons: [], ...(basePhoto ? { basePhoto, acrylic: true } : {}) });
    editor.select(null);
    editor.setTool('seleccionar');
    setBusy(null);
    onDone(
      basePhoto
        ? 'Cartel armado: la foto va impresa en el acrílico y el neón encima. Si falta algún tubo, dibújalo con el lápiz. Para quitar la foto, usa "Quitar foto" en Acrílico del cliente.'
        : 'Cartel armado. Si falta algún tubo, dibújalo con el lápiz. Arrastra las piezas para acomodarlas, o haz doble clic en un texto para cambiar letras y colores.',
    );
  };

  const askAI = async () => {
    const textPart = lines.split('\n').map((l) => l.trim()).filter(Boolean).join(' / ');
    const prompt = [description.trim(), textPart && `El texto del cartel dice: "${textPart}".`, `Usa la fuente "${style}".`].filter(Boolean).join(' ').slice(0, MAX_PROMPT_CHARS);
    if (!description.trim() && !textPart) {
      setError('Escribe qué necesitas o el texto del cartel para que Esmeralda lo arme.');
      return;
    }
    if (!confirmReplace()) return;
    setBusy('ia');
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    const result = await requestNeonDrawing(prompt, design, false, { signal: controller.signal });
    abortRef.current = null;
    setBusy(null);
    if (controller.signal.aborted) return;
    if (!result.ok) {
      setError(result.error);
      return;
    }
    editor.set(keepMounting(design, result.design));
    editor.select(null);
    editor.setTool('seleccionar');
    onDone('Esmeralda armó el cartel. Arrástralo para acomodarlo o pídele cambios en el chat.');
  };

  return (
    <NeonDialog label="Armar cartel" onClose={onClose}>
      <div className="w-full max-w-3xl max-h-full overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-neutral-200 bg-white px-4 py-3">
          <Wand2 size={18} className="text-brand-emerald" />
          <h3 className="flex-1 font-bold text-neutral-900">Armar cartel</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg text-neutral-600 hover:bg-neutral-100 flex items-center justify-center" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="grid gap-5 p-4 md:grid-cols-2">
          <section className="space-y-3">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">1. Fotos</h4>
              <p className="mt-1 text-xs text-neutral-500">
                Logo, dibujo a mano o boceto del cliente. Funciona mejor con trazos oscuros sobre fondo claro (o al revés con Invertir). Puedes subir SVG o PNG de bancos como Freepik o SVG Repo si tienes la licencia.
              </p>
            </div>
            <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} aria-label="Fotos para el cartel" />
            {logos.map((logo) => (
              <LogoCard
                key={logo.id}
                logo={logo}
                onChange={(l) => setLogos((all) => all.map((x) => (x.id === l.id ? l : x)))}
                onRemove={() => {
                  URL.revokeObjectURL(logo.preview);
                  traced.current.delete(logo.id);
                  setLogos((all) => all.filter((x) => x.id !== logo.id));
                }}
                onTraced={(paths) => {
                  traced.current.set(logo.id, paths);
                }}
              />
            ))}
            {logos.length < MAX_LOGOS && (
              <button type="button" onClick={() => input.current?.click()} className={`${btn} w-full h-11 border-2 border-dashed border-neutral-300 text-neutral-800 hover:border-brand-emerald hover:bg-emerald-50`}>
                <ImagePlus size={16} /> Subir foto{logos.length ? ' (otra)' : 's'}
              </button>
            )}
          </section>

          <section className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">2. Lo que dice el cartel</h4>
            <textarea
              value={lines}
              onChange={(e) => setLines(e.target.value)}
              rows={3}
              placeholder={'Hamburguesas\nLa Esquina'}
              aria-label="Texto del cartel, un renglón por línea"
              className={field}
            />
            <p className="-mt-2 text-[11px] text-neutral-500">Un renglón por línea.</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Fuente">
              {TEXT_STYLES.map((s) => (
                <button key={s.id} type="button" aria-pressed={style === s.id} onClick={() => setStyle(s.id)} className={`${btn} h-8 text-xs ${style === s.id ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white'}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <ColorRow label="Color del texto" value={color} onChange={setColor} />
            {logos.length > 0 && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Ubicación del logo">
                {(['arriba', 'izquierda'] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={layout === l} onClick={() => setLayout(l)} className={`${btn} h-8 text-xs ${layout === l ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white'}`}>
                    {l === 'arriba' ? 'Logo arriba' : 'Logo a la izquierda'}
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={buildLocal} disabled={!!busy} className={`${btn} w-full h-11 bg-brand-emerald text-white hover:brightness-95`}>
              {busy === 'local' ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} Armar con mis fotos y texto
            </button>

            <div className="border-t border-neutral-200 pt-3 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">O que lo arme Esmeralda (IA)</h4>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={MAX_PROMPT_CHARS - 80}
                rows={2}
                placeholder="Ej.: cartel para una hamburguesería, con una hamburguesa y llamas"
                aria-label="Describe el cartel para Esmeralda"
                className={field}
              />
              <p className="text-[11px] text-neutral-500">Esmeralda usa la descripción y el texto de arriba; las fotos no se le envían.</p>
              <button type="button" onClick={askAI} disabled={!!busy} className={`${btn} w-full h-10 border border-neutral-900 text-neutral-900 hover:bg-neutral-100`}>
                {busy === 'ia' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} {busy === 'ia' ? 'Esmeralda está dibujando…' : 'Pedir a Esmeralda'}
              </button>
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white">
                {error}
              </p>
            )}
          </section>
        </div>
      </div>
    </NeonDialog>
  );
};

export default SignAssistant;
