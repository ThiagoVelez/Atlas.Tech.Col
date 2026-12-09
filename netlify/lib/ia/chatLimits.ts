/**
 * Frenos de /api/chat. Los comparten la función de Netlify y el servidor de desarrollo, para que en
 * local se pruebe exactamente lo mismo que corre en producción.
 */
import { allowAll, createRateLimiter } from './rateLimit';
import { createSearchState } from './search';

export const createChatLimiters = () => {
  // Por visitante (IP) y global de la instancia.
  const allow = createRateLimiter(6, 60_000);
  const allowGlobal = createRateLimiter(60, 60_000);
  // Por cuenta: además del freno por IP, para que cambiar de red no sirva para saltarse el límite.
  const userPerMinute = createRateLimiter(8, 60_000);
  const userPerHour = createRateLimiter(80, 60 * 60_000);
  const allowUser = (key: string, now: number) => allowAll(now, [userPerMinute, key], [userPerHour, key]);
  // Búsqueda en internet: el cupo del buscador es mensual, así que su freno es más estricto.
  const searchPerIp = createRateLimiter(3, 60_000);
  const searchGlobal = createRateLimiter(20, 60_000);
  const allowSearch = (key: string, now: number) => allowAll(now, [searchPerIp, key], [searchGlobal, 'global']);
  // Estado de la búsqueda (pausa de Tavily tras un fallo), por instancia.
  const searchState = createSearchState();
  return { allow, allowGlobal, allowUser, allowSearch, searchState };
};
