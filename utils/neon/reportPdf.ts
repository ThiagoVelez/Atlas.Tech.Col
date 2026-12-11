/**
 * PDF para el cliente de Neón Studio 3D, generado en el navegador: vistas de noche, de día y
 * en ángulo, la pared, el tamaño, los colores y los metros de neón por color.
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
  roundedRect,
  rgb,
  serializePdf,
  toWinAnsi,
  wrap,
  type PdfImage,
  type Rgb,
} from '../requestPdf';
import { acrylicLabel, acrylicSizeLabel } from './acrylic';
import { colorHex, colorLabel } from './colors';
import { metersByColor } from './geometry';
import type { NeonDesign } from './types';

/** `medida`: las mismas vistas con la lámina cortada a la medida del neón (silueta), si el cartel no la lleva ya. */
export type NeonPdfShots = { dia: PdfImage; noche: PdfImage; angulo: PdfImage; medida?: { noche: PdfImage; dia: PdfImage; design: NeonDesign } };
export type NeonPdfData = { design: NeonDesign; wallLabel: string; negocio?: string; cliente?: string; issuedAt?: Date };

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Metros con coma decimal, como se escribe en Colombia: 1,25 m. */
const formatMeters = (m: number) => `${m.toFixed(2).replace('.', ',')} m`;

export const NEON_PDF_NOTE =
  'Simulación de referencia: el color y el brillo reales pueden variar según la pantalla y la instalación.';

