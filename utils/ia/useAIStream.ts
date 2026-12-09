/**
 * Pide una respuesta a Esmeralda en una ruta de IA del sitio y la va mostrando mientras llega.
 * Guarda en memoria las respuestas completas por clave, para no gastar el cupo repitiendo la misma consulta.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { streamAI } from './chatClient';

const cache = new Map<string, string>();

export type AIStreamState = { text: string; busy: boolean; error: string | null };

export const useAIStream = (endpoint: string, key: string | null) => {
  const [state, setState] = useState<AIStreamState>(() => ({ text: (key && cache.get(key)) || '', busy: false, error: null }));
  const abortRef = useRef<AbortController | null>(null);

  // Otra molécula: se corta lo que estuviera llegando y se muestra lo guardado para la nueva, si existe.
  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState({ text: (key && cache.get(key)) || '', busy: false, error: null });
  }, [key]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(
    async (body: unknown) => {
      if (!key) return;
      const cached = cache.get(key);
      if (cached) return setState({ text: cached, busy: false, error: null });
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      let full = '';
      let failed: string | null = null;
      setState({ text: '', busy: true, error: null });
      await streamAI(endpoint, body, {
        signal: controller.signal,
        onEvent: (event) => {
          if (controller.signal.aborted) return;
          if (event.type === 'content') {
            full += event.text;
            setState({ text: full, busy: true, error: null });
          }
          if (event.type === 'error') failed = event.message;
        },
      });
      if (controller.signal.aborted) return;
      abortRef.current = null;
      if (full && !failed) cache.set(key, full);
      setState({ text: full, busy: false, error: failed });
    },
    [endpoint, key],
  );

  return { ...state, run };
};
