/**
 * Freno de ventana deslizante en memoria. En Netlify cada instancia tiene el suyo, así que es
 * imperfecto, pero corta el abuso obvio; el tope real es el cupo del proveedor.
 */
export type RateLimiter = ((key: string, now: number) => boolean) & {
  /** Dice si hay cupo sin gastarlo. */
  peek: (key: string, now: number) => boolean;
};

export const createRateLimiter = (limit: number, windowMs: number): RateLimiter => {
  const hits = new Map<string, number[]>();
  let lastSweep = 0;

  const recentFor = (key: string, now: number) => {
    // Limpia de vez en cuando las claves vencidas para que el mapa no crezca sin fin.
    if (now - lastSweep > windowMs) {
      for (const [k, times] of hits) if (!times.some((t) => now - t < windowMs)) hits.delete(k);
      lastSweep = now;
    }
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    hits.set(key, recent);
    return recent;
  };

  const allow = (key: string, now: number): boolean => {
    const recent = recentFor(key, now);
    if (recent.length >= limit) return false;
    recent.push(now);
    return true;
  };
  return Object.assign(allow, { peek: (key: string, now: number) => recentFor(key, now).length < limit });
};

/**
 * Pasa solo si todos los frenos tienen cupo, y solo entonces lo gasta en todos: así un freno que dice
 * que no (por ejemplo el global) no le quita un intento al visitante en los demás.
 */
export const allowAll = (now: number, ...checks: Array<[RateLimiter, string]>): boolean =>
  checks.every(([limiter, key]) => limiter.peek(key, now)) && checks.every(([limiter, key]) => limiter(key, now));
