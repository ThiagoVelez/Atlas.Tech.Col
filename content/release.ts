/**
 * Lee la última versión publicada de cada app en GitHub Releases: número de versión, fecha e
 * instaladores con su tamaño. La usan el build (vite.config.ts) y el navegador (useDesktopApps).
 * Solo cuenta un Release que ya tenga los instaladores de todos los sistemas de la app: así la
 * página nunca ofrece un archivo que todavía no existe.
 */

export type AppOS = 'Windows' | 'Linux';

/** Consulta de Releases a la API a partir de la dirección del repositorio en GitHub. */
export const releasesApiUrl = (repo: string) =>
  `${repo.replace('https://github.com/', 'https://api.github.com/repos/')}/releases?per_page=10`;

/** Lo que el sitio necesita de un Release. */
export type ReleaseInfo = {
  version: string;
  /** Fecha de publicación en formato ISO. */
  publishedAt: string;
  /** Etapa si el Release la menciona (Alpha, Beta, RC); undefined si no dice nada. */
  stage?: string;
  files: Partial<Record<AppOS, { fileName: string; bytes: number }>>;
};

type GithubAsset = { name?: unknown; size?: unknown };
type GithubRelease = {
  tag_name?: unknown;
  name?: unknown;
  draft?: unknown;
  published_at?: unknown;
  assets?: unknown;
};

const pickAsset = (assets: GithubAsset[], test: RegExp) => {
  const asset = assets.find((a) => typeof a.name === 'string' && test.test(a.name) && typeof a.size === 'number' && a.size > 0);
  return asset ? { fileName: asset.name as string, bytes: asset.size as number } : null;
};

const findInstaller = (assets: GithubAsset[], os: AppOS) =>
  os === 'Windows'
    ? pickAsset(assets, /setup.*\.exe$/i) ?? pickAsset(assets, /\.exe$/i)
    : pickAsset(assets, /_amd64\.deb$/i);

/** Toma la respuesta de la API de Releases y devuelve el más reciente con instalador para todos los sistemas pedidos. */
export const parseLatestRelease = (data: unknown, systems: AppOS[]): ReleaseInfo | null => {
  if (!Array.isArray(data)) return null;
  for (const release of data as GithubRelease[]) {
    if (release.draft || typeof release.tag_name !== 'string' || typeof release.published_at !== 'string') continue;
    const version = release.tag_name.replace(/^v/i, '');
    if (!/^\d+\.\d+\.\d+$/.test(version) || !Array.isArray(release.assets)) continue;
    const assets = release.assets as GithubAsset[];
    const files: ReleaseInfo['files'] = {};
    for (const os of systems) {
      const installer = findInstaller(assets, os);
      if (installer) files[os] = installer;
    }
    if (systems.some((os) => !files[os])) continue;
    const stageMatch = `${typeof release.name === 'string' ? release.name : ''} ${release.tag_name}`.match(/\b(alpha|beta|rc)\b/i);
    const stage = stageMatch ? (stageMatch[1].toLowerCase() === 'rc' ? 'RC' : stageMatch[1][0].toUpperCase() + stageMatch[1].slice(1).toLowerCase()) : undefined;
    return { version, publishedAt: release.published_at, stage, files };
  }
  return null;
};

/** Tamaño como lo muestra GitHub: megabytes de 1024 × 1024 con un decimal. */
export const formatSize = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** Fecha en español de Colombia, por ejemplo "7 de diciembre de 2026". */
export const formatReleaseDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' });
