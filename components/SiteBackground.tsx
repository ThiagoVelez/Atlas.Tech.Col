/**
 * Fondo de firma de todo el sitio (menos Cuenta, que conserva su fondo de píxeles animado).
 *
 * Totalmente estático a propósito, para que la página vaya fluida en cualquier equipo: sin lienzo,
 * sin animaciones y sin desenfoques. La identidad la dan las curvas de nivel (un "atlas": mapa de
 * relieve, guiño a las montañas del Valle) y unas luces verdes hechas con degradados, que el
 * navegador pinta una sola vez. Ver ".site-topo" y ".site-glow" en index.css.
 */
import React from 'react';

export const SiteBackground: React.FC = () => (
  <div className="site-background pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
    <div className="site-glow absolute inset-0" />
    <div className="site-grid absolute inset-0" />
    <div className="site-topo absolute inset-0" />
  </div>
);

export default SiteBackground;
