/**
 * Guardia del repositorio: revisa todos los archivos que Git sigue y falla (código 1) si alguno
 * contiene una key de IA. Corre antes de cada build (npm run build → prebuild), también en Netlify.
 * Muestra archivo y línea, nunca el secreto.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { findSecrets } from './secret-patterns.mjs';

const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|svg|woff2?|ttf|otf|eot|pdf|zip|gz|exe|msi|dmg|mp4|webm|mp3|glb|gltf|bin)$/i;
const MAX_BYTES = 5 * 1024 * 1024;

let files;
try {
  files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
} catch {
  // Sin poder revisar, no se publica: es más seguro fallar que dejar pasar una key.
  console.error('[secretos] No se pudo listar los archivos con git. Se detiene el build por seguridad.');
  process.exit(1);
}

const hits = [];
for (const file of files) {
  if (BINARY.test(file)) continue;
  let text;
  try {
    if (statSync(file).size > MAX_BYTES) continue;
    text = readFileSync(file, 'utf8');
  } catch {
    continue; // archivo borrado en el área de trabajo
  }
  text.split('\n').forEach((line, i) => {
    for (const kind of findSecrets(line)) hits.push(`${file}:${i + 1} → ${kind}`);
  });
}

if (hits.length) {
  console.error('[secretos] Se encontraron keys en archivos del repositorio. Quítalas y revócalas en el proveedor:');
  hits.forEach((h) => console.error('  ' + h));
  process.exit(1);
}
console.log(`[secretos] ${files.length} archivos revisados: sin keys.`);
