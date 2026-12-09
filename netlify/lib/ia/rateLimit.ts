/**
 * Freno de ventana deslizante en memoria. En Netlify cada instancia tiene el suyo, así que es
 * imperfecto, pero corta el abuso obvio; el tope real es el cupo del proveedor.
 */
export const createRateLimiter = (limit: number, windowMs: number) => {
  const hits = new Map<string, number[]>();
  let lastSweep = 0;

  return (key: string, now: number): boolean => {
    // Limpia de vez en cuando las claves vencidas para que el mapa no crezca sin fin.
    if (now - lastSweep > windowMs) {
      for (const [k, times] of hits) if (!times.some((t) => now - t < windowMs)) hits.delete(k);
      lastSweep = now;
    }
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
};
