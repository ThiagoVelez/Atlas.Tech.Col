/**
 * Genera versiones AVIF y WebP (tamaño completo y reducido) de las imágenes que usa el sitio.
 * Se corre a mano cuando cambias o agregas una imagen:  npm run images
 *
 * Por cada entrada crea, junto al original en public/:
 *   nombre.avif            (ancho original o `max`)
 *   nombre-<w>.webp/.avif  (anchos reducidos para celulares)
 * El componente <Picture> (components/Picture.tsx) elige la mejor según el navegador y la pantalla.
 */
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import path from 'node:path';

const PUBLIC = path.resolve('public');

/** file: archivo en public/. widths: anchos reducidos. max: ancho máximo de la versión completa. */
const IMAGES = [
  { file: 'mascota-atlas.webp', widths: [480], max: 720 },
  { file: 'mascota-navidad.webp', widths: [480], max: 720 },
  { file: 'la-union-aerea.webp', widths: [480] },
  { file: 'cali.webp', widths: [640] },
  { file: 'medellin.webp', widths: [640] },
  { file: 'bogota.webp', widths: [640] },
  { file: 'pereira.webp', widths: [640] },
  { file: 'armenia.webp', widths: [640] },
  { file: 'manizales.webp', widths: [640] },
  { file: 'cartagena.webp', widths: [640] },
  { file: 'cocora.webp', widths: [480] },
  { file: 'logo-simbolo.png', widths: [128], fullAvif: false },
  { file: 'instagram-icon.png', widths: [96], fullAvif: false },
];

const AVIF = { quality: 50, effort: 6 };
const WEBP = { quality: 78, effort: 6 };

for (const { file, widths, max, fullAvif = true } of IMAGES) {
  const src = path.join(PUBLIC, file);
  if (!existsSync(src)) {
    console.warn(`No existe public/${file}; se omite.`);
    continue;
  }
  const base = src.replace(/\.(webp|png|jpe?g)$/i, '');
  const meta = await sharp(src).metadata();

  if (fullAvif) {
    const width = max && meta.width > max ? max : undefined;
    await sharp(src).resize({ width }).avif(AVIF).toFile(`${base}.avif`);
    if (width) await sharp(src).resize({ width }).webp(WEBP).toFile(`${base}-${width}.webp`);
  }
  for (const w of widths) {
    await sharp(src).resize({ width: w }).webp(WEBP).toFile(`${base}-${w}.webp`);
    await sharp(src).resize({ width: w }).avif(AVIF).toFile(`${base}-${w}.avif`);
  }
  console.log(`✓ ${file}`);
}
