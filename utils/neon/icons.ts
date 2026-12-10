/**
 * Íconos de línea (Tabler Icons, MIT) convertidos en tubos de neón. Cada ícono vive en un cuadro de
 * 24 x 24; colocado en el cartel ocupa un cuadrado de sizeCm con su esquina superior izquierda en (x, y).
 */
import { joinPaths, roundCorners } from './curves';
import { ICON_DATA } from './iconData';
import { svgPathToPolylines } from './svgPath';
import type { NeonIcon, Point } from './types';

export { iconLabel, isIconId, searchIcons } from './iconSearch';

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

export const iconPaths = (icon: NeonIcon): Point[][] => {
  const k = icon.sizeCm / ICON_GRID;
  return iconUnitPaths(icon.icon).map((p) =>
    roundCorners(
      p.map(([x, y]) => [icon.x + x * k, icon.y + y * k] as Point),
      icon.sizeCm * BEND,
    ),
  );
};
