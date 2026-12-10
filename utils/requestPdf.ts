/**
 * Genera en el navegador un PDF con la copia de una solicitud de contacto.
 * Escribe el PDF a mano (texto y rectángulos con la fuente Helvetica que trae todo lector de PDF),
 * así no hace falta ninguna librería ni se envía nada a internet.
 */

export type RequestCopy = {
  ticketId: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  destinatario: string;
};

// Anchos de Helvetica (milésimas del tamaño de letra) para los caracteres 32–126.
const HELVETICA_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556,
  556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667,
  556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556,
  556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722,
  500, 500, 500, 334, 260, 334, 584,
];

export const PAGE_W = 595.28; // A4
export const PAGE_H = 841.89;
export const MARGIN = 56;
export const CONTENT_W = PAGE_W - MARGIN * 2;

const charWidth = (ch: string, bold: boolean) => {
  const base = ch.normalize('NFD')[0] ?? ch;
  const code = base.charCodeAt(0);
  const w = code >= 32 && code <= 126 ? HELVETICA_WIDTHS[code - 32] : 556;
  return bold ? w * 1.08 : w;
};

export const textWidth = (text: string, size: number, bold = false) =>
  ([...text].reduce((sum, ch) => sum + charWidth(ch, bold), 0) * size) / 1000;

/** Deja solo caracteres que la codificación WinAnsi de la fuente sabe dibujar. */
export const toWinAnsi = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/\t/g, '    ')
    .replace(/[\u202F\u2009]/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');

export const escapePdf = (text: string) => text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

/** Parte un texto en líneas que caben en el ancho dado, respetando los saltos de línea originales. */
export const wrap = (text: string, size: number, maxWidth: number, bold = false): string[] => {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/).map(toWinAnsi)) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      if (textWidth(candidate, size, bold) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      // Palabras más largas que la línea (por ejemplo enlaces) se cortan por caracteres.
      let rest = word;
      while (textWidth(rest, size, bold) > maxWidth) {
        let cut = rest.length;
        while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > maxWidth) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
};

export type Rgb = [number, number, number];
// Paleta de AtlasTechCol: blanco, verde y negro, con grises neutros (sin tonos azulados).
export const DARK: Rgb = [0.039, 0.039, 0.039]; // #0a0a0a
export const MUTED: Rgb = [0.451, 0.451, 0.451]; // #737373
export const BODY: Rgb = [0.149, 0.149, 0.149]; // #262626
export const EMERALD: Rgb = [0, 0.824, 0.416];
export const BORDER: Rgb = [0.898, 0.898, 0.898]; // #e5e5e5

export const rgb = (c: Rgb) => c.map((n) => n.toFixed(3)).join(' ');

/** Imagen JPEG lista para incrustar: sus bytes como texto Latin-1 (un carácter por byte). */
export type PdfImage = { bytes: string; width: number; height: number };

/** Ruta de un rectángulo con esquinas redondeadas (curvas de Bézier). */
export const roundedRect = (x: number, y: number, w: number, h: number, r: number) => {
  const k = r * 0.5523;
  const f = (n: number) => n.toFixed(2);
  return [
    `${f(x + r)} ${f(y)} m`,
    `${f(x + w - r)} ${f(y)} l`,
    `${f(x + w - r + k)} ${f(y)} ${f(x + w)} ${f(y + r - k)} ${f(x + w)} ${f(y + r)} c`,
    `${f(x + w)} ${f(y + h - r)} l`,
    `${f(x + w)} ${f(y + h - r + k)} ${f(x + w - r + k)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)} c`,
    `${f(x + r)} ${f(y + h)} l`,
    `${f(x + r - k)} ${f(y + h)} ${f(x)} ${f(y + h - r + k)} ${f(x)} ${f(y + h - r)} c`,
    `${f(x)} ${f(y + r)} l`,
    `${f(x)} ${f(y + r - k)} ${f(x + r - k)} ${f(y)} ${f(x + r)} ${f(y)} c`,
    'h f',
  ].join(' ');
};

