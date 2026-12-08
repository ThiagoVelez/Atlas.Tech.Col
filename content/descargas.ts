/**
 * Apps de escritorio que se pueden descargar en /descargas. Los instaladores no se guardan en este
 * repositorio: se publican en los Releases de GitHub de cada app y aquí solo se enlazan.
 *
 * La versión de CoffeeWorks se actualiza sola: el build y el navegador leen el último Release de
 * GitHub (content/release.ts) y toman de ahí versión, fecha, nombre y tamaño de cada instalador.
 * Los valores escritos abajo solo se usan si GitHub no responde; conviene ponerlos al día de vez en cuando.
 */

import { COFFEEWORKS_APPS_AT_BUILD } from './estadisticas';
import { formatReleaseDate, formatSize, type ReleaseInfo } from './release';

export type DownloadFile = {
  /** Sistema para el que es el instalador. */
  os: 'Windows' | 'Linux';
  /** Texto corto del formato, por ejemplo "Instalador .exe". */
  format: string;
  fileName: string;
  size: string;
};

export type DesktopApp = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  features: string[];
  version: string;
  /** Etapa de la versión (Alpha, Beta...). Vacío si es estable. */
  stage?: string;
  releasedAt: string;
  requirements: string;
  stack: string[];
  repo: string;
  files: DownloadFile[];
};

const releaseUrl = (app: DesktopApp) => `${app.repo}/releases/tag/v${app.version}`;

export const downloadUrl = (app: DesktopApp, file: DownloadFile) =>
  `${app.repo}/releases/download/v${app.version}/${file.fileName}`;

export const releasePageUrl = releaseUrl;

/** Datos escritos a mano: último valor conocido si GitHub no responde. */
const BASE_APPS: DesktopApp[] = [
  {
    id: 'coffeeworks',
    name: 'CoffeeWorks',
    tagline: 'Suite ofimática de código abierto que funciona sin internet',
    description:
      `Un launcher instala y gestiona ${COFFEEWORKS_APPS_AT_BUILD} aplicaciones de oficina, multimedia, desarrollo e ilustración: documentos, hojas de cálculo, presentaciones, PDF, fotografía, audio, diagramas y más.`,
    features: [
      'Funciona sin conexión: tus archivos se quedan en tu computador.',
      'Corrector ortográfico en español e inglés que revisa mientras escribes.',
      'Se instala completa con un solo asistente.',
      'Gratis y de código abierto.',
    ],
    version: '2.20.0',
    stage: 'Alpha',
    releasedAt: '7 de diciembre de 2026',
    requirements: 'Windows 10 u 11 de 64 bits',
    stack: ['Rust', 'Tauri 2', 'React', 'TypeScript'],
    repo: 'https://github.com/ThiagoVelez/CoffeWorks',
    files: [
      {
        os: 'Windows',
        format: 'Instalador .exe',
        fileName: 'CoffeeWorks-Setup-2.20.0.exe',
        size: '39.5 MB',
      },
      {
        os: 'Linux',
        format: 'Paquete .deb (Ubuntu, Debian)',
        fileName: 'coffeeworks_2.20.0_amd64.deb',
        size: '43.2 MB',
      },
    ],
  },
];

/** Pone en una app los datos de su último Release (versión, fecha e instaladores). */
export const withRelease = (app: DesktopApp, release: ReleaseInfo | null): DesktopApp => {
  if (!release || app.id !== 'coffeeworks') return app;
  const fromRelease = { Windows: release.windows, Linux: release.linux } as const;
  return {
    ...app,
    version: release.version,
    stage: release.stage ?? app.stage,
    releasedAt: formatReleaseDate(release.publishedAt),
    files: app.files.map((file) => ({
      ...file,
      fileName: fromRelease[file.os].fileName,
      size: formatSize(fromRelease[file.os].bytes),
    })),
  };
};

declare const __COFFEEWORKS_RELEASE__: ReleaseInfo | null | undefined;

/** Release que leyó el build (null si GitHub no respondió al compilar). */
export const RELEASE_AT_BUILD: ReleaseInfo | null =
  typeof __COFFEEWORKS_RELEASE__ === 'object' ? __COFFEEWORKS_RELEASE__ : null;

/** Datos base, para aplicarles un Release más nuevo leído en el navegador. */
export const BASE_APPS_FOR_REFRESH = BASE_APPS;

/** Apps con los datos del Release leído al compilar. La página los refresca al abrirse (useDesktopApps). */
export const DESKTOP_APPS: DesktopApp[] = BASE_APPS.map((app) => withRelease(app, RELEASE_AT_BUILD));
