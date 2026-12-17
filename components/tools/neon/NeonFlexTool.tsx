/**
 * Neón Studio 3D (Aplicación Web, En Línea): el local dibuja el cartel, lo pone sobre una
 * pared real, se lo muestra al cliente en 3D de día y de noche, y le entrega un PDF.
 */
import React, { Suspense, lazy, useRef, useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import NeonDialog from './NeonDialog';
import {
  Box,
  Download,
  Eraser,
  Crosshair,
  Lightbulb,
  LayoutTemplate,
  ScanLine,
  Frame,
  Loader2,
  MessageSquare,
  Minus,
  Move,
  ImagePlus,
  Moon,
  PaintBucket,
  Scan,
  Scissors,
  Sparkles,
  Spline,
  PanelRightClose,
  PenLine,
  Redo2,
  RotateCcw,
  Sun,
  Type,
  Trash2,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { NEON_COLORS, clampWidth, colorHex, colorLabel, emptyDesign, hasAcrylic, isDesignEmpty } from '../../../utils/neon/colors';
import { designBounds, designPaths, metersByColor } from '../../../utils/neon/geometry';
import { ACRYLIC_SHAPES, MAX_ACRYLIC_MARGIN_CM, MIN_ACRYLIC_MARGIN_CM, acrylicMargin, acrylicShape, acrylicSizeLabel, centerDesign } from '../../../utils/neon/acrylic';
import { buildNeonPdf, type NeonPdfShots } from '../../../utils/neon/reportPdf';
import type { NeonDesign } from '../../../utils/neon/types';
import { TEXT_STYLES } from '../../../utils/neon/font';
import { loadImageFile, outlineAroundPhoto, photoToDataUrl, photoWithoutBackground, type OutlineCorners, type OutlineGap, type TraceMode, type TraceSensitivity } from '../../../utils/neon/image';
import { FRAME_SHAPES, addFrame, frameStrokes, type FrameFit, type FrameShape } from '../../../utils/neon/frames';
import TemplatePicker from './TemplatePicker';
import { newElementId } from './useNeonEditor';
import { CUSTOM_WALL_ID, DEFAULT_CUSTOM_WALL_CM, MAX_CUSTOM_WALL_CM, MIN_CUSTOM_WALL_CM, clampWallWidth, designWall } from '../../../utils/neon/walls';
import { downloadPdfBlob, preloadRequestPdfLogo } from '../../../utils/requestPdf';
import NeonBoard from './NeonBoard';
import NeonChat from './NeonChat';
import IconPicker from './IconPicker';
import WallPicker from './WallPicker';
import SignAssistant from './SignAssistant';
import type { NeonCapture, NeonMode, NeonQuality } from './NeonScene3D';
import { useNeonEditor, type NeonEditor, type Tool } from './useNeonEditor';

const CHAT_KEY = 'atlastech:neon:chat';
const NeonScene3D = lazy(() => import('./NeonScene3D'));

const TOOLS: { id: Tool; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'lapiz', label: 'Lápiz', icon: PenLine },
  { id: 'linea', label: 'Línea', icon: Minus },
  { id: 'texto', label: 'Texto', icon: Type },
  { id: 'seleccionar', label: 'Mover y editar', icon: Move },
  { id: 'curvas', label: 'Curvas', icon: Spline },
  { id: 'pintar', label: 'Pintar', icon: PaintBucket },
  { id: 'borrar', label: 'Borrar', icon: Eraser },
  { id: 'calcar', label: 'Calcar foto', icon: ScanLine },
];

const OUTLINE_GAPS: { id: OutlineGap; label: string; hint: string }[] = [
  { id: 'borde', label: 'Sobre el borde', hint: 'El tubo va encima del borde del dibujo' },
  { id: 'pegado', label: 'Pegado', hint: 'El tubo toca el borde por fuera, sin espacio' },
  { id: 1, label: '1 cm', hint: '1 cm de espacio entre el dibujo y el tubo' },
  { id: 2, label: '2 cm', hint: '2 cm de espacio entre el dibujo y el tubo' },
];
const TRACE_SENSITIVITIES: { id: TraceSensitivity; label: string; hint: string }[] = [
  { id: 'justo', label: 'Justo', hint: 'Solo el color exacto que tocaste' },
  { id: 'normal', label: 'Normal', hint: 'Colores parecidos al que tocaste' },
  { id: 'amplio', label: 'Amplio', hint: 'También los tonos con sombra o brillo' },
];
const TRACE_MODES: { id: TraceMode; label: string; hint: string }[] = [
  { id: 'auto', label: 'Automático', hint: 'En las partes delgadas (rayas, letras) un tubo por el centro; en las gruesas, sobre el borde' },
  { id: 'borde', label: 'Solo borde', hint: 'El tubo siempre va sobre el borde de la zona' },
  { id: 'fuera', label: 'Por fuera', hint: 'El tubo rodea la zona por fuera, sin taparla' },
];
const FRAME_GAPS = [1, 2, 3, 5];

/** Marco de neón con un clic: aro, doble aro, rectángulo u óvalo, alrededor del diseño o al borde del cartel. */
const FrameSection: React.FC<{ editor: NeonEditor }> = ({ editor }) => {
  const { design, set } = editor;
  const [shape, setShape] = useState<FrameShape>('circulo');
  const [fit, setFit] = useState<FrameFit>('diseno');
  const [gap, setGap] = useState(3);
  const hasNeon = !!designBounds(design);
  const effectiveFit: FrameFit = hasNeon ? fit : 'cartel';
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Marco de neón</h3>
      <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Forma del marco">
        {FRAME_SHAPES.map((f) => (
          <Segment key={f.id} active={shape === f.id} onClick={() => setShape(f.id)}>
            <span className="text-xs">{f.label}</span>
          </Segment>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Dónde va el marco">
        <Segment active={effectiveFit === 'diseno'} onClick={() => hasNeon && setFit('diseno')} label="Rodea el neón que ya pusiste">
          <span className="text-xs">Alrededor del diseño</span>
        </Segment>
        <Segment active={effectiveFit === 'cartel'} onClick={() => setFit('cartel')} label="Al borde del cartel">
          <span className="text-xs">Al borde</span>
        </Segment>
      </div>
      {effectiveFit === 'diseno' && (
        <div className="grid grid-cols-4 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Espacio entre el diseño y el marco">
          {FRAME_GAPS.map((g) => (
            <Segment key={g} active={gap === g} onClick={() => setGap(g)} label={`${g} cm de espacio`}>
              <span className="text-xs">{g} cm</span>
            </Segment>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => set(addFrame(design, frameStrokes(design, shape, effectiveFit, editor.color, gap, newElementId)))}
        className={`${btn} w-full h-9 bg-neutral-900 text-white hover:bg-neutral-800`}
      >
        <Frame size={15} /> Agregar marco ({colorLabel(editor.color)})
      </button>
      <p className="text-[11px] text-neutral-500">Sale del color elegido arriba. Con un texto seleccionado puedes ponerlo en arco y ajustarlo al aro.</p>
    </section>
  );
};

const MARGINS = Array.from({ length: MAX_ACRYLIC_MARGIN_CM - MIN_ACRYLIC_MARGIN_CM + 1 }, (_, i) => MIN_ACRYLIC_MARGIN_CM + i);

const MIN_HEIGHT_CM = 10;
const MAX_HEIGHT_CM = 300;
const clampHeight = (cm: number) => (Number.isFinite(cm) ? Math.min(MAX_HEIGHT_CM, Math.max(MIN_HEIGHT_CM, Math.round(cm))) : 50);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald disabled:opacity-40';

const Segment: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; label?: string }> = ({ active, onClick, children, label }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    aria-label={label}
    className={`${btn} px-3 h-9 ${active ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'}`}
  >
    {children}
  </button>
);

/**
 * Cartel de acrílico del cliente: el local sube la foto del acrílico que le llevaron, acomoda el neón
 * flex encima y entrega el PDF con cómo queda terminado.
 */
const AcrylicPhotoSection: React.FC<{ editor: NeonEditor; onError: (msg: string) => void }> = ({ editor, onError }) => {
  const { design, set } = editor;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const { dataUrl, aspect } = photoToDataUrl(await loadImageFile(file));
      // El cartel toma la proporción de la foto; el ancho real se ajusta en "Tamaño del cartel".
      set({ ...design, basePhoto: dataUrl, heightCm: clampHeight(design.widthCm * aspect) });
    } catch {
      onError('No pudimos abrir esa foto. Prueba con una imagen JPG o PNG.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  const [outlineGap, setOutlineGap] = useState<OutlineGap>('pegado');
  const [outlineCorners, setOutlineCorners] = useState<OutlineCorners>('rectas');
  const clearBackground = async () => {
    if (!design.basePhoto) return;
    setBusy(true);
    try {
      set({ ...design, basePhoto: await photoWithoutBackground(design.basePhoto) });
    } catch {
      onError('No pudimos quitar el fondo de esta foto.');
    } finally {
      setBusy(false);
    }
  };
  const addOutline = async () => {
    if (!design.basePhoto) return;
    setBusy(true);
    try {
      const outline = await outlineAroundPhoto(design.basePhoto, design.widthCm, outlineGap, outlineCorners);
      // Ya sale suave y con puntos parejos: otra curva encima se pasaba de largo en las esquinas (ganchitos).
      const points = outline ?? [];
      if (points.length < 2) onError('No encontramos una figura clara en la foto. Prueba primero con “Quitar fondo liso”.');
      else set({ ...design, strokes: [...design.strokes, { id: newElementId(), color: editor.color, points }] });
    } catch {
      onError('No pudimos trazar el contorno de esta foto.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Acrílico del cliente</h3>
      <p className="text-xs text-neutral-500">Sube la foto del cartel de acrílico que te llevaron y acomoda el neón flex encima. El PDF muestra cómo queda terminado.</p>
      <input ref={input} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} aria-label="Foto del acrílico" />
      {design.basePhoto ? (
        <>
          <img src={design.basePhoto} alt="Foto del acrílico del cliente" className="w-full max-h-32 object-contain rounded-lg border border-neutral-200 bg-neutral-50" />
          <label className="block text-xs text-neutral-600">
            Oscurecer la foto en el tablero
            <input
              type="range"
              min={0}
              max={0.7}
              step={0.05}
              value={editor.photoDim}
              onChange={(e) => editor.setPhotoDim(Number(e.target.value))}
              className="mt-1 w-full accent-brand-emerald"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => input.current?.click()} disabled={busy} className={`${btn} h-9 border border-neutral-300 text-neutral-800 hover:bg-neutral-100`}>
              <ImagePlus size={15} /> Cambiar
            </button>
            <button
              type="button"
              onClick={() => {
                const next = { ...design };
                delete next.basePhoto;
                set(next);
              }}
              className={`${btn} h-9 border border-neutral-300 text-neutral-800 hover:bg-neutral-100`}
            >
              <Trash2 size={15} /> Quitar foto
            </button>
          </div>
          <button type="button" onClick={clearBackground} disabled={busy} className={`${btn} w-full h-9 border border-neutral-300 text-neutral-800 hover:bg-neutral-100`}>
            <Scissors size={15} /> Quitar fondo liso (logos)
          </button>
          <div className="rounded-lg border border-neutral-200 p-2 space-y-1.5">
            <p className="text-xs font-semibold text-neutral-800">Neón alrededor del dibujo</p>
            <p className="text-[11px] text-neutral-500">Traza un tubo del color elegido que rodea la figura de la foto (por ejemplo un escudo).</p>
            <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Separación del neón">
              {OUTLINE_GAPS.map((g) => (
                <Segment key={String(g.id)} active={outlineGap === g.id} onClick={() => setOutlineGap(g.id)} label={g.hint}>
                  <span className="text-xs">{g.label}</span>
                </Segment>
              ))}
            </div>
            <p className="text-[11px] text-neutral-500">{OUTLINE_GAPS.find((g) => g.id === outlineGap)?.hint}.</p>
            <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Esquinas del neón">
              <Segment active={outlineCorners === 'rectas'} onClick={() => setOutlineCorners('rectas')} label="Entra en cada ángulo del dibujo">
                <span className="text-xs">Entra en ángulos</span>
              </Segment>
              <Segment active={outlineCorners === 'amplias'} onClick={() => setOutlineCorners('amplias')} label="Pasa por encima de los entrantes con curvas amplias">
                <span className="text-xs">Curvas amplias</span>
              </Segment>
            </div>
            <button type="button" onClick={addOutline} disabled={busy} className={`${btn} w-full h-9 bg-neutral-900 text-white hover:bg-neutral-800`}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Scan size={15} />} Poner neón alrededor
            </button>
          </div>
          <div className="rounded-lg border border-neutral-200 p-2 space-y-1.5">
            <p className="text-xs font-semibold text-neutral-800">Calcar detalles de la foto</p>
            <p className="text-[11px] text-neutral-500">Toca una zona del dibujo (un pepperoni, una letra, una hoja) y el neón sigue su borde.</p>
            {editor.tool === 'calcar' ? (
              <>
                <p className="text-[11px] text-neutral-600">Sensibilidad al color</p>
                <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Sensibilidad al color">
                  {TRACE_SENSITIVITIES.map((t) => (
                    <Segment key={t.id} active={editor.traceSensitivity === t.id} onClick={() => editor.setTraceSensitivity(t.id)} label={t.hint}>
                      <span className="text-xs">{t.label}</span>
                    </Segment>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Dónde va el tubo">
                  {TRACE_MODES.map((m) => (
                    <Segment key={m.id} active={editor.traceMode === m.id} onClick={() => editor.setTraceMode(m.id)} label={m.hint}>
                      <span className="text-xs">{m.label}</span>
                    </Segment>
                  ))}
                </div>
                <p className="text-[11px] text-neutral-500">
                  {TRACE_MODES.find((m) => m.id === editor.traceMode)?.hint}. Si la zona se junta con el fondo, usa “Justo”; si queda incompleta, “Amplio”.
                </p>
              </>
            ) : (
              <button type="button" onClick={() => editor.setTool('calcar')} className={`${btn} w-full h-9 border border-neutral-300 text-neutral-800 hover:bg-neutral-100`}>
                <ScanLine size={15} /> Calcar tocando la foto
              </button>
            )}
          </div>
          <p className="text-[11px] text-neutral-500">Pon el ancho real del acrílico en “Tamaño del cartel”: el alto sigue la proporción de la foto.</p>
        </>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className={`${btn} w-full h-10 border-2 border-dashed border-neutral-300 text-neutral-800 hover:border-brand-emerald hover:bg-emerald-50`}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />} Subir foto del acrílico
        </button>
      )}
    </section>
  );
};

const SidePanel: React.FC<{ editor: NeonEditor; onError: (msg: string) => void }> = ({ editor, onError }) => {
  const { design, set } = editor;
  const meters = metersByColor(design);
  const sheetSize = acrylicSizeLabel(design);
  return (
    <div className="space-y-5 p-4">
      <AcrylicPhotoSection editor={editor} onError={onError} />
      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">Pared</h3>
        <WallPicker
          value={design.wallId}
          onChange={(wallId) => set({ ...design, wallId })}
          customPhoto={design.wallPhoto}
          onUpload={async (file) => {
            try {
              const { dataUrl } = photoToDataUrl(await loadImageFile(file));
              set({ ...design, wallId: CUSTOM_WALL_ID, wallPhoto: dataUrl, wallPhotoWidthCm: design.wallPhotoWidthCm ?? DEFAULT_CUSTOM_WALL_CM });
            } catch {
              onError('No pudimos abrir esa foto de la pared. Prueba con JPG o PNG.');
            }
          }}
        />
        {design.wallId === CUSTOM_WALL_ID && design.wallPhoto && (
          <label className="mt-2 flex items-center justify-between gap-2 text-xs text-neutral-600">
            Ancho real que se ve en la foto (cm)
            <input
              type="number"
              min={MIN_CUSTOM_WALL_CM}
              max={MAX_CUSTOM_WALL_CM}
              defaultValue={designWall(design).widthCm}
              key={`pared-${designWall(design).widthCm}`}
              onBlur={(e) => set({ ...design, wallPhotoWidthCm: clampWallWidth(Number(e.target.value)) })}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className="w-20 rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
            />
          </label>
        )}
      </section>
      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">Color del neón</h3>
        <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Color del neón">
          {NEON_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={editor.color === c.id}
              title={c.label}
              aria-label={c.label}
              onClick={() => editor.setColor(c.id)}
              className={`h-9 rounded-lg border-2 ${editor.color === c.id ? 'border-neutral-900 ring-2 ring-brand-emerald ring-offset-1' : 'border-neutral-200'}`}
              style={{ background: c.hex, boxShadow: `0 0 10px ${c.hex}88` }}
            />
          ))}
        </div>
        <p className="mt-1.5 text-xs text-neutral-600">{colorLabel(editor.color)}</p>
      </section>
      <FrameSection editor={editor} />
      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">Íconos</h3>
        <IconPicker editor={editor} />
      </section>
      {editor.tool === 'texto' && (
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Texto</h3>
          <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Fuente">
            {TEXT_STYLES.map((st) => (
              <Segment key={st.id} active={editor.textStyle === st.id} onClick={() => editor.setTextStyle(st.id)}>
                <span className="text-xs">{st.label}</span>
              </Segment>
            ))}
          </div>
          <p className="text-[11px] text-neutral-500">Después de ponerlo, el texto queda abierto para cambiar letras, colores y fuente. Doble clic sobre un texto lo vuelve a abrir.</p>
          <label className="flex items-center justify-between gap-2 text-sm text-neutral-700">
            Alto de las letras (cm)
            <input
              type="number"
              min={2}
              max={100}
              value={editor.textSize}
              onChange={(e) => editor.setTextSize(Math.min(100, Math.max(2, Number(e.target.value) || 10)))}
              className="w-20 rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
            />
          </label>
        </section>
      )}
      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Tamaño del cartel</h3>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-neutral-600">
            Ancho (cm)
            <input
              type="number"
              min={20}
              max={300}
              defaultValue={design.widthCm}
              key={`w-${design.widthCm}`}
              onBlur={(e) => {
                const widthCm = clampWidth(Number(e.target.value));
                // Con la foto del acrílico, el alto acompaña al ancho para no deformar la foto.
                const heightCm = design.basePhoto ? clampHeight((design.heightCm * widthCm) / design.widthCm) : design.heightCm;
                set({ ...design, widthCm, heightCm });
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className="mt-1 w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
            />
          </label>
          <label className="text-xs text-neutral-600">
            Alto (cm)
            <input
              type="number"
              min={MIN_HEIGHT_CM}
              max={MAX_HEIGHT_CM}
              defaultValue={design.heightCm}
              key={`h-${design.heightCm}`}
              onBlur={(e) => {
                const heightCm = clampHeight(Number(e.target.value));
                const widthCm = design.basePhoto ? clampWidth((design.widthCm * heightCm) / design.heightCm) : design.widthCm;
                set({ ...design, widthCm, heightCm });
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className="mt-1 w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
            />
          </label>
        </div>
        {!design.basePhoto && (
        <label className="flex items-start gap-2.5 pt-1 text-sm text-neutral-800 cursor-pointer">
          <input
            type="checkbox"
            checked={hasAcrylic(design)}
            onChange={(e) => set({ ...design, acrylic: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-brand-emerald focus:ring-brand-emerald"
          />
          <span>
            Con acrílico de fondo
            <span className="block text-xs text-neutral-500">Lámina transparente donde va montado el neón. Sale igual en la vista 3D y en el PDF.</span>
          </span>
        </label>
        )}
        {hasAcrylic(design) && (
          <div className="space-y-2 pl-6">
            <p className="text-xs text-neutral-600">Forma del acrílico</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Forma del acrílico">
              {ACRYLIC_SHAPES.map((sh) => (
                <Segment key={sh.id} active={acrylicShape(design) === sh.id} onClick={() => set({ ...design, acrylicShape: sh.id })}>
                  <span className="text-xs">{sh.label}</span>
                </Segment>
              ))}
            </div>
            {acrylicShape(design) !== 'tablero' && (
              <>
                <p className="text-xs text-neutral-600">Margen alrededor del neón</p>
                <div className="grid grid-cols-4 gap-1 p-1 bg-neutral-100 rounded-lg" role="group" aria-label="Margen del acrílico">
                  {MARGINS.map((m) => (
                    <Segment key={m} active={acrylicMargin(design) === m} onClick={() => set({ ...design, acrylicMarginCm: m })} label={`Margen de ${m} cm`}>
                      <span className="text-xs">{m} cm</span>
                    </Segment>
                  ))}
                </div>
                <p className="text-xs text-neutral-500">
                  {acrylicShape(design) === 'ajustado' ? 'Rectángulo que pasa por detrás del neón.' : 'La lámina se corta siguiendo la forma del neón.'}
                  {sheetSize ? ` Medida: ${sheetSize}.` : ''}
                </p>
              </>
            )}
          </div>
        )}
        <button
          type="button"
          disabled={!designBounds(design)}
          onClick={() => set(centerDesign(design))}
          className={`${btn} w-full h-9 border border-neutral-300 text-neutral-800 hover:bg-neutral-100`}
        >
          <Crosshair size={16} /> Centrar diseño
        </button>
      </section>
      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">Metros de neón</h3>
        {meters.length === 0 ? (
          <p className="text-xs text-neutral-500">Aún no hay neón dibujado.</p>
        ) : (
          <ul className="space-y-1">
            {meters.map((m) => (
              <li key={m.color} className="flex items-center gap-2 text-sm">
                <span className="w-3 h-3 rounded-full border border-neutral-300" style={{ background: colorHex(m.color) }} />
                <span className="flex-1 text-neutral-700">{colorLabel(m.color)}</span>
                <span className="font-semibold tabular-nums">{m.meters.toFixed(2).replace('.', ',')} m</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export const NeonFlexTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const editor = useNeonEditor();
  const { design } = editor;
  const [tab, setTab] = useState<'tablero' | '3d'>('tablero');
  const [mobilePanel, setMobilePanel] = useState<'pared' | 'ia' | null>(null);
  // En pantallas grandes el chat se puede ocultar para dar más espacio al cartel; se recuerda la elección.
  const [chatOpen, setChatOpen] = useState(() => {
    try {
      return window.localStorage.getItem(CHAT_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const toggleChat = () => {
    const next = !chatOpen;
    setChatOpen(next);
    try {
      window.localStorage.setItem(CHAT_KEY, next ? '1' : '0');
    } catch {
      // Sin almacenamiento: la elección solo dura esta visita.
    }
  };
  const [mode, setMode] = useState<NeonMode>('noche');
  const [quality, setQuality] = useState<NeonQuality>('ligera');
  const [notice, setNotice] = useState<string | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  /** Diseño que muestra la vista 3D solo mientras se captura el PDF (la versión con acrílico a la medida). */
  const [captureDesign, setCaptureDesign] = useState<NeonDesign | null>(null);
  const [negocio, setNegocio] = useState('');
  const [cliente, setCliente] = useState('');
  const captureRef = useRef<NeonCapture | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const isEmpty = isDesignEmpty(design);

  const [restoreOpen, setRestoreOpen] = useState(false);
  const restore = () => setRestoreOpen(true);
  /** Restaurar: vuelve al tablero limpio (sin trazos, fotos ni pared propia). Se puede deshacer. */
  const doRestore = () => {
    setRestoreOpen(false);
    editor.set(emptyDesign());
    editor.select(null);
    editor.setTool('lapiz');
    setTab('tablero');
    setCaptureDesign(null);
    flash('Tablero limpio: empieza tu diseño.');
  };

  const flash = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice((n) => (n === text ? null : n)), 4500);
  };

  const downloadPdf = async () => {
    if (isEmpty) return flash('Dibuja algo antes de descargar el PDF.');
    setPdfBusy(true);
    const previous = { tab, mode };
    try {
      const logo = preloadRequestPdfLogo();
      setTab('3d');
      // Espera a que la vista 3D esté montada y tenga su función de captura.
      for (let i = 0; i < 100 && !captureRef.current; i++) await wait(100);
      if (!captureRef.current) throw new Error('sin vista 3D');
      setMode('dia');
      await wait(450);
      const dia = await captureRef.current!('frente');
      setMode('noche');
      await wait(450);
      const noche = await captureRef.current!('frente');
      const angulo = await captureRef.current!('angulo');
      // Además, cómo queda con la lámina cortada a la medida del neón (si el cartel no la lleva ya).
      let medida: NeonPdfShots['medida'];
      if (acrylicShape(design) !== 'silueta' && designPaths(design).length) {
        const fitted: NeonDesign = { ...design, acrylic: true, acrylicShape: 'silueta' };
        setCaptureDesign(fitted);
        await wait(700);
        const medidaNoche = await captureRef.current!('frente');
        setMode('dia');
        await wait(450);
        const medidaDia = await captureRef.current!('frente');
        medida = { noche: medidaNoche, dia: medidaDia, design: fitted };
      }
      const pdf = buildNeonPdf({ design, wallLabel: designWall(design).label, negocio, cliente }, { dia, noche, angulo, medida }, await logo);
      downloadPdfBlob(pdf, `cartel-neon-${new Date().toISOString().slice(0, 10)}.pdf`);
      setPdfOpen(false);
    } catch {
      flash('No pudimos generar el PDF. Intenta de nuevo.');
    } finally {
      setCaptureDesign(null);
      setMode(previous.mode);
      setTab(previous.tab);
      setPdfBusy(false);
    }
  };

  const toolbar = (
    <div className="flex flex-nowrap items-center gap-1.5 w-max">
      {tab === 'tablero' ? (
        <>
          <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl">
            {TOOLS.filter((t) => t.id !== 'calcar' || design.basePhoto).map(({ id, label, icon: Icon }) => (
              <Segment key={id} active={editor.tool === id} onClick={() => editor.setTool(id)} label={label}>
                <Icon size={16} />
                <span className="hidden xl:inline">{label}</span>
              </Segment>
            ))}
          </div>
          {(editor.tool === 'lapiz' || editor.tool === 'linea') && (
            <button
              type="button"
              onClick={() => editor.setAssist(!editor.assist)}
              aria-pressed={editor.assist}
              title="Asistente de trazo: endereza rectas, hace círculos perfectos y une las líneas con esquinas suaves"
              className={`${btn} h-9 px-2.5 border ${editor.assist ? 'border-brand-emerald bg-emerald-50 text-neutral-900' : 'border-neutral-300 text-neutral-600 hover:bg-neutral-100'}`}
            >
              <Sparkles size={15} className={editor.assist ? 'text-brand-emerald' : ''} />
              <span className="hidden lg:inline">Asistente</span>
            </button>
          )}
          <button type="button" onClick={editor.undo} disabled={!editor.canUndo} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Deshacer" title="Deshacer (Ctrl+Z)">
            <Undo2 size={17} />
          </button>
          <button type="button" onClick={editor.redo} disabled={!editor.canRedo} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Rehacer" title="Rehacer (Ctrl+Y)">
            <Redo2 size={17} />
          </button>
        </>
      ) : (
        <>
          <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl">
            <Segment active={mode === 'dia'} onClick={() => setMode('dia')}>
              <Sun size={16} /> Día
            </Segment>
            <Segment active={mode === 'noche'} onClick={() => setMode('noche')}>
              <Moon size={16} /> Noche
            </Segment>
          </div>
          <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl" aria-label="Calidad">
            <Segment active={quality === 'ligera'} onClick={() => setQuality('ligera')}>
              Ligera
            </Segment>
            <Segment active={quality === 'alta'} onClick={() => setQuality('alta')}>
              Alta
            </Segment>
          </div>
          <button type="button" onClick={() => resetRef.current?.()} className={`${btn} h-9 px-3 text-neutral-700 hover:bg-neutral-100`}>
            <RotateCcw size={16} /> Vista de frente
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-neutral-900/60">
      <div className="flex flex-col w-full h-full bg-white">
        {/* Barra superior */}
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-3 sm:px-4 py-2 border-b border-neutral-200">
          <span className="hidden sm:flex w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-brand-emerald items-center justify-center">
            <Lightbulb size={17} />
          </span>
          <div className="flex gap-1 p-1 bg-neutral-100 rounded-xl">
            <Segment active={tab === 'tablero'} onClick={() => setTab('tablero')}>
              <PenLine size={16} /> Tablero
            </Segment>
            <Segment active={tab === '3d'} onClick={() => setTab('3d')}>
              <Box size={16} /> Vista 3D
            </Segment>
          </div>
          <div className="flex-1" />
          <button
            type="button"
            onClick={toggleChat}
            aria-expanded={chatOpen}
            aria-controls="neon-chat-panel"
            className={`${btn} hidden lg:inline-flex h-9 px-3 border border-neutral-200 text-neutral-700 hover:bg-neutral-100`}
          >
            {chatOpen ? <PanelRightClose size={16} /> : <MessageSquare size={16} />}
            {chatOpen ? 'Ocultar IA' : 'Mostrar IA'}
          </button>
          <button type="button" onClick={() => setTemplatesOpen(true)} aria-label="Plantillas de cartel profesional" title="Plantillas de cartel profesional" className={`${btn} h-9 px-3 border border-neutral-900 text-neutral-900 hover:bg-neutral-100`}>
            <LayoutTemplate size={16} /> <span className="hidden sm:inline">Plantillas</span>
          </button>
          <button type="button" onClick={() => setAssistantOpen(true)} aria-label="Armar cartel con fotos y texto" title="Armar cartel con fotos y texto" className={`${btn} h-9 px-3 border border-neutral-900 text-neutral-900 hover:bg-neutral-100`}>
            <Wand2 size={16} /> <span className="hidden sm:inline">Armar cartel</span>
          </button>
          <button
            type="button"
            onClick={restore}
            aria-label="Restaurar: empezar un diseño nuevo desde cero"
            title="Restaurar: borra el diseño guardado y empieza uno nuevo desde cero"
            className={`${btn} h-9 px-3 border border-neutral-300 text-neutral-700 hover:bg-neutral-100`}
          >
            <RotateCcw size={16} /> <span className="hidden sm:inline">Restaurar</span>
          </button>
          <button type="button" onClick={() => setPdfOpen(true)} className={`${btn} h-9 px-3 bg-brand-emerald text-white hover:brightness-95`}>
            <Download size={16} /> <span>PDF</span>
          </button>
          <button type="button" data-tool-close onClick={onClose} className={`${btn} w-9 h-9 text-neutral-700 hover:bg-neutral-100`} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex">
          <aside className="hidden lg:block w-72 shrink-0 border-r border-neutral-200 overflow-y-auto">
            <SidePanel editor={editor} onError={flash} />
          </aside>

          <main className="flex-1 min-w-0 flex flex-col">
            <div className="shrink-0 px-3 py-2 border-b border-neutral-200 overflow-x-auto">{toolbar}</div>
            {/* En pantallas pequeñas, el panel abierto (pared o IA) ocupa el lugar del tablero. */}
            {mobilePanel && (
              <div className="lg:hidden flex-1 min-h-0 overflow-y-auto flex flex-col">
                {mobilePanel === 'pared' ? <SidePanel editor={editor} onError={flash} /> : <NeonChat editor={editor} />}
              </div>
            )}
            <div className={`relative flex-1 min-h-0 ${mobilePanel ? 'hidden lg:block' : ''}`}>
              {tab === 'tablero' ? (
                <NeonBoard editor={editor} />
              ) : (
                <div className="absolute inset-0 bg-neutral-950">
                  <Suspense
                    fallback={
                      <div className="absolute inset-0 flex items-center justify-center text-neutral-300 text-sm gap-2">
                        <Loader2 size={18} className="animate-spin text-brand-emerald" /> Preparando la vista 3D…
                      </div>
                    }
                  >
                    <NeonScene3D
                      design={captureDesign ?? design}
                      mode={mode}
                      quality={quality}
                      acrylic={hasAcrylic(captureDesign ?? design)}
                      captureRef={captureRef}
                      resetRef={resetRef}
                      onQualityDrop={() => {
                        setQuality('ligera');
                        flash('Bajamos la calidad a Ligera para que la vista vaya fluida en este equipo.');
                      }}
                    />
                  </Suspense>
                  {isEmpty && (
                    <p className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-white/90 text-xs text-neutral-700">
                      Dibuja el cartel en el Tablero o pídeselo a Esmeralda.
                    </p>
                  )}
                  <p className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-black/60 text-[11px] text-neutral-200 pointer-events-none">
                    Arrastra para girar · Rueda o pellizco para acercar
                  </p>
                </div>
              )}
              {notice && (
                <p role="status" className="absolute top-3 right-3 max-w-xs px-3 py-2 rounded-lg bg-neutral-900 text-white text-xs shadow-lg">
                  {notice}
                </p>
              )}
            </div>
            {/* Paneles en pantallas pequeñas */}
            <div className="lg:hidden shrink-0 border-t border-neutral-200">
              <div className="flex">
                {(['pared', 'ia'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setMobilePanel(mobilePanel === p ? null : p)}
                    aria-expanded={mobilePanel === p}
                    className={`flex-1 h-10 text-sm font-semibold ${mobilePanel === p ? 'text-neutral-900 border-t-2 border-brand-emerald' : 'text-neutral-500'}`}
                  >
                    {mobilePanel === p ? 'Volver al cartel' : p === 'pared' ? 'Acrílico, pared y colores' : 'Esmeralda (IA)'}
                  </button>
                ))}
              </div>
            </div>
          </main>

          {/* Oculto con CSS (no se desmonta) para no perder la conversación ni una respuesta en curso. */}
          <aside
            id="neon-chat-panel"
            className={`hidden ${chatOpen ? 'lg:flex' : ''} w-80 shrink-0 border-l border-neutral-200 flex-col min-h-0`}
          >
            <NeonChat editor={editor} />
          </aside>
        </div>
      </div>

      {templatesOpen && (
        <TemplatePicker
          editor={editor}
          onClose={() => setTemplatesOpen(false)}
          onDone={(msg) => {
            setTemplatesOpen(false);
            setTab('tablero');
            editor.setTool('seleccionar');
            flash(msg);
          }}
        />
      )}

      {assistantOpen && (
        <SignAssistant
          editor={editor}
          onClose={() => setAssistantOpen(false)}
          onDone={(msg) => {
            setAssistantOpen(false);
            setTab('tablero');
            flash(msg);
          }}
        />
      )}

      {restoreOpen && (
        <ConfirmDialog
          title="¿Restaurar Neón Studio 3D?"
          message={
            <>
              Se borra el diseño guardado (trazos, textos, íconos y fotos) y el tablero queda limpio para empezar uno nuevo.
              <span className="block mt-1.5 text-xs text-neutral-500">Si te arrepientes, puedes deshacer con Ctrl+Z.</span>
            </>
          }
          confirmLabel="Restaurar"
          onConfirm={doRestore}
          onCancel={() => setRestoreOpen(false)}
        />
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
            <p className="text-xs text-neutral-500">Incluye las vistas de día, de noche y en ángulo, la pared, el tamaño y los metros de neón. Los dos campos son opcionales.</p>
            <label className="block text-sm text-neutral-700">
              Nombre del negocio
              <input value={negocio} maxLength={60} onChange={(e) => setNegocio(e.target.value)} className="mt-1 w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald" />
            </label>
            <label className="block text-sm text-neutral-700">
              Nombre del cliente
              <input value={cliente} maxLength={60} onChange={(e) => setCliente(e.target.value)} className="mt-1 w-full rounded-lg border-neutral-300 text-sm focus:border-brand-emerald focus:ring-brand-emerald" />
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

export default NeonFlexTool;
