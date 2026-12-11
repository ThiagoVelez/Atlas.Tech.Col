/**
 * Tablero 2D de Neón Studio 3D: se dibuja en centímetros sobre la foto de la pared.
 * Lápiz (con suavizado), línea, texto de un trazo, seleccionar/mover/escalar, pintar por letra o
 * por parte, y borrar. Con la foto del acrílico del cliente, se dibuja encima de la foto.
 * Funciona con mouse y con el dedo (Pointer Events).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Sparkles, X } from 'lucide-react';
import { colorHex } from '../../../utils/neon/colors';
import { elementBounds, elementParts, fitTextToBoard, hitPart, hitTest, paintElement, paintPart, pickElement, removeElement, scaleElement, translateElement, type PartHit } from '../../../utils/neon/edit';
import { textToColoredPaths } from '../../../utils/neon/font';
import { iconColoredPaths } from '../../../utils/neon/icons';
import { designPaths, smoothPath } from '../../../utils/neon/geometry';
import { acrylicRect, acrylicShape, silhouetteWidthCm } from '../../../utils/neon/acrylic';
import { hasAcrylic } from '../../../utils/neon/colors';
import type { Point } from '../../../utils/neon/types';
import { designWall } from '../../../utils/neon/walls';
import { assistStroke } from '../../../utils/neon/shapeAssist';
import { traceRegionAt } from '../../../utils/neon/image';
import { newElementId, type NeonEditor } from './useNeonEditor';
import { IconPartsEditor, TextEditor } from './ElementEditor';

const TUBE_CM = 1;

type Drag =
  | { kind: 'draw'; points: Point[] }
  | { kind: 'line'; from: Point; to: Point }
  | { kind: 'move'; id: string; from: Point; to: Point }
  | { kind: 'scale'; id: string; origin: Point; startDist: number; factor: number };

const toPoints = (pts: Point[]) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

export const NeonBoard: React.FC<{ editor: NeonEditor }> = ({ editor }) => {
  const { design, set, tool, color, selectedId, select, parts, assist } = editor;
  // Lo que corrigió el asistente con el último trazo (se muestra un momento).
  const [assistNote, setAssistNote] = useState<string | null>(null);
  useEffect(() => {
    if (!assistNote) return;
    const t = window.setTimeout(() => setAssistNote(null), 2200);
    return () => window.clearTimeout(t);
  }, [assistNote]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDragState] = useState<Drag | null>(null);
  // El arrastre también vive en una ref: al soltar el mouse se usa la última posición aunque React
  // todavía no haya pintado los últimos movimientos (si no, un arrastre rápido se quedaba corto).
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [hoverPart, setHoverPart] = useState<PartHit | null>(null);
  const [overHandle, setOverHandle] = useState(false);
  const [textAt, setTextAt] = useState<Point | null>(null);
  const [textValue, setTextValue] = useState('');
  const [wallAspect, setWallAspect] = useState(2 / 3);
  const wall = designWall(design);

  // Proporción real de la foto de la pared, para que el patrón no la deforme.
  useEffect(() => {
    const img = new Image();
    img.onload = () => img.naturalWidth && setWallAspect(img.naturalHeight / img.naturalWidth);
    img.src = wall.src;
  }, [wall.src]);

  const margin = Math.max(design.widthCm, design.heightCm) * 0.12;
  const view = { x: -margin, y: -margin, w: design.widthCm + margin * 2, h: design.heightCm + margin * 2 };
  const handle = Math.max(view.w, view.h) * 0.022;

  const toCm = (e: React.PointerEvent | PointerEvent): Point => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return [0, 0];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return [p.x, p.y];
  };

  // Atajos: deshacer, rehacer y borrar el elemento seleccionado.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        editor.undo();
      } else if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) {
        e.preventDefault();
        editor.redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        set(removeElement(design, selectedId));
        select(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor, design, selectedId, set, select]);

  // Calcar: se toca una zona de la foto del acrílico y el neón sigue su borde.
  const [tracing, setTracing] = useState(false);
  const calcar = async (p: Point) => {
    if (tracing) return;
    if (!design.basePhoto) return setAssistNote('Sube primero la foto del acrílico para calcar sobre ella');
    if (p[0] < 0 || p[1] < 0 || p[0] > design.widthCm || p[1] > design.heightCm) return;
    setTracing(true);
    try {
      const r = await traceRegionAt(design.basePhoto, design.widthCm, design.heightCm, p, editor.traceSensitivity, editor.traceMode);
      if ('paths' in r) {
        set({ ...design, strokes: [...design.strokes, ...r.paths.map((points) => ({ id: newElementId(), color, points }))] });
        setAssistNote(r.centro ? 'Parte delgada: el neón va por el centro' : 'Zona calcada con neón por el borde');
      } else {
        setAssistNote(
          r.error === 'muy-grande'
            ? 'Esa zona se junta con el fondo: baja la sensibilidad a “Justo”'
            : r.error === 'transparente'
              ? 'Ahí no hay dibujo: toca sobre una parte de la foto'
              : 'Zona muy pequeña: sube la sensibilidad o toca más al centro',
        );
      }
    } catch {
      setAssistNote('No pudimos calcar esa zona');
    } finally {
      setTracing(false);
    }
  };

  const selectedBounds = selectedId ? elementBounds(design, selectedId) : null;

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const p = toCm(e);
    const tolerance = Math.max(2, view.w * 0.015);
    if (tool === 'texto') {
      setTextAt(p);
      setTextValue('');
      return;
    }
    if (tool === 'borrar') {
      const id = hitTest(design, p, tolerance);
      if (id) set(removeElement(design, id));
      return;
    }
    if (tool === 'calcar') {
      calcar(p);
      return;
    }
    if (tool === 'pintar') {
      // Pinta la letra o la parte tocada; con Mayús, el elemento entero.
      const hit = hitPart(design, p, tolerance);
      if (hit) set(e.shiftKey ? paintElement(design, hit.id, color) : paintPart(design, hit, color));
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'lapiz') setDrag({ kind: 'draw', points: [p] });
    else if (tool === 'linea') setDrag({ kind: 'line', from: p, to: p });
    else if (tool === 'seleccionar') {
      // La esquina inferior derecha del elemento seleccionado lo escala desde su esquina superior izquierda.
      if (selectedBounds && Math.hypot(p[0] - selectedBounds.maxX, p[1] - selectedBounds.maxY) <= handle * 1.5) {
        const origin: Point = [selectedBounds.minX, selectedBounds.minY];
        setDrag({ kind: 'scale', id: selectedId!, origin, startDist: Math.max(0.5, Math.hypot(p[0] - origin[0], p[1] - origin[1])), factor: 1 });
        return;
      }
      // Se agarra por cualquier parte del recuadro del elemento, no solo por el tubo.
      const id = pickElement(design, p, tolerance);
      select(id);
      if (id) setDrag({ kind: 'move', id, from: p, to: p });
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) {
      if (e.pointerType === 'touch') return;
      // Con Pintar se resalta la letra o la parte que se pintaría.
      if (tool === 'pintar') {
        const hit = hitPart(design, toCm(e), Math.max(2, view.w * 0.015));
        if (hit?.id !== hoverPart?.id || hit?.part !== hoverPart?.part) setHoverPart(hit);
        return;
      }
      // Al pasar el mouse con la herramienta Mover: cursor de mover y recuadro del elemento que se agarraría.
      if (tool !== 'seleccionar') return;
      const p = toCm(e);
      const onHandle = !!selectedBounds && Math.hypot(p[0] - selectedBounds.maxX, p[1] - selectedBounds.maxY) <= handle * 1.5;
      setOverHandle(onHandle);
      const id = onHandle ? null : pickElement(design, p, Math.max(2, view.w * 0.015));
      if (id !== hoverId) setHoverId(id);
      return;
    }
    const p = toCm(e);
    const current = dragRef.current;
    if (!current) return;
    if (current.kind === 'draw') setDrag({ ...current, points: [...current.points, p] });
    else if (current.kind === 'line') setDrag({ ...current, to: p });
    else if (current.kind === 'move') setDrag({ ...current, to: p });
    else setDrag({ ...current, factor: Math.hypot(p[0] - current.origin[0], p[1] - current.origin[1]) / current.startDist });
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const assisted = (raw: Point[]) => {
      // Se pega a los extremos que estén a menos de ~2 cm (más en carteles grandes).
      const snap = Math.max(1.5, Math.max(design.widthCm, design.heightCm) * 0.025);
      const r = assistStroke(raw, design.strokes, color, newElementId(), snap);
      if (!r) return false;
      set({ ...design, strokes: r.strokes });
      setAssistNote(r.label);
      return true;
    };
    if (drag.kind === 'draw') {
      if (!(assist && assisted(drag.points))) {
        const points = smoothPath(drag.points);
        if (points.length >= 2) set({ ...design, strokes: [...design.strokes, { id: newElementId(), color, points }] });
      }
    } else if (drag.kind === 'line') {
      if (Math.hypot(drag.to[0] - drag.from[0], drag.to[1] - drag.from[1]) > 0.5 && !(assist && assisted([drag.from, drag.to]))) {
        set({ ...design, strokes: [...design.strokes, { id: newElementId(), color, points: [drag.from, drag.to] }] });
      }
    } else if (drag.kind === 'move') {
      const [dx, dy] = [drag.to[0] - drag.from[0], drag.to[1] - drag.from[1]];
      if (Math.hypot(dx, dy) > 0.05) set(translateElement(design, drag.id, dx, dy));
    } else if (Math.abs(drag.factor - 1) > 0.01) {
      set(scaleElement(design, drag.id, drag.factor, drag.origin));
    }
    setDrag(null);
  };

  // Lo que se ve mientras se arrastra: el diseño con el movimiento o la escala aplicados.
  const shown = useMemo(() => {
    if (drag?.kind === 'move') return translateElement(design, drag.id, drag.to[0] - drag.from[0], drag.to[1] - drag.from[1]);
    if (drag?.kind === 'scale') return scaleElement(design, drag.id, drag.factor, drag.origin);
    return design;
  }, [design, drag]);
  const shownBounds = selectedId ? elementBounds(shown, selectedId) : null;
  const hoverBounds = tool === 'seleccionar' && !drag && hoverId && hoverId !== selectedId ? elementBounds(design, hoverId) : null;
  const acrylicOverlay = useMemo(() => {
    if (!hasAcrylic(shown)) return null;
    const kind = acrylicShape(shown);
    const paths = designPaths(shown).map((p) => p.points);
    if (kind === 'tablero' || !paths.length) return null;
    return { kind, rect: acrylicRect(shown), paths, width: silhouetteWidthCm(shown) };
  }, [shown]);

  const addText = () => {
    const content = textValue.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (content && textAt) {
      const id = newElementId();
      set({
        ...design,
        texts: [
          ...design.texts,
          fitTextToBoard({ id, content, x: textAt[0], y: textAt[1], sizeCm: editor.textSize, color, style: editor.textStyle }, design.widthCm, design.heightCm),
        ],
      });
      // El texto recién puesto queda elegido, con su edición abierta (letras, colores y fuente).
      editor.setTool('seleccionar');
      select(id);
    }
    setTextAt(null);
  };

  const cursor =
    tool === 'seleccionar'
      ? drag?.kind === 'move'
        ? 'grabbing'
        : overHandle || drag?.kind === 'scale'
          ? 'nwse-resize'
          : hoverId
            ? 'grab'
            : 'default'
      : tool === 'borrar' ? 'not-allowed' : tool === 'texto' ? 'text' : tool === 'pintar' ? (hoverPart ? 'pointer' : 'default') : tool === 'calcar' ? (tracing ? 'progress' : 'cell') : 'crosshair';

  // Partes que se resaltan: la que se pintaría con Pintar y las letras o partes elegidas en el editor.
  const highlighted = useMemo(() => {
    const out: Point[][] = [];
    if (tool === 'pintar' && hoverPart) out.push(...elementParts(design, hoverPart.id).filter((q) => q.part === hoverPart.part).map((q) => q.points));
    if (tool === 'seleccionar' && selectedId && parts.length) {
      out.push(...elementParts(shown, selectedId).filter((q) => parts.includes(q.part)).map((q) => q.points));
    }
    return out;
  }, [tool, hoverPart, design, shown, selectedId, parts]);

  const selectedText = tool === 'seleccionar' && selectedId && !drag ? design.texts.find((t) => t.id === selectedId) : undefined;
  const selectedIcon = tool === 'seleccionar' && selectedId && !drag ? design.icons?.find((i) => i.id === selectedId) : undefined;

  return (
    <div className="relative w-full h-full min-h-[260px] bg-neutral-900">
      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 w-full h-full select-none"
        style={{ touchAction: 'none', cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          if (!drag) setHoverId(null);
          setHoverPart(null);
        }}
        onDoubleClick={(e) => {
          // Doble clic sobre un texto o un ícono: se abre su edición (colores por letra o por parte).
          const id = pickElement(design, toCm(e as unknown as React.PointerEvent), Math.max(2, view.w * 0.015));
          if (id && (design.texts.some((t) => t.id === id) || design.icons?.some((i) => i.id === id))) {
            editor.setTool('seleccionar');
            select(id);
          }
        }}
        onPointerCancel={() => setDrag(null)}
        role="img"
        aria-label="Tablero de dibujo del cartel de neón"
      >
        <defs>
          <pattern id="neon-wall" patternUnits="userSpaceOnUse" x={view.x} y={view.y} width={wall.widthCm} height={wall.widthCm * wallAspect}>
            <image href={wall.src} width={wall.widthCm} height={wall.widthCm * wallAspect} preserveAspectRatio="xMidYMid slice" />
          </pattern>
          <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={TUBE_CM * 0.9} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="url(#neon-wall)" />
        {/* Velo oscuro para que se distingan todos los colores mientras se dibuja. */}
        <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="#000" opacity={0.45} />
        {/* Foto del cartel de acrílico del cliente: ocupa todo el tablero y el neón se acomoda encima. */}
        {design.basePhoto && (
          <>
            {/* Se oscurece la foto misma (no un rectángulo encima) para que un logo sin fondo no tape la pared. */}
            <image
              href={design.basePhoto}
              x={0}
              y={0}
              width={design.widthCm}
              height={design.heightCm}
              preserveAspectRatio="none"
              style={{ filter: `brightness(${1 - editor.photoDim})` }}
            />
          </>
        )}
        <rect x={0} y={0} width={design.widthCm} height={design.heightCm} fill="#ffffff" fillOpacity={0.05} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={view.w * 0.002} strokeDasharray={`${view.w * 0.01} ${view.w * 0.008}`} />

        {/* Acrílico ajustado o con silueta: así se ve dónde va la lámina mientras se dibuja. */}
        {acrylicOverlay?.kind === 'ajustado' && (
          <rect x={acrylicOverlay.rect.x} y={acrylicOverlay.rect.y} width={acrylicOverlay.rect.w} height={acrylicOverlay.rect.h} rx={0.5} fill="#ffffff" fillOpacity={0.1} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={view.w * 0.002} pointerEvents="none" />
        )}
        {acrylicOverlay?.kind === 'silueta' && (
          <g opacity={0.14} stroke="#ffffff" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={acrylicOverlay.width} pointerEvents="none">
            {acrylicOverlay.paths.map((p, i) => (
              <polyline key={i} points={toPoints(p)} />
            ))}
          </g>
        )}

        <g filter="url(#neon-glow)" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth={TUBE_CM}>
          {shown.strokes.map((s) => (
            <polyline key={s.id} points={toPoints(s.points)} stroke={colorHex(s.color)} />
          ))}
          {shown.texts.map((t) =>
            textToColoredPaths(t).map((path, i) => <polyline key={`${t.id}-${i}`} points={toPoints(path.points)} stroke={colorHex(path.color)} />),
          )}
          {(shown.icons ?? []).map((ic) =>
            iconColoredPaths(ic).map((path, i) => <polyline key={`${ic.id}-${i}`} points={toPoints(path.points)} stroke={colorHex(path.color)} />),
          )}
          {drag?.kind === 'draw' && drag.points.length > 1 && <polyline points={toPoints(drag.points)} stroke={colorHex(color)} opacity={0.8} />}
          {drag?.kind === 'line' && <polyline points={toPoints([drag.from, drag.to])} stroke={colorHex(color)} opacity={0.8} />}
        </g>

        {highlighted.length > 0 && (
          <g fill="none" stroke="#ffffff" strokeWidth={TUBE_CM * 0.3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${TUBE_CM} ${TUBE_CM * 0.8}`} pointerEvents="none">
            {highlighted.map((p, i) => (
              <polyline key={i} points={toPoints(p)} />
            ))}
          </g>
        )}
        {hoverBounds && (
          <rect
            x={hoverBounds.minX - 1}
            y={hoverBounds.minY - 1}
            width={hoverBounds.maxX - hoverBounds.minX + 2}
            height={hoverBounds.maxY - hoverBounds.minY + 2}
            fill="#ffffff"
            fillOpacity={0.06}
            stroke="#ffffff"
            strokeOpacity={0.7}
            strokeWidth={view.w * 0.0018}
            strokeDasharray={`${view.w * 0.006} ${view.w * 0.006}`}
            pointerEvents="none"
          />
        )}
        {shownBounds && tool === 'seleccionar' && (
          <g pointerEvents="none">
            <rect
              x={shownBounds.minX - 1}
              y={shownBounds.minY - 1}
              width={shownBounds.maxX - shownBounds.minX + 2}
              height={shownBounds.maxY - shownBounds.minY + 2}
              fill="none"
              stroke="#00d26a"
              strokeWidth={view.w * 0.0025}
              strokeDasharray={`${view.w * 0.008} ${view.w * 0.006}`}
            />
            <rect x={shownBounds.maxX - handle / 2} y={shownBounds.maxY - handle / 2} width={handle} height={handle} fill="#00d26a" stroke="#fff" strokeWidth={view.w * 0.002} />
          </g>
        )}
      </svg>

      {tracing && (
        <p role="status" className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-neutral-800 shadow">
          <Loader2 size={13} className="animate-spin text-brand-emerald" aria-hidden /> Calcando la zona…
        </p>
      )}
      {assistNote && !tracing && (
        <p role="status" className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-neutral-800 shadow">
          <Sparkles size={13} className="text-brand-emerald" aria-hidden /> {assistNote}
        </p>
      )}
      {selectedText && !textAt && <TextEditor editor={editor} text={selectedText} />}
      {selectedIcon && !textAt && <IconPartsEditor editor={editor} icon={selectedIcon} />}
      {textAt && (
        <form
          className="absolute left-1/2 top-3 -translate-x-1/2 w-[min(92%,26rem)] flex items-center gap-2 p-2 rounded-xl bg-white shadow-lg border border-neutral-200"
          onSubmit={(e) => {
            e.preventDefault();
            addText();
          }}
        >
          <input
            autoFocus
            value={textValue}
            maxLength={60}
            onChange={(e) => setTextValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setTextAt(null)}
            placeholder="Escribe el texto del cartel"
            aria-label="Texto del cartel"
            className="flex-1 min-w-0 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
          />
          <button type="submit" className="w-9 h-9 rounded-lg bg-brand-emerald text-white flex items-center justify-center" aria-label="Agregar texto">
            <Check size={18} />
          </button>
          <button type="button" onClick={() => setTextAt(null)} className="w-9 h-9 rounded-lg bg-neutral-100 text-neutral-700 flex items-center justify-center" aria-label="Cancelar">
            <X size={18} />
          </button>
        </form>
      )}
    </div>
  );
};

export default NeonBoard;
