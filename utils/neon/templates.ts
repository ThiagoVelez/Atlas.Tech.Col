/**
 * Plantillas de cartel profesional: aros, texto en arco, ícono y nombre ya acomodados con los
 * espacios y proporciones de un cartel de local. El cliente solo cambia textos, ícono y colores.
 * Todo en centímetros (ver types.ts).
 */
import { textToPaths } from './font';
import { fitTextToRing, type Ring } from './frames';
import { iconStartColors } from './icons';
import type { NeonColorId, NeonDesign, NeonIcon, NeonStroke, NeonText, Point, TextStyle } from './types';

export type TemplateId = 'sello' | 'aro' | 'doble' | 'marco' | 'firma';

export type TemplateInput = {
  /** Nombre del negocio (la línea principal). */
  name: string;
  /** Frase o detalle (por ejemplo "DESDE 2010" o "Pizza artesanal"); puede ir vacía. */
  slogan: string;
  /** Ícono del catálogo; null = sin ícono. */
  icon: string | null;
};

export const TEMPLATES: readonly { id: TemplateId; label: string; hint: string; round: boolean }[] = [
  { id: 'sello', label: 'Sello con texto en arco', hint: 'Aro, el nombre curvo arriba, la frase curva abajo y el ícono al centro.', round: true },
  { id: 'aro', label: 'Aro con nombre', hint: 'Aro con el ícono arriba, el nombre en manuscrita y la frase debajo.', round: true },
  { id: 'doble', label: 'Doble aro', hint: 'Dos aros, el nombre al centro y la frase curva abajo.', round: true },
  { id: 'marco', label: 'Marco rectangular', hint: 'Rectángulo de esquinas suaves con el ícono a la izquierda y el nombre al lado.', round: false },
  { id: 'firma', label: 'Nombre con subrayado', hint: 'Nombre grande en manuscrita, ícono arriba y una línea curva debajo.', round: false },
];

/** Colores de cada plantilla: marco, nombre, frase e ícono (como los carteles de referencia). */
const PALETTE: Record<TemplateId, { frame: NeonColorId; name: NeonColorId; slogan: NeonColorId; icon: NeonColorId }> = {
  sello: { frame: 'rojo', name: 'naranja', slogan: 'amarillo', icon: 'amarillo' },
  aro: { frame: 'blanco-frio', name: 'blanco-frio', slogan: 'azul-hielo', icon: 'azul-hielo' },
  doble: { frame: 'verde', name: 'blanco-calido', slogan: 'verde', icon: 'rojo' },
  marco: { frame: 'morado', name: 'rosado', slogan: 'blanco-frio', icon: 'azul-hielo' },
  firma: { frame: 'rosado', name: 'rosado', slogan: 'azul', icon: 'amarillo' },
};

const circle = (cx: number, cy: number, r: number): Point[] => {
  const n = Math.max(96, Math.round((2 * Math.PI * r) / 0.8));
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const t = Math.PI / 2 + ((i % n) / n) * 2 * Math.PI;
    pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return pts;
};

const roundedRect = (x: number, y: number, w: number, h: number, r: number): Point[] => {
  const pts: Point[] = [[x + w / 2, y + h]];
  const arc = (cx: number, cy: number, a0: number) => {
    for (let k = 0; k <= 12; k++) pts.push([cx + r * Math.cos(a0 + (k / 12) * (Math.PI / 2)), cy + r * Math.sin(a0 + (k / 12) * (Math.PI / 2))]);
  };
  arc(x + r, y + h - r, Math.PI / 2);
  arc(x + r, y + r, Math.PI);
  arc(x + w - r, y + r, (3 * Math.PI) / 2);
  arc(x + w - r, y + h - r, 0);
  pts.push([x + w / 2, y + h]);
  return pts;
};

const box = (paths: Point[][]) => {
  const pts = paths.flat();
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};

/**
 * Un renglón centrado en cx con su parte de arriba en `top`, del alto `size` o menos si no cabe en
 * `maxWidth` (y nunca más alto que `maxHeight` contando las letras que bajan).
 */
const centeredLine = (id: string, content: string, style: TextStyle, color: NeonColorId, size: number, cx: number, top: number, maxWidth: number): NeonText | null => {
  const clean = content.replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!clean) return null;
  let t: NeonText = { id, content: clean, x: 0, y: 0, sizeCm: size, color, style };
  let b = box(textToPaths(t));
  if (!b) return null;
  if (b.maxX - b.minX > maxWidth) {
    t = { ...t, sizeCm: Math.max(1.5, size * (maxWidth / (b.maxX - b.minX))) };
    b = box(textToPaths(t))!;
  }
  // Se centra por lo que se ve (no por el avance de la última letra).
  return { ...t, x: cx - (b.minX + b.maxX) / 2, y: top - b.minY };
};

const iconAt = (id: string, icon: string, color: NeonColorId, size: number, cx: number, cy: number): NeonIcon => ({
  id,
  icon,
  sizeCm: size,
  x: cx - size / 2,
  y: cy - size / 2,
  ...iconStartColors(icon, color),
});

export type TemplateResult = Pick<NeonDesign, 'widthCm' | 'heightCm' | 'strokes' | 'texts' | 'icons'>;

