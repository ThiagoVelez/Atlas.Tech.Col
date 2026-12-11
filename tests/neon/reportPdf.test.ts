import { createHash } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { serializePdf, type PdfImage } from '../../utils/requestPdf';
import { buildNeonPdf } from '../../utils/neon/reportPdf';
import { emptyDesign } from '../../utils/neon/colors';
import type { NeonDesign } from '../../utils/neon/types';

const img = (tag: string): PdfImage => ({ bytes: `\xFF\xD8${tag}\xFF\xD9`, width: 400, height: 300 });
const shots = { dia: img('dia'), noche: img('noche'), angulo: img('angulo') };
const text = async (b: Blob) => Buffer.from(await b.arrayBuffer()).toString('latin1');
const count = (s: string, sub: string) => s.split(sub).length - 1;

const design: NeonDesign = {
  ...emptyDesign('negra'),
  strokes: [{ id: 'a', color: 'rojo', points: [[0, 10], [100, 10]] }],
};

describe('serializePdf con imágenes', () => {
  test('sin imágenes, los bytes no cambian (informe del ATS y copias de contacto)', async () => {
    const pdf = serializePdf([['0 0 1 rg 10 10 20 20 re f']], null);
    const hash = createHash('sha256').update(Buffer.from(await pdf.arrayBuffer())).digest('hex');
    expect(hash).toBe('879ad7abb06b7ea8452b18256f4fca77e4fdaf21c3a7f88d29d586c076ff08d8');
  });
  test('registra cada imagen como XObject', async () => {
    const s = await text(serializePdf([['/Im0 Do']], null, { a: img('a'), b: img('b') }));
    expect(s).toContain('/Im0');
    expect(s).toContain('/Im1');
    expect(count(s, '/DCTDecode')).toBe(2);
  });
});

describe('buildNeonPdf', () => {
  test('incluye las tres vistas, colores y metros', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Pared negra', issuedAt: new Date(2026, 11, 10) }, shots));
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    for (const name of ['/Im0', '/Im1', '/Im2']) expect(s).toContain(name);
    expect(count(s, '/DCTDecode')).toBe(3);
    expect(s).toContain('Rojo');
    expect(s).toContain('1,00 m');
    expect(s).toContain('Pared negra');
    expect(s).toContain('80 x 50 cm');
    expect(s).toContain('Simulaci\xF3n de cartel en ne\xF3n flex');
  });
  test('negocio y cliente opcionales', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo', negocio: 'Luces Pepe', cliente: 'Ana' }, shots));
    expect(s).toContain('Luces Pepe');
    expect(s).toContain('Ana');
  });
  test('con logo son cuatro imágenes', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, shots, img('logo')));
    expect(count(s, '/DCTDecode')).toBe(4);
  });
  test('diseño vacío no falla y lo dice', async () => {
    const s = await text(buildNeonPdf({ design: emptyDesign(), wallLabel: 'Ladrillo' }, shots));
    expect(s).toContain('Sin ne\xF3n dibujado');
  });
});

describe('montaje en el PDF', () => {
  test('con acrílico lo dice', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, shots));
    expect(s).toContain('Acr\xEDlico transparente del tama\xF1o del cartel');
  });
  test('acrílico ajustado a las letras lo dice con el margen', async () => {
    const s = await text(buildNeonPdf({ design: { ...design, acrylicShape: 'ajustado', acrylicMarginCm: 4 }, wallLabel: 'Ladrillo' }, shots));
    expect(s).toContain('ajustado a las letras, 4 cm de margen');
    expect(s).toContain('MEDIDA DEL ACR\xCDLICO');
  });
  test('sin acrílico lo dice', async () => {
    const s = await text(buildNeonPdf({ design: { ...design, acrylic: false }, wallLabel: 'Ladrillo' }, shots));
    expect(s).toContain('Sin acr\xEDlico, directo a la pared');
    expect(s).not.toContain('Acr\xEDlico transparente');
  });
});

describe('PDF en dos páginas', () => {
  const medida = { noche: img('mn'), dia: img('md'), design: { ...design, acrylic: true, acrylicShape: 'silueta' as const } };
  test('con acrílico a la medida son dos páginas y los detalles van en la segunda', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, { ...shots, medida }));
    expect(s).toContain('P\xE1gina 2 de 2');
    expect(s).not.toContain('de 3');
    expect(s).toContain('Detalles del cartel');
  });
  test('las dos vistas a la medida tienen el mismo tamaño', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, { ...shots, medida }));
    const size = (name: string) => s.match(new RegExp(`q ([\\d.]+) 0 0 ([\\d.]+) [\\d.]+ [\\d.]+ cm /${name} Do`))!.slice(1).join('x');
    expect(size('Im3')).toBe(size('Im4'));
  });
  test('sin acrílico a la medida también son dos páginas', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, shots));
    expect(s).toContain('P\xE1gina 2 de 2');
  });
});
