import { useEffect, useState } from 'react';
import { BASE_APPS_FOR_REFRESH, DESKTOP_APPS, withRelease, type DesktopApp } from '../content/descargas';
import { COFFEEWORKS_RELEASES_URL, parseLatestRelease, type ReleaseInfo } from '../content/release';

const CACHE_KEY = 'atlas:coffeeworks-release';
const CACHE_MS = 60 * 60 * 1000; // una hora: la API de GitHub limita las consultas sin cuenta

let pending: Promise<ReleaseInfo | null> | null = null;

const readCache = (): ReleaseInfo | null => {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { value, at } = JSON.parse(raw) as { value: ReleaseInfo; at: number };
    return Date.now() - at < CACHE_MS && value?.version ? value : null;
  } catch {
    return null;
  }
};

const fetchRelease = () => {
  pending ??= fetch(COFFEEWORKS_RELEASES_URL, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data) => {
      const value = parseLatestRelease(data);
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

const applyRelease = (release: ReleaseInfo) => BASE_APPS_FOR_REFRESH.map((app) => withRelease(app, release));

/**
 * Apps de /descargas con la última versión publicada en GitHub. Empieza con lo que leyó el build y,
 * si ya salió otra versión, se actualiza sin esperar a que el sitio se vuelva a publicar.
 */
export const useDesktopApps = (): DesktopApp[] => {
  const [apps, setApps] = useState<DesktopApp[]>(() => {
    const cached = readCache();
    return cached ? applyRelease(cached) : DESKTOP_APPS;
  });

  useEffect(() => {
    if (readCache()) return;
    let active = true;
    fetchRelease().then((release) => {
      if (active && release) setApps(applyRelease(release));
    });
    return () => {
      active = false;
    };
  }, []);

  return apps;
};
