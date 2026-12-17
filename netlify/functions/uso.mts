/**
 * Función de Netlify: GET /api/uso. El contador de uso de la IA (tokens de hoy y de la semana).
 */
import { handleUsage } from '../lib/ia/usage';
import { createRateLimiter } from '../lib/ia/rateLimit';
import { createTokenQuota } from '../lib/ia/tokenQuota';

const allow = createRateLimiter(30, 60_000);
const tokenQuota = createTokenQuota(process.env, fetch);

export default (req: Request) => handleUsage(req, { env: process.env, fetchImpl: fetch, tokenQuota, allow, now: Date.now });

export const config = { path: '/api/uso' };
