/**
 * PRECIOS DEL COTIZADOR — edita este archivo para mostrar rangos de precio.
 *
 * Mientras QUOTE_PRICES sea null, el cotizador NO muestra valores: el visitante arma su
 * proyecto y te lo envía para que tú respondas con la cotización.
 *
 * Para activar los rangos, reemplaza null por algo como (valores en pesos colombianos):
 *
 * export const QUOTE_PRICES: QuotePrices | null = {
 *   base: {
 *     landing: [0, 0],        // [mínimo, máximo] del tipo de proyecto
 *     corporativo: [0, 0],
 *     tienda: [0, 0],
 *     webapp: [0, 0],
 *     escritorio: [0, 0],
 *   },
 *   perExtraPage: 0,          // por cada sección por encima de las incluidas
 *   features: {               // valor que suma cada función
 *     contacto: 0, whatsapp: 0, blog: 0, cms: 0, login: 0,
 *     pagos: 0, reservas: 0, idiomas: 0, ia: 0, marca: 0,
 *   },
 * };
 */
export type QuotePrices = {
  base: Record<'landing' | 'corporativo' | 'tienda' | 'webapp' | 'escritorio', [number, number]>;
  perExtraPage: number;
  features: Record<'contacto' | 'whatsapp' | 'blog' | 'cms' | 'login' | 'pagos' | 'reservas' | 'idiomas' | 'ia' | 'marca', number>;
};

export const QUOTE_PRICES: QuotePrices | null = null;
