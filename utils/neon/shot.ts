/** Encuadre de las fotos del PDF de neón (vista 3D). */

/**
 * Distancia para que el cartel ocupe `fill` del ancho o del alto de la imagen (lo que llegue primero),
 * según la proporción real de la imagen. Las fotos del PDF lo usan para que el cartel se vea grande.
 */
export const captureDistance = (w: number, h: number, aspect: number, fill: number, fovDeg: number) => {
  const visibleH = Math.max(h / fill, w / (fill * Math.max(0.1, aspect)));
  return visibleH / (2 * Math.tan(((fovDeg / 2) * Math.PI) / 180));
};

/** Proporción de las fotos del PDF: siempre apaisadas, aunque la vista 3D sea vertical (celular). */
export const SHOT_ASPECT = 1.5;

/**
 * Recorte centrado de la vista (ancho x alto en píxeles) con proporción SHOT_ASPECT, y la proporción
 * que hay que usar en captureDistance para que el cartel quede encuadrado dentro del recorte.
 */
export const shotCrop = (width: number, height: number) => {
  const aspect = width / Math.max(1, height);
  if (aspect < SHOT_ASPECT) {
    // Vista angosta (celular): se usa todo el ancho y se recorta arriba y abajo.
    const h = Math.round(width / SHOT_ASPECT);
    return { x: 0, y: Math.round((height - h) / 2), w: width, h, fitAspect: aspect, fitHeight: h / height };
  }
  const w = Math.round(height * SHOT_ASPECT);
  return { x: Math.round((width - w) / 2), y: 0, w, h: height, fitAspect: SHOT_ASPECT, fitHeight: 1 };
};
