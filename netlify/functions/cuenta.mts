/** Función de Netlify: DELETE /api/cuenta. La persona elimina su cuenta (netlify/lib/cuenta/eliminar.ts). */
import { handleDeleteAccount } from '../lib/cuenta/eliminar';
import { createRateLimiter } from '../lib/ia/rateLimit';

const allow = createRateLimiter(5, 10 * 60_000);

export default (req: Request) => handleDeleteAccount(req, { env: process.env, fetchImpl: fetch, allow, now: Date.now });

export const config = { path: '/api/cuenta' };
