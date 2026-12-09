/**
 * Cliente de Supabase para el navegador. Usa solo la URL del proyecto y la clave PUBLICABLE
 * (VITE_SUPABASE_PUBLISHABLE_KEY): es pública por diseño y la protección real son las políticas RLS
 * de supabase/migrations. La clave secreta (SUPABASE_SECRET_KEY) nunca va aquí.
 * Sin esas variables el sitio funciona igual, pero sin cuentas ni historial guardado.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

// PKCE: los enlaces de correo (confirmar, recuperar contraseña) traen un código de un solo uso en lugar
// del token de sesión en la dirección, que podría quedar en el historial o en registros.
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;
export const isSupabaseConfigured = supabase !== null;
