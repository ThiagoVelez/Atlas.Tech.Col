import { describe, expect, test } from 'vitest';
import type { PdfImage } from '../../utils/requestPdf';
import { buildNeonPdf } from '../../utils/neon/reportPdf';
import { acrylicLabel, acrylicShape } from '../../utils/neon/acrylic';
import { emptyDesign } from '../../utils/neon/colors';
import { smoothLoop } from '../../utils/neon/curves';
import { outlineOffsetCm } from '../../utils/neon/image';
import type { NeonDesign, Point } from '../../utils/neon/types';

const img = (tag: string): PdfImage => ({ bytes: `\xFF\xD8${tag}\xFF\xD9`, width: 400, height: 300 });
const shots = { dia: img('dia'), noche: img('noche'), angulo: img('angulo') };
const text = async (b: Blob) => Buffer.from(await b.arrayBuffer()).toString('latin1');
const count = (s: string, sub: string) => s.split(sub).length - 1;
const photo = 'data:image/jpeg;base64,AAAA';

const square: Point[] = [[10, 10], [30, 10], [30, 30], [10, 30], [10, 10]];
const design: NeonDesign = { ...emptyDesign('negra'), strokes: [{ id: 'a', color: 'verde', points: square }] };

describe('PDF con acrílico a la medida', () => {
  test('agrega las vistas de noche y de día a la medida, en la página de los detalles', async () => {
    const fitted: NeonDesign = { ...design, acrylicShape: 'silueta' };
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, { ...shots, medida: { noche: img('mn'), dia: img('md'), design: fitted } }));
    expect(count(s, '/DCTDecode')).toBe(5);
    for (const name of ['/Im3', '/Im4']) expect(s).toContain(name);
    expect(s).toContain('Con acr\xEDlico a la medida');
    expect(s).toContain('/Count 2');
  });
  test('sin vistas a la medida también quedan dos páginas', async () => {
    const s = await text(buildNeonPdf({ design, wallLabel: 'Ladrillo' }, shots));
    expect(s).toContain('/Count 2');
    expect(s).not.toContain('a la medida');
  });
});

describe('acrílico del cliente a la medida', () => {
  test('con foto también se puede cortar la lámina con la forma del neón', () => {
    const d: NeonDesign = { ...design, basePhoto: photo, acrylicShape: 'silueta', acrylicMarginCm: 2 };
    expect(acrylicShape(d)).toBe('silueta');
    expect(acrylicLabel(d)).toBe('Acrílico del cliente (foto) cortado con la forma del neón, 2 cm de margen');
    expect(acrylicLabel({ ...design, basePhoto: photo })).toBe('Sobre el acrílico del cliente (foto)');
  });
});

describe('neón alrededor del dibujo', () => {
  test('separaciones: sobre el borde, pegado y con aire', () => {
    expect(outlineOffsetCm('borde')).toBe(0);
    expect(outlineOffsetCm('pegado')).toBe(0.5);
    expect(outlineOffsetCm(2)).toBe(2.5);
  });
  test('smoothLoop redondea las puntas sin alejarse del contorno', () => {
    const out = smoothLoop(square, 1.5);
    expect(out[0]).toEqual(out[out.length - 1]);
    // La esquina (10,10) queda redondeada: ningún punto llega a ella...
    const nearest = Math.min(...out.map(([x, y]) => Math.hypot(x - 10, y - 10)));
    expect(nearest).toBeGreaterThan(0.3);
    // ...pero el contorno sigue pegado a los lados (a menos de 1 cm de la figura en todo punto).
    for (const [x, y] of out) {
      const dx = Math.max(10 - x, 0, x - 30);
      const dy = Math.max(10 - y, 0, y - 30);
      const inside = x > 10 && x < 30 && y > 10 && y < 30;
      const toEdge = inside ? Math.min(x - 10, 30 - x, y - 10, 30 - y) : Math.hypot(dx, dy);
      expect(toEdge).toBeLessThan(1);
    }
  });
});
