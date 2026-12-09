import { supabase } from './supabase';

/**
 * Cierra la sesión en todos los dispositivos y borra el rastro local. Si la red falla, igual se
 * limpia la sesión de este navegador: quien cierra sesión no debe quedar con el token guardado.
 */
export const signOutAndClear = async (): Promise<void> => {
  if (!supabase) return;
  try {
    const { error } = await supabase.auth.signOut();
    if (error) await supabase.auth.signOut({ scope: 'local' });
  } catch {
    /* sin conexión: se limpia solo lo local, abajo */
  }
  try {
    // supabase-js guarda la sesión en localStorage bajo "sb-<proyecto>-auth-token".
    for (const key of Object.keys(window.localStorage)) if (key.startsWith('sb-') && key.includes('-auth-token')) window.localStorage.removeItem(key);
  } catch {
    /* almacenamiento bloqueado por el navegador */
  }
};
