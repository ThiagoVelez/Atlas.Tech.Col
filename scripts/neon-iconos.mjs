/**
 * Genera el catálogo de íconos de Neón Studio 3D a partir de Tabler Icons (MIT, devDependency).
 * Uso: node scripts/neon-iconos.mjs
 * Lee scripts/neon-iconos.json ([id de Tabler, nombre en español, palabras de búsqueda]) y los íconos
 * propios por capas de scripts/neon-iconos-propios.json, y escribe:
 *   utils/neon/iconCatalog.ts  (ids, nombres y búsqueda: lo usa también el servidor de Esmeralda)
 *   utils/neon/iconData.ts     (los trazos de cada ícono, solo para la página)
 */
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const tabler = new URL('node_modules/@tabler/icons/', root);
const json = (url) => JSON.parse(readFileSync(url, 'utf8'));
const tablerCatalog = json(new URL('scripts/neon-iconos.json', root));
// Íconos propios de AtlasTechCol (dibujados por capas para pintar cada parte de un color):
// [id, nombre, palabras, [trazos d], [color de cada parte] (opcional)].
const own = json(new URL('scripts/neon-iconos-propios.json', root));
const catalog = [...own.map(([id, label, keywords]) => [id, label, keywords]), ...tablerCatalog];
const ownData = Object.fromEntries(own.map(([id, , , d]) => [id, d]));
const ownColors = Object.fromEntries(own.filter((e) => e[4]).map(([id, , , , colors]) => [id, colors]));
const nodes = json(new URL('tabler-nodes-outline.json', tabler));
const { version } = json(new URL('package.json', tabler));
const license = readFileSync(new URL('LICENSE', tabler), 'utf8').trim();

const missing = tablerCatalog.filter(([id]) => !nodes[id]).map(([id]) => id);
const clash = own.filter(([id]) => nodes[id]).map(([id]) => id);
if (clash.length) throw new Error(`Ids propios que ya existen en Tabler: ${clash.join(', ')}`);
if (missing.length) throw new Error(`No existen en Tabler: ${missing.join(', ')}`);

/** Cada elemento del ícono como trazo "d" (Tabler usa sobre todo path; círculos y demás se convierten). */
const toD = ([tag, a]) => {
  const n = (k) => Number(a[k] ?? 0);
  switch (tag) {
    case 'path':
      return a.d;
    case 'line':
      return `M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`;
    case 'polyline':
    case 'polygon': {
      const pts = a.points.trim().split(/[\s,]+/);
      let d = `M${pts[0]} ${pts[1]}`;
      for (let i = 2; i + 1 < pts.length; i += 2) d += `L${pts[i]} ${pts[i + 1]}`;
      return tag === 'polygon' ? `${d}Z` : d;
    }
    case 'circle':
    case 'ellipse': {
      const rx = tag === 'circle' ? n('r') : n('rx');
      const ry = tag === 'circle' ? n('r') : n('ry');
      const [cx, cy] = [n('cx'), n('cy')];
      return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
    }
    case 'rect': {
      const [x, y, w, h] = [n('x'), n('y'), n('width'), n('height')];
      const r = Math.min(n('rx') || n('ry'), w / 2, h / 2);
      if (!r) return `M${x} ${y}h${w}v${h}h${-w}Z`;
      return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
    }
    default:
      throw new Error(`Elemento SVG sin soporte: ${tag}`);
  }
};

const header = `// Archivo generado por scripts/neon-iconos.mjs a partir de Tabler Icons ${version}. No editar a mano.`;
const licenseBlock = `/*! Tabler Icons (https://tabler.io/icons) @license MIT\n${license.split('\n').map((l) => ` * ${l}`.trimEnd()).join('\n')}\n */`;

const catalogTs = `${header}
${licenseBlock}

import type { NeonColorId } from './types';

export type IconInfo = { id: string; label: string; keywords: string };

export const ICON_CATALOG: readonly IconInfo[] = [
${catalog.map(([id, label, keywords]) => `  ${JSON.stringify({ id, label, keywords })},`).join('\n')}
];

/** Colores con los que entra cada parte de los íconos propios (en el orden de sus tubos). */
export const ICON_PART_COLORS: Readonly<Record<string, readonly NeonColorId[]>> = ${JSON.stringify(ownColors, null, 2)};
`;

const dataTs = `${header}
${licenseBlock}

/** Trazos de cada ícono en su cuadro de 24 x 24 (y hacia abajo). */
export const ICON_DATA: Readonly<Record<string, readonly string[]>> = {
${catalog.map(([id]) => `  ${JSON.stringify(id)}: ${JSON.stringify(ownData[id] ?? nodes[id].map(toD))},`).join('\n')}
};
`;

writeFileSync(new URL('utils/neon/iconCatalog.ts', root), catalogTs);
writeFileSync(new URL('utils/neon/iconData.ts', root), dataTs);
console.log(`${catalog.length} íconos (${own.length} propios, Tabler ${version})`);
