/**
 * Función de Netlify: POST /api/neon-ia. Esmeralda dibuja carteles en Neón Studio 3D.
 * No pide sesión: la protegen el límite por visitante y el global, y que solo responde trazos.
 */
import { handleChat } from '../lib/ia/handler';
import { NEON_ROUTE } from '../lib/ia/neon';
import { createRateLimiter } from '../lib/ia/rateLimit';
import { createDailyQuota } from '../lib/ia/dailyQuota';
import { createTokenQuota } from '../lib/ia/tokenQuota';

const allow = createRateLimiter(5, 60_000);
const allowGlobal = createRateLimiter(30, 60_000);
// Cupo diario compartido entre instancias (Supabase): 30 por visitante y 600 en total al día.
const dailyQuota = createDailyQuota(process.env, fetch, 'neon', { perVisitor: 30, global: 600 });

const tokenQuota = createTokenQuota(process.env, fetch);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, dailyQuota, tokenQuota, now: Date.now }, NEON_ROUTE);

export const config = { path: '/api/neon-ia' };
