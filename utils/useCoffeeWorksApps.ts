import { useEffect, useState } from 'react';
import { COFFEEWORKS_APPS_AT_BUILD, COFFEEWORKS_CARGO_URL, countCoffeeWorksApps } from '../content/estadisticas';

const CACHE_KEY = 'atlas:coffeeworks-apps';
const CACHE_MS = 60 * 60 * 1000; // una hora: no se pide a GitHub en cada página

let pending: Promise<number | null> | null = null;

const readCache = (): number | null => {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { value, at } = JSON.parse(raw) as { value: number; at: number };
    return Date.now() - at < CACHE_MS && value > 0 ? value : null;
  } catch {
    return null;
  }
};

/** Lee el Cargo.toml de CoffeeWorks una sola vez por pestaña (todas las copias del hook comparten la petición). */
const fetchCount = () => {
  pending ??= fetch(COFFEEWORKS_CARGO_URL, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then((text) => {
      const value = countCoffeeWorksApps(text);
      if (value) {
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ value, at: Date.now() }));
        } catch {
          /* sin almacenamiento: no pasa nada */
        }
      }
      return value;
    })
    .catch(() => null);
  return pending;
};

/**
 * Número de apps de la suite CoffeeWorks. Empieza con el valor del build y, si en GitHub ya hay
 * más (o menos) apps, se actualiza sin esperar a que el sitio se vuelva a publicar.
 */
export const useCoffeeWorksApps = (): number => {
  const [count, setCount] = useState(() => readCache() ?? COFFEEWORKS_APPS_AT_BUILD);

  useEffect(() => {
    if (readCache()) return;
    let active = true;
    fetchCount().then((value) => {
      if (active && value) setCount(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return count;
};
