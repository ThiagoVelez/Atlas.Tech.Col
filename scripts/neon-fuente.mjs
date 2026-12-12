/**
 * Extrae del paquete hersheytext (MIT, Copyright (c) 2014 James T) las fuentes de trazo
 * que usa el Simulador de Neón Flex y las guarda en utils/neon/hersheyFonts.json. Así el navegador
 * carga ~30 KB en lugar del paquete entero (que además depende de módulos de Node).
 * El JSON ya está en el repositorio, así que hersheytext no es dependencia del proyecto
 * (arrastra cheerio antiguo con vulnerabilidades altas que hacen fallar `npm audit`).
 * Para regenerarlo, instálalo solo de paso, sin tocar package.json ni el lockfile:
 *   npm install --no-save --ignore-scripts hersheytext@2 && node scripts/neon-fuente.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const all = JSON.parse(readFileSync(require.resolve('hersheytext/hersheytext.min.json'), 'utf8'));
const pick = (id) => ({ name: all[id].name, chars: all[id].chars.map((c) => ({ d: c.d, o: Number(c.o) })) });
const out = {
  license: 'Hershey fonts via hersheytext (MIT License, Copyright (c) 2014 James T)',
  recta: pick('futural'),
  cursiva: pick('scripts'),
  manuscrita: pick('cursive'),
  elegante: pick('scriptc'),
  clasica: pick('timesr'),
  gotica: pick('gothiceng'),
};
writeFileSync(new URL('../utils/neon/hersheyFonts.json', import.meta.url), JSON.stringify(out));
console.log('utils/neon/hersheyFonts.json listo');
