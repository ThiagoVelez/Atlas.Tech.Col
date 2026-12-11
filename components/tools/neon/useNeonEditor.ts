/**
 * Estado de Neón Studio 3D: el diseño con deshacer/rehacer, la herramienta y el color
 * activos, y el guardado automático en el navegador (medio segundo después de cada cambio).
 */
import { useCallback, useEffect, useReducer, useState } from 'react';
import { emptyDesign } from '../../../utils/neon/colors';
import { hasElement } from '../../../utils/neon/edit';
import { historyReducer, type History } from '../../../utils/neon/history';
import { loadDesign, saveDesign } from '../../../utils/neon/storage';
import type { NeonColorId, NeonDesign, TextStyle } from '../../../utils/neon/types';
import type { TraceMode, TraceSensitivity } from '../../../utils/neon/image';

export type Tool = 'lapiz' | 'linea' | 'texto' | 'seleccionar' | 'curvas' | 'pintar' | 'borrar' | 'calcar';

const initial = (): History => {
  let design: NeonDesign | null = null;
  try {
    design = loadDesign(window.localStorage);
  } catch {
    design = null;
  }
  return { past: [], present: design ?? emptyDesign(), future: [] };
};

const ASSIST_KEY = 'atlastech:neon:asistente';

export const newElementId = () => Math.random().toString(36).slice(2, 10);

export const useNeonEditor = () => {
  const [history, dispatch] = useReducer(historyReducer, undefined, initial);
  const [tool, setTool] = useState<Tool>('lapiz');
  const [color, setColor] = useState<NeonColorId>('rosado');
  const [textStyle, setTextStyle] = useState<TextStyle>('recta');
  const [textSize, setTextSize] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Letras del texto o partes del ícono seleccionados (para pintarlas o cambiarles la fuente).
  const [parts, setParts] = useState<number[]>([]);
  // Cuánto se oscurece la foto del acrílico del cliente en el tablero (solo para ver mejor el neón).
  const [photoDim, setPhotoDim] = useState(0.3);
  // Asistente de trazo: endereza rectas, hace círculos perfectos y une trazos con esquinas suaves.
  const [assist, setAssistState] = useState(() => {
    try {
      return window.localStorage.getItem(ASSIST_KEY) !== 'no';
    } catch {
      return true;
    }
  });
  const setAssist = useCallback((on: boolean) => {
    setAssistState(on);
    try {
      window.localStorage.setItem(ASSIST_KEY, on ? 'si' : 'no');
    } catch {
      /* sin almacenamiento: vale para esta visita */
    }
  }, []);
  // Calcar una zona de la foto: qué tan parecido debe ser el color y dónde va el tubo.
  const [traceSensitivity, setTraceSensitivity] = useState<TraceSensitivity>('normal');
  const [traceMode, setTraceMode] = useState<TraceMode>('auto');
  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    setParts([]);
  }, []);
  const design = history.present;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        saveDesign(window.localStorage, design);
      } catch {
        /* sin almacenamiento disponible: el diseño sigue en pantalla */
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [design]);

  const set = useCallback((d: NeonDesign) => dispatch({ type: 'set', design: d }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const reset = useCallback((d: NeonDesign) => dispatch({ type: 'reset', design: d }), []);

  // Si el elemento seleccionado desaparece (deshacer, borrar), se quita la selección.
  useEffect(() => {
    if (selectedId && !hasElement(design, selectedId)) select(null);
  }, [design, selectedId, select]);

  return {
    design,
    set,
    assist,
    setAssist,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    tool,
    setTool,
    color,
    setColor,
    textStyle,
    setTextStyle,
    textSize,
    setTextSize,
    selectedId,
    select,
    parts,
    setParts,
    photoDim,
    setPhotoDim,
    traceSensitivity,
    setTraceSensitivity,
    traceMode,
    setTraceMode,
  };
};

export type NeonEditor = ReturnType<typeof useNeonEditor>;
