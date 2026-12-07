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

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const MARGIN = 56;
const CONTENT_W = PAGE_W - MARGIN * 2;

const charWidth = (ch: string, bold: boolean) => {
  const base = ch.normalize('NFD')[0] ?? ch;
  const code = base.charCodeAt(0);
  const w = code >= 32 && code <= 126 ? HELVETICA_WIDTHS[code - 32] : 556;
  return bold ? w * 1.08 : w;
};

const textWidth = (text: string, size: number, bold = false) =>
  ([...text].reduce((sum, ch) => sum + charWidth(ch, bold), 0) * size) / 1000;

/** Deja solo caracteres que la codificación WinAnsi de la fuente sabe dibujar. */
const toWinAnsi = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/\t/g, '    ')
    .replace(/[\u202F\u2009]/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');

const escapePdf = (text: string) => text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

/** Parte un texto en líneas que caben en el ancho dado, respetando los saltos de línea originales. */
const wrap = (text: string, size: number, maxWidth: number, bold = false): string[] => {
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

type Rgb = [number, number, number];
const DARK: Rgb = [0.059, 0.09, 0.165];
const MUTED: Rgb = [0.392, 0.455, 0.545];
const BODY: Rgb = [0.118, 0.161, 0.231];
const EMERALD: Rgb = [0, 0.824, 0.416];
const BORDER: Rgb = [0.886, 0.91, 0.941];

const rgb = (c: Rgb) => c.map((n) => n.toFixed(3)).join(' ');

/** Arma el PDF y lo devuelve como Blob listo para descargar. */
export const buildRequestPdf = (data: RequestCopy, issuedAt = new Date()): Blob => {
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
  rect(0, PAGE_H, PAGE_W, 118, DARK);
  rect(0, PAGE_H - 118, PAGE_W, 4, EMERALD);
  y = PAGE_H - 50;
  text('Atlas Tech Col', MARGIN, 22, [1, 1, 1], true);
  y -= 24;
  text('Copia de tu solicitud de contacto', MARGIN, 12, [0.8, 0.84, 0.88]);
  const fecha = issuedAt.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
  y -= 18;
  text(fecha, MARGIN, 9.5, [0.6, 0.65, 0.72]);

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

  // Objetos: 1 catálogo, 2 páginas, 3–4 fuentes, luego (página, contenido) por cada página.
  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 5 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((page, i) => {
    const content = page.join('\n');
    objects[pageIds[i]] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageIds[i] + 1} 0 R >>`;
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

/** Descarga la copia en PDF con un nombre de archivo que incluye el código de referencia. */
export const downloadRequestPdf = (data: RequestCopy) => {
  const blob = buildRequestPdf(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `solicitud-${data.ticketId.replace(/[^A-Za-z0-9-]/g, '')}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};
