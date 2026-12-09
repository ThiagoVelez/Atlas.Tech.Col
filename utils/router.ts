import { useEffect, useState } from 'react';

import { INTERNAL_ROUTES } from './routes';

/** Rutas internas que la SPA renderiza sin recargar la página. */
export { INTERNAL_ROUTES };

const NAV_EVENT = 'atlas:navigate';

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

/** Convierte rutas heredadas tipo "#/servicios" en "/servicios". */
const resolveLegacyHash = () => {
  const { hash } = window.location;
  if (hash.startsWith('#/')) {
    const legacy = normalize(hash.slice(1));
    if ((INTERNAL_ROUTES as readonly string[]).includes(legacy)) {
      window.history.replaceState(window.history.state, '', legacy);
    }
  }
};

export const getCurrentPath = () => {
  resolveLegacyHash();
  return normalize(window.location.pathname);
};

/**
 * Navega dentro de la misma pestaña registrando la entrada en el historial,
 * de modo que los botones Atrás/Adelante del navegador funcionen.
 */
export const navigate = (to: string) => {
  const url = new URL(to, window.location.origin);
  const target = normalize(url.pathname) + url.search + url.hash;
  const current = window.location.pathname + window.location.search + window.location.hash;
  if (target !== current) {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new Event(NAV_EVENT));

  if (url.hash) {
    // Esperar al render de la nueva página antes de desplazar al ancla.
    requestAnimationFrame(() => {
      document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
};

export const isInternalRoute = (pathname: string) =>
  (INTERNAL_ROUTES as readonly string[]).includes(normalize(pathname));

/** Hook que devuelve la ruta actual y se actualiza con navigate() y con Atrás/Adelante. */
export const useCurrentPath = () => {
  const [path, setPath] = useState(getCurrentPath);

  useEffect(() => {
    const update = () => setPath(getCurrentPath());
    window.addEventListener('popstate', update);
    window.addEventListener(NAV_EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(NAV_EVENT, update);
    };
  }, []);

  return path;
};

/** Parte "?a=b" de la dirección actual; se actualiza igual que useCurrentPath. */
export const useCurrentSearch = () => {
  const [search, setSearch] = useState(() => window.location.search);

  useEffect(() => {
    const update = () => setSearch(window.location.search);
    window.addEventListener('popstate', update);
    window.addEventListener(NAV_EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(NAV_EVENT, update);
    };
  }, []);

  return search;
};

/**
 * Intercepta clics en enlaces <a href="/ruta-interna"> para navegar sin recargar.
 * Respeta Ctrl/Cmd/Shift+clic y el botón central (abrir en otra pestaña).
 */
export const useInternalLinkInterceptor = () => {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as HTMLElement | null)?.closest('a');
      if (!anchor || anchor.hasAttribute('download')) return;
      if (anchor.target && anchor.target !== '_self') return;

      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/')) return;

      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin || !isInternalRoute(url.pathname)) return;

      event.preventDefault();
      navigate(href);
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
};
