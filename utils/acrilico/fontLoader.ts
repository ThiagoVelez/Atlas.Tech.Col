/**
 * Carga en el navegador las fuentes del cartel (archivos .woff de @fontsource, servidos por el
 * propio sitio) y las lee con opentype.js para tener el contorno exacto de cada letra.
 */
import { parse } from 'opentype.js';
import kaushan from '@fontsource/kaushan-script/files/kaushan-script-latin-400-normal.woff?url';
import greatVibes from '@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff?url';
import allura from '@fontsource/allura/files/allura-latin-400-normal.woff?url';
import dancing from '@fontsource/dancing-script/files/dancing-script-latin-700-normal.woff?url';
import playfair from '@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff?url';
import cinzel from '@fontsource/cinzel/files/cinzel-latin-600-normal.woff?url';
import josefin from '@fontsource/josefin-sans/files/josefin-sans-latin-600-normal.woff?url';
import montserrat from '@fontsource/montserrat/files/montserrat-latin-700-normal.woff?url';
import bebas from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff?url';
import type { GlyphFont } from './glyphs';
import type { FontId } from './types';

export const FONT_URLS: Record<FontId, string> = {
  kaushan,
  'great-vibes': greatVibes,
  allura,
  dancing,
  playfair,
  cinzel,
  josefin,
  montserrat,
  bebas,
};

const loaded = new Map<FontId, Promise<GlyphFont>>();

export const loadFont = (id: FontId): Promise<GlyphFont> => {
  let p = loaded.get(id);
  if (!p) {
    p = fetch(FONT_URLS[id])
      .then((r) => {
        if (!r.ok) throw new Error(`fuente ${id}`);
        return r.arrayBuffer();
      })
      .then((buf) => parse(buf) as unknown as GlyphFont);
    p.catch(() => loaded.delete(id));
    loaded.set(id, p);
  }
  return p;
};

/** Carga todas las fuentes que usa el cartel; las que fallen se omiten. */
export const loadFonts = async (ids: readonly FontId[]): Promise<Map<FontId, GlyphFont>> => {
  const unique = [...new Set(ids)];
  const out = new Map<FontId, GlyphFont>();
  await Promise.all(
    unique.map((id) =>
      loadFont(id)
        .then((f) => out.set(id, f))
        .catch(() => undefined),
    ),
  );
  return out;
};
