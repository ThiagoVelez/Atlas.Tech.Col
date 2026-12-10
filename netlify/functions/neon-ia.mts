/**
 * Función de Netlify: POST /api/neon-ia. Esmeralda dibuja carteles en el Simulador de Neón Flex.
 * No pide sesión: la protegen el límite por visitante y el global, y que solo responde trazos.
 */
import { handleChat } from '../lib/ia/handler';
import { NEON_ROUTE } from '../lib/ia/neon';
import { createRateLimiter } from '../lib/ia/rateLimit';

const allow = createRateLimiter(5, 60_000);
const allowGlobal = createRateLimiter(30, 60_000);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, now: Date.now }, NEON_ROUTE);

export const config = { path: '/api/neon-ia' };
