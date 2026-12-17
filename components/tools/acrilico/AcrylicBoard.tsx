/**
 * Tablero de Acrílico Studio 3D: el cartel de frente y a escala, con la placa, las letras con su
 * acabado y las medidas. Las letras y el logo se arrastran para acomodarlos; con la manija de la
 * esquina del elemento elegido se agrandan o encogen y con la de arriba se giran.
 */
import React, { useMemo, useRef, useState, useDeferredValue } from 'react';
import { materialHex, materialInfo } from '../../../utils/acrilico/catalog';
import { boxSize, logoMode, logoOutline, logoShape, normalizeRotation, placedText, placer, plateOutlines, signBox, type Fonts } from '../../../utils/acrilico/plate';
import type { AcrylicSign, MaterialId, Point } from '../../../utils/acrilico/types';

/** Manija redonda de la esquina para agrandar o encoger (arrastrándola). */
const ResizeHandle: React.FC<{ x: number; y: number; unit: number; label: string; onPointerDown: (e: React.PointerEvent) => void }> = ({ x, y, unit, label, onPointerDown }) => (
  <g className="cursor-nwse-resize" onPointerDown={onPointerDown} role="button" aria-label={label}>
    <title>{label}</title>
    {/* Zona de toque más grande que el punto visible (dedos en el celular). */}
    <circle cx={x} cy={y} r={unit * 3.2} fill="transparent" />
    <circle cx={x} cy={y} r={unit * 1.5} fill="#ffffff" stroke="#00d26a" strokeWidth={unit * 0.45} />
    <path d={`M${x - unit * 0.6} ${y + unit * 0.6}L${x + unit * 0.6} ${y - unit * 0.6}`} stroke="#059669" strokeWidth={unit * 0.3} strokeLinecap="round" />
  </g>
);

/**
 * Manija de giro: un punto con flechas curvas sobre el elemento, unido a él por una línea. Se arrastra
 * alrededor del centro; cerca de los múltiplos de 15° se imanta, y con Shift gira de 15 en 15.
 */
