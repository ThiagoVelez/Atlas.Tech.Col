/**
 * Esmeralda en el Simulador de Neón Flex: dibuja carteles a partir de una descripción corta.
 * Atiende sin sesión, así que solo acepta un pedido breve (y, si hay, el diseño actual ya validado) y
 * el prompt la obliga a responder únicamente con el formato de trazos (ver neonSchema.ts).
 */
import { NEON_COLORS } from '../../../utils/neon/colors';
import type { AIRoute } from './handler';
import { draftFromWire, draftToWire } from './neonSchema';
import type { ChatMessage } from './validate';

export const NEON_SYSTEM_PROMPT = [
  'Eres Esmeralda, la IA de AtlasTechCol. Diseñas carteles de neón flex: dibujos de línea continua hechos con tubos de luz.',
  'Responde solo con JSON válido, sin texto antes ni después, sin Markdown, con esta forma exacta:',
  '{"trazos":[{"c":"color","p":[x1,y1,x2,y2,...]}],"textos":[{"t":"TEXTO","x":0,"y":0,"h":12,"c":"color","e":"recta"}]}.',
  'El lienzo mide 100 por 100: x crece hacia la derecha e y hacia abajo; usa enteros entre 0 y 100.',
  'Cada trazo es una línea continua de contorno, como se dobla el neón: dibujos simples y reconocibles, de 3 a 15 trazos, con 4 a 30 puntos cada uno; deja margen de 5 en los bordes.',
  'El texto va solo en "textos" (nunca lo dibujes con trazos): "x" e "y" son la esquina superior izquierda, "h" la altura de las mayúsculas (entre 6 y 25), "e" es "recta" o "cursiva".',
  'Calcula el ancho de cada texto como unas 0.9 por h por letra y que no se salga del lienzo.',
  `Colores permitidos ("c"), sin ningún otro: ${NEON_COLORS.map((c) => c.id).join(', ')}.`,
  'Si te dan el diseño actual, devuelve el diseño completo con los cambios pedidos.',
  'Si el pedido no es un cartel o un dibujo, responde {"trazos":[],"textos":[]}.',
  'Nunca uses emojis ni emoticones.',
].join(' ');

export const MIN_PROMPT_CHARS = 3;
export const MAX_PROMPT_CHARS = 300;

type Result = ReturnType<AIRoute['validate']>;
const FORMAT_ERROR = 'La solicitud no tiene el formato esperado.';
const fail = (error: string): Result => ({ ok: false, error });

export const validateNeonBody = (raw: unknown): Result => {
  if (!raw || typeof raw !== 'object') return fail(FORMAT_ERROR);
  const body = raw as Record<string, unknown>;
  if (typeof body.prompt !== 'string') return fail(FORMAT_ERROR);
  // Una sola línea: los saltos de línea se vuelven espacios; sin títulos ni bloques de código.
  const prompt = body.prompt.replace(/\s+/g, ' ').trim();
  if (prompt.length < MIN_PROMPT_CHARS) return fail('Describe el cartel que quieres, por ejemplo: un hotdog con letras rojas.');
  if (prompt.length > MAX_PROMPT_CHARS) return fail(`Describe el cartel en máximo ${MAX_PROMPT_CHARS} caracteres.`);
  if (/#|```/.test(prompt)) return fail(FORMAT_ERROR);

  const lines = [`Pedido del cliente: ${prompt}`];
  if (body.current !== undefined) {
    const draft = draftFromWire(body.current);
    if (!draft) return fail(FORMAT_ERROR);
    // Se re-serializa desde lo validado: solo viajan trazos, colores conocidos y textos cortos (máx. 6 de 40 caracteres).
    lines.push(`Diseño actual: ${JSON.stringify(draftToWire(draft))}`);
  }
  const messages: ChatMessage[] = [{ role: 'user', content: lines.join('\n') }];
  return { ok: true, messages };
};

export const NEON_ROUTE: AIRoute = {
  systemPrompt: NEON_SYSTEM_PROMPT,
  validate: validateNeonBody,
  maxTokens: 900,
  reasoning: false,
  timeoutMs: 26_000,
  requireAuth: false,
};
