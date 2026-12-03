/**
 * Llamadas HTTP del sitio con dos protecciones:
 * 1. Sin duplicados: si se pide exactamente lo mismo mientras la primera petición sigue en curso
 *    (doble clic, Enter repetido, dos componentes a la vez), se reutiliza esa misma respuesta.
 * 2. Tiempo límite: si el servidor no responde, la petición se cancela en vez de quedar colgada.
 */
const inFlight = new Map<string, Promise<Response>>();

const DEFAULT_TIMEOUT_MS = 15_000;

export class RequestTimeoutError extends Error {
  constructor() {
    super('El servidor tardó demasiado en responder. Intenta de nuevo.');
    this.name = 'RequestTimeoutError';
  }
}

export const fetchOnce = (url: string, init: RequestInit = {}, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Response> => {
  const key = `${init.method ?? 'GET'} ${url} ${typeof init.body === 'string' ? init.body : ''}`;
  const pending = inFlight.get(key);
  // Cada llamador recibe su propia copia para poder leer el cuerpo de la respuesta.
  if (pending) return pending.then((r) => r.clone());

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const request = fetch(url, { ...init, signal: controller.signal })
    .catch((error: unknown) => {
      if (controller.signal.aborted) throw new RequestTimeoutError();
      throw error;
    })
    .finally(() => {
      window.clearTimeout(timer);
      inFlight.delete(key);
    });

  inFlight.set(key, request);
  return request.then((r) => r.clone());
};
