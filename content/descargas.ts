/**
 * Apps de escritorio que se pueden descargar en /descargas. Los instaladores no se guardan en este
 * repositorio: se publican en los Releases de GitHub de cada app y aquí solo se enlazan.
 *
 * La versión de cada app se actualiza sola: el build y el navegador leen el último Release de
 * GitHub (content/release.ts) y toman de ahí versión, fecha, nombre y tamaño de cada instalador.
 * Los valores escritos abajo solo se usan si GitHub no responde; conviene ponerlos al día de vez en cuando.
 */

import { COFFEEWORKS_APPS_AT_BUILD } from './estadisticas';
import { formatReleaseDate, formatSize, type AppOS, type ReleaseInfo } from './release';

export type DownloadFile = {
  /** Sistema para el que es el instalador. */
  os: AppOS;
  /** Texto corto del formato, por ejemplo "Instalador .exe". */
  format: string;
  fileName: string;
  size: string;
};

export type DesktopApp = {
  id: string;
  name: string;
  /** Ícono propio en /public. Sin él se muestra una taza de café (CoffeeWorks). */
  icon?: string;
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
export const BASE_APPS: DesktopApp[] = [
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
  {
    id: 'vitral',
    name: 'Vitral',
    icon: '/vitral-icono.svg',
    tagline: 'Explorador y transferencia de archivos con estilo de vidrio pintado',
    description:
      'Copia y mueve archivos entre tu computador, memorias USB y discos externos, y compártelos con otros PC cercanos por wifi, sin servidores ni cuentas.',
    features: [
      'Muestra el progreso de cada copia y la reanuda si se corta.',
      'Dos paneles con pestañas, buscador de todo el PC, visor de documentos y papelera.',
      'Comparte con PC cercanos que también tengan Vitral, por la misma red wifi.',
      'Fondos fijos, animados o propios, y modo noche.',
      'Gratis y de código abierto.',
    ],
    version: '0.9.6',
    releasedAt: '2 de enero de 2027',
    requirements: 'Windows 11 de 64 bits',
    stack: ['Rust', 'Tauri 2', 'React', 'TypeScript', 'Go'],
    repo: 'https://github.com/ThiagoVelez/vitral',
    files: [
      {
        os: 'Windows',
        format: 'Instalador .exe',
        fileName: 'Vitral_0.9.6_x64-setup.exe',
        size: '6.4 MB',
      },
    ],
  },
];

/** Sistemas para los que la app ofrece instalador. */
export const appSystems = (app: DesktopApp): AppOS[] => app.files.map((file) => file.os);

/** Pone en una app los datos de su último Release (versión, fecha e instaladores). */
export const withRelease = (app: DesktopApp, release: ReleaseInfo | null | undefined): DesktopApp => {
  if (!release) return app;
  return {
    ...app,
    version: release.version,
    stage: release.stage ?? app.stage,
    releasedAt: formatReleaseDate(release.publishedAt),
    files: app.files.map((file) => {
      const installer = release.files[file.os];
      return installer ? { ...file, fileName: installer.fileName, size: formatSize(installer.bytes) } : file;
    }),
  };
};

/** Último Release de cada app, por id. */
export type ReleasesById = Record<string, ReleaseInfo | null>;

declare const __APP_RELEASES__: ReleasesById | undefined;

/** Releases que leyó el build (null en las apps para las que GitHub no respondió al compilar). */
export const RELEASES_AT_BUILD: ReleasesById = typeof __APP_RELEASES__ === 'object' ? __APP_RELEASES__ : {};