export const buildNeonPdf = (data: NeonPdfData, shots: NeonPdfShots, logo: PdfImage | null = null): Blob => {
  const pages: string[][] = [[]];
  let y = PAGE_H - MARGIN;
  const ops = () => pages[pages.length - 1];
  const text = (value: string, x: number, size: number, color: Rgb, bold = false) => {
    ops().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escapePdf(toWinAnsi(value))}) Tj ET`);
  };
  const rect = (x: number, top: number, w: number, h: number, color: Rgb) => {
    ops().push(`${rgb(color)} rg ${x.toFixed(2)} ${(top - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };
  /** Dibuja la imagen /ImN dentro de un ancho dado, con su proporción, y deja y debajo de ella. */
  const image = (name: string, img: PdfImage, x: number, top: number, maxW: number, maxH: number) => {
    const scale = Math.min(maxW / img.width, maxH / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ops().push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(x + (maxW - w) / 2).toFixed(2)} ${(top - h).toFixed(2)} cm /${name} Do Q`);
    return h;
  };

  // Encabezado: logo opcional, título y datos, con la franja verde de la marca.
  const badge = 52;
  const badgeY = PAGE_H - 26 - badge;
  let textX = MARGIN;
  if (logo) {
    ops().push(`${rgb(BORDER)} rg ${roundedRect(MARGIN, badgeY, badge, badge, 12)}`);
    ops().push(`1 1 1 rg ${roundedRect(MARGIN + 1, badgeY + 1, badge - 2, badge - 2, 11)}`);
    ops().push(`q ${badge - 12} 0 0 ${badge - 12} ${MARGIN + 6} ${(badgeY + 6).toFixed(2)} cm /Logo Do Q`);
    textX = MARGIN + badge + 14;
  }
  y = PAGE_H - 46;
  text('Simulación de cartel en neón flex', textX, 18, DARK, true);
  y -= 17;
  const who = [data.negocio?.trim(), data.cliente?.trim() ? `Cliente: ${data.cliente.trim()}` : ''].filter(Boolean).join('  ·  ');
  if (who) {
    text(who, textX, 10.5, BODY);
    y -= 14;
  }
  text((data.issuedAt ?? new Date()).toLocaleDateString('es-CO', { dateStyle: 'long' }), textX, 9, MUTED);
  rect(0, PAGE_H - 104, PAGE_W, 4, EMERALD);

  // Vistas
  y = PAGE_H - 130;
  text('DE NOCHE', MARGIN, 8.5, MUTED, true);
  y -= 10;
  y -= image('Im1', shots.noche, MARGIN, y, CONTENT_W, 330) + 24;
  const half = (CONTENT_W - 14) / 2;
  text('DE DÍA', MARGIN, 8.5, MUTED, true);
  text('EN ÁNGULO, DE NOCHE', MARGIN + half + 14, 8.5, MUTED, true);
  y -= 10;
  const hDia = image('Im0', shots.dia, MARGIN, y, half, 220);
  const hAng = image('Im2', shots.angulo, MARGIN + half + 14, y, half, 220);
  y -= Math.max(hDia, hAng);

  // Segunda página: el acrílico a la medida (noche y día del mismo tamaño, lado a lado) y los detalles.
  pages.push([]);
  y = PAGE_H - MARGIN - 10;
  if (shots.medida) {
    text('Con acrílico a la medida', MARGIN, 16, DARK, true);
    y -= 18;
    const size = acrylicSizeLabel(shots.medida.design);
    text(`${acrylicLabel(shots.medida.design)}${size ? ` · lámina de ${size}` : ''}`, MARGIN, 10, BODY);
    y -= 26;
    text('DE NOCHE', MARGIN, 8.5, MUTED, true);
    text('DE DÍA', MARGIN + half + 14, 8.5, MUTED, true);
    y -= 10;
    const hNoche = image('Im3', shots.medida.noche, MARGIN, y, half, 220);
    const hDiaMedida = image('Im4', shots.medida.dia, MARGIN + half + 14, y, half, 220);
    y -= Math.max(hNoche, hDiaMedida) + 40;
  }

  text('Detalles del cartel', MARGIN, 16, DARK, true);
  y -= 30;
  const row = (label: string, value: string) => {
    ops().push(`${rgb(BORDER)} RG 0.8 w ${MARGIN} ${(y + 14).toFixed(2)} m ${PAGE_W - MARGIN} ${(y + 14).toFixed(2)} l S`);
    text(label.toUpperCase(), MARGIN, 8.5, MUTED, true);
    text(value, MARGIN + 150, 11, BODY);
    y -= 26;
  };
  row('Pared', data.wallLabel);
  row('Tamaño', `${Math.round(data.design.widthCm)} x ${Math.round(data.design.heightCm)} cm`);
  row('Montaje', acrylicLabel(data.design));
  const sheet = acrylicSizeLabel(data.design);
  if (sheet) row('Medida del acrílico', sheet);

  y -= 10;
  text('COLORES Y METROS DE NEÓN', MARGIN, 8.5, MUTED, true);
  y -= 22;
  const meters = metersByColor(data.design);
  if (!meters.length) {
    text('Sin neón dibujado', MARGIN, 11, BODY);
    y -= 20;
  }
  for (const { color, meters: m } of meters) {
    ops().push(`${rgb(BORDER)} rg ${roundedRect(MARGIN, y - 3, 16, 14, 3)}`);
    ops().push(`${rgb(hexToRgb(colorHex(color)))} rg ${roundedRect(MARGIN + 1, y - 2, 14, 12, 2)}`);
    text(colorLabel(color), MARGIN + 26, 11, BODY);
    text(formatMeters(m), MARGIN + 150, 11, DARK, true);
    y -= 22;
  }
  if (meters.length > 1) {
    const total = meters.reduce((sum, c) => sum + c.meters, 0);
    text('Total', MARGIN + 26, 11, BODY, true);
    text(formatMeters(Math.round(total * 100) / 100), MARGIN + 150, 11, DARK, true);
    y -= 22;
  }

  y -= 16;
  for (const line of wrap(NEON_PDF_NOTE, 9, CONTENT_W)) {
    text(line, MARGIN, 9, MUTED);
    y -= 13;
  }

  pages.forEach((page, i) => {
    page.push(
      `BT /F1 8 Tf ${rgb(MUTED)} rg ${MARGIN} 32 Td (${escapePdf(toWinAnsi(`Neón Studio 3D · Atlas Tech Col · Página ${i + 1} de ${pages.length}`))}) Tj ET`,
    );
  });

  // El orden fija los nombres: Im0 día, Im1 noche, Im2 ángulo, Im3 y Im4 a la medida.
  const images: Record<string, PdfImage> = { dia: shots.dia, noche: shots.noche, angulo: shots.angulo };
  if (shots.medida) Object.assign(images, { medidaNoche: shots.medida.noche, medidaDia: shots.medida.dia });
  return serializePdf(pages, logo, images);
};
