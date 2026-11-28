import { useEffect } from 'react';

const SITE = 'Atlas Tech Col';

const DEFAULT_DESCRIPTION =
  'Desarrollo de páginas web, aplicaciones de escritorio y software a medida desde La Unión, Valle del Cauca, Colombia.';

const PAGE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: `${SITE} | Páginas web, apps y software a medida`,
    description: DEFAULT_DESCRIPTION,
  },
  '/servicios': {
    title: `Servicios | ${SITE}`,
    description:
      'Herramientas gratis para probar en línea: generador de QR, calculadora de precios e IVA, compresor de imágenes, cotizaciones en PDF, AgroTech, ETL de datos y más.',
  },
  '/que-hacemos': {
    title: `Qué hacemos | ${SITE}`,
    description:
      'Proyectos de Santiago Vélez: suites de escritorio en Rust, plataformas web, software hospitalario y servicios backend en Go y Laravel.',
  },
  '/nosotros': {
    title: `Nosotros | ${SITE}`,
    description: 'Quiénes somos, nuestra misión y visión, y desde dónde trabajamos en Colombia.',
  },
  '/contacto': {
    title: `Contacto | ${SITE}`,
    description: 'Cuéntanos tu proyecto y te respondemos por correo. Páginas web, apps y software a medida.',
  },
};

const setMeta = (selector: string, attr: string, value: string) => {
  document.head.querySelector(selector)?.setAttribute(attr, value);
};

const NOT_FOUND = {
  title: `Página no encontrada | ${SITE}`,
  description: 'Esta dirección no existe en el sitio de Atlas Tech Col.',
};

/** Pide a los buscadores que no indexen la página 404. */
const setNoIndex = (noIndex: boolean) => {
  let tag = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (noIndex) {
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'robots';
      document.head.appendChild(tag);
    }
    tag.content = 'noindex';
  } else {
    tag?.remove();
  }
};

/** Actualiza el título y la descripción de la pestaña según la página abierta. */
export const usePageMeta = (path: string) => {
  useEffect(() => {
    const meta = PAGE_META[path] ?? NOT_FOUND;
    setNoIndex(!PAGE_META[path]);
    document.title = meta.title;
    setMeta('meta[name="description"]', 'content', meta.description);
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.description);
  }, [path]);
};
