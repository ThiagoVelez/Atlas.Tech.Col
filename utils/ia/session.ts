import { supabase } from '../supabase';

/** Token de la sesión abierta en este navegador, o null si no hay (o el sitio no tiene cuentas). */
export const sessionToken = async (): Promise<string | null> => {
  try {
    return (await supabase?.auth.getSession())?.data.session?.access_token ?? null;
  } catch {
    return null;
  }
};
