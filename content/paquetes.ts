import { QUOTE_PRICES } from '../components/tools/quotePrices';

/**
 * Paquetes de referencia. El precio "desde" sale del mínimo configurado en
 * components/tools/quotePrices.ts: mientras QUOTE_PRICES sea null, se muestra
 * "Cotización sin costo" en vez de inventar un valor.
 */
export type PackageId = 'landing' | 'corporativo' | 'tienda' | 'webapp';

export type Package = {
  id: PackageId;
  name: string;
  forWho: string;
  includes: string[];
  highlight?: boolean;
};

export const PACKAGES: Package[] = [
  {
    id: 'landing',
    name: 'Página de presentación',
    forWho: 'Para emprendimientos y profesionales que necesitan aparecer en internet.',
    includes: ['Una página con tus servicios', 'Botón de WhatsApp y formulario', 'Adaptada al celular', 'SEO básico para Google'],
  },
  {
    id: 'corporativo',
    name: 'Sitio corporativo',
    forWho: 'Para empresas que quieren generar confianza y recibir clientes.',
    includes: ['Hasta 6 secciones', 'Blog o noticias', 'Panel para editar contenido', 'SEO local y datos estructurados'],
    highlight: true,
  },
  {
    id: 'tienda',
    name: 'Tienda en línea',
    forWho: 'Para negocios que quieren vender por internet.',
    includes: ['Catálogo de productos', 'Pagos en línea', 'Gestión de pedidos', 'Reportes de ventas'],
  },
  {
    id: 'webapp',
    name: 'Software a medida',
    forWho: 'Para procesos internos: inventario, pedidos, reportes, dashboards.',
    includes: ['Análisis del proceso', 'Usuarios y permisos', 'Tableros e informes', 'Acompañamiento después de entregar'],
  },
];

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/** "Desde $X" si hay precios configurados; null si todavía no. */
export const packageFromPrice = (id: PackageId): string | null => {
  const min = QUOTE_PRICES?.base[id]?.[0];
  return typeof min === 'number' && min > 0 ? `Desde ${cop.format(min)}` : null;
};
