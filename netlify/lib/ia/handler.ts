/**
 * Manejador de POST /api/chat: la única puerta entre la página y el modelo. La key vive solo aquí,
 * en el servidor, y solo viaja en la cabecera Authorization hacia AI_BASE_URL.
 */
import { createVerifyUser, type VerifyUser } from './auth';
import { DEFAULT_LEVEL, LEVELS, weightedTokens, type IALevel } from './levels';
import { readLimited } from './body';
import type { DailyQuota } from './dailyQuota';
import { exhausted, type TokenQuota, type UsageSnapshot, type UsageTool } from './tokenQuota';
import { allowedOrigins, readConfig } from './config';
import { buildSearchPrompt, searchWeb, type SearchResult, type SearchState } from './search';
import { encodeEvent, TIMEOUT_MESSAGE, translateStream, type ChatEvent } from './stream';
import { validateBody, type ChatMessage } from './validate';

/** Lo que cambia entre usos de la IA (chat, Filtro ATS): instrucciones, validación y tamaño de respuesta. */
export type AIRoute = {
  systemPrompt: string;
  validate: (
    raw: unknown,
  ) => { ok: true; messages: ChatMessage[]; search?: boolean; level?: IALevel; error?: undefined } | { ok: false; error: string; messages?: undefined };
  maxTokens: number;
  reasoning: boolean;
  /** Límite de tiempo propio de la ruta (si no, el de deps o 55 s). */
  timeoutMs?: number;
  /** Si puede buscar en internet antes de responder (solo el chat). */
  allowSearch?: boolean;
  /** Si exige una sesión de Supabase válida (cerrado por defecto: sin Supabase configurado responde 503). */
  requireAuth?: boolean;
  /** Herramienta para el uso en tokens (cupo de hoy y, en Esmeralda, de la semana). */
  usageTool?: UsageTool;
  /** Si acepta niveles de intensidad (Bajo, Medio, Alto): cambian el largo, el modelo y el peso en el uso. */
  levels?: boolean;
};

export const SYSTEM_PROMPT = [
  'Eres Esmeralda, la IA de AtlasTechCol, el asistente de Atlas Tech Col, una empresa colombiana que crea páginas web, aplicaciones y software a la medida.',
  'Responde siempre en español, con claridad y brevedad: como máximo unas 200 palabras. Si el tema da para más, resume lo esencial y ofrece ampliar una parte. Usa listas cuando ayuden.',
  'No inventes precios, plazos, garantías ni promesas de Atlas Tech Col: si te preguntan por eso, invita a escribir en atlastechcol.com/contacto.',
  'Si no sabes algo, dilo con honestidad.',
  'Nunca uses emojis ni emoticones.',
].join(' ');

export const MAX_BODY_BYTES = 64 * 1024;
// Netlify corta las funciones a los 30 s (medido en producción: el stream se cortaba a los 30,1 s).
// Sin razonamiento el modelo da ~20-25 tokens/s: 700 tokens (~250 palabras) caben con margen, y el
// límite propio de 26 s avisa a la persona antes de que Netlify corte sin explicación.
export const MAX_TOKENS = 700;
export const DEFAULT_TIMEOUT_MS = 26_000;

export type ChatDeps = {
  env: Record<string, string | undefined>;
  fetchImpl: typeof fetch;
  /** Freno por visitante (IP). */
  allow: (key: string, now: number) => boolean;
  /** Freno por cuenta (id de usuario), solo en rutas con requireAuth. */
  allowUser?: (key: string, now: number) => boolean;
  /** Verifica la sesión; si no se da, se usa Supabase Auth con deps.env y deps.fetchImpl. Solo para pruebas. */
  verifyUser?: VerifyUser;
  /** Freno global de la instancia. */
  allowGlobal: (key: string, now: number) => boolean;
  now: () => number;
  timeoutMs?: number;
  /** Freno de la búsqueda en internet (por visitante y global). Sin él, no se busca. */
  allowSearch?: (key: string, now: number) => boolean;
  /** Uso en tokens guardado en Supabase. Sin él (desarrollo local) no se cuenta. */
  tokenQuota?: TokenQuota | null;
  /** Cupo diario compartido entre instancias (IA públicas). Sin él, solo cuentan los frenos por minuto. */
  dailyQuota?: DailyQuota | null;
  /** Pausa de Tavily tras un fallo; se crea una vez por instancia. */
  searchState?: SearchState;
};

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

