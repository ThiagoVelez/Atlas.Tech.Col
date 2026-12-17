/**
 * Función de Netlify: POST /api/quimica-ia. Esmeralda describe y analiza moléculas en Química 3D.
 * Usa las mismas protecciones y la misma key que /api/chat (netlify/lib/ia/).
 */
import { handleChat } from '../lib/ia/handler';
import { QUIMICA_ROUTE } from '../lib/ia/quimica';
import { createRateLimiter } from '../lib/ia/rateLimit';
import { createDailyQuota } from '../lib/ia/dailyQuota';
import { createTokenQuota } from '../lib/ia/tokenQuota';

const allow = createRateLimiter(5, 60_000);
const allowGlobal = createRateLimiter(30, 60_000);
// Cupo diario compartido entre instancias (Supabase): 40 por visitante y 800 en total al día.
const dailyQuota = createDailyQuota(process.env, fetch, 'quimica', { perVisitor: 40, global: 800 });

const tokenQuota = createTokenQuota(process.env, fetch);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, dailyQuota, tokenQuota, now: Date.now }, QUIMICA_ROUTE);

export const config = { path: '/api/quimica-ia' };
