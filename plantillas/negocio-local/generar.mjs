#!/usr/bin/env node
/**
 * Genera la página de muestra de un negocio a partir de un archivo JSON.
 *
 *   npm run muestra -- plantillas/negocio-local/ejemplo.json
 *
 * Crea muestras/<nombre-del-negocio>/index.html (una sola página, sin dependencias externas)
 * y copia las fotos que el JSON indique. La carpeta muestras/ no se sube a Git.
 *
 * Todo lo que viene del JSON se escapa antes de ponerlo en el HTML.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');

const fail = (msg) => {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
};

const jsonPath = process.argv[2];
if (!jsonPath) fail('Indica el archivo JSON del negocio. Ejemplo: npm run muestra -- plantillas/negocio-local/ejemplo.json');
if (!existsSync(jsonPath)) fail(`No existe el archivo ${jsonPath}`);

let data;
try {
  data = JSON.parse(readFileSync(jsonPath, 'utf8'));
} catch (e) {
  fail(`El JSON tiene un error de formato: ${e.message}`);
}

// ---------- Utilidades seguras ----------
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
const text = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const digits = (v) => String(v ?? '').replace(/\D/g, '').slice(0, 15);
const color = (v) => (/^#[0-9a-f]{6}$/i.test(String(v ?? '')) ? String(v) : '#059669');
const slugify = (v) =>
  text(v, 60)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'negocio';
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

/** Aclara u oscurece un color hexadecimal (amount entre -1 y 1). */
const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift) => {
    const c = (n >> shift) & 255;
    const t = amount < 0 ? 0 : 255;
    return Math.round(c + (t - c) * Math.abs(amount));
  };
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
};

// ---------- Datos ----------
const nombre = text(data.nombre, 80);
if (!nombre) fail('El JSON necesita al menos "nombre".');
const rubro = text(data.rubro, 80);
const eslogan = text(data.eslogan, 160);
const municipio = text(data.municipio, 80);
const direccion = text(data.direccion, 120);
const telefono = digits(data.telefono);
const mensaje = text(data.mensajeWhatsApp || `Hola, vi la página de ${nombre} y quiero más información.`, 200);
const principal = color(data.colorPrincipal);
const oscuro = shade(principal, -0.35);
const claro = shade(principal, 0.9);
const sobre = text(data.sobre, 600);
const servicios = list(data.servicios, 8).map((s) => ({ nombre: text(s?.nombre, 60), detalle: text(s?.detalle, 160), precio: text(s?.precio, 40) })).filter((s) => s.nombre);
const horarios = list(data.horarios, 7).map((h) => ({ dias: text(h?.dias, 40), horas: text(h?.horas, 60) })).filter((h) => h.dias);
const instagram = text(data.instagram, 30).replace(/^@/, '').replace(/[^a-z0-9._]/gi, '');

const slug = slugify(nombre);
const outDir = join(root, 'muestras', slug);
mkdirSync(join(outDir, 'fotos'), { recursive: true });

// Fotos: rutas relativas al JSON. Solo imágenes; se copian con un nombre limpio.
const fotos = [];
for (const [i, f] of list(data.fotos, 9).entries()) {
  const src = resolve(dirname(jsonPath), String(f));
  const ext = extname(src).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(ext)) {
    console.warn(`  · Se omite ${f}: solo se aceptan .jpg, .png, .webp o .avif`);
    continue;
  }
  if (!existsSync(src)) {
    console.warn(`  · No se encontró la foto ${f}`);
    continue;
  }
  const name = `foto-${i + 1}${ext}`;
  copyFileSync(src, join(outDir, 'fotos', name));
  fotos.push(`fotos/${name}`);
}

const wa = telefono.length >= 10 ? `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}` : '';
const tel = telefono.length >= 10 ? `tel:+${telefono}` : '';
const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([nombre, direccion, municipio].filter(Boolean).join(', '))}`;
const telVisible = telefono.length >= 10 ? telefono.replace(/^57/, '').replace(/(\d{3})(\d{3})(\d+)/, '$1 $2 $3') : '';

// ---------- HTML ----------
const plantilla = readFileSync(join(here, 'plantilla.html'), 'utf8');

const serviciosHtml = servicios
  .map(
    (s) => `<article class="card">
          <h3>${esc(s.nombre)}</h3>
          ${s.detalle ? `<p>${esc(s.detalle)}</p>` : ''}
          ${s.precio ? `<span class="price">${esc(s.precio)}</span>` : ''}
        </article>`
  )
  .join('\n        ');

const galeriaHtml = fotos.length
  ? fotos.map((src, i) => `<img src="${esc(src)}" alt="${esc(`${nombre}, foto ${i + 1}`)}" loading="lazy">`).join('\n        ')
  : [1, 2, 3].map(() => '<div class="ph" aria-hidden="true"></div>').join('\n        ');

const horariosHtml = horarios.map((h) => `<li><span>${esc(h.dias)}</span><strong>${esc(h.horas)}</strong></li>`).join('\n          ');

const botonesHtml = [
  wa && `<a class="btn btn-primary" href="${esc(wa)}" target="_blank" rel="noopener">Escribir por WhatsApp</a>`,
  tel && `<a class="btn btn-light" href="${esc(tel)}">Llamar</a>`,
]
  .filter(Boolean)
  .join('\n          ');

const values = {
  NOMBRE: esc(nombre),
  RUBRO: esc(rubro),
  ESLOGAN: esc(eslogan),
  MUNICIPIO: esc(municipio),
  DIRECCION: esc(direccion),
  SOBRE: esc(sobre),
  COLOR: principal,
  COLOR_OSCURO: oscuro,
  COLOR_CLARO: claro,
  BOTONES: botonesHtml,
  SERVICIOS: serviciosHtml,
  GALERIA: galeriaHtml,
  HORARIOS: horariosHtml,
  MAPA: esc(mapa),
  TELEFONO: esc(telVisible),
  WHATSAPP: esc(wa),
  INSTAGRAM: instagram ? `<a href="https://www.instagram.com/${esc(instagram)}/" target="_blank" rel="noopener">@${esc(instagram)}</a>` : '',
  ANIO: String(new Date().getFullYear()),
};

let html = plantilla.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => (key in values ? values[key] : ''));
// Secciones opcionales: <!--si:CLAVE--> ... <!--/si:CLAVE--> se quitan si el valor está vacío.
html = html.replace(/<!--si:([A-Z_]+)-->([\s\S]*?)<!--\/si:\1-->/g, (_, key, inner) => {
  const v = { SOBRE: sobre, SERVICIOS: servicios.length, HORARIOS: horarios.length, WHATSAPP: wa, TELEFONO: telVisible, INSTAGRAM: instagram, DIRECCION: direccion }[key];
  return v ? inner : '';
});

writeFileSync(join(outDir, 'index.html'), html, 'utf8');
console.log(`\n✓ Muestra lista: ${join('muestras', slug, 'index.html')}`);
console.log(`  Ábrela en el navegador o arrastra la carpeta muestras/${basename(outDir)} a https://app.netlify.com/drop para tener un enlace.\n`);
