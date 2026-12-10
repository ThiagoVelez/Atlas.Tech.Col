/** Historial del tablero para deshacer y rehacer (hasta 50 pasos). */
import type { NeonDesign } from './types';

export type History = { past: NeonDesign[]; present: NeonDesign; future: NeonDesign[] };
export type HistoryAction =
  | { type: 'set'; design: NeonDesign }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; design: NeonDesign };

const MAX_PAST = 50;

export const historyReducer = (state: History, action: HistoryAction): History => {
  switch (action.type) {
    case 'set':
      return { past: [...state.past, state.present].slice(-MAX_PAST), present: action.design, future: [] };
    case 'undo':
      if (!state.past.length) return state;
      return { past: state.past.slice(0, -1), present: state.past[state.past.length - 1], future: [state.present, ...state.future] };
    case 'redo':
      if (!state.future.length) return state;
      return { past: [...state.past, state.present], present: state.future[0], future: state.future.slice(1) };
    case 'reset':
      return { past: [], present: action.design, future: [] };
  }
};
