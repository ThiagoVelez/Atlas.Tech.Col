import { describe, expect, test } from 'vitest';
import { layoutHandles, nearestHandle } from '../../utils/neon/handles';
import type { VPath } from '../../utils/neon/vector';

const node = (p: [number, number], i: [number, number], o: [number, number], corner = false) => ({ p, i, o, corner });

describe('manijas de Curvas en el tablero', () => {
  test('una manija muy corta se muestra a un largo mínimo, en su dirección', () => {
    const path: VPath = { closed: false, nodes: [node([0, 0], [0, 0], [0.1, 0]), node([20, 0], [19, 0], [20, 0])] };
    const [h] = layoutHandles(path, [{ index: 0, which: 'o' }], 0, 3, 2);
    expect(h.at[0]).toBeCloseTo(3);
    expect(h.at[1]).toBeCloseTo(0);
    // La manija guardada no cambia.
    expect(path.nodes[0].o).toEqual([0.1, 0]);
  });

  test('las manijas largas quedan donde están', () => {
    const path: VPath = { closed: false, nodes: [node([0, 0], [-8, 0], [8, 0])] };
    const shown = layoutHandles(path, [{ index: 0, which: 'i' }, { index: 0, which: 'o' }], 0, 3, 2);
    expect(shown.map((s) => s.at)).toEqual([[-8, 0], [8, 0]]);
  });

  test('si las dos manijas del nodo elegido se enciman, la de salida se aleja', () => {
    const path: VPath = { closed: false, nodes: [node([0, 0], [0.2, -0.2], [0.2, -0.25], true)] };
    const [i, o] = layoutHandles(path, [{ index: 0, which: 'i' }, { index: 0, which: 'o' }], 0, 3, 2);
    expect(Math.hypot(i.at[0] - o.at[0], i.at[1] - o.at[1])).toBeGreaterThanOrEqual(2 - 1e-9);
  });

  test('la manija de un vecino encima de la línea del nodo elegido no se muestra', () => {
    // El nodo 1 está elegido; su manija de salida va hacia arriba a la derecha y la del nodo 0 cae sobre esa línea.
    const path: VPath = {
      closed: false,
      nodes: [node([-5, 0], [-6, 0], [5, 5.1]), node([0, 0], [-10, -10], [10, 10]), node([20, 0], [15, 0], [21, 0])],
    };
    const visible = [
      { index: 1, which: 'i' as const },
      { index: 1, which: 'o' as const },
      { index: 0, which: 'o' as const },
      { index: 2, which: 'i' as const },
    ];
    const shown = layoutHandles(path, visible, 1, 3, 2);
    expect(shown.some((s) => s.index === 0)).toBe(false);
    expect(shown.some((s) => s.index === 2)).toBe(true);
  });

  test('se agarra la manija más cercana, no la primera', () => {
    const shown = [
      { index: 0, which: 'o' as const, at: [0, 0] as [number, number] },
      { index: 1, which: 'i' as const, at: [1.5, 0] as [number, number] },
    ];
    expect(nearestHandle(shown, [1.2, 0], 2)?.index).toBe(1);
    expect(nearestHandle(shown, [10, 0], 2)).toBeNull();
  });
});
