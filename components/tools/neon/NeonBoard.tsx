/**
 * Tablero 2D de Neón Studio 3D: se dibuja en centímetros sobre la foto de la pared.
 * Lápiz (con suavizado), línea, texto de un trazo, seleccionar/mover/escalar, pintar por letra o
 * por parte, y borrar. Con la foto del acrílico del cliente, se dibuja encima de la foto.
 * Funciona con mouse y con el dedo (Pointer Events).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Sparkles, X } from 'lucide-react';
import { colorHex } from '../../../utils/neon/colors';
import {
  elementBounds,
  elementParts,
  elementPivot,
  elementRotation,
  fitTextToBoard,
  hitPart,
  hitTest,
  paintElement,
  paintPart,
  pickElement,
  removeElement,
  rotateElement,
  scaleElement,
  translateElement,
  type PartHit,
} from '../../../utils/neon/edit';
import { angleFrom, normalizeDeg, rotatePoint, snapAngle } from '../../../utils/neon/rotate';
import { layoutHandles, nearestHandle } from '../../../utils/neon/handles';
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
import { CurveEditor } from './CurveEditor';
import {
  bendSegment,
  deleteNode,
  fitVPath,
  moveHandle,
  moveNode,
  nearestOnPath,
  sampleVPath,
  setNodeCorner,
  simplifyVPath,
  splitSegment,
  strokeFromVPath,
  strokeVPath,
  type VPath,
} from '../../../utils/neon/vector';

const TUBE_CM = 1;

type Drag =
  | { kind: 'draw'; points: Point[] }
  // Curvas (vector): mover un nodo, una manija, o arrastrar la línea para curvarla (o tocarla para agregar un nodo).
  | { kind: 'node'; id: string; index: number; from: Point; to: Point }
  | { kind: 'handle'; id: string; index: number; which: 'i' | 'o'; from: Point; to: Point }
  | { kind: 'bend'; id: string; seg: number; t: number; from: Point; to: Point }
  | { kind: 'line'; from: Point; to: Point }
  | { kind: 'move'; id: string; from: Point; to: Point }
  | { kind: 'scale'; id: string; origin: Point; startDist: number; factor: number }
  // Manija de giro: `delta` grados alrededor de `pivot` (ya imantado); `at` es donde estaba la manija al empezar.
  | { kind: 'rotate'; id: string; pivot: Point; at: Point; startAngle: number; base: number; delta: number };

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
  // Curvas: el nodo elegido y el tramo que se acaba de curvar (se muestran sus manijas).
  const [activeNode, setActiveNode] = useState<number | null>(null);
  const [activeSeg, setActiveSeg] = useState<number | null>(null);
  useEffect(() => {
    setActiveNode(null);
    setActiveSeg(null);
  }, [selectedId, tool]);
  const [hoverPart, setHoverPart] = useState<PartHit | null>(null);
  const [overHandle, setOverHandle] = useState(false);
  const [overRotate, setOverRotate] = useState(false);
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
  // En pantallas táctiles los nodos y las manijas de Curvas se dibujan más grandes (se tocan con el dedo).
  const touchScreen = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches, []);
  const nodeSize = handle * (touchScreen ? 0.95 : 0.62);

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
        if (tool === 'curvas' && activeNode !== null) {
          deleteActiveNode();
          return;
        }
        set(removeElement(design, selectedId));
        select(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor, design, selectedId, set, select, tool, activeNode]); // eslint-disable-line react-hooks/exhaustive-deps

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
        // Cada tubo calcado llega como vector (curvas con pocos nodos, sin perder el detalle): sale liso y se retoca con Curvas.
        const strokes = r.paths.map((points) => {
          const stroke = strokeFromVPath({ id: newElementId(), color, points: [] }, fitVPath(points, r.detailCm));
          return stroke.points.length >= 2 ? stroke : { id: stroke.id, color, points };
        });
        set({ ...design, strokes: [...design.strokes, ...strokes] });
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
  // Manija de giro: arriba al centro del recuadro del elemento elegido.
  const rotateAt = (b: { minX: number; minY: number; maxX: number } | null): Point | null => (b ? [(b.minX + b.maxX) / 2, b.minY - 1 - handle * 2.4] : null);
  const selectedRotateAt = rotateAt(selectedBounds);
  const nearRotate = (p: Point, grow = 1) => !!selectedRotateAt && Math.hypot(p[0] - selectedRotateAt[0], p[1] - selectedRotateAt[1]) <= handle * 1.1 * grow;

  // ── Curvas: el trazo elegido como vector ──
  const curveStroke = tool === 'curvas' && selectedId ? design.strokes.find((st) => st.id === selectedId) ?? null : null;
  const curvePath = useMemo(() => (curveStroke ? strokeVPath(curveStroke) : null), [curveStroke]);
  /** Último toque sobre la línea con Curvas: dos toques seguidos en el mismo lugar agregan un nodo. */
  const lastLineTap = useRef<{ time: number; at: Point } | null>(null);
  const commitPath = (path: VPath) => {
    if (!curveStroke) return;
    set({ ...design, strokes: design.strokes.map((st) => (st.id === curveStroke.id ? strokeFromVPath(st, path) : st)) });
  };
  const deleteActiveNode = () => {
    if (!curvePath || activeNode === null) return;
    const next = deleteNode(curvePath, activeNode);
    if (next !== curvePath) {
      commitPath(next);
      setActiveNode(null);
    }
  };
  /** Las manijas que se ven (y se pueden agarrar): las del nodo elegido y las del tramo recién curvado. */
  const visibleHandles = (path: VPath): { index: number; which: 'i' | 'o' }[] => {
    const out: { index: number; which: 'i' | 'o' }[] = [];
    const n = path.nodes.length;
    const pushIf = (index: number, which: 'i' | 'o') => {
      const node = path.nodes[index];
      if (!node) return;
      const h = node[which];
      if (Math.hypot(h[0] - node.p[0], h[1] - node.p[1]) > 1e-3 && !out.some((o) => o.index === index && o.which === which)) out.push({ index, which });
    };
    if (activeNode !== null) {
      pushIf(activeNode, 'i');
      pushIf(activeNode, 'o');
      if (activeNode > 0 || path.closed) pushIf((activeNode - 1 + n) % n, 'o');
      if (activeNode < n - 1 || path.closed) pushIf((activeNode + 1) % n, 'i');
    }
    if (activeSeg !== null && activeSeg < (path.closed ? n : n - 1)) {
      pushIf(activeSeg, 'o');
      pushIf((activeSeg + 1) % n, 'i');
    }
    return out;
  };
  /** Las manijas como se ven: con largo mínimo, sin encimarse con las del nodo elegido. */
  const shownHandles = (path: VPath) => layoutHandles(path, visibleHandles(path), activeNode, nodeSize * 2.2, nodeSize * 1.4);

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
    if (tool === 'curvas') {
      // Con el dedo hace falta un blanco más grande que con el mouse.
      const grab = handle * (e.pointerType === 'touch' ? 1.6 : 1.1);
      const near = (q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= grab;
      if (curveStroke && curvePath) {
        // Se agarra lo más cercano al toque (manija o nodo), no lo primero de la lista: con manijas y
        // nodos juntos se tomaba el equivocado.
        const h = nearestHandle(shownHandles(curvePath), p, grab);
        let nodeIndex = -1;
        let nodeDist = Infinity;
        curvePath.nodes.forEach((nd, i) => {
          const d = Math.hypot(p[0] - nd.p[0], p[1] - nd.p[1]);
          if (near(nd.p) && d < nodeDist) {
            nodeIndex = i;
            nodeDist = d;
          }
        });
        if (h && Math.hypot(p[0] - h.at[0], p[1] - h.at[1]) <= nodeDist) {
          setDrag({ kind: 'handle', id: curveStroke.id, index: h.index, which: h.which, from: p, to: p });
          return;
        }
        if (nodeIndex >= 0) {
          setActiveNode(nodeIndex);
          setActiveSeg(null);
          setDrag({ kind: 'node', id: curveStroke.id, index: nodeIndex, from: p, to: p });
          return;
        }
        const q = nearestOnPath(curvePath, p);
        if (q && q.dist <= Math.max(tolerance, grab)) {
          setDrag({ kind: 'bend', id: curveStroke.id, seg: q.seg, t: q.t, from: p, to: p });
          return;
        }
      }
      // Se elige otra línea. Los textos y los íconos tienen su propia edición.
      const id = hitTest(design, p, tolerance);
      if (id && design.strokes.some((st) => st.id === id)) select(id);
      else if (id) setAssistNote('Los textos y los íconos se editan con Mover y editar (el texto se curva con Arco)');
      else select(null);
      return;
    }
    if (tool === 'lapiz') setDrag({ kind: 'draw', points: [p] });
    else if (tool === 'linea') setDrag({ kind: 'line', from: p, to: p });
    else if (tool === 'seleccionar') {
      // La manija de arriba gira el elemento alrededor de su centro.
      const pivot = selectedId ? elementPivot(design, selectedId) : null;
      if (selectedId && pivot && selectedRotateAt && nearRotate(p, e.pointerType === 'touch' ? 1.6 : 1)) {
        setDrag({ kind: 'rotate', id: selectedId, pivot, at: selectedRotateAt, startAngle: angleFrom(pivot, p), base: elementRotation(design, selectedId), delta: 0 });
        return;
      }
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
      const onRotate = nearRotate(p);
      setOverHandle(onHandle);
      setOverRotate(onRotate);
      const id = onHandle || onRotate ? null : pickElement(design, p, Math.max(2, view.w * 0.015));
      if (id !== hoverId) setHoverId(id);
      return;
    }
    const p = toCm(e);
    const current = dragRef.current;
    if (!current) return;
    if (current.kind === 'draw') setDrag({ ...current, points: [...current.points, p] });
    else if (current.kind === 'line') setDrag({ ...current, to: p });
    else if (current.kind === 'move' || current.kind === 'node' || current.kind === 'handle' || current.kind === 'bend') setDrag({ ...current, to: p });
    else if (current.kind === 'rotate') {
      // Se imanta el giro final (el guardado más lo arrastrado), no solo lo arrastrado.
      const final = snapAngle(current.base + angleFrom(current.pivot, p) - current.startAngle, e.shiftKey);
      const delta = normalizeDeg(final - current.base);
      if (delta !== current.delta) setDrag({ ...current, delta });
    } else setDrag({ ...current, factor: Math.hypot(p[0] - current.origin[0], p[1] - current.origin[1]) / current.startDist });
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
    } else if (drag.kind === 'node' || drag.kind === 'handle' || drag.kind === 'bend') {
      const moved = Math.hypot(drag.to[0] - drag.from[0], drag.to[1] - drag.from[1]) > handle * 0.25;
      if (drag.kind === 'bend' && !moved && curvePath) {
        // Un toque sobre la línea solo elige ese tramo (muestra sus manijas). Para agregar un nodo hay que
        // tocar dos veces en el mismo lugar: antes cada clic ponía un nodo nuevo y llenaba la línea de puntos.
        const now = Date.now();
        const last = lastLineTap.current;
        const again = !!last && now - last.time < 450 && Math.hypot(drag.from[0] - last.at[0], drag.from[1] - last.at[1]) <= handle * 1.5;
        if (again) {
          const { path, index } = splitSegment(curvePath, drag.seg, drag.t);
          commitPath(path);
          setActiveNode(index);
          setActiveSeg(null);
          setAssistNote('Nodo agregado');
          lastLineTap.current = null;
        } else {
          setActiveSeg(drag.seg);
          setActiveNode(null);
          lastLineTap.current = { time: now, at: drag.from };
        }
      } else if (moved) {
        const next = draggedPath(drag);
        if (next) commitPath(next);
        if (drag.kind === 'bend') {
          setActiveSeg(drag.seg);
          setActiveNode(null);
        }
      }
    } else if (drag.kind === 'scale' && Math.abs(drag.factor - 1) > 0.01) {
      set(scaleElement(design, drag.id, drag.factor, drag.origin));
    } else if (drag.kind === 'rotate' && drag.delta) {
      set(rotateElement(design, drag.id, drag.delta, drag.pivot));
    }
    setDrag(null);
  };

  // Curvas: el camino con el arrastre en curso aplicado.
  function draggedPath(d: Drag | null): VPath | null {
    if (!d || !curvePath) return null;
    if (d.kind === 'node') return moveNode(curvePath, d.index, [curvePath.nodes[d.index].p[0] + d.to[0] - d.from[0], curvePath.nodes[d.index].p[1] + d.to[1] - d.from[1]]);
    // La manija va al dedo solo cuando de verdad se arrastra: un toque no la cambia (puede verse más larga de lo que es).
    if (d.kind === 'handle') return Math.hypot(d.to[0] - d.from[0], d.to[1] - d.from[1]) > handle * 0.25 ? moveHandle(curvePath, d.index, d.which, d.to) : null;
    if (d.kind === 'bend') return bendSegment(curvePath, d.seg, d.t, [d.to[0] - d.from[0], d.to[1] - d.from[1]]);
    return null;
  }
  const livePath = (drag && (drag.kind === 'node' || drag.kind === 'handle' || drag.kind === 'bend') ? draggedPath(drag) : null) ?? curvePath;

  // Lo que se ve mientras se arrastra: el diseño con el movimiento, la escala o la curva aplicados.
  const shown = useMemo(() => {
    if (drag?.kind === 'move') return translateElement(design, drag.id, drag.to[0] - drag.from[0], drag.to[1] - drag.from[1]);
    if (drag?.kind === 'scale') return scaleElement(design, drag.id, drag.factor, drag.origin);
    if (drag?.kind === 'rotate') return rotateElement(design, drag.id, drag.delta, drag.pivot);
    if (livePath && curveStroke && livePath !== curvePath) {
      return { ...design, strokes: design.strokes.map((st) => (st.id === curveStroke.id ? strokeFromVPath(st, livePath) : st)) };
    }
    return design;
  }, [design, drag, livePath, curvePath, curveStroke]);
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
          : drag?.kind === 'rotate'
            ? 'grabbing'
            : overRotate
              ? 'grab'
          : hoverId
            ? 'grab'
            : 'default'
      : tool === 'curvas' ? (drag ? 'grabbing' : 'pointer') : tool === 'borrar' ? 'not-allowed' : tool === 'texto' ? 'text' : tool === 'pintar' ? (hoverPart ? 'pointer' : 'default') : tool === 'calcar' ? (tracing ? 'progress' : 'cell') : 'crosshair';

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
            {(() => {
              // Manija de giro: mientras se gira, sigue al elemento alrededor de su centro.
              const at = drag?.kind === 'rotate' ? rotatePoint(drag.at, drag.pivot, drag.delta) : rotateAt(shownBounds);
              if (!at) return null;
              const from: Point = drag?.kind === 'rotate' ? drag.pivot : [at[0], shownBounds.minY - 1];
              const r = handle * 0.62;
              const a = handle * 0.36;
              return (
                <g>
                  <line x1={from[0]} y1={from[1]} x2={at[0]} y2={at[1]} stroke="#00d26a" strokeWidth={view.w * 0.002} strokeDasharray={`${view.w * 0.006} ${view.w * 0.004}`} />
                  <circle cx={at[0]} cy={at[1]} r={handle * 0.9} fill="#ffffff" stroke="#00d26a" strokeWidth={view.w * 0.0028} />
                  <path d={`M${at[0] - r} ${at[1]}A${r} ${r} 0 1 1 ${at[0]} ${at[1] + r}`} fill="none" stroke="#059669" strokeWidth={view.w * 0.0024} strokeLinecap="round" />
                  <path
                    d={`M${at[0] - r - a} ${at[1] - a * 0.8}L${at[0] - r} ${at[1] + a * 0.3}L${at[0] - r + a} ${at[1] - a * 0.7}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={view.w * 0.0024}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {drag?.kind === 'rotate' && (
                    <text x={at[0]} y={at[1] - handle * 1.4} textAnchor="middle" fontSize={handle * 1.1} fontWeight={700} fill="#ffffff" stroke="#0a0a0a" strokeWidth={handle * 0.18} paintOrder="stroke">
                      {`${normalizeDeg(drag.base + drag.delta)}°`}
                    </text>
                  )}
                </g>
              );
            })()}
          </g>
        )}
        {tool === 'curvas' && livePath && (
          <g pointerEvents="none">
            <polyline points={toPoints(sampleVPath(livePath))} fill="none" stroke="#00d26a" strokeWidth={view.w * 0.0022} />
            {shownHandles(livePath).map(({ index, which, at: h }) => {
              const nd = livePath.nodes[index];
              return (
                <g key={`${index}${which}`}>
                  <line x1={nd.p[0]} y1={nd.p[1]} x2={h[0]} y2={h[1]} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={view.w * 0.0018} />
                  <circle cx={h[0]} cy={h[1]} r={nodeSize * 0.52} fill="#ffffff" stroke="#00d26a" strokeWidth={view.w * 0.002} />
                </g>
              );
            })}
            {livePath.nodes.map((nd, i) => {
              const size = nodeSize;
              const active = i === activeNode;
              return (
                <rect
                  key={i}
                  x={nd.p[0] - size / 2}
                  y={nd.p[1] - size / 2}
                  width={size}
                  height={size}
                  // Las esquinas se ven como rombos; los nodos suaves, como cuadros.
                  transform={nd.corner ? `rotate(45 ${nd.p[0]} ${nd.p[1]})` : undefined}
                  fill={active ? '#00d26a' : '#ffffff'}
                  stroke={active ? '#ffffff' : '#00d26a'}
                  strokeWidth={view.w * 0.002}
                />
              );
            })}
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
      {tool === 'curvas' && curvePath && !drag && (
        <CurveEditor
          path={curvePath}
          activeNode={activeNode}
          showHint={activeNode === null && activeSeg === null}
          onCorner={(corner) => activeNode !== null && commitPath(setNodeCorner(curvePath, activeNode, corner))}
          onDeleteNode={deleteActiveNode}
          onSimplify={() => {
            const next = simplifyVPath(curvePath);
            if (next === curvePath) setAssistNote('Ya tiene los nodos justos');
            else {
              commitPath(next);
              setActiveNode(null);
              setActiveSeg(null);
            }
          }}
          onDone={() => select(null)}
        />
      )}
      {tool === 'curvas' && !curveStroke && !assistNote && (
        <p role="status" className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 w-max max-w-[92%] inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-neutral-800 shadow">
          <Sparkles size={13} className="shrink-0 text-brand-emerald" aria-hidden /> Toca una línea de neón para editarla como curva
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
