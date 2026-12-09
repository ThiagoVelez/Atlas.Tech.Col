/**
 * Función de Netlify: POST /api/ats-ia. Esmeralda sugiere mejoras para una hoja de vida del Filtro ATS.
 * Usa las mismas protecciones y la misma key que /api/chat (netlify/lib/ia/), con un freno más estricto.
 */
import { handleChat } from '../lib/ia/handler';
import { ATS_ROUTE } from '../lib/ia/ats';
import { createRateLimiter } from '../lib/ia/rateLimit';

const allow = createRateLimiter(3, 10 * 60_000);
const allowGlobal = createRateLimiter(20, 60_000);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, now: Date.now }, ATS_ROUTE);

export const config = { path: '/api/ats-ia' };