const RotateHandle: React.FC<{ x: number; y: number; fromX: number; fromY: number; unit: number; label: string; onPointerDown: (e: React.PointerEvent) => void }> = ({
  x,
  y,
  fromX,
  fromY,
  unit,
  label,
  onPointerDown,
}) => {
  const r = unit * 0.8;
  return (
    <g>
      <line x1={fromX} y1={fromY} x2={x} y2={y} stroke="#00d26a" strokeWidth={unit * 0.25} strokeDasharray={`${unit * 0.6} ${unit * 0.4}`} pointerEvents="none" />
      <g className="cursor-grab active:cursor-grabbing" onPointerDown={onPointerDown} role="button" aria-label={label}>
        <title>{label}</title>
        <circle cx={x} cy={y} r={unit * 3.2} fill="transparent" />
        <circle cx={x} cy={y} r={unit * 1.6} fill="#ffffff" stroke="#00d26a" strokeWidth={unit * 0.45} />
        <path
          d={`M${x - r} ${y}A${r} ${r} 0 1 1 ${x} ${y + r}`}
          fill="none"
          stroke="#059669"
          strokeWidth={unit * 0.28}
          strokeLinecap="round"
        />
        <path d={`M${x - r - unit * 0.4} ${y - unit * 0.35}L${x - r} ${y + unit * 0.15}L${x - r + unit * 0.45} ${y - unit * 0.3}`} fill="none" stroke="#059669" strokeWidth={unit * 0.28} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
};

/** Ángulo (grados, horario con y hacia abajo) del punto visto desde el centro. */
const angleFrom = (cx: number, cy: number, x: number, y: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;

/** Giro final: imantado a los múltiplos de 15° si está a menos de 4°, o de 15 en 15 con Shift. */
const snapAngle = (deg: number, shift: boolean) => {
  const near = Math.round(deg / 15) * 15;
  return normalizeRotation(shift || Math.abs(deg - near) < 4 ? near : deg);
};

const pathData = (polys: readonly Point[][]) =>
  polys.map((p) => `M${p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`).join('');

/** Relleno de un acabado: degradado para el espejo, color plano para lo demás. */
const fillFor = (id: MaterialId, color?: string) => (materialInfo(id).metal ? `url(#acr-${id})` : materialHex(id, color));

const METAL_STOPS: Record<string, [string, string, string]> = {
  'espejo-dorado': ['#f6e3a1', '#c99a3a', '#fff2c4'],
  'espejo-plata': ['#ffffff', '#a9aeb3', '#eef0f2'],
  'oro-rosa': ['#f7d2c4', '#c3826d', '#fde3da'],
};

/** La imagen según su modo: impresa (tal cual), impresa y cortada (recortada a su silueta) o en acrílico. */
const LogoArt: React.FC<{ sign: AcrylicSign; unit: number; onPointerDown: (e: React.PointerEvent) => void }> = ({ sign, unit, onPointerDown }) => {
  const l = sign.logo;
  const mode = logoMode(sign);
  if (!l || !mode) return null;
  const h = l.widthCm * l.aspect;
  const x = l.x - l.widthCm / 2;
  const y = l.y - h / 2;
  // El rectángulo de la imagen gira alrededor de su centro (las formas ya vienen giradas).
  const turn = normalizeRotation(l.rotation) ? `rotate(${normalizeRotation(l.rotation)} ${l.x} ${l.y})` : undefined;
  if (mode === 'relieve') {
    const d = pathData(logoShape(sign));
    return (
      <g className="cursor-move" onPointerDown={onPointerDown}>
        <rect x={x} y={y} width={l.widthCm} height={h} fill="transparent" transform={turn} />
        {sign.lighting === 'halo' && <path d={d} fill="none" stroke={sign.ledColor} strokeOpacity={0.55} strokeWidth={unit * 0.9} strokeLinejoin="round" />}
        <path
          d={d}
          fill={l.material === 'transparente' ? 'rgba(255,255,255,0.55)' : fillFor(l.material, l.color)}
          fillRule="evenodd"
          stroke={l.material === 'transparente' || l.material === 'blanco' ? '#a3a3a3' : 'none'}
          strokeWidth={unit * 0.12}
        />
      </g>
    );
  }
  const cut = mode === 'cortado' ? pathData(logoOutline(sign)) : null;
  return (
    <g className="cursor-move" onPointerDown={onPointerDown}>
      {cut && (
        <>
          <clipPath id="acr-logo-cut">
            <path d={cut} />
          </clipPath>
          <path d={cut} fill="#ffffff" stroke="rgba(0,0,0,0.25)" strokeWidth={unit * 0.25} />
        </>
      )}
      {(l.tint || l.grayscale) && (
        <filter id="acr-logo-tone" colorInterpolationFilters="sRGB">
          {l.tint ? (
            <>
              <feFlood floodColor={l.tint} />
              <feComposite in2="SourceAlpha" operator="in" />
            </>
          ) : (
            <feColorMatrix type="saturate" values="0" />
          )}
        </filter>
      )}
      <g clipPath={cut ? 'url(#acr-logo-cut)' : undefined}>
        <image
          transform={turn}
          href={l.src}
          x={x}
          y={y}
          width={l.widthCm}
          height={h}
          preserveAspectRatio="none"
          filter={l.tint || l.grayscale ? 'url(#acr-logo-tone)' : undefined}
        />
      </g>
    </g>
  );
};

type Drag =
  | { kind: 'text' | 'logo'; id: string; startX: number; startY: number; dx: number; dy: number }
  /** Manija de la esquina: escala el elemento según cuánto se aleja el puntero de su centro. */
  | { kind: 'resize'; id: string; cx: number; cy: number; startDist: number; scale: number }
  /** Manija de giro: el giro sigue al puntero alrededor del centro del elemento. */
  | { kind: 'rotate'; id: string; cx: number; cy: number; startAngle: number; base: number; deg: number };

const MIN_SCALE = 0.05;
const MAX_SCALE = 20;

type Props = {
  sign: AcrylicSign;
  fonts: Fonts;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  onMoveLogo: (x: number, y: number) => void;
  /** Nuevo alto de la palabra (cm). */
  onResizeText: (id: string, heightCm: number) => void;
  /** Nuevo ancho de la imagen (cm). */
  onResizeLogo: (widthCm: number) => void;
  /** Nuevo giro (grados) del texto o de la imagen. */
  onRotateText: (id: string, deg: number) => void;
  onRotateLogo: (deg: number) => void;
};

export const AcrylicBoard: React.FC<Props> = ({ sign, fonts, selectedId, onSelect, onMoveText, onMoveLogo, onResizeText, onResizeLogo, onRotateText, onRotateLogo }) => {
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  // Mientras se arrastra, el cartel se dibuja con el elemento corrido (la placa a la medida lo sigue).
  const shown = useMemo<AcrylicSign>(() => {
    if (!drag) return sign;
    if (drag.kind === 'rotate') {
      if (drag.id === 'logo' && sign.logo) return { ...sign, logo: { ...sign.logo, rotation: drag.deg } };
      return { ...sign, texts: sign.texts.map((t) => (t.id === drag.id ? { ...t, rotation: drag.deg } : t)) };
    }
    if (drag.kind === 'resize') {
      if (drag.id === 'logo' && sign.logo) return { ...sign, logo: { ...sign.logo, widthCm: sign.logo.widthCm * drag.scale } };
      return { ...sign, texts: sign.texts.map((t) => (t.id === drag.id ? { ...t, heightCm: t.heightCm * drag.scale } : t)) };
    }
    if (drag.kind === 'logo' && sign.logo) return { ...sign, logo: { ...sign.logo, x: sign.logo.x + drag.dx, y: sign.logo.y + drag.dy } };
    return { ...sign, texts: sign.texts.map((t) => (t.id === drag.id ? { ...t, x: t.x + drag.dx, y: t.y + drag.dy } : t)) };
  }, [sign, drag]);

  // La placa a la medida es lo más pesado: al arrastrar sigue al elemento sin frenar el puntero.
  const deferredShown = useDeferredValue(shown);
  const plate = useMemo(() => plateOutlines(deferredShown, fonts), [deferredShown, fonts]);
  // El encuadre no se mueve durante el arrastre (sale del cartel sin arrastrar).
  const frameBox = useMemo(() => signBox(sign, fonts), [sign, fonts]);
  const box = useMemo(() => signBox(deferredShown, fonts, plate), [deferredShown, fonts, plate]);
  const { w, h } = boxSize(box);
  const pad = Math.max(w, h) * 0.16 + 6;
  const view = {
    x: Math.min(frameBox.minX, box.minX) - pad,
    y: Math.min(frameBox.minY, box.minY) - pad,
    // Más aire a la derecha para la medida del alto.
    w: Math.max(frameBox.maxX, box.maxX) - Math.min(frameBox.minX, box.minX) + pad * 2 + Math.max(w, h) * 0.1,
    h: Math.max(frameBox.maxY, box.maxY) - Math.min(frameBox.minY, box.minY) + pad * 2,
  };
  const unit = Math.max(view.w, view.h) / 100;

  const toCm = (e: React.PointerEvent) => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const start = (kind: 'text' | 'logo', id: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const p = toCm(e);
    onSelect(id);
    setDrag({ kind, id, startX: p.x, startY: p.y, dx: 0, dy: 0 });
  };
  const startResize = (id: string, cx: number, cy: number) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const p = toCm(e);
    setDrag({ kind: 'resize', id, cx, cy, startDist: Math.max(0.5, Math.hypot(p.x - cx, p.y - cy)), scale: 1 });
  };
  const startRotate = (id: string, cx: number, cy: number, base: number | undefined) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const p = toCm(e);
    const b = normalizeRotation(base);
    setDrag({ kind: 'rotate', id, cx, cy, startAngle: angleFrom(cx, cy, p.x, p.y), base: b, deg: b });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = toCm(e);
    if (drag.kind === 'rotate') {
      const deg = snapAngle(drag.base + angleFrom(drag.cx, drag.cy, p.x, p.y) - drag.startAngle, e.shiftKey);
      if (deg !== drag.deg) setDrag({ ...drag, deg });
      return;
    }
    if (drag.kind === 'resize') {
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.hypot(p.x - drag.cx, p.y - drag.cy) / drag.startDist));
      setDrag({ ...drag, scale });
      return;
    }
    setDrag({ ...drag, dx: Math.round((p.x - drag.startX) * 2) / 2, dy: Math.round((p.y - drag.startY) * 2) / 2 });
  };
  const end = () => {
    if (!drag) return;
    if (drag.kind === 'rotate') {
      if (drag.deg !== drag.base) {
        if (drag.id === 'logo') onRotateLogo(drag.deg);
        else onRotateText(drag.id, drag.deg);
      }
      setDrag(null);
      return;
    }
    if (drag.kind === 'resize') {
      if (drag.scale !== 1) {
        if (drag.id === 'logo' && sign.logo) onResizeLogo(sign.logo.widthCm * drag.scale);
        const t = sign.texts.find((x) => x.id === drag.id);
        if (t) onResizeText(t.id, t.heightCm * drag.scale);
      }
      setDrag(null);
      return;
    }
    if (drag.dx || drag.dy) {
      if (drag.kind === 'logo' && sign.logo) onMoveLogo(sign.logo.x + drag.dx, sign.logo.y + drag.dy);
      const t = sign.texts.find((x) => x.id === drag.id);
      if (drag.kind === 'text' && t) onMoveText(t.id, t.x + drag.dx, t.y + drag.dy);
    }
    setDrag(null);
  };

  const p = shown.plate;
  const plateFill = p.material === 'transparente' ? 'rgba(220,240,236,0.45)' : fillFor(p.material, p.color);
  const rimColor = p.rim === 'dorado' ? '#c99a3a' : p.rim === 'negro' ? '#1a1a1a' : p.rim === 'plata' ? '#a9aeb3' : null;

  return (
    <div className="absolute inset-0 bg-neutral-100">
      <svg
        ref={svg}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerDown={() => onSelect(null)}
        role="img"
        aria-label="Tablero del cartel"
      >
        <defs>
          {Object.entries(METAL_STOPS).map(([id, [a, b, c]]) => (
            <linearGradient key={id} id={`acr-${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={a} />
              <stop offset="0.55" stopColor={b} />
              <stop offset="1" stopColor={c} />
            </linearGradient>
          ))}
          <pattern id="acr-grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0H0V10" fill="none" stroke="#e5e5e5" strokeWidth={unit * 0.15} />
          </pattern>
        </defs>
        <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="url(#acr-grid)" />

        {plate.length > 0 && (
          <path
            d={pathData(plate)}
            fill={plateFill}
            fillRule="nonzero"
            stroke={rimColor ?? (p.material === 'transparente' ? '#9fb8b2' : 'rgba(0,0,0,0.25)')}
            strokeWidth={rimColor ? Math.max(0.8, unit * 0.9) : unit * 0.25}
          />
        )}

        {shown.logo && <LogoArt sign={shown} unit={unit} onPointerDown={start('logo', 'logo')} />}
        {shown.logo && selectedId === 'logo' && (
          <rect
            x={shown.logo.x - shown.logo.widthCm / 2 - unit}
            y={shown.logo.y - (shown.logo.widthCm * shown.logo.aspect) / 2 - unit}
            width={shown.logo.widthCm + unit * 2}
            height={shown.logo.widthCm * shown.logo.aspect + unit * 2}
            transform={normalizeRotation(shown.logo.rotation) ? `rotate(${normalizeRotation(shown.logo.rotation)} ${shown.logo.x} ${shown.logo.y})` : undefined}
            fill="none"
            stroke="#00d26a"
            strokeDasharray={`${unit} ${unit * 0.6}`}
            strokeWidth={unit * 0.3}
            pointerEvents="none"
          />
        )}
        {shown.logo && selectedId === 'logo' && (() => {
          // Manija en la esquina de abajo a la derecha, girada con la imagen.
          const l = shown.logo;
          const [hx, hy] = placer(l.x, l.y, l.rotation)([l.widthCm / 2 + unit, (l.widthCm * l.aspect) / 2 + unit]);
          // Manija de giro arriba al centro, girada con la imagen.
          const put = placer(l.x, l.y, l.rotation);
          const top = -(l.widthCm * l.aspect) / 2 - unit;
          const [sx, sy] = put([0, top]);
          const [rx, ry] = put([0, top - unit * 6]);
          return (
            <>
              <ResizeHandle x={hx} y={hy} unit={unit} label="Arrastra para agrandar o encoger la imagen" onPointerDown={startResize('logo', l.x, l.y)} />
              <RotateHandle x={rx} y={ry} fromX={sx} fromY={sy} unit={unit} label="Arrastra para girar la imagen" onPointerDown={startRotate('logo', l.x, l.y, sign.logo?.rotation)} />
            </>
          );
        })()}

        {shown.texts.map((t) => {
          const polys = placedText(t, fonts);
          if (!polys.length) return null;
          const selected = t.id === selectedId;
          const b = polys.flat().reduce((a, [x, y]) => ({ x0: Math.min(a.x0, x), y0: Math.min(a.y0, y), x1: Math.max(a.x1, x), y1: Math.max(a.y1, y) }), {
            x0: Infinity,
            y0: Infinity,
            x1: -Infinity,
            y1: -Infinity,
          });
          return (
            <g key={t.id} className="cursor-move" onPointerDown={start('text', t.id)}>
              {/* Zona para tomar la palabra aunque se toque entre letras. */}
              <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill="transparent" />
              {sign.lighting === 'halo' && (
                <path d={pathData(polys)} fill="none" stroke={sign.ledColor} strokeOpacity={0.55} strokeWidth={unit * 0.9} strokeLinejoin="round" />
              )}
              <path
                d={pathData(polys)}
                fill={t.material === 'transparente' ? 'rgba(255,255,255,0.55)' : fillFor(t.material, t.color)}
                fillRule="evenodd"
                stroke={t.material === 'transparente' || t.material === 'blanco' ? '#a3a3a3' : 'none'}
                strokeWidth={unit * 0.12}
              />
              {selected && (
                <rect
                  x={b.x0 - unit}
                  y={b.y0 - unit}
                  width={b.x1 - b.x0 + unit * 2}
                  height={b.y1 - b.y0 + unit * 2}
                  fill="none"
                  stroke="#00d26a"
                  strokeDasharray={`${unit} ${unit * 0.6}`}
                  strokeWidth={unit * 0.3}
                  pointerEvents="none"
                />
              )}
              {selected && (
                <ResizeHandle x={b.x1 + unit} y={b.y1 + unit} unit={unit} label="Arrastra para agrandar o encoger el texto" onPointerDown={startResize(t.id, t.x, t.y)} />
              )}
              {selected && (
                <RotateHandle
                  x={(b.x0 + b.x1) / 2}
                  y={b.y0 - unit * 7}
                  fromX={(b.x0 + b.x1) / 2}
                  fromY={b.y0 - unit}
                  unit={unit}
                  label="Arrastra para girar el texto"
                  onPointerDown={startRotate(t.id, t.x, t.y, sign.texts.find((x) => x.id === t.id)?.rotation)}
                />
              )}
            </g>
          );
        })}

        {/* Medidas totales (no en el tablero limpio: no hay nada que medir) */}
        {(plate.length > 0 || shown.logo || shown.texts.some((t) => t.text.trim())) && (
        <g pointerEvents="none" fill="#525252" fontSize={unit * 2.6} fontFamily="Plus Jakarta Sans, sans-serif">
          <line x1={box.minX} x2={box.maxX} y1={box.maxY + pad * 0.45} y2={box.maxY + pad * 0.45} stroke="#737373" strokeWidth={unit * 0.2} />
          <text x={(box.minX + box.maxX) / 2} y={box.maxY + pad * 0.45 + unit * 3.4} textAnchor="middle">
            {Math.round(w)} cm
          </text>
          <line x1={box.maxX + pad * 0.45} x2={box.maxX + pad * 0.45} y1={box.minY} y2={box.maxY} stroke="#737373" strokeWidth={unit * 0.2} />
          <text x={box.maxX + pad * 0.45 + unit * 1.2} y={(box.minY + box.maxY) / 2} dominantBaseline="middle">
            {Math.round(h)} cm
          </text>
        </g>
        )}
      </svg>
    </div>
  );
};

export default AcrylicBoard;
