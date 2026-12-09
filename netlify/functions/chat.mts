/**
 * Función de Netlify: POST /api/chat. Solo conecta la petición con el manejador; la lógica y las
 * protecciones están en netlify/lib/ia/. La key se lee de las variables de entorno de Netlify.
 * Exige una sesión de Supabase válida (Authorization: Bearer) y frena por IP y por cuenta.
 */
import { handleChat } from '../lib/ia/handler';
import { createChatLimiters } from '../lib/ia/chatLimits';

const limiters = createChatLimiters();

export default (req: Request) => handleChat(req, { env: process.env, fetchImpl: fetch, ...limiters, now: Date.now });

export const config = { path: '/api/chat' };
