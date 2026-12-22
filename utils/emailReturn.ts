/**
 * Vuelta desde el enlace de un correo de Supabase (confirmar la cuenta o recuperar la contraseña).
 * Si el enlace se abre en el mismo navegador donde se pidió, Supabase abre la sesión y quita el código de la
 * dirección. Si se abre en otro, el código se queda ahí y no hay sesión: hay que explicar cómo seguir.
 */
export type EmailReturn = 'opened' | 'expired';

export const emailReturn = (search: string): EmailReturn | null => {
  const params = new URLSearchParams(search);
  if (params.has('error_code') || params.has('error')) return 'expired';
  return params.has('code') ? 'opened' : null;
};
