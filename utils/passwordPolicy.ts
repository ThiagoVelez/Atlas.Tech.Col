/**
 * Política de contraseña del registro y del cambio de contraseña. Es la primera barrera (en el
 * navegador); la segunda es la configuración de Auth en el panel de Supabase (longitud mínima y
 * protección contra contraseñas filtradas), que es la que el servidor aplica de verdad.
 */
export const MIN_PASSWORD = 12;
export const MAX_PASSWORD = 72; // Límite de Supabase Auth (bcrypt).

// Las más repetidas en filtraciones, y variantes largas típicas. Comparación en minúsculas y sin separadores.
const COMMON = [
  'password', 'contrasena', 'contraseña', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'abcdefgh',
  'iloveyou', 'letmein', 'welcome', 'admin', 'colombia', 'atlastech', 'atlastechcol', 'esmeralda',
  'bienvenido', 'football', 'futbol', 'monkey', 'dragon', 'master', 'superman', 'abc123',
];

/** Casi todo son pares consecutivos (123456789012, abcdefghijkl, 987654321098): una secuencia, no una clave. */
const isSequence = (value: string) => {
  const codes = [...value.toLowerCase()].map((c) => c.codePointAt(0) ?? 0);
  const steps = codes.slice(1).map((c, i) => c - codes[i]);
  return steps.filter((d) => Math.abs(d) === 1).length / steps.length >= 0.8;
};

/** Devuelve el motivo por el que la contraseña no sirve, o null si cumple. */
export const passwordProblem = (password: string, email = ''): string | null => {
  if (password.length < MIN_PASSWORD) return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`;
  if (password.length > MAX_PASSWORD) return `La contraseña admite hasta ${MAX_PASSWORD} caracteres.`;
  if (new Set(password).size < 5) return 'La contraseña es demasiado repetitiva. Usa más variedad de caracteres.';
  if (isSequence(password)) return 'La contraseña no puede ser una secuencia como 123456789012 o abcdefghijkl.';
  const plain = password.toLowerCase().replace(/[^a-z0-9ñáéíóú]/g, '');
  if (COMMON.some((word) => plain === word || (word.length >= 8 && plain.startsWith(word) && plain.length <= word.length + 4))) {
    return 'Esa contraseña es muy común. Elige una que sea difícil de adivinar.';
  }
  const local = email.trim().toLowerCase().split('@')[0] ?? '';
  if (local.length >= 4 && password.toLowerCase().includes(local)) return 'La contraseña no debe contener tu correo.';
  return null;
};
