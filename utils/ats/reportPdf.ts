/**
 * Informe en PDF del Filtro ATS, generado en el navegador: puntaje total, gráfica de barras,
 * gráfica de radar, consejos, palabras clave y el detalle de cada categoría con su cálculo.
 * Por privacidad no incluye el nombre del archivo ni los datos de contacto del CV.
 */

import {
  BODY,
  BORDER,
  CONTENT_W,
  DARK,
  EMERALD,
  MARGIN,
  MUTED,
  PAGE_H,
  PAGE_W,
  escapePdf,
  preloadRequestPdfLogo,
  rgb,
  roundedRect,
  serializePdf,
  textWidth,
  toWinAnsi,
  wrap,
  type Rgb,
} from '../requestPdf';
import { COUNTRIES, EDUCATION_LEVELS, EXPERIENCE_LEVELS, JOB_AREAS, SCHEDULES } from './catalog';
import { formatYears, type ATSOptions, type ATSResult, type Check } from './analyze';

const GREEN_DARK: Rgb = [0.016, 0.471, 0.341]; // #047857
const LIGHT_GREEN: Rgb = [0.82, 0.98, 0.898]; // #d1fae5
const SOFT: Rgb = [0.961, 0.961, 0.961]; // #f5f5f5

const scoreColor = (score: number): Rgb => (score >= 70 ? EMERALD : score >= 50 ? GREEN_DARK : DARK);

const MARK: Record<Check['status'], string> = { ok: 'Bien', warn: 'Mejorar', bad: 'Falta', info: 'Dato' };

