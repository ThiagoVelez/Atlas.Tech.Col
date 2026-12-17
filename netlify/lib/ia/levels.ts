/**
 * Niveles de intensidad de Esmeralda (como los "modos" de ChatGPT, Gemini o Claude). Cada nivel cambia
 * el largo y el detalle de la respuesta y cuánto pesa en el uso: los tokens que informa el proveedor se
 * multiplican por `weight` antes de sumarse al contador. Lo comparten el servidor y la página.
 *
 * Netlify corta las funciones a los 30 s, así que el nivel Alto no puede pedir respuestas mucho más
 * largas: gana detalle (hasta ~350 palabras) y, si se configura AI_MODEL_ALTO, un modelo más capaz.
 */
export type IALevel = 'bajo' | 'medio' | 'alto';

export type LevelConfig = {
  label: string;
  /** Una línea para el selector. */
  hint: string;
  /** Tope de tokens de la respuesta. */
  maxTokens: number;
  /** Multiplicador del uso: 0,5 gasta la mitad, 2 el doble. */
  weight: number;
  /** Instrucción extra para el modelo. */
  prompt: string;
};

export const LEVELS: Record<IALevel, LevelConfig> = {
  bajo: {
    label: 'Esmeralda Bajo',
    hint: 'Respuestas cortas y rápidas. Gasta la mitad de tokens.',
    maxTokens: 350,
    weight: 0.5,
    prompt: 'Nivel Bajo: responde en lo esencial, como máximo unas 80 palabras, sin introducciones.',
  },
  medio: {
    label: 'Esmeralda Medio',
    hint: 'Equilibrio entre detalle y uso. Gasto normal.',
    maxTokens: 700,
    weight: 1,
    prompt: 'Nivel Medio: sigue el largo indicado arriba.',
  },
  alto: {
    label: 'Esmeralda Alto',
    hint: 'Respuestas más completas y razonadas. Gasta el doble de tokens.',
    maxTokens: 950,
    weight: 2,
    prompt:
      'Nivel Alto: ignora el límite de 200 palabras; puedes usar hasta unas 350. Piensa el problema paso a paso antes de escribir, cubre los matices importantes, da ejemplos concretos y termina con una recomendación clara.',
  },
};

export const LEVEL_IDS = Object.keys(LEVELS) as IALevel[];
export const DEFAULT_LEVEL: IALevel = 'medio';

export const isLevel = (v: unknown): v is IALevel => typeof v === 'string' && (LEVEL_IDS as string[]).includes(v);

/** Tokens que cuentan en el uso para un nivel: nunca menos de 1 si hubo respuesta. */
export const weightedTokens = (tokens: number, level: IALevel) => (tokens > 0 ? Math.max(1, Math.ceil(tokens * LEVELS[level].weight)) : 0);
