/**
 * Íconos de línea (Tabler Icons, MIT) convertidos en tubos de neón. Cada ícono vive en un cuadro de
 * 24 x 24; colocado en el cartel ocupa un cuadrado de sizeCm con su esquina superior izquierda en (x, y).
 */
import { joinPaths, roundCorners } from './curves';
import { normalizeDeg, rotatePaths } from './rotate';
import { ICON_DATA } from './iconData';
import { svgPathToPolylines } from './svgPath';
import type { NeonColorId, NeonIcon, Point } from './types';

export { iconLabel, iconStartColors, isIconId, searchIcons } from './iconSearch';

export const ICON_GRID = 24;
/** Radio de los dobleces, en proporción al tamaño del ícono. */
const BEND = 0.025;

const cache = new Map<string, Point[][]>();

/** Trazos del ícono en su cuadro de 24 (con los tramos que se tocan unidos en un solo tubo). */
export const iconUnitPaths = (id: string): Point[][] => {
  const hit = cache.get(id);
  if (hit) return hit;
  const data = ICON_DATA[id];
  const paths = data ? joinPaths(data.flatMap((d) => svgPathToPolylines(d))).filter((p) => p.length >= 2) : [];
  cache.set(id, paths);
  return paths;
};

/** Color de la parte i del ícono (el del ícono si no tiene uno propio). */
export const partColor = (icon: NeonIcon, i: number): NeonColorId => icon.partColors?.[i] ?? icon.color;

export type IconPath = { points: Point[]; color: NeonColorId; part: number };

/** Tubos del ícono en centímetros con el color de cada parte (part = índice en iconUnitPaths). */
export const iconColoredPaths = (icon: NeonIcon): IconPath[] => {
  const k = icon.sizeCm / ICON_GRID;
  const deg = normalizeDeg(icon.rotation);
  // Gira alrededor del centro de su cuadrado.
  const pivot = iconPivot(icon);
  return iconUnitPaths(icon.icon).map((p, part) => {
    const pts = roundCorners(
      p.map(([x, y]) => [icon.x + x * k, icon.y + y * k] as Point),
      icon.sizeCm * BEND,
    );
    return { points: deg ? rotatePaths([pts], pivot, deg)[0] : pts, color: partColor(icon, part), part };
  });
};

/** Centro sobre el que gira el ícono: el de su cuadrado. */
export const iconPivot = (icon: NeonIcon): Point => [icon.x + icon.sizeCm / 2, icon.y + icon.sizeCm / 2];

export const iconPaths = (icon: NeonIcon): Point[][] => iconColoredPaths(icon).map((p) => p.points);
