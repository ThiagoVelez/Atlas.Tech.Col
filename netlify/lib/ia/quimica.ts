/**
 * Esmeralda en Química 3D: ficha técnica de una molécula reconocida y análisis de cualquier
 * estructura armada por la persona. El navegador solo manda datos químicos (fórmula, átomos,
 * enlaces); el mensaje para el modelo se arma aquí, así que no viaja texto libre.
 */
import type { AIRoute } from './handler';
import type { ChatMessage } from './validate';

const BOND_TYPES = ['single', 'double', 'triple', 'aromatic', 'ionic', 'coordinate'] as const;
const BOND_LABEL: Record<(typeof BOND_TYPES)[number], string> = {
  single: 'simples',
  double: 'dobles',
  triple: 'triples',
  aromatic: 'aromáticos',
  ionic: 'iónicos',
  coordinate: 'coordinados',
};
const MAX_COUNT = 300;

export const QUIMICA_SYSTEM_PROMPT = [
  'Eres Esmeralda, la IA de AtlasTechCol, profesora de química clara y rigurosa.',
  'Recibes los datos de una molécula armada en un simulador 3D educativo. Responde siempre en español, en Markdown,',
  'sin introducción ni despedida, con los títulos exactos que se te piden (## Título) y 1 a 3 frases por sección.',
  'Sé preciso: si no estás seguro de un dato, dilo. No inventes cifras. Usa fórmulas con subíndices normales (H2O).',
  'Nunca uses emojis ni emoticones. Máximo 170 palabras en total.',
].join(' ');

const FICHA_FORMAT =
  'Escribe la ficha técnica con estas secciones: ## Qué es, ## Dónde se encuentra, ## Para qué sirve, ## Dato curioso, ## Precauciones.';
const ANALISIS_FORMAT = [
  'Analiza la estructura con estas secciones: ## Qué podría ser (el nombre del compuesto si la fórmula y los enlaces',
  'corresponden a uno conocido; si no, explica por qué no es una molécula estable o qué le falta), ## Geometría y polaridad,',
  '## Usos (solo si es un compuesto real) y ## Seguridad.',
].join(' ');

type Result = ReturnType<AIRoute['validate']>;
const fail = (error: string): Result => ({ ok: false, error });

const clean = (value: unknown, max: number, pattern: RegExp) =>
  typeof value === 'string' && value.length <= max && pattern.test(value) ? value : null;

export const validateQuimicaBody = (raw: unknown): Result => {
  if (!raw || typeof raw !== 'object') return fail('La solicitud no tiene el formato esperado.');
  const body = raw as Record<string, unknown>;
  const mode = body.mode === 'ficha' || body.mode === 'analisis' ? body.mode : null;
  if (!mode) return fail('La solicitud no tiene el formato esperado.');

  // Fórmula: letras, números y subíndices (H₂O, C6H12O6); nombre: letras, espacios y signos comunes.
  const formula = clean(body.formula, 40, /^[A-Za-z0-9₀-₉()]+$/);
  if (!formula) return fail('La molécula no tiene una fórmula válida.');
  const name = body.name === undefined || body.name === '' ? null : clean(body.name, 80, /^[\p{L}\p{N} ,()'-]+$/u);
  if (body.name && !name) return fail('La solicitud no tiene el formato esperado.');
  if (mode === 'ficha' && !name) return fail('La ficha técnica necesita el nombre de la molécula.');

  const atoms = body.atoms && typeof body.atoms === 'object' ? (body.atoms as Record<string, unknown>) : {};
  const atomParts: string[] = [];
  for (const [symbol, count] of Object.entries(atoms).slice(0, 30)) {
    if (!/^[A-Z][a-z]?$/.test(symbol) || !Number.isInteger(count) || (count as number) < 1 || (count as number) > MAX_COUNT) {
      return fail('La solicitud no tiene el formato esperado.');
    }
    atomParts.push(`${symbol}: ${count}`);
  }
  if (!atomParts.length) return fail('Arma una molécula antes de pedir el análisis.');

  const bonds = body.bonds && typeof body.bonds === 'object' ? (body.bonds as Record<string, unknown>) : {};
  const bondParts: string[] = [];
  for (const type of BOND_TYPES) {
    const count = bonds[type];
    if (count === undefined || count === 0) continue;
    if (!Number.isInteger(count) || (count as number) < 0 || (count as number) > MAX_COUNT) return fail('La solicitud no tiene el formato esperado.');
    bondParts.push(`${count} ${BOND_LABEL[type]}`);
  }

  const lines = [
    name ? `Molécula reconocida por el simulador: ${name}` : 'Estructura armada libremente (el simulador no la reconoce).',
    `Fórmula: ${formula}`,
    `Átomos: ${atomParts.join(', ')}`,
    `Enlaces: ${bondParts.length ? bondParts.join(', ') : 'ninguno'}`,
    '',
    mode === 'ficha' ? FICHA_FORMAT : ANALISIS_FORMAT,
  ];
  const messages: ChatMessage[] = [{ role: 'user', content: lines.join('\n') }];
  return { ok: true, messages };
};

export const QUIMICA_ROUTE: AIRoute = {
  systemPrompt: QUIMICA_SYSTEM_PROMPT,
  validate: validateQuimicaBody,
  maxTokens: 500,
  reasoning: false,
  timeoutMs: 26_000,
  requireAuth: true,
  usageTool: 'quimica',
};
