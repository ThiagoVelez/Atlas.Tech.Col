/**
 * Captcha ALTCHA (código abierto) del registro. El reto lo crea y lo comprueba la base de datos de Supabase
 * (supabase/migrations/20260108000000_captcha_registro.sql): no intervienen terceros.
 */
import type { Challenge, Payload } from 'altcha/types';
import { supabase } from './supabase';

/** Reto nuevo, o null si la migración aún no se ha ejecutado (el registro funciona entonces sin captcha). */
export const fetchChallenge = async (): Promise<Challenge | null> => {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('altcha_challenge');
  if (error?.code === 'PGRST202') return null;
  if (error || !data) throw new Error('altcha');
  return data as Challenge;
};

/**
 * Solución compacta "nonce.vence.contador.firma": viaja en los datos del registro y conviene que sea corta.
 * El vencimiento no se le da al widget: lo compararía con el reloj del visitante, que puede estar mal puesto.
 */
export const compactSolution = (payload: string, expiresAt: number | undefined): string | null => {
  try {
    const { challenge, solution } = JSON.parse(atob(payload)) as Payload;
    const token = `${challenge.parameters.nonce}.${expiresAt}.${solution.counter}.${challenge.signature}`;
    return /^[0-9a-f]{32}\.\d{10}\.\d{1,7}\.[0-9a-f]{64}$/.test(token) ? token : null;
  } catch {
    return null;
  }
};

/** El rechazo de la base de datos cuando la solución falta, venció o no es válida. */
export const isCaptchaError = (message: string) => /captcha/i.test(message);