const jsonError = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });

const ndjson = (body: ReadableStream<Uint8Array>) =>
  new Response(body, {
    status: 200,
    headers: { ...SECURITY_HEADERS, 'Content-Type': 'application/x-ndjson; charset=utf-8' },
  });

/** Respuesta con un único error amable, en el mismo formato que una respuesta normal. */
const errorStream = (message: string) => {
  const events: ChatEvent[] = [{ type: 'error', message }, { type: 'done' }];
  return ndjson(
    new ReadableStream({
      start(controller) {
        events.forEach((e) => controller.enqueue(encodeEvent(e)));
        controller.close();
      },
    }),
  );
};

const timeCo = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { timeZone: 'America/Bogota', weekday: 'long', hour: 'numeric', minute: '2-digit' });

/** Sin cupo: el mensaje dice cuándo se restablece, y el uso va en la respuesta para el contador. */
const usageError = (over: 'day' | 'week', snap: UsageSnapshot) =>
  new Response(
    JSON.stringify({
      error:
        over === 'week'
          ? `Llegaste al límite de tokens de esta semana. Se restablece el ${timeCo(snap.week!.resetAt)}.`
          : `Llegaste al límite de tokens de hoy. Se restablece el ${timeCo(snap.day.resetAt)}.`,
      usage: snap,
    }),
    { status: 429, headers: { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } },
  );

const providerMessage = (status: number) => {
  // OpenRouter también responde 429 por el límite por minuto: no se manda al visitante a esperar hasta mañana.
  if (status === 429) return 'Se alcanzó el cupo gratuito de la IA. Intenta de nuevo en unos minutos; si sigue igual, vuelve mañana.';
  if (status === 401 || status === 403) return 'La IA no está bien configurada.';
  if (status === 404) return 'El modelo de IA no está disponible en este momento.';
  return 'La IA no respondió. Intenta de nuevo en un momento.';
};


const clientIp = (req: Request) =>
  req.headers.get('x-nf-client-connection-ip')?.trim() ||
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
  'local';

export const CHAT_ROUTE: AIRoute = {
  systemPrompt: SYSTEM_PROMPT,
  validate: validateBody,
  maxTokens: MAX_TOKENS,
  reasoning: false,
  allowSearch: true,
  requireAuth: true,
  usageTool: 'chat',
  levels: true,
};

/** Si dan más de esto para el modelo después de buscar, se le dejan igual unos segundos. */
const MIN_MODEL_TIMEOUT_MS = 1000;