/**
 * Arma la plantilla en un cartel de `widthCm` de ancho (las redondas son cuadradas; las demás, de
 * proporción 5:3). Ids nuevos con `newId`.
 */
export const buildTemplate = (id: TemplateId, input: TemplateInput, widthCm: number, newId: () => string): TemplateResult => {
  const tpl = TEMPLATES.find((t) => t.id === id)!;
  const pal = PALETTE[id];
  const W = widthCm;
  const H = tpl.round ? W : Math.round(W * 0.6);
  const strokes: NeonStroke[] = [];
  const texts: NeonText[] = [];
  const icons: NeonIcon[] = [];
  const push = (t: NeonText | null) => t && texts.push(t);
  const name = input.name.trim() || 'Tu negocio';
  const slogan = input.slogan.trim();

  if (tpl.round) {
    const cx = W / 2;
    const cy = H / 2;
    const r = W / 2 - Math.max(2, W * 0.05);
    const ring: Ring = { cx, cy, r, id: 'aro' };
    strokes.push({ id: newId(), color: pal.frame, points: circle(cx, cy, r) });
    if (id === 'sello') {
      push(fitTextToRing({ id: newId(), content: name.toUpperCase().slice(0, 30), x: 0, y: 0, sizeCm: r * 0.17, color: pal.name, style: 'recta' }, ring, 'arriba'));
      if (slogan) push(fitTextToRing({ id: newId(), content: slogan.toUpperCase().slice(0, 30), x: 0, y: 0, sizeCm: r * 0.11, color: pal.slogan, style: 'recta' }, ring, 'abajo'));
      if (input.icon) icons.push(iconAt(newId(), input.icon, pal.icon, r * 0.95, cx, cy));
    } else if (id === 'aro') {
      const inner = r * 1.5;
      if (input.icon) icons.push(iconAt(newId(), input.icon, pal.icon, r * 0.55, cx, cy - r * 0.42));
      const nameTop = input.icon ? cy - r * 0.05 : cy - r * 0.3;
      push(centeredLine(newId(), name, 'manuscrita', pal.name, r * 0.28, cx, nameTop, inner));
      if (slogan) push(centeredLine(newId(), slogan.toUpperCase(), 'recta', pal.slogan, r * 0.13, cx, nameTop + r * 0.5, inner * 0.85));
    } else {
      strokes.push({ id: newId(), color: pal.frame, points: circle(cx, cy, r - Math.max(2.5, r * 0.07)) });
      const inside: Ring = { ...ring, r: r - Math.max(2.5, r * 0.07) };
      if (input.icon) icons.push(iconAt(newId(), input.icon, pal.icon, inside.r * 0.42, cx, cy - inside.r * 0.42));
      push(centeredLine(newId(), name, 'elegante', pal.name, inside.r * 0.26, cx, cy - inside.r * 0.12, inside.r * 1.55));
      if (slogan) push(fitTextToRing({ id: newId(), content: slogan.toUpperCase().slice(0, 30), x: 0, y: 0, sizeCm: inside.r * 0.12, color: pal.slogan, style: 'recta' }, inside, 'abajo'));
    }
  } else if (id === 'marco') {
    const m = Math.max(2, W * 0.05);
    strokes.push({ id: newId(), color: pal.frame, points: roundedRect(m, m, W - 2 * m, H - 2 * m, Math.min(6, H * 0.12)) });
    const innerX = m * 2.2;
    const innerW = W - innerX * 2;
    const iconSize = input.icon ? Math.min(H * 0.5, innerW * 0.3) : 0;
    if (input.icon) icons.push(iconAt(newId(), input.icon, pal.icon, iconSize, innerX + iconSize / 2, H / 2));
    const textX = innerX + (iconSize ? iconSize + W * 0.04 : 0);
    const textW = W - innerX - textX;
    const textCx = textX + textW / 2;
    const top = slogan ? H * 0.3 : H * 0.38;
    push(centeredLine(newId(), name, 'cursiva', pal.name, H * 0.2, textCx, top, textW));
    if (slogan) push(centeredLine(newId(), slogan.toUpperCase(), 'recta', pal.slogan, H * 0.09, textCx, H * 0.62, textW * 0.9));
  } else {
    const nameLine = centeredLine(newId(), name, 'manuscrita', pal.name, H * 0.26, W / 2, H * (input.icon ? 0.38 : 0.25), W * 0.86);
    push(nameLine);
    if (input.icon) icons.push(iconAt(newId(), input.icon, pal.icon, H * 0.24, W / 2, H * 0.18));
    const nb = nameLine ? box(textToPaths(nameLine)) : null;
    const underY = (nb?.maxY ?? H * 0.65) + H * 0.05;
    const half = Math.min(W * 0.4, ((nb ? nb.maxX - nb.minX : W * 0.6) / 2) * 0.95);
    // Línea con una onda suave, como el trazo que subraya una firma.
    const swash: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      swash.push([W / 2 - half + 2 * half * t, underY + Math.sin(t * Math.PI * 2) * H * 0.025 * (1 - t)]);
    }
    strokes.push({ id: newId(), color: pal.frame, points: swash });
    if (slogan) push(centeredLine(newId(), slogan.toUpperCase(), 'recta', pal.slogan, H * 0.09, W / 2, underY + H * 0.08, W * 0.7));
  }
  return { widthCm: W, heightCm: H, strokes, texts, icons };
};
