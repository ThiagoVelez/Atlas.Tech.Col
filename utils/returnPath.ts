import { isInternalRoute } from './router';

/**
 * Ruta de retorno segura para /cuenta?volver=...: solo rutas internas del sitio. Rechaza direcciones
 * absolutas, "//dominio", "/\dominio", esquemas y caracteres de control, para que nadie pueda usar
 * el inicio de sesión como redirección abierta hacia otro sitio.
 */
export const safeReturnPath = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string' || value.length === 0 || value.length > 200) return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const base = 'https://sitio.invalid';
    const url = new URL(value, base);
    if (url.origin !== base || !isInternalRoute(url.pathname)) return null;
    // Nunca se vuelve a /cuenta: sería un bucle.
    if (url.pathname.replace(/\/+$/, '') === '/cuenta') return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
};

/** Dirección de /cuenta en el modo pedido, con la ruta a la que volver después de entrar. */
export const cuentaUrl = (mode: 'login' | 'register', returnTo?: string) => {
  const params = new URLSearchParams();
  if (mode === 'register') params.set('modo', 'registro');
  const back = safeReturnPath(returnTo);
  if (back) params.set('volver', back);
  const query = params.toString();
  return `/cuenta${query ? `?${query}` : ''}`;
};
