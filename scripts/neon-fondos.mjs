/**
 * Descarga las fotos de pared del Simulador de Neón Flex (lista y créditos en scripts/neon-fondos.json,
 * de Wikimedia Commons (CC0, CC BY o CC BY-SA) y de ambientCG (CC0, en zip: se usa su mapa *_Color.jpg))
 * y las deja en public/neon/paredes/
 * como WebP: <id>.webp de 2048 px de ancho (1600 o 1280 px si no cabe en 450 KB) y <id>-thumb.webp de 256 px.
 * Uso: npm run neon:fondos  (SOLO=estuco para rehacer una sola; FORZAR=1 rehace las ya descargadas)
 *       (detrás de un proxy con Node 22: NODE_USE_ENV_PROXY=1 npm run neon:fondos)
 */
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { unzipSync } from 'fflate';
import sharp from 'sharp';

const list = JSON.parse(readFileSync(new URL('./neon-fondos.json', import.meta.url), 'utf8'));
const outDir = new URL('../public/neon/paredes/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const MAX_BYTES = 450 * 1024;

for (const wall of list) {
  if (process.env.SOLO && wall.id !== process.env.SOLO) continue;
  // Las ya descargadas se saltan (FORZAR=1 para rehacerlas): Wikimedia limita las descargas seguidas.
  if (!process.env.FORZAR && !process.env.SOLO && existsSync(new URL(`${wall.id}-thumb.webp`, outDir))) continue;
  let res;
  for (let attempt = 0; attempt < 8; attempt++) {
    res = await fetch(wall.url, { headers: { 'User-Agent': 'neon-fondos/1.0 (+https://atlastechcol.netlify.app)' } });
    if (res.ok) break;
    await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
  }
  if (!res?.ok) throw new Error(`No se pudo descargar ${wall.id}: ${res?.status}`);
  let original = Buffer.from(await res.arrayBuffer());
  if (wall.url.includes('.zip')) {
    // ambientCG entrega un zip con varios mapas; la foto de la pared es el de color.
    const files = unzipSync(original, { filter: (f) => /_Color\.jpg$/.test(f.name) });
    const color = Object.values(files)[0];
    if (!color) throw new Error(`El zip de ${wall.id} no trae el mapa de color`);
    original = Buffer.from(color);
  }
  const big = new URL(`${wall.id}.webp`, outDir);
  // Baja la calidad hasta que el fondo grande pese menos de 450 KB (carga rápida en equipos modestos).
  // Si una textura muy detallada no cabe a 2048 px, se intenta a 1600 y luego a 1280 px.
  search: for (const width of [2048, 1600, 1280]) {
    for (const quality of [78, 70, 62, 55]) {
      await sharp(original).rotate().resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(big.pathname);
      if (statSync(big).size <= MAX_BYTES) break search;
    }
  }
  await sharp(original).rotate().resize({ width: 256 }).webp({ quality: 70 }).toFile(new URL(`${wall.id}-thumb.webp`, outDir).pathname);
  console.log(`${wall.id}: ${Math.round(statSync(big).size / 1024)} KB`);
  await new Promise((r) => setTimeout(r, 3000));
}
