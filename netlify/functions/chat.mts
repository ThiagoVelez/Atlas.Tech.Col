/**
 * Función de Netlify: POST /api/chat. Solo conecta la petición con el manejador; la lógica y las
 * protecciones están en netlify/lib/ia/. La key se lee de las variables de entorno de Netlify.
 */
import { handleChat } from '../lib/ia/handler';
import { createRateLimiter } from '../lib/ia/rateLimit';

const allow = createRateLimiter(6, 60_000);
const allowGlobal = createRateLimiter(60, 60_000);
// Búsqueda en internet: el cupo del buscador es mensual, así que su freno es más estricto.
const searchPerIp = createRateLimiter(3, 60_000);
const searchGlobal = createRateLimiter(20, 60_000);
const allowSearch = (key: string, now: number) => searchPerIp(key, now) && searchGlobal('global', now);

export default (req: Request) =>
  handleChat(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, allowSearch, now: Date.now });

export const config = { path: '/api/chat' };