const imageObject = (img: PdfImage) =>
  `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB ` +
  `/BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n${img.bytes}\nendstream`;

/**
 * Convierte las páginas (operadores de dibujo) en un archivo PDF, con el logo como imagen opcional.
 * `images` agrega otras imágenes JPEG, que las páginas dibujan como /Im0, /Im1… en el orden de sus claves.
 */
export const serializePdf = (pages: string[][], logo: PdfImage | null, images: Record<string, PdfImage> = {}): Blob => {
  // Objetos: 1 catálogo, 2 páginas, 3–4 fuentes, el logo, las imágenes y luego (página, contenido) por cada página.
  const objects: string[] = [];
  const extra = Object.values(images);
  const firstImage = logo ? 6 : 5;
  const firstPage = firstImage + extra.length;
  const pageIds = pages.map((_, i) => firstPage + i * 2);
  if (logo) objects[5] = imageObject(logo);
  extra.forEach((img, i) => (objects[firstImage + i] = imageObject(img)));
  const xEntries = [...(logo ? ['/Logo 5 0 R'] : []), ...extra.map((_, i) => `/Im${i} ${firstImage + i} 0 R`)];
  const xObjects = xEntries.length ? ` /XObject << ${xEntries.join(' ')} >>` : '';
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((page, i) => {
    const content = page.join('\n');
    objects[pageIds[i]] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjects} >> /Contents ${pageIds[i] + 1} 0 R >>`;
    objects[pageIds[i] + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });

  // Cada carácter ocupa un byte (Latin-1), así que la longitud del texto es la posición en bytes.
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
};

/** Arma el PDF y lo devuelve como Blob listo para descargar. */
export const buildRequestPdf = (data: RequestCopy, logo: PdfImage | null = null, issuedAt = new Date()): Blob => {
  const pages: string[][] = [[]];
  let y = PAGE_H - MARGIN;
  const ops = () => pages[pages.length - 1];

  const text = (value: string, x: number, size: number, color: Rgb, bold = false) => {
    ops().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escapePdf(toWinAnsi(value))}) Tj ET`);
  };
  const rect = (x: number, top: number, w: number, h: number, color: Rgb) => {
    ops().push(`${rgb(color)} rg ${x.toFixed(2)} ${(top - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };
  const newPage = () => {
    pages.push([]);
    y = PAGE_H - MARGIN;
  };
  const ensure = (space: number) => {
    if (y - space < MARGIN + 30) newPage();
  };

  // Encabezado
  // Fondo blanco (el de la página) con la franja verde de la marca debajo.
  rect(0, PAGE_H - 118, PAGE_W, 4, EMERALD);
  // Logo en un cuadro blanco redondeado con borde gris, como en la barra del sitio.
  const badge = 60;
  const badgeY = PAGE_H - 29 - badge;
  ops().push(`${rgb(BORDER)} rg ${roundedRect(MARGIN, badgeY, badge, badge, 14)}`);
  ops().push(`1 1 1 rg ${roundedRect(MARGIN + 1, badgeY + 1, badge - 2, badge - 2, 13)}`);
  if (logo) {
    const inner = badge - 14;
    ops().push(`q ${inner} 0 0 ${inner} ${MARGIN + 7} ${(badgeY + 7).toFixed(2)} cm /Logo Do Q`);
  }
  const textX = MARGIN + badge + 16;
  // Nombre con los colores de la marca: Atlas y Col en negro, Tech en verde (Tj avanza solo).
  ops().push(
    `BT /F2 24 Tf ${textX} ${(PAGE_H - 54).toFixed(2)} Td ${rgb(DARK)} rg (Atlas) Tj ${rgb(EMERALD)} rg (Tech) Tj ${rgb(DARK)} rg (Col) Tj ET`,
  );
  y = PAGE_H - 73;
  text('Copia de tu solicitud de contacto', textX, 11, [0.322, 0.322, 0.322]);
  const fecha = issuedAt.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
  y -= 15;
  text(fecha, textX, 9, MUTED);

  // Código de referencia
  y = PAGE_H - 160;
  text('CÓDIGO DE REFERENCIA', MARGIN, 8.5, MUTED, true);
  y -= 20;
  text(data.ticketId, MARGIN, 16, DARK, true);
  y -= 26;

  const field = (label: string, value: string) => {
    const lines = wrap(value || 'No especificado', 11, CONTENT_W);
    // Basta con que quepan la etiqueta y las primeras líneas; el resto sigue en la página siguiente.
    ensure(22 + Math.min(lines.length, 3) * 15);
    ops().push(`${rgb(BORDER)} RG 0.8 w ${MARGIN} ${(y + 4).toFixed(2)} m ${PAGE_W - MARGIN} ${(y + 4).toFixed(2)} l S`);
    y -= 14;
    text(label.toUpperCase(), MARGIN, 8.5, MUTED, true);
    y -= 16;
    for (const line of lines) {
      ensure(15);
      text(line, MARGIN, 11, BODY);
      y -= 15;
    }
    y -= 8;
  };

  field('Enviado a', data.destinatario);
  field('Remitente', data.name);
  field('Correo de contacto', data.email);
  field('Teléfono / Celular', data.phone);
  field('Área de interés', data.subject);
  field('Detalles del requerimiento', data.message);

  ensure(40);
  y -= 10;
  for (const line of wrap(
    'Guarda este documento como constancia. Te responderemos al correo indicado lo antes posible. Si necesitas hacer seguimiento, menciona el código de referencia.',
    9,
    CONTENT_W,
  )) {
    text(line, MARGIN, 9, MUTED);
    y -= 13;
  }

  // Pie de página con numeración
  pages.forEach((page, i) => {
    page.push(
      `BT /F1 8 Tf ${rgb(MUTED)} rg ${MARGIN} 32 Td (${escapePdf(toWinAnsi(`Atlas Tech Col · atlastechcol.netlify.app · Página ${i + 1} de ${pages.length}`))}) Tj ET`,
    );
  });

  return serializePdf(pages, logo);
};

/**
 * Carga el logo del sitio y lo pasa a JPEG con fondo blanco (el PDF lo incrusta tal cual, sin librerías).
 * Si algo falla, el PDF se genera igual sin el logo.
 */
export const loadLogo = async (src = '/logo-simbolo.png', size = 256): Promise<PdfImage | null> => {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    const bytes = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
    return { bytes, width: size, height: size };
  } catch {
    return null;
  }
};

let logoPromise: Promise<PdfImage | null> | null = null;

/**
 * Prepara el logo antes de que la persona toque el botón. Así la descarga sale en el mismo toque:
 * Safari en iPhone puede bloquear una descarga que llega mucho después del toque.
 */
export const preloadRequestPdfLogo = () => {
  logoPromise ??= loadLogo();
  return logoPromise;
};

/**
 * Descarga un PDF con el nombre de archivo dado.
 * El archivo se entrega como binario genérico (application/octet-stream) y no como application/pdf:
 * con el tipo PDF, Safari en iPhone y iPad abre el visor en lugar de descargar, aunque el enlace
 * pida descargar. Con el binario, todos los navegadores lo guardan en Descargas con su nombre .pdf.
 */
export const downloadPdfBlob = (pdf: Blob, fileName: string) => {
  const blob = new Blob([pdf], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // En iPhone la descarga empieza unos segundos después del clic: el enlace temporal vive un minuto.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/** Descarga la copia en PDF con un nombre de archivo que incluye el código de referencia. */
export const downloadRequestPdf = async (data: RequestCopy) => {
  const pdf = buildRequestPdf(data, await preloadRequestPdfLogo());
  downloadPdfBlob(pdf, `solicitud-${data.ticketId.replace(/[^A-Za-z0-9-]/g, '')}.pdf`);
};
