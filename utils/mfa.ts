/**
 * Verificación en dos pasos (TOTP) con Supabase Auth: Google Authenticator, Microsoft Authenticator
 * o cualquier app compatible. La clave secreta de cada QR la genera el servidor de Supabase al azar
 * (generador criptográfico) y el código de 6 dígitos se comprueba en el servidor, nunca en la página.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

/** 'ok': entró con los dos pasos. 'verify': ya tiene app vinculada, falta el código. 'enroll': falta vincular la app. */
export type MfaStep = 'ok' | 'verify' | 'enroll';

/** El QR se cambia por uno nuevo (otra clave al azar) cada minuto mientras no se use. */
export const QR_LIFETIME_S = 60;

export const ISSUER = 'AtlasTechCol';

/** Deja solo dígitos (las apps muestran "123 456") y como máximo 6. */
export const cleanCode = (raw: string) => raw.replace(/\D/g, '').slice(0, 6);
export const isValidCode = (code: string) => /^\d{6}$/.test(code);

/** Segundos que le quedan al QR actual. */
export const secondsLeft = (createdAt: number, now: number) => Math.max(0, Math.ceil(QR_LIFETIME_S - (now - createdAt) / 1000));

/** Qué le falta a la sesión actual según su nivel de seguridad (lo dice el propio token). */
export const mfaStep = async (client: SupabaseClient): Promise<MfaStep> => {
  const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) return 'enroll';
  if (data.currentLevel === 'aal2') return 'ok';
  return data.nextLevel === 'aal2' ? 'verify' : 'enroll';
};

/**
 * supabase-js entrega el QR como `data:image/svg+xml;utf-8,<svg ...>` sin codificar: un `#` del SVG
 * (los colores) corta la dirección y la imagen sale rota. Se codifica para que siempre se vea.
 */
export const qrImageSrc = (qr: string): string => {
  const svgAt = qr.indexOf('<');
  if (svgAt < 0) return qr;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr.slice(svgAt))}`;
};

export type Enrollment = { factorId: string; qr: string; secret: string; createdAt: number };

/** Borra las vinculaciones que se empezaron y no se terminaron (QR viejos que ya no sirven). */
const dropPending = async (client: SupabaseClient) => {
  const { data } = await client.auth.mfa.listFactors();
  const pending = (data?.all ?? []).filter((f) => f.factor_type === 'totp' && f.status !== 'verified');
  await Promise.all(pending.map((f) => client.auth.mfa.unenroll({ factorId: f.id }).catch(() => null)));
};

/** Pide un QR nuevo (con una clave nueva al azar) y anula los anteriores sin terminar. */
export const newEnrollment = async (client: SupabaseClient): Promise<Enrollment> => {
  await dropPending(client);
  const { data, error } = await client.auth.mfa.enroll({
    factorType: 'totp',
    issuer: ISSUER,
    // Nombre único: Supabase no deja dos vinculaciones con el mismo nombre.
    friendlyName: `${ISSUER} ${new Date().toISOString()}`,
  });
  if (error || !data) throw error ?? new Error('enroll');
  return { factorId: data.id, qr: qrImageSrc(data.totp.qr_code), secret: data.totp.secret, createdAt: Date.now() };
};

/** La app ya vinculada (para pedir solo el código al iniciar sesión). */
export const verifiedFactorId = async (client: SupabaseClient): Promise<string | null> => {
  const { data } = await client.auth.mfa.listFactors();
  return data?.totp?.find((f) => f.status === 'verified')?.id ?? null;
};

/** Comprueba el código en el servidor; si es correcto la sesión pasa a tener los dos pasos (aal2). */
export const verifyCode = async (client: SupabaseClient, factorId: string, code: string): Promise<void> => {
  const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) throw error;
};

/** Nivel de seguridad que dice un JWT de Supabase (sin comprobar la firma: úsese solo con un token ya validado). */
export const tokenAal = (token: string): string | null => {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return typeof json?.aal === 'string' ? json.aal : null;
  } catch {
    return null;
  }
};
