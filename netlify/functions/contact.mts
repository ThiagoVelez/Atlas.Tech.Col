/**
 * Función de Netlify: POST /api/contact (formulario de contacto). Solo conecta la petición con el
 * manejador; la lógica está en netlify/lib/contact/. Las claves se leen de las variables de entorno.
 */
import { handleContact } from '../lib/contact/handler';
import { createRateLimiter } from '../lib/ia/rateLimit';

// Por visitante: 3 mensajes cada 10 minutos. Global: 30 cada 10 minutos por instancia.
const allow = createRateLimiter(3, 10 * 60_000);
const allowGlobal = createRateLimiter(30, 10 * 60_000);

export default (req: Request) => handleContact(req, { env: process.env, fetchImpl: fetch, allow, allowGlobal, now: Date.now });

export const config = { path: '/api/contact' };
