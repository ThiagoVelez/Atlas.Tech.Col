import { useEffect } from 'react';
import { findService } from '../content/servicios';
import { findPost } from '../content/blog';

const SITE = 'Atlas Tech Col';

const DEFAULT_DESCRIPTION =
  'Desarrollo de páginas web, aplicaciones de escritorio y software a medida desde La Unión, Valle del Cauca, Colombia.';

type PageMeta = {
  title: string;
  description: string;
  jsonLd?: Record<string, unknown>;
  /** Página sin contenido todavía: que Google no la muestre hasta que lo tenga. */
  noIndex?: boolean;
};

const PAGE_META: Record<string, PageMeta> = {
  '/': {
    title: `${SITE} | Páginas web, apps y software a medida`,
    description: DEFAULT_DESCRIPTION,
  },
  '/servicios': {
    title: `Servicios | ${SITE}`,
    description:
      'Páginas web, dashboards en Power BI, datos, IA y software para el campo. Tu negocio en Google y WhatsApp en 7 días, con precio fijo.',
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
  '/noticias': {
    title: `Noticias | ${SITE}`,
    description: 'Novedades, lanzamientos, eventos y mensajes de Atlas Tech Col.',
  },
  '/academia': {
    title: `Academia Atlas | ${SITE}`,
    description: 'Cursos, charlas y eventos de tecnología de Atlas Tech Col. Próximamente.',
    noIndex: true,
  },
  '/aplicacion-web': {
    title: `Aplicación Web: Filtro ATS y apps en línea | ${SITE}`,
    description:
      'Gratis en tu navegador: Filtro ATS para hojas de vida con puntaje y consejos, cotizaciones en PDF, códigos QR, precios e IVA, compresor de imágenes, ETL de datos, AgroTech 360, Química 3D y más.',
  },
  '/negocio-en-linea': {
    title: `Tu negocio en Google y WhatsApp en 7 días | ${SITE}`,
    description:
      'Página web profesional, ficha de Google Maps y botón de WhatsApp para negocios del Valle del Cauca. Precio fijo, lista en 7 días y a tu nombre.',
  },
  '/ia': {
    title: `Esmeralda, la IA de AtlasTechCol | ${SITE}`,
    description: 'Chatea con Esmeralda, la inteligencia artificial de Atlas Tech Col: resuelve dudas y te ayuda a planear tus proyectos.',
    noIndex: true,
  },
  '/cuenta': {
    title: `Tu cuenta | ${SITE}`,
    description: 'Inicia sesión o crea tu cuenta para guardar tus conversaciones con Esmeralda.',
    noIndex: true,
  },
  '/privacidad': {
    title: `Política de privacidad | ${SITE}`,
    description: 'Cómo Atlas Tech Col trata tus datos personales (Ley 1581 de 2012): qué recogemos, para qué, con quién se comparten y cómo ejercer tus derechos.',
  },
  '/descargas': {
    title: `Descarga nuestras apps para PC | ${SITE}`,
    description:
      'Descarga gratis las apps de Atlas Tech Col para PC: CoffeeWorks, suite ofimática para Windows y Linux, y Vitral, explorador y transferencia de archivos para Windows 11.',
  },
  '/blog': {
    title: `Blog | ${SITE}`,
    description: 'Guías prácticas sobre páginas web, datos, Power BI y tecnología para el campo, escritas para dueños de negocio.',
  },
};

const NOT_FOUND: PageMeta = {
  title: `Página no encontrada | ${SITE}`,
  description: 'Esta dirección no existe en el sitio de Atlas Tech Col.',
};

const origin = () => window.location.origin;

/** Título, descripción y datos estructurados de la ruta, o null si la ruta no existe. */
const resolveMeta = (path: string): PageMeta | null => {
  if (PAGE_META[path]) return PAGE_META[path];

  const service = path.startsWith('/servicios/') ? findService(path.slice('/servicios/'.length)) : undefined;
  if (service) {
    return {
      title: `${service.seoTitle} | ${SITE}`,
      description: service.seoDescription,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.name,
        description: service.seoDescription,
        serviceType: service.name,
        areaServed: { '@type': 'Country', name: 'Colombia' },
        provider: { '@id': `${origin()}/#organizacion` },
        url: `${origin()}${path}`,
      },
    };
  }

  const post = path.startsWith('/blog/') ? findPost(path.slice('/blog/'.length)) : undefined;
  if (post) {
    return {
      title: `${post.title} | ${SITE}`,
      description: post.description,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        inLanguage: 'es-CO',
        author: { '@id': `${origin()}/#organizacion` },
        publisher: { '@id': `${origin()}/#organizacion` },
        mainEntityOfPage: `${origin()}${path}`,
        image: `${origin()}/og-atlas.png`,
      },
    };
  }

  return null;
};

const setMeta = (selector: string, attr: string, value: string) => {
  document.head.querySelector(selector)?.setAttribute(attr, value);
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

/** Dirección canónica de la página (evita duplicados con ?parámetros o barra final). */
const setCanonical = (url: string | null) => {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!url) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
};

/**
 * Datos estructurados propios de la página. Se escriben con textContent (sin interpretar HTML),
 * así que el contenido no puede cerrar la etiqueta ni inyectar código.
 */
const setPageJsonLd = (data: Record<string, unknown> | undefined) => {
  const id = 'page-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!data) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
};

/** Actualiza título, descripción, URL canónica y datos estructurados según la página abierta. */
export const usePageMeta = (path: string) => {
  useEffect(() => {
    const found = resolveMeta(path);
    const meta = found ?? NOT_FOUND;
    const url = found ? `${origin()}${path === '/' ? '/' : path}` : null;
    setNoIndex(!found || Boolean(found.noIndex));
    document.title = meta.title;
    setMeta('meta[name="description"]', 'content', meta.description);
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.description);
    if (url) setMeta('meta[property="og:url"]', 'content', url);
    setCanonical(url);
    setPageJsonLd(found?.jsonLd);
  }, [path]);
};
