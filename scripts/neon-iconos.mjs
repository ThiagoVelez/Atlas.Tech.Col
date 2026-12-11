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
// A los elegidos también se les suman las palabras de su categoría (cerveza también sale con "comida").
const catalog = [...own.map(([id, label, keywords]) => [id, label, keywords]), ...tablerCatalog];
const ownData = Object.fromEntries(own.map(([id, , , d]) => [id, d]));
const ownColors = Object.fromEntries(own.filter((e) => e[4]).map(([id, , , , colors]) => [id, colors]));
const nodes = json(new URL('tabler-nodes-outline.json', tabler));
const meta = json(new URL('icons.json', tabler));

// El resto de Tabler (todos los de línea): nombre y palabras en español con el diccionario y la categoría.
const CATEGORIES = {
  Text: 'texto letras escritura', Development: 'desarrollo programacion codigo', Math: 'matematicas', Devices: 'dispositivos aparatos tecnologia',
  Health: 'salud medico', Design: 'diseno', System: 'sistema', Communication: 'comunicacion mensajes', Vehicles: 'vehiculos transporte',
  Map: 'mapa ubicacion viaje', Media: 'multimedia musica video', Nature: 'naturaleza', Letters: 'letras', Symbols: 'simbolos',
  Photography: 'fotografia', Food: 'comida alimentos restaurante bebidas', Games: 'juegos', Document: 'documentos', Buildings: 'edificios lugares',
  Arrows: 'flechas', Badges: 'insignias', 'E-commerce': 'tienda compras comercio negocio', Sport: 'deporte deportes', Animals: 'animales mascotas',
  Computers: 'computadores', Laundry: 'lavanderia ropa', Extensions: 'archivos', Shapes: 'formas figuras', Numbers: 'numeros',
  Brand: 'marca marcas logo redes sociales', Charts: 'graficas', Electrical: 'electrico electricidad', Weather: 'clima tiempo',
  Database: 'base datos', Currencies: 'monedas dinero', Gender: 'genero', 'Version control': 'versiones', Gestures: 'gestos manos',
  Logic: 'logica', Mood: 'caras emociones animo emoji', Zodiac: 'zodiaco signos horoscopo',
};
const ES = new Map();
for (const raw of readFileSync(new URL('scripts/neon-iconos-es.txt', root), 'utf8').split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const [en, es] = line.split('=').map((x) => x.trim());
  const key = en.replace(/_+$/, '');
  ES.set(key, [...new Set([...(ES.get(key) ?? []), ...es.split(/\s+/)])]);
}
const tr = (w) => ES.get(w.toLowerCase());
for (const entry of catalog) {
  const cat = CATEGORIES[meta[entry[0]]?.category];
  const own2 = /-capas$/.test(entry[0]) ? CATEGORIES.Food : '';
  const extra = [cat, own2].filter(Boolean).join(' ').split(' ').filter((w) => w && !` ${entry[1]} ${entry[2]} `.includes(` ${w} `));
  if (extra.length) entry[2] = [entry[2], ...new Set(extra)].filter(Boolean).join(' ');
}
const curatedIds = new Set([...own.map(([id]) => id), ...tablerCatalog.map(([id]) => id)]);
const rest = Object.keys(nodes)
  // Sin los pocos que traen grupos vacíos (no se dibujan como trazos).
  .filter((id) => !curatedIds.has(id) && nodes[id].every(([tag]) => tag !== 'g'))
  .sort()
  .map((id) => {
    const info = meta[id] ?? {};
    const words = id.split('-');
    const label = words
      .filter((w) => w !== 'brand')
      .map((w) => tr(w)?.[0] ?? w)
      .join(' ');
    const tagWords = (info.tags ?? []).flatMap((t) => String(t).toLowerCase().split(/[\s-]+/));
    const es = new Set([...words, ...tagWords].flatMap((w) => tr(w) ?? []));
    const keywords = [...new Set([...es, ...(CATEGORIES[info.category] ?? '').split(' ').filter(Boolean)])]
      .filter((w) => !label.split(' ').includes(w))
      .join(' ');
    return [id, label, keywords, info.category === 'Brand'];
  });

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

/** \`top\`: los elegidos a mano (con nombre en español): salen primero y son los que conoce Esmeralda. */
export type IconInfo = { id: string; label: string; keywords: string; top?: true };

// Una línea por ícono, "id|nombre|palabras" (los elegidos con "|1" al final): como texto plano, TypeScript no
// tiene que inferir el tipo de miles de objetos y el archivo pesa menos.
const RAW = ${JSON.stringify([...catalog.map(([id, label, keywords]) => `${id}|${label}|${keywords}|1`), ...rest.map(([id, label, keywords]) => `${id}|${label}|${keywords}`)].join('\n'))};

export const ICON_CATALOG: readonly IconInfo[] = RAW.split('\\n').map((line) => {
  const [id, label, keywords, top] = line.split('|');
  return top ? { id, label, keywords, top: true } : { id, label, keywords };
});

/** Colores con los que entra cada parte de los íconos propios (en el orden de sus tubos). */
export const ICON_PART_COLORS: Readonly<Record<string, readonly NeonColorId[]>> = ${JSON.stringify(ownColors, null, 2)};
`;

const dataTs = `${header}
${licenseBlock}

/** Trazos de cada ícono en su cuadro de 24 x 24 (y hacia abajo). */
export const ICON_DATA: Readonly<Record<string, readonly string[]>> = JSON.parse(
  ${JSON.stringify(JSON.stringify(Object.fromEntries([...catalog, ...rest].map(([id]) => [id, ownData[id] ?? nodes[id].map(toD)]))))},
);
`;

writeFileSync(new URL('utils/neon/iconCatalog.ts', root), catalogTs);
writeFileSync(new URL('utils/neon/iconData.ts', root), dataTs);
console.log(`${catalog.length + rest.length} íconos (${catalog.length} elegidos, ${own.length} propios, Tabler ${version})`);
