/**
 * Lee el texto de una hoja de vida (PDF, Word .docx o .txt) en el navegador, igual que lo haría un
 * ATS: solo cuenta el texto que se puede seleccionar. Además mide lo que suele confundir a los ATS
 * (columnas, tablas, imágenes). El archivo nunca sale del dispositivo.
 */

export type ExtractedCV = {
  fileName: string;
  kind: 'pdf' | 'docx' | 'txt';
  text: string;
  pages: number;
  /** Proporción de líneas con dos bloques de texto separados (diseño a dos columnas). */
  columnRatio: number;
  images: number;
  tables: number;
};

export const MAX_CV_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_CV = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

export class CVReadError extends Error {}

const kindOf = (file: File): ExtractedCV['kind'] | null => {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
  if (name.endsWith('.docx')) return 'docx';
  if (name.endsWith('.txt') || file.type === 'text/plain') return 'txt';
  return null;
};

type PdfItem = { str: string; x: number; y: number; w: number };

const readPdf = async (data: ArrayBuffer) => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const workerUrl = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  // En pdfjs 6, destroy() vive en la tarea de carga (no en el documento).
  const loadingTask = pdfjs.getDocument({ data, disableFontFace: true });
  const doc = await loadingTask.promise;
  const lines: string[] = [];
  let twoBlockLines = 0;
  let farStartLines = 0;
  let totalLines = 0;
  let images = 0;

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const width = page.getViewport({ scale: 1 }).width;
    const content = await page.getTextContent();
    const items: PdfItem[] = [];
    for (const raw of content.items) {
      if (!('str' in raw) || !raw.str.trim()) continue;
      items.push({ str: raw.str, x: raw.transform[4], y: raw.transform[5], w: raw.width });
    }

    // Agrupa por renglón (misma altura) y ordena de arriba abajo, de izquierda a derecha.
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: PdfItem[][] = [];
    for (const item of items) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row[0].y - item.y) < 3) row.push(item);
      else rows.push([item]);
    }

    // Margen izquierdo de la página: donde empieza la mayoría del texto.
    const leftEdge = Math.min(...rows.map((r) => Math.min(...r.map((i) => i.x))));

    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      // Renglón que empieza lejos del margen: texto de una segunda columna (o barra lateral).
      if (row[0].x - leftEdge > width * 0.25) farStartLines++;
      let line = '';
      let blocks = 1;
      for (let i = 0; i < row.length; i++) {
        const gap = i ? row[i].x - (row[i - 1].x + row[i - 1].w) : 0;
        if (i && gap > Math.max(40, width * 0.12)) {
          // Bloque separado (otra columna): va en su propio renglón.
          blocks++;
          lines.push(line.trim());
          line = row[i].str;
          continue;
        }
        line += (i && gap > 1 && !line.endsWith(' ') ? ' ' : '') + row[i].str;
      }
      lines.push(line.trim());
      totalLines++;
      if (blocks >= 2) twoBlockLines++;
    }
    lines.push('');

    if (p <= 2) {
      try {
        const ops = await page.getOperatorList();
        const { OPS } = pdfjs;
        images += ops.fnArray.filter(
          (fn) => fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageXObjectRepeat,
        ).length;
      } catch {
        /* si no se pueden contar las imágenes, se ignora */
      }
    }
    page.cleanup();
  }
  const pages = doc.numPages;
  await loadingTask.destroy();
  // Un título centrado empieza lejos del margen, pero es solo un renglón: por eso se pide una proporción alta.
  const columnRatio = totalLines ? Math.max(twoBlockLines, farStartLines) / totalLines : 0;
  return { text: lines.join('\n'), pages, columnRatio, images };
};

const readDocx = async (data: ArrayBuffer) => {
  const mammoth = (await import('mammoth')).default;
  const [raw, html] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer: data }),
    mammoth.convertToHtml({ arrayBuffer: data }),
  ]);
  const text = raw.value.replace(/\n{3,}/g, '\n\n');
  const words = text.split(/\s+/).filter(Boolean).length;
  return {
    text,
    pages: Math.max(1, Math.ceil(words / 550)),
    columnRatio: 0,
    images: (html.value.match(/<img\b/g) ?? []).length,
    tables: (html.value.match(/<table\b/g) ?? []).length,
  };
};

export const extractCV = async (file: File): Promise<ExtractedCV> => {
  const kind = kindOf(file);
  if (!kind) throw new CVReadError('Formato no compatible. Sube tu hoja de vida en PDF, Word (.docx) o texto (.txt).');
  if (file.size > MAX_CV_BYTES) throw new CVReadError('El archivo pesa más de 10 MB. Una hoja de vida para ATS debería pesar mucho menos.');

  const data = await file.arrayBuffer();
  try {
    if (kind === 'pdf') {
      const r = await readPdf(data);
      return { fileName: file.name, kind, tables: 0, ...r };
    }
    if (kind === 'docx') {
      const r = await readDocx(data);
      return { fileName: file.name, kind, ...r };
    }
    const text = new TextDecoder().decode(data);
    const words = text.split(/\s+/).filter(Boolean).length;
    return { fileName: file.name, kind, text, pages: Math.max(1, Math.ceil(words / 550)), columnRatio: 0, images: 0, tables: 0 };
  } catch (error) {
    if (error instanceof CVReadError) throw error;
    const name = (error as { name?: string })?.name;
    if (name === 'PasswordException') throw new CVReadError('El PDF tiene contraseña. Los ATS tampoco pueden abrirlo: guárdalo sin contraseña.');
    throw new CVReadError('No pudimos leer el archivo. Puede estar dañado; prueba exportándolo de nuevo a PDF o .docx.');
  }
};
