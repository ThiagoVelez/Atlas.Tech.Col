import { describe, expect, it } from 'vitest';
import { TEMPLATES, buildTemplate } from '../../utils/neon/templates';
import { designPaths } from '../../utils/neon/geometry';
import { emptyDesign } from '../../utils/neon/colors';
import { parseDesign } from '../../utils/neon/storage';
import type { NeonDesign } from '../../utils/neon/types';

let n = 0;
const id = () => `p${n++}`;

describe('plantillas', () => {
  for (const tpl of TEMPLATES) {
    for (const input of [
      { name: "Trino's Pizza", slogan: 'Desde 2010', icon: 'pizza' },
      { name: 'Casa Bar El Banquito de la esquina', slogan: '', icon: null },
    ]) {
      it(`${tpl.id} (${input.name}) queda dentro del cartel y se puede guardar`, () => {
        const out = buildTemplate(tpl.id, input, 80, id);
        const d: NeonDesign = { ...emptyDesign(), ...out };
        const pts = designPaths(d).flatMap((p) => p.points);
        expect(pts.length).toBeGreaterThan(10);
        for (const [x, y] of pts) {
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(d.widthCm);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(d.heightCm);
        }
        if (tpl.round) {
          // Nada de las letras ni del ícono toca el aro de afuera.
          const r = 40 - Math.max(2, 80 * 0.05);
          const inner = [...out.texts.map((t) => ({ ...d, strokes: [], icons: [], texts: [t] })), ...(out.icons ?? []).map((i) => ({ ...d, strokes: [], texts: [], icons: [i] }))];
          for (const part of inner) for (const p of designPaths(part)) for (const [x, y] of p.points) expect(Math.hypot(x - 40, y - 40)).toBeLessThan(r - 0.9);
        }
        expect(parseDesign(JSON.parse(JSON.stringify(d)))).not.toBeNull();
      });
    }
  }
});
