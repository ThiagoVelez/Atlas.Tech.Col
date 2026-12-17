/**
 * Dónde se dibujan (y se agarran) las manijas de Curvas en el tablero.
 *
 * La manija guardada no cambia: esto solo decide su lugar en pantalla para que se pueda agarrar.
 * - Una manija muy corta se muestra a un largo mínimo, en su misma dirección (si no, queda debajo
 *   del nodo y no hay cómo tomarla).
 * - Si las dos manijas del nodo elegido quedan una encima de la otra, la de salida se aleja más.
 * - Las manijas de los nodos vecinos que caen encima de las del nodo elegido (sobre su círculo o su
 *   línea) no se muestran: se confundían con las del nodo elegido y se agarraba la equivocada.
 */
import type { Point } from './types';
import type { VPath } from './vector';

export type HandleRef = { index: number; which: 'i' | 'o' };
export type ShownHandle = HandleRef & { at: Point };

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Distancia de `p` al segmento `a`–`b`. */
const distToSegment = (p: Point, a: Point, b: Point) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-12) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return dist(p, [a[0] + dx * t, a[1] + dy * t]);
};

/** Punto a `length` del nodo en la dirección de la manija. */
const along = (node: Point, h: Point, length: number): Point => {
  const l = dist(node, h);
  if (l < 1e-9) return [...h] as Point;
  return [node[0] + ((h[0] - node[0]) / l) * length, node[1] + ((h[1] - node[1]) / l) * length];
};

/**
 * Las manijas a mostrar con su lugar en pantalla.
 * `minLength`: largo mínimo en pantalla; `gap`: separación mínima entre círculos (y de una línea).
 */
export const layoutHandles = (path: VPath, visible: HandleRef[], activeNode: number | null, minLength: number, gap: number): ShownHandle[] => {
  const shown: ShownHandle[] = visible.map(({ index, which }) => {
    const nd = path.nodes[index];
    const h = nd[which];
    const at = dist(nd.p, h) < minLength ? along(nd.p, h, minLength) : ([...h] as Point);
    return { index, which, at };
  });

  // Las dos manijas del nodo elegido, separadas si quedan encimadas.
  const own = shown.filter((s) => s.index === activeNode);
  if (activeNode !== null && own.length === 2) {
    const node = path.nodes[activeNode].p;
    const [a, b] = own[0].which === 'i' ? own : [own[1], own[0]];
    if (dist(a.at, b.at) < gap) b.at = along(node, b.at, Math.max(dist(node, a.at), dist(node, b.at)) + gap);
  }

  if (activeNode === null) return shown;
  const node = path.nodes[activeNode].p;
  return shown.filter((s) => {
    if (s.index === activeNode) return true;
    // Un vecino se oculta si cae sobre el nodo elegido, sobre una de sus manijas o sobre su línea.
    if (dist(s.at, node) < gap) return false;
    return !own.some((o) => dist(s.at, o.at) < gap || distToSegment(s.at, node, o.at) < gap * 0.6);
  });
};

/** La manija mostrada más cercana a `p` dentro de `grab`, o null. */
export const nearestHandle = (shown: ShownHandle[], p: Point, grab: number): ShownHandle | null => {
  let best: ShownHandle | null = null;
  let bestD = grab;
  for (const s of shown) {
    const d = dist(s.at, p);
    if (d <= bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
};
