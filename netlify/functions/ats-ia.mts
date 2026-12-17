/**
 * Función de Netlify: POST /api/ats-ia. Esmeralda sugiere mejoras para una hoja de vida del Filtro ATS.
 * Usa las mismas protecciones y la misma key que /api/chat (netlify/lib/ia/), con un freno más estricto.
 */
import { handleChat } from '../lib/ia/handler';
import { ATS_ROUTE } from '../lib/ia/ats';
import { createRateLimiter } from '../lib/ia/rateLimit';
import { createDailyQuota } from '../lib/ia/dailyQuota';
import { createTokenQuota } from '../lib/ia/tokenQuota';

const allow = createRateLimiter(3, 10 * 60_000);
const allowGlobal = createRateLimiter(20, 60_000);
// Cupo diario compartido entre instancias (Supabase): 10 por visitante y 300 en total al día.
const dailyQuota = createDailyQuota(process.env, fetch, 'ats', { perVisitor: 10, global: 300 });

const tokenQuota = createTokenQuota(process.env, fetch);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, dailyQuota, tokenQuota, now: Date.now }, ATS_ROUTE);

export const config = { path: '/api/ats-ia' };
