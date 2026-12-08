/**
 * Apps de escritorio que se pueden descargar en /descargas. Los instaladores no se guardan en este
 * repositorio: se publican en los Releases de GitHub de cada app y aquí solo se enlazan.
 *
 * Para publicar una versión nueva: cambia `version`, `releasedAt` y cada archivo de `files`
 * (nombre y tamaño aparecen en la página del Release en GitHub).
 */

import { COFFEEWORKS_APPS_AT_BUILD } from './estadisticas';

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

export const DESKTOP_APPS: DesktopApp[] = [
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
    version: '2.18.0',
    stage: 'Alpha',
    releasedAt: '28 de noviembre de 2026',
    requirements: 'Windows 10 u 11 de 64 bits',
    stack: ['Rust', 'Tauri 2', 'React', 'TypeScript'],
    repo: 'https://github.com/ThiagoVelez/CoffeWorks',
    files: [
      {
        os: 'Windows',
        format: 'Instalador .exe',
        fileName: 'CoffeeWorks-Setup-2.18.0.exe',
        size: '38.9 MB',
      },
      {
        os: 'Linux',
        format: 'Paquete .deb (Ubuntu, Debian)',
        fileName: 'coffeeworks_2.18.0_amd64.deb',
        size: '43.9 MB',
      },
    ],
  },
];
