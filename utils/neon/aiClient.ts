/** Pide a Esmeralda (/api/neon-ia) que dibuje el cartel y lo devuelve ya convertido en diseño. */
import { draftToDesign, draftToWire, designToDraft, parseAINeon } from '../../netlify/lib/ia/neonSchema';
import { streamAI } from '../ia/chatClient';
import type { NeonDesign } from './types';

export const NEON_AI_ENDPOINT = '/api/neon-ia';

export type NeonDrawingResult = { ok: true; design: NeonDesign; error?: undefined } | { ok: false; error: string; design?: undefined };

export const requestNeonDrawing = async (
  prompt: string,
  base: NeonDesign,
  modify: boolean,
  { signal, fetchImpl }: { signal?: AbortSignal; fetchImpl?: typeof fetch } = {},
): Promise<NeonDrawingResult> => {
  let text = '';
  let failed: string | null = null;
  const body = modify ? { prompt, current: draftToWire(designToDraft(base)) } : { prompt };
  await streamAI(NEON_AI_ENDPOINT, body, {
    signal,
    fetchImpl,
    onEvent: (event) => {
      if (event.type === 'content') text += event.text;
      else if (event.type === 'error') failed = event.message;
    },
  });
  if (failed) return { ok: false, error: failed };
  const parsed = parseAINeon(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  return { ok: true, design: draftToDesign(parsed.draft, base) };
};
