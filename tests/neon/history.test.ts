import { describe, expect, test } from 'vitest';
import { historyReducer, type History } from '../../utils/neon/history';
import { emptyDesign } from '../../utils/neon/colors';

const d = (w: number) => ({ ...emptyDesign(), widthCm: w });
const start: History = { past: [], present: d(80), future: [] };

describe('historyReducer', () => {
  test('set, deshacer y rehacer', () => {
    const a = historyReducer(start, { type: 'set', design: d(100) });
    expect(a.present.widthCm).toBe(100);
    const b = historyReducer(a, { type: 'undo' });
    expect(b.present.widthCm).toBe(80);
    const c = historyReducer(b, { type: 'redo' });
    expect(c.present.widthCm).toBe(100);
  });
  test('un cambio nuevo borra lo que se podía rehacer', () => {
    const a = historyReducer(historyReducer(start, { type: 'set', design: d(100) }), { type: 'undo' });
    expect(historyReducer(a, { type: 'set', design: d(120) }).future).toEqual([]);
  });
  test('guarda como máximo 50 pasos', () => {
    let s = start;
    for (let i = 0; i < 60; i++) s = historyReducer(s, { type: 'set', design: d(30 + i) });
    expect(s.past).toHaveLength(50);
  });
  test('deshacer o rehacer sin historial no cambia nada', () => {
    expect(historyReducer(start, { type: 'undo' })).toBe(start);
    expect(historyReducer(start, { type: 'redo' })).toBe(start);
  });
  test('reset limpia el historial', () => {
    const a = historyReducer(start, { type: 'set', design: d(100) });
    expect(historyReducer(a, { type: 'reset', design: d(90) })).toEqual({ past: [], present: d(90), future: [] });
  });
});
