import { useEffect, useState } from 'react';
import { appSystems, BASE_APPS, RELEASES_AT_BUILD, withRelease, type DesktopApp, type ReleasesById } from '../content/descargas';
import { parseLatestRelease, releasesApiUrl, type ReleaseInfo } from '../content/release';

const cacheKey = (app: DesktopApp) => `atlas:release:${app.id}`;
const CACHE_MS = 60 * 60 * 1000; // una hora: la API de GitHub limita las consultas sin cuenta

const pending = new Map<string, Promise<ReleaseInfo | null>>();

const readCache = (app: DesktopApp): ReleaseInfo | null => {
  try {
    const raw = sessionStorage.getItem(cacheKey(app));
    if (!raw) return null;
    const { value, at } = JSON.parse(raw) as { value: ReleaseInfo; at: number };
    return Date.now() - at < CACHE_MS && value?.version && value.files ? value : null;
  } catch {
    return null;
  }
};

const fetchRelease = (app: DesktopApp): Promise<ReleaseInfo | null> => {
  const current = pending.get(app.id);
  if (current) return current;
  const request = fetch(releasesApiUrl(app.repo), { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data) => {
      const value = parseLatestRelease(data, appSystems(app));
      if (value) {
        try {
          sessionStorage.setItem(cacheKey(app), JSON.stringify({ value, at: Date.now() }));
        } catch {
          /* sin almacenamiento: no pasa nada */
        }
      }
      return value;
    })
    .catch(() => null);
  pending.set(app.id, request);
  return request;
};

/**
 * Apps de /descargas con la última versión publicada en GitHub. Empieza con lo que leyó el build y,
 * si ya salió otra versión, se actualiza sin esperar a que el sitio se vuelva a publicar.
 */
export const useDesktopApps = (): DesktopApp[] => {
  const [releases, setReleases] = useState<ReleasesById>(() =>
    Object.fromEntries(BASE_APPS.map((app) => [app.id, readCache(app) ?? RELEASES_AT_BUILD[app.id] ?? null])),
  );

  useEffect(() => {
    let active = true;
    for (const app of BASE_APPS) {
      if (readCache(app)) continue;
      fetchRelease(app).then((release) => {
        if (active && release) setReleases((prev) => ({ ...prev, [app.id]: release }));
      });
    }
    return () => {
      active = false;
    };
  }, []);

  return BASE_APPS.map((app) => withRelease(app, releases[app.id]));
};
