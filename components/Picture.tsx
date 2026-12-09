import React from 'react';

/**
 * Variantes generadas por scripts/optimize-images.mjs (npm run images).
 * Clave: la imagen original en public/. Si agregas una imagen al script, agrégala aquí.
 */
type ImageSet = { width: number; height: number; avif: string; webp: string };

const city = (name: string): ImageSet => ({
  width: 1024,
  height: 1024,
  avif: `/${name}-640.avif 640w, /${name}.avif 1024w`,
  webp: `/${name}-640.webp 640w, /${name}.webp 1024w`,
});

const IMAGE_SETS: Record<string, ImageSet> = {
  '/mascota-atlas.webp': {
    width: 1008,
    height: 1048,
    avif: '/mascota-atlas-480.avif 480w, /mascota-atlas.avif 720w',
    webp: '/mascota-atlas-480.webp 480w, /mascota-atlas-720.webp 720w',
  },
  '/mascota-navidad.webp': {
    width: 1008,
    height: 1248,
    avif: '/mascota-navidad-480.avif 480w, /mascota-navidad.avif 720w',
    webp: '/mascota-navidad-480.webp 480w, /mascota-navidad-720.webp 720w',
  },
  '/la-union-aerea.webp': {
    width: 739,
    height: 415,
    avif: '/la-union-aerea-480.avif 480w, /la-union-aerea.avif 739w',
    webp: '/la-union-aerea-480.webp 480w, /la-union-aerea.webp 739w',
  },
  '/cali.webp': city('cali'),
  '/medellin.webp': city('medellin'),
  '/bogota.webp': city('bogota'),
  '/pereira.webp': city('pereira'),
  '/armenia.webp': city('armenia'),
  '/manizales.webp': city('manizales'),
  '/cartagena.webp': {
    width: 1024,
    height: 679,
    avif: '/cartagena-640.avif 640w, /cartagena.avif 1024w',
    webp: '/cartagena-640.webp 640w, /cartagena.webp 1024w',
  },
  '/cocora.webp': {
    width: 680,
    height: 451,
    avif: '/cocora-480.avif 480w, /cocora.avif 680w',
    webp: '/cocora-480.webp 480w, /cocora.webp 680w',
  },
  '/logo-simbolo.png': { width: 256, height: 256, avif: '/logo-simbolo-128.avif 128w', webp: '/logo-simbolo-128.webp 128w' },
  '/instagram-icon.png': { width: 255, height: 257, avif: '/instagram-icon-96.avif 96w', webp: '/instagram-icon-96.webp 96w' },
};

type PictureProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
  src: string;
  /** Ancho con que se muestra la imagen, para que el navegador elija el archivo justo. */
  sizes: string;
  /** true solo para la imagen principal visible al cargar (LCP): carga inmediata y prioridad alta. */
  priority?: boolean;
};

/**
 * Imagen optimizada: AVIF si el navegador lo soporta, si no WebP, en el tamaño adecuado
 * para la pantalla. Por defecto se carga de forma diferida (solo cuando se va a ver).
 */
const Picture: React.FC<PictureProps> = ({ src, sizes, priority = false, alt = '', ...img }) => {
  const set = IMAGE_SETS[src];
  const loading: 'eager' | 'lazy' = priority ? 'eager' : 'lazy';
  const common = {
    alt,
    loading,
    decoding: priority ? ('sync' as const) : ('async' as const),
    ...(priority ? { fetchPriority: 'high' as const } : {}),
  };

  if (!set) return <img src={src} {...common} {...img} />;

  return (
    <picture className="contents">
      <source type="image/avif" srcSet={set.avif} sizes={sizes} />
      <source type="image/webp" srcSet={set.webp} sizes={sizes} />
      <img src={src} width={set.width} height={set.height} {...common} {...img} />
    </picture>
  );
};

export default Picture;
