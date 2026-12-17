/**
 * Cifras del inicio (proyectos, herramientas y apps de CoffeeWorks). Ninguna se escribe a mano:
 * - Proyectos: los repositorios de GITHUB_PROJECTS (los usa también el pasillo de Qué hacemos).
 * - Herramientas: las apps de TOOL_ACTIONS (las que abre Aplicación Web).
 * - Apps de CoffeeWorks: las cuenta el build leyendo el Cargo.toml del repositorio de CoffeeWorks,
 *   y el navegador vuelve a leerlo al abrir la página (ver useCoffeeWorksApps).
 */

/** Repositorios públicos de los proyectos que se muestran en Qué hacemos. Agregar uno suma al contador. */
export const GITHUB_PROJECTS = {
  coffeeworks: 'https://github.com/ThiagoVelez/CoffeWorks',
  felipe: 'https://github.com/ThiagoVelez/Proyecto_felipe',
  escuela3d: 'https://github.com/ThiagoVelez/escuela3D',
  gourmet: 'https://github.com/ThiagoVelez/gourmet_restaurant',
  go: 'https://github.com/ThiagoVelez/proyecto-go',
  yenny: 'https://github.com/ThiagoVelez/proyecto_yenny',
} as const;

/** Herramientas que se abren en /aplicacion-web?app=... Agregar una suma al contador. */
export const TOOL_ACTIONS = [
  'agrotech',
  'calculator',
  'etl',
  'admin',
  'scientific',
  'chemistry',
  'qr',
  'precios',
  'webp',
  'cotizador',
  'cotizacion',
  'ats',
  'neon',
  'acrilico',
] as const;
export type ToolAction = (typeof TOOL_ACTIONS)[number];

export const PROJECTS_COUNT = Object.keys(GITHUB_PROJECTS).length;
export const TOOLS_COUNT = TOOL_ACTIONS.length;

/** Cargo.toml de CoffeeWorks: cada app de la suite es un miembro "CoffeeXxx/src-tauri". */
export const COFFEEWORKS_CARGO_URL = 'https://raw.githubusercontent.com/ThiagoVelez/CoffeWorks/HEAD/Cargo.toml';

/** Cuenta las apps de la suite en el texto del Cargo.toml. Devuelve null si no encuentra ninguna. */
export const countCoffeeWorksApps = (cargoToml: string): number | null => {
  const members = cargoToml.match(/members\s*=\s*\[([\s\S]*?)\]/);
  if (!members) return null;
  const apps = new Set(members[1].match(/"Coffee[A-Za-z0-9]+\/src-tauri"/g) ?? []);
  return apps.size > 0 ? apps.size : null;
};

declare const __COFFEEWORKS_APPS__: number | undefined;

/** Último valor conocido si el build no pudo leer GitHub (se actualiza solo en el siguiente build que sí pueda). */
const COFFEEWORKS_APPS_FALLBACK = 26;

/** Número de apps que leyó el build; es el que trae el HTML antes de que cargue cualquier dato. */
export const COFFEEWORKS_APPS_AT_BUILD =
  typeof __COFFEEWORKS_APPS__ === 'number' && __COFFEEWORKS_APPS__ > 0 ? __COFFEEWORKS_APPS__ : COFFEEWORKS_APPS_FALLBACK;
