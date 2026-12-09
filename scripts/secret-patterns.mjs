/**
 * Detecta keys (IA, buscador, Resend, Supabase) en un texto. Lo usan el guardia del repositorio (check-secrets.mjs) y el del
 * build (vite.config.ts). Devuelve qué tipo de secreto encontró, nunca su valor.
 */
const PATTERNS = [
  { name: 'key de OpenRouter', regex: /sk-or-v1-[a-f0-9]{32,}/g },
  { name: 'key estilo sk- (OpenAI y otros)', regex: /(?<![A-Za-z0-9_-])sk-(?!or-v1-[a-f0-9]{32})[A-Za-z0-9_-]{32,}/g },
  { name: 'key de Tavily (buscador)', regex: /(?<![A-Za-z0-9_-])tvly-[A-Za-z0-9_-]{20,}/g },
  { name: 'key de Resend', regex: /(?<![A-Za-z0-9_-])re_[A-Za-z0-9]+_[A-Za-z0-9]{20,}/g },
  { name: 'key secreta de Supabase', regex: /(?<![A-Za-z0-9_-])sb_secret_[A-Za-z0-9_-]{16,}/g },
];

const MIN_KNOWN_LENGTH = 16;

/**
 * @param {string} text
 * @param {(string | undefined)[]} [known] valores exactos a buscar (por ejemplo, el de AI_API_KEY)
 * @returns {string[]} un nombre por cada secreto encontrado
 */
export const findSecrets = (text, known = []) => {
  const found = [];
  for (const { name, regex } of PATTERNS) {
    for (const _ of text.matchAll(regex)) found.push(name);
  }
  for (const value of known) {
    if (typeof value !== 'string' || value.length < MIN_KNOWN_LENGTH) continue;
    let index = text.indexOf(value);
    while (index !== -1) {
      found.push('valor de una variable secreta');
      index = text.indexOf(value, index + value.length);
    }
  }
  return found;
};