export const handleChat = async (req: Request, deps: ChatDeps, route: AIRoute = CHAT_ROUTE): Promise<Response> => {
  if (req.method !== 'POST') return jsonError(405, 'Método no permitido.');

  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return jsonError(415, 'La solicitud debe ser JSON.');
  }

  const origin = req.headers.get('origin');
  // Se acepta el mismo dominio que atiende la función (incluye las vistas previas de Netlify) y los configurados.
  const sameOrigin = new URL(req.url).origin;
  if (!origin || (origin !== sameOrigin && !allowedOrigins(deps.env).includes(origin))) {
    return jsonError(403, 'Origen no permitido.');
  }

  const config = readConfig(deps.env);
  if (!config) return jsonError(503, 'La IA no está configurada todavía.');

  const now = deps.now();
  if (!deps.allow(clientIp(req), now) || !deps.allowGlobal('global', now)) {
    return jsonError(429, 'Vas muy rápido. Espera un minuto y vuelve a escribir.');
  }

  if (deps.dailyQuota) {
    const quota = await deps.dailyQuota(clientIp(req));
    if (quota === 'over') return jsonError(429, 'Se acabó el cupo de hoy para esta herramienta. Vuelve mañana.');
    if (quota === 'error') return jsonError(503, 'La IA no está disponible en este momento. Intenta de nuevo en unos minutos.');
  }

  // Esmeralda solo atiende a cuentas: la sesión se confirma con Supabase en el servidor, antes de leer
  // el cuerpo, de buscar en internet o de llamar al modelo.
  let userId: string | undefined;
  if (route.requireAuth) {
    const auth = await (deps.verifyUser ?? createVerifyUser(deps.env, deps.fetchImpl))(req);
    if (!auth.ok) {
      return auth.status === 503
        ? jsonError(503, 'No pudimos verificar tu sesión en este momento. Intenta de nuevo en unos minutos.')
        : jsonError(401, 'Inicia sesión o regístrate gratis para usar la IA.');
    }
    if (deps.allowUser && !deps.allowUser(auth.userId, now)) {
      return jsonError(429, 'Vas muy rápido. Espera un minuto y vuelve a escribir.');
    }
    userId = auth.userId;
  }

  // Uso en tokens: si ya se gastó el cupo de hoy (o de la semana en Esmeralda), no se llama al modelo.
  let usageBucket: string | null = null;
  let usageBefore: UsageSnapshot | null = null;
  if (route.usageTool && deps.tokenQuota) {
    try {
      const bucket = await deps.tokenQuota.bucket(route.usageTool, { userId, ip: clientIp(req) });
      const snap = await deps.tokenQuota.snapshot(route.usageTool, bucket);
      if (snap !== 'missing') {
        const over = exhausted(snap);
        if (over) return usageError(over, snap);
        usageBucket = bucket;
        usageBefore = snap;
      } else console.warn('[ia] falta la migración 20260106 en Supabase: el uso en tokens no se cuenta');
    } catch {
      console.warn('[ia] no se pudo revisar el uso en tokens');
      return jsonError(503, 'La IA no está disponible en este momento. Intenta de nuevo en unos minutos.');
    }
  }

  const raw = await readLimited(req, MAX_BODY_BYTES);
  if (raw === null) return jsonError(413, 'El mensaje es demasiado largo.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return jsonError(400, 'La solicitud no tiene el formato esperado.');
  }
  const body = route.validate(parsed);
  if (!body.ok) return jsonError(400, body.error);

  // Búsqueda en internet: antes de llamar al modelo, y su tiempo se descuenta del límite del modelo.
  let search: SearchResult | null = null;
  let searchMs = 0;
  if (route.allowSearch && body.search && deps.allowSearch) {
    if (deps.allowSearch(clientIp(req), now)) {
      const lastQuestion = body.messages[body.messages.length - 1].content;
      search = await searchWeb(lastQuestion, { env: deps.env, fetchImpl: deps.fetchImpl, state: deps.searchState, signal: req.signal });
      searchMs = Math.max(0, deps.now() - now);
      // Si el visitante se fue mientras se buscaba, no se gasta una llamada al modelo.
      if (req.signal.aborted) return new Response(null, { status: 499 });
    } else {
      search = { provider: 'none', items: [] };
    }
  }

  const level: IALevel | null = route.levels ? (body.level ?? DEFAULT_LEVEL) : null;
  const levelConfig = level ? LEVELS[level] : null;
  // El nivel Alto puede usar un modelo más capaz si se configura (AI_MODEL_ALTO); si falla, siguen los de siempre.
  const altoModel = level === 'alto' ? deps.env.AI_MODEL_ALTO?.trim() : '';
  const models = altoModel ? [...new Set([altoModel, config.model, ...config.fallbacks])].slice(0, 3) : [config.model, ...config.fallbacks];

  const controller = new AbortController();
  let timedOut = false;
  const baseTimeout = deps.timeoutMs ?? route.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Math.max(baseTimeout - searchMs, MIN_MODEL_TIMEOUT_MS));
  const siteUrl = deps.env.SITE_URL || deps.env.URL;

  /** Llama al modelo: devuelve el stream ya traducido o el mensaje de error para el visitante. */
  const callModel = async (): Promise<{ stream: ReadableStream<Uint8Array> } | { error: string }> => {
  let upstream: Response;
  try {
    upstream = await deps.fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        ...(siteUrl ? { 'HTTP-Referer': siteUrl } : {}),
        'X-OpenRouter-Title': 'AtlasTechCol',
      },
      body: JSON.stringify({
        model: models[0],
        ...(models.length > 1 ? { models } : {}),
        messages: [
          { role: 'system', content: route.systemPrompt },
          ...(search ? [{ role: 'system', content: buildSearchPrompt(search) }] : []),
          ...(levelConfig ? [{ role: 'system', content: levelConfig.prompt }] : []),
          ...body.messages,
        ],
        stream: true,
        // OpenRouter informa los tokens gastados en el último fragmento (para el contador de uso).
        ...(config.baseUrl.includes('openrouter.ai') ? { usage: { include: true } } : {}),
        max_tokens: levelConfig?.maxTokens ?? route.maxTokens,
        reasoning: { enabled: route.reasoning },
      }),
    });
  } catch {
    clearTimeout(timer);
    // Nunca se registra el error original: podría incluir datos de la petición.
    console.warn(controller.signal.aborted ? '[ia] el proveedor tardó demasiado' : '[ia] no se pudo contactar al proveedor');
    return { error: TIMEOUT_MESSAGE };
  }

  if (!upstream.ok || !upstream.body) {
    clearTimeout(timer);
    upstream.body?.cancel().catch(() => {});
    console.warn(
      upstream.status === 401 || upstream.status === 403
        ? `[ia] el proveedor rechazó la key (${upstream.status}): key inválida o revocada`
        : `[ia] el proveedor respondió ${upstream.status}`,
    );
    return { error: providerMessage(upstream.status) };
  }

  // El límite de tiempo deja de correr cuando la respuesta termina.
  const stopTimer = new TransformStream<Uint8Array, Uint8Array>({ flush: () => clearTimeout(timer) });
  const promptChars =
    route.systemPrompt.length + (levelConfig?.prompt.length ?? 0) + (search ? buildSearchPrompt(search).length : 0) + body.messages.reduce((n, m) => n + m.content.length, 0);
  const translated = translateStream(upstream.body, {
    isTimedOut: () => timedOut,
    promptChars,
    onUsage: async (raw) => {
      if (!usageBucket || !usageBefore || !deps.tokenQuota) return null;
      // Cada nivel pesa distinto: Bajo cuenta la mitad de los tokens y Alto el doble.
      const tokens = level ? weightedTokens(raw, level) : raw;
      try {
        await deps.tokenQuota.add(usageBucket, tokens);
      } catch {
        console.warn('[ia] no se pudo guardar el uso en tokens');
      }
      const b = usageBefore;
      return {
        type: 'usage',
        usage: { ...b, day: { ...b.day, used: b.day.used + tokens }, ...(b.week ? { week: { ...b.week, used: b.week.used + tokens } } : {}) },
      };
    },
    // Si el visitante corta, se cancela la llamada al proveedor y se detiene el reloj.
    onCancel: () => {
      clearTimeout(timer);
      controller.abort();
    },
  });
  return { stream: translated.pipeThrough(stopTimer) };
  };

  if (!search) {
    const result = await callModel();
    return 'error' in result ? errorStream(result.error) : ndjson(result.stream);
  }

  // Con búsqueda, las fuentes (solo título y enlace) salen de inmediato, mientras el modelo empieza:
  // así la página deja de decir "Buscando en internet…" apenas termina la búsqueda.
  const sources = encodeEvent({
    type: 'sources',
    provider: search.provider,
    items: search.items.map(({ title, url }) => ({ title, url })),
  });
  const model = callModel();
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let finished = false;
  return ndjson(
    new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(sources);
      },
      async pull(c) {
        if (!reader) {
          const result = await model;
          if (finished) return;
          if ('error' in result) {
            c.enqueue(encodeEvent({ type: 'error', message: result.error }));
            c.enqueue(encodeEvent({ type: 'done' }));
            finished = true;
            c.close();
            return;
          }
          reader = result.stream.getReader();
        }
        const { value, done } = await reader.read();
        if (done) {
          finished = true;
          c.close();
        } else c.enqueue(value);
      },
      cancel(reason) {
        finished = true;
        // Si el visitante corta antes de que el modelo responda, se cancela la llamada y el reloj.
        clearTimeout(timer);
        controller.abort();
        return reader?.cancel(reason);
      },
    }),
  );
};