/** Código del informe, para que la persona y Atlas Tech Col lo identifiquen. */
export const makeReportCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `ATS-${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
};

/** Markdown sencillo de Esmeralda → bloques para el PDF (sin emojis ni signos que la fuente no tiene). */
const aiBlocks = (markdown: string) =>
  markdown
    .replace(/\r\n/g, '\n')
    .replace(/[^\x20-\x7E\xA0-\xFF\n‘’“”–—…]/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^(?:-{3,}|\*{3,}|_{3,})$/.test(line))
    .map((line) => {
      const clean = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^\*(.+)\*$/, '$1');
      const heading = /^#{1,6}\s+(.*)$/.exec(line);
      if (heading) return { kind: 'h' as const, text: clean(heading[1]) };
      const bullet = /^(?:[-*]|\d+[.)])\s+(.*)$/.exec(line);
      if (bullet) return { kind: 'li' as const, text: clean(bullet[1]) };
      return { kind: 'p' as const, text: clean(line) };
    });

export const buildATSReportPdf = async (
  result: ATSResult,
  options: ATSOptions,
  code: string,
  issuedAt = new Date(),
  aiText: string | null = null,
): Promise<Blob> => {
  const logo = await preloadRequestPdfLogo();
  const pages: string[][] = [[]];
  let y = PAGE_H - MARGIN;
  const ops = () => pages[pages.length - 1];

  const text = (value: string, x: number, size: number, color: Rgb, bold = false) =>
    ops().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escapePdf(toWinAnsi(value))}) Tj ET`);
  const textAt = (value: string, x: number, yy: number, size: number, color: Rgb, bold = false) =>
    ops().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td (${escapePdf(toWinAnsi(value))}) Tj ET`);
  const rect = (x: number, top: number, w: number, h: number, color: Rgb) =>
    ops().push(`${rgb(color)} rg ${x.toFixed(2)} ${(top - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const newPage = () => {
    pages.push([]);
    y = PAGE_H - MARGIN;
  };
  const ensure = (space: number) => {
    if (y - space < MARGIN + 30) newPage();
  };
  const paragraph = (value: string, size: number, color: Rgb, x = MARGIN, width = CONTENT_W, bold = false, lead = size * 1.45) => {
    for (const line of wrap(value, size, width, bold)) {
      ensure(lead);
      text(line, x, size, color, bold);
      y -= lead;
    }
  };
  /** Título de sección; `keep` reserva espacio para lo que sigue, así el título no queda solo al pie de la página. */
  const heading = (value: string, keep = 60) => {
    ensure(keep + 34);
    y -= 8;
    text(value, MARGIN, 14, DARK, true);
    y -= 8;
    ops().push(`${rgb(EMERALD)} rg ${MARGIN} ${(y - 2).toFixed(2)} 36 3 re f`);
    y -= 18;
  };

  /* Encabezado (igual al de la copia de contacto) */
  rect(0, PAGE_H - 118, PAGE_W, 4, EMERALD);
  const badge = 60;
  const badgeY = PAGE_H - 29 - badge;
  ops().push(`${rgb(BORDER)} rg ${roundedRect(MARGIN, badgeY, badge, badge, 14)}`);
  ops().push(`1 1 1 rg ${roundedRect(MARGIN + 1, badgeY + 1, badge - 2, badge - 2, 13)}`);
  if (logo) ops().push(`q ${badge - 14} 0 0 ${badge - 14} ${MARGIN + 7} ${(badgeY + 7).toFixed(2)} cm /Logo Do Q`);
  const textX = MARGIN + badge + 16;
  ops().push(`BT /F2 24 Tf ${textX} ${(PAGE_H - 54).toFixed(2)} Td ${rgb(DARK)} rg (Atlas) Tj ${rgb(EMERALD)} rg (Tech) Tj ${rgb(DARK)} rg (Col) Tj ET`);
  y = PAGE_H - 73;
  text('Informe del Filtro ATS para tu hoja de vida', textX, 11, [0.322, 0.322, 0.322]);
  y -= 15;
  text(`${issuedAt.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })} · Código ${code}`, textX, 9, MUTED);

  /* Puntaje total */
  y = PAGE_H - 150;
  const boxTop = y;
  ops().push(`${rgb(LIGHT_GREEN)} rg ${roundedRect(MARGIN, boxTop - 96, CONTENT_W, 96, 14)}`);
  textAt(String(result.total), MARGIN + 22, boxTop - 58, 40, DARK, true);
  textAt('/100', MARGIN + 22 + textWidth(String(result.total), 40, true) + 4, boxTop - 58, 13, MUTED);
  const vx = MARGIN + 150;
  textAt('PUNTAJE ATS', vx, boxTop - 26, 8.5, GREEN_DARK, true);
  textAt(result.verdict.label, vx, boxTop - 44, 16, DARK, true);
  let vy = boxTop - 62;
  for (const line of wrap(result.verdict.text, 10, CONTENT_W - 170)) {
    textAt(line, vx, vy, 10, BODY);
    vy -= 13;
  }
  y = boxTop - 96 - 24;

  /* Tu búsqueda */
  const label = <T extends { value: string; label: string }>(list: readonly T[], value: string) => list.find((o) => o.value === value)?.label ?? '';
  const search: [string, string][] = [
    ['País', label(COUNTRIES, options.country)],
    ['Área', label(JOB_AREAS, options.area)],
    ['Cargo', options.jobTitle.trim() || 'No indicado'],
    ['Jornada', label(SCHEDULES, options.schedule)],
    ['Estudios', label(EDUCATION_LEVELS, options.education)],
    ['Experiencia', label(EXPERIENCE_LEVELS, options.experience)],
    ['Palabras clave', result.keywords.source === 'oferta' ? 'Comparadas con la oferta que pegaste' : 'Comparadas con las más pedidas en el área'],
  ];
  if (result.stats.years !== null) search.push(['Años detectados', `${formatYears(result.stats.years)} años de experiencia según las fechas`]);
  heading('Tu búsqueda');
  for (const [k, v] of search) {
    ensure(15);
    text(k.toUpperCase(), MARGIN, 8, MUTED, true);
    text(v, MARGIN + 110, 10, BODY);
    y -= 15;
  }

  /* Gráfica de barras */
  heading('Puntaje por categoría');
  for (const c of result.categories) {
    ensure(26);
    text(c.short, MARGIN, 10, BODY, true);
    const bx = MARGIN + 110;
    const bw = CONTENT_W - 110 - 50;
    ops().push(`${rgb(SOFT)} rg ${roundedRect(bx, y - 3, bw, 10, 5)}`);
    if (c.measured && c.score > 0) ops().push(`${rgb(scoreColor(c.score))} rg ${roundedRect(bx, y - 3, Math.max(10, (bw * c.score) / 100), 10, 5)}`);
    text(c.measured ? `${c.score}/100` : 'No evaluado', bx + bw + 8, 9.5, c.measured ? DARK : MUTED, true);
    y -= 24;
  }
  ensure(14);
  text('Verde: bien (70 o más) · Verde oscuro: regular (50 a 69) · Negro: bajo (menos de 50).', MARGIN, 8.5, MUTED);
  y -= 10;

  /* Gráfica de radar */
  heading('Mapa de fortalezas', 230);
  const cx = PAGE_W / 2;
  const cy = y - 105;
  const R = 85;
  const n = result.categories.length;
  // En PDF la Y crece hacia arriba: se invierte el seno para que el primer eje quede arriba.
  const pt = (i: number, r: number) => {
    const a = Math.PI / 2 - (i * 2 * Math.PI) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  for (const level of [0.25, 0.5, 0.75, 1]) {
    const path = result.categories.map((_, i) => pt(i, R * level)).map(([px, py], i) => `${px.toFixed(2)} ${py.toFixed(2)} ${i ? 'l' : 'm'}`);
    ops().push(`${rgb(BORDER)} RG 0.7 w ${path.join(' ')} h S`);
  }
  result.categories.forEach((_, i) => {
    const [px, py] = pt(i, R);
    ops().push(`${rgb(BORDER)} RG 0.7 w ${cx.toFixed(2)} ${cy.toFixed(2)} m ${px.toFixed(2)} ${py.toFixed(2)} l S`);
  });
  const shape = result.categories.map((c, i) => pt(i, (R * (c.measured ? Math.max(c.score, 2) : 2)) / 100));
  ops().push(`${rgb(LIGHT_GREEN)} rg ${rgb(GREEN_DARK)} RG 1.4 w ${shape.map(([px, py], i) => `${px.toFixed(2)} ${py.toFixed(2)} ${i ? 'l' : 'm'}`).join(' ')} h B`);
  result.categories.forEach((c, i) => {
    const [px, py] = pt(i, R + 16);
    const lbl = `${c.short} ${c.measured ? c.score : '-'}`;
    const w = textWidth(toWinAnsi(lbl), 8.5, true);
    const x = px < cx - 5 ? px - w : px > cx + 5 ? px : px - w / 2;
    textAt(lbl, x, py - 3, 8.5, BODY, true);
  });
  y = cy - R - 34;

  /* Consejos prioritarios */
  if (result.topTips.length) {
    heading('Lo que más sube tu puntaje (en este orden)');
    result.topTips.forEach((tip, i) => {
      const lines = wrap(tip, 10, CONTENT_W - 18);
      ensure(lines.length * 14 + 4);
      text(`${i + 1}.`, MARGIN, 10, GREEN_DARK, true);
      for (const line of lines) {
        text(line, MARGIN + 18, 10, BODY);
        y -= 14;
      }
      y -= 4;
    });
  }

  /* Palabras clave */
  if (result.keywords.source !== 'ninguna') {
    heading(result.keywords.source === 'oferta' ? 'Palabras clave de la oferta' : 'Palabras clave de tu área');
    text(`ESTÁN EN TU CV (${result.keywords.found.length})`, MARGIN, 8.5, GREEN_DARK, true);
    y -= 14;
    paragraph(result.keywords.found.join(', ') || 'Ninguna todavía.', 10, BODY);
    y -= 4;
    ensure(30);
    text(`NO APARECEN (${result.keywords.missing.length})`, MARGIN, 8.5, MUTED, true);
    y -= 14;
    paragraph(result.keywords.missing.join(', ') || 'Ninguna: ¡muy bien!', 10, BODY);
  }

  /* Sugerencias de Esmeralda (IA), si la persona las pidió */
  if (aiText?.trim()) {
    heading('Sugerencias de Esmeralda (IA)');
    paragraph('Generadas con el texto de tu hoja de vida sin datos personales. La IA puede equivocarse: revisa cada una y completa los espacios como [X %] con tus datos reales.', 8.5, MUTED);
    y -= 6;
    for (const block of aiBlocks(aiText)) {
      if (block.kind === 'h') {
        ensure(40);
        y -= 4;
        text(block.text, MARGIN, 11, GREEN_DARK, true);
        y -= 16;
      } else if (block.kind === 'li') {
        const lines = wrap(block.text, 10, CONTENT_W - 14);
        ensure(Math.min(lines.length, 3) * 14);
        rect(MARGIN + 2, y + 6.5, 3.5, 3.5, EMERALD);
        for (const line of lines) {
          ensure(14);
          text(line, MARGIN + 14, 10, BODY);
          y -= 14;
        }
        y -= 2;
      } else {
        paragraph(block.text, 10, BODY, MARGIN, CONTENT_W, false, 14);
        y -= 2;
      }
    }
    y -= 6;
  }

  /* Detalle por categoría */
  heading('Detalle de cada puntaje');
  for (const c of result.categories) {
    ensure(90);
    rect(MARGIN, y + 12, CONTENT_W, 0.8, BORDER);
    y -= 6;
    text(c.label, MARGIN, 12, DARK, true);
    const sc = c.measured ? `${c.score}/100` : 'No evaluado';
    text(sc, PAGE_W - MARGIN - textWidth(sc, 12, true), 12, c.measured ? scoreColor(c.score) : MUTED, true);
    y -= 14;
    text(c.measured ? `Pesa ${c.weight}% del puntaje total` : 'No cuenta en el puntaje total', MARGIN, 8.5, MUTED);
    y -= 16;
    paragraph(`Cómo se calcula: ${c.explanation}`, 9.5, BODY);
    y -= 2;
    for (const check of c.checks) {
      const lines = wrap(check.text, 9.5, CONTENT_W - 60);
      ensure(lines.length * 13);
      text(MARK[check.status], MARGIN, 8.5, check.status === 'ok' ? GREEN_DARK : DARK, true);
      for (const line of lines) {
        text(line, MARGIN + 60, 9.5, BODY);
        y -= 13;
      }
    }
    if (c.tips.length) {
      y -= 4;
      ensure(28);
      text('CÓMO MEJORAR', MARGIN, 8.5, GREEN_DARK, true);
      y -= 13;
      for (const tip of c.tips) {
        const lines = wrap(tip, 9.5, CONTENT_W - 14);
        ensure(lines.length * 13);
        text('-', MARGIN + 2, 9.5, GREEN_DARK, true);
        for (const line of lines) {
          text(line, MARGIN + 14, 9.5, BODY);
          y -= 13;
        }
      }
    }
    y -= 14;
  }

  /* Nota final */
  ensure(60);
  paragraph(
    'Sobre este puntaje: se calcula con reglas fijas y públicas (las explicadas arriba). El mismo CV con las mismas opciones siempre obtiene el mismo resultado. Cada empresa configura su ATS a su manera, así que tómalo como una guía para mejorar y no como una garantía de que te llamen. Tu hoja de vida se analizó en tu dispositivo.' + (aiText ? ' Para las sugerencias de Esmeralda se envió, con tu autorización, el texto sin tus datos personales.' : ' No se envió a ningún servidor.'),
    8.5,
    MUTED,
  );

  pages.forEach((page, i) => {
    page.push(
      `BT /F1 8 Tf ${rgb(MUTED)} rg ${MARGIN} 32 Td (${escapePdf(toWinAnsi(`Atlas Tech Col · Filtro ATS · ${code} · Página ${i + 1} de ${pages.length}`))}) Tj ET`,
    );
  });

  return serializePdf(pages, logo);
};
