/**
 * Función de Netlify: POST /api/quimica-ia. Esmeralda describe y analiza moléculas en Química 3D.
 * Usa las mismas protecciones y la misma key que /api/chat (netlify/lib/ia/).
 */
import { handleChat } from '../lib/ia/handler';
import { QUIMICA_ROUTE } from '../lib/ia/quimica';
import { createRateLimiter } from '../lib/ia/rateLimit';

const allow = createRateLimiter(5, 60_000);
const allowGlobal = createRateLimiter(30, 60_000);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, now: Date.now }, QUIMICA_ROUTE);

export const config = { path: '/api/quimica-ia' };
