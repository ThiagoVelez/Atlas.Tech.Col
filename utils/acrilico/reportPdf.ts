/**
 * PDF para el cliente de Acrílico Studio 3D (mismo formato que el de Neón Studio 3D): vistas de día,
 * de noche y en ángulo, cómo queda con acrílico a la medida, y la ficha del cartel para fabricarlo.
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
import { canBeDoubleSided, fontLabel, LED_COLORS, lightingLabel, logoModeLabel, materialHex, materialLabel, mountingLabel } from './catalog';
import { boxSize, logoMode, normalizeRotation, plateLabel, quoteAreas, signBox, type Fonts } from './plate';

/** " · girado 15° a la derecha" (vacío si va recto). */
const turnLabel = (deg: number | undefined) => {
  const r = normalizeRotation(deg);
  return r ? ` · girado ${Math.abs(r)}° a la ${r > 0 ? 'derecha' : 'izquierda'}` : '';
};
import type { AcrylicSign } from './types';

export type AcrylicPdfShots = { dia: PdfImage; noche?: PdfImage; angulo: PdfImage; medida?: { dia: PdfImage; sign: AcrylicSign } };
export type AcrylicPdfData = { sign: AcrylicSign; fonts: Fonts; wallLabel: string; negocio?: string; cliente?: string; issuedAt?: Date };

export const ACRYLIC_PDF_NOTE =
  'Simulación de referencia: los colores, el brillo del espejo y la luz reales pueden variar según la pantalla, el acrílico y la instalación.';

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const cm = (n: number) => `${Math.round(n)}`;
const m2 = (n: number) => `${n.toFixed(2).replace('.', ',')} m²`;

export const signSizeLabel = (sign: AcrylicSign, fonts: Fonts) => {
  const { w, h } = boxSize(signBox(sign, fonts));
  return `${cm(w)} x ${cm(h)} cm`;
};

export const mountingText = (sign: AcrylicSign) => {
  const hw = { plata: 'plateados', dorado: 'dorados', negro: 'negros' }[sign.hardware];
  const extra = sign.mounting === 'pared' ? '' : ` (herrajes ${hw})`;
  return `${mountingLabel(sign.mounting)}${extra}`;
};

export const lightingText = (sign: AcrylicSign) => {
  if (sign.lighting === 'ninguna') return lightingLabel('ninguna');
  const led = LED_COLORS.find((l) => l.hex.toLowerCase() === sign.ledColor.toLowerCase())?.label ?? sign.ledColor.toUpperCase();
  return `${lightingLabel(sign.lighting)}, LED ${led.toLowerCase()}`;
};

export const buildAcrylicPdf = (data: AcrylicPdfData, shots: AcrylicPdfShots, logo: PdfImage | null = null): Blob => {
  const { sign, fonts } = data;
  // Nombre de cada imagen (/Im0, /Im1...) según el orden en que se entregan a serializePdf.
  const order = ['dia', 'angulo', ...(shots.noche ? ['noche'] : []), ...(shots.medida ? ['medida'] : [])];
  const im = (key: string) => `Im${order.indexOf(key)}`;
  const pages: string[][] = [[]];
  let y = PAGE_H - MARGIN;
  const ops = () => pages[pages.length - 1];
  const text = (value: string, x: number, size: number, color: Rgb, bold = false) => {
    ops().push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escapePdf(toWinAnsi(value))}) Tj ET`);
  };
  const rect = (x: number, top: number, w: number, h: number, color: Rgb) => {
    ops().push(`${rgb(color)} rg ${x.toFixed(2)} ${(top - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };
  const image = (name: string, img: PdfImage, x: number, top: number, maxW: number, maxH: number) => {
    const scale = Math.min(maxW / img.width, maxH / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ops().push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(x + (maxW - w) / 2).toFixed(2)} ${(top - h).toFixed(2)} cm /${name} Do Q`);
    return h;
  };

  // Encabezado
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
  text('Simulación de cartel en acrílico', textX, 18, DARK, true);
  y -= 17;
  const who = [data.negocio?.trim(), data.cliente?.trim() ? `Cliente: ${data.cliente.trim()}` : ''].filter(Boolean).join('  ·  ');
  if (who) {
    text(who, textX, 10.5, BODY);
    y -= 14;
  }
  text((data.issuedAt ?? new Date()).toLocaleDateString('es-CO', { dateStyle: 'long' }), textX, 9, MUTED);
  rect(0, PAGE_H - 104, PAGE_W, 4, EMERALD);

  // Vistas: la grande de día; abajo de noche (si lleva luz) y en ángulo.
  y = PAGE_H - 130;
  text('DE FRENTE, DE DÍA', MARGIN, 8.5, MUTED, true);
  y -= 10;
  y -= image(im('dia'), shots.dia, MARGIN, y, CONTENT_W, 330) + 24;
  const half = (CONTENT_W - 14) / 2;
  if (shots.noche) {
    text('DE NOCHE', MARGIN, 8.5, MUTED, true);
    text('EN ÁNGULO', MARGIN + half + 14, 8.5, MUTED, true);
    y -= 10;
    const hN = image(im('noche'), shots.noche, MARGIN, y, half, 220);
    const hA = image(im('angulo'), shots.angulo, MARGIN + half + 14, y, half, 220);
    y -= Math.max(hN, hA);
  } else {
    text('EN ÁNGULO', MARGIN, 8.5, MUTED, true);
    y -= 10;
    y -= image(im('angulo'), shots.angulo, MARGIN, y, CONTENT_W, 220);
  }

  // Segunda página: acrílico a la medida y la ficha.
  pages.push([]);
  y = PAGE_H - MARGIN - 10;
  if (shots.medida) {
    text('Con acrílico a la medida', MARGIN, 16, DARK, true);
    y -= 18;
    text(`${plateLabel(shots.medida.sign.plate)} · ${signSizeLabel(shots.medida.sign, fonts)}`, MARGIN, 10, BODY);
    y -= 16;
    y -= image(im('medida'), shots.medida.dia, MARGIN, y, CONTENT_W * 0.62, 200) + 34;
  }

  text('Detalles del cartel', MARGIN, 16, DARK, true);
  y -= 30;
  const row = (label: string, value: string) => {
    ops().push(`${rgb(BORDER)} RG 0.8 w ${MARGIN} ${(y + 14).toFixed(2)} m ${PAGE_W - MARGIN} ${(y + 14).toFixed(2)} l S`);
    text(label.toUpperCase(), MARGIN, 8.5, MUTED, true);
    const lines = wrap(value, 10.5, CONTENT_W - 150);
    lines.forEach((line, i) => {
      text(line, MARGIN + 150, 10.5, BODY);
      if (i < lines.length - 1) y -= 14;
    });
    y -= 24;
  };
  const areas = quoteAreas(sign, fonts);
  row('Medida total', signSizeLabel(sign, fonts));
  row('Placa', plateLabel(sign.plate));
  if (sign.plate.shape !== 'ninguna' && sign.plate.rim !== 'ninguno') row('Aro', `Aro ${sign.plate.rim === 'plata' ? 'plateado' : sign.plate.rim}`);
  row('Montaje', mountingText(sign));
  if (canBeDoubleSided(sign.mounting)) row('Caras', sign.doubleSided ? 'Doble cara (se lee por los dos lados)' : 'Una cara');
  row('Iluminación', lightingText(sign));
  row('Pared', data.wallLabel);
  row('Área para cotizar', `Placa ${m2(areas.plateM2)} · letras ${m2(areas.lettersM2)}${areas.logoM2 > 0 ? ` · imagen ${m2(areas.logoM2)}` : ''}${sign.doubleSided && canBeDoubleSided(sign.mounting) ? ' (por cara)' : ''}`);

  y -= 8;
  text('LETRAS', MARGIN, 8.5, MUTED, true);
  y -= 22;
  if (!sign.texts.some((t) => t.text.trim())) {
    text('Sin letras', MARGIN, 11, BODY);
    y -= 20;
  }
  for (const t of sign.texts) {
    if (!t.text.trim()) continue;
    if (y < 90) {
      pages.push([]);
      y = PAGE_H - MARGIN - 10;
    }
    ops().push(`${rgb(BORDER)} rg ${roundedRect(MARGIN, y - 3, 16, 14, 3)}`);
    ops().push(`${rgb(hexToRgb(materialHex(t.material, t.color)))} rg ${roundedRect(MARGIN + 1, y - 2, 14, 12, 2)}`);
    text(t.text.slice(0, 40), MARGIN + 26, 11, DARK, true);
    y -= 14;
    text(`${fontLabel(t.font)} · ${cm(t.heightCm)} cm de alto · ${materialLabel(t.material, t.color).toLowerCase()} · ${t.thicknessMm} mm${turnLabel(t.rotation)}`, MARGIN + 26, 9.5, BODY);
    y -= 22;
  }
  const mode = logoMode(sign);
  if (sign.logo && mode) {
    const l = sign.logo;
    if (y < 90) {
      pages.push([]);
      y = PAGE_H - MARGIN - 10;
    }
    if (mode === 'relieve') {
      ops().push(`${rgb(BORDER)} rg ${roundedRect(MARGIN, y - 3, 16, 14, 3)}`);
      ops().push(`${rgb(hexToRgb(materialHex(l.material, l.color)))} rg ${roundedRect(MARGIN + 1, y - 2, 14, 12, 2)}`);
    }
    text(`Imagen: ${logoModeLabel(mode).toLowerCase()}`, MARGIN + 26, 11, DARK, true);
    y -= 14;
    const tone = l.tint ? ` (a un color, ${l.tint.toUpperCase()})` : l.grayscale ? ' (en blanco y negro)' : '';
    const size = `${cm(l.widthCm)} x ${cm(l.widthCm * l.aspect)} cm`;
    const detail =
      mode === 'relieve'
        ? `${size} · ${materialLabel(l.material, l.color).toLowerCase()} · ${l.thicknessMm} mm`
        : mode === 'cortado'
          ? `${size} · impresión${tone || ' a color'} sobre acrílico de ${l.thicknessMm} mm, cortada con su silueta`
          : `${size} · impresión UV sobre la placa${tone}`;
    text(detail + turnLabel(l.rotation), MARGIN + 26, 9.5, BODY);
    y -= 22;
  }

  y -= 10;
  for (const line of wrap(ACRYLIC_PDF_NOTE, 9, CONTENT_W)) {
    text(line, MARGIN, 9, MUTED);
    y -= 13;
  }

  pages.forEach((page, i) => {
    page.push(
      `BT /F1 8 Tf ${rgb(MUTED)} rg ${MARGIN} 32 Td (${escapePdf(toWinAnsi(`Acrílico Studio 3D · Atlas Tech Col · Página ${i + 1} de ${pages.length}`))}) Tj ET`,
    );
  });

  const byKey: Record<string, PdfImage | undefined> = { dia: shots.dia, angulo: shots.angulo, noche: shots.noche, medida: shots.medida?.dia };
  const images: Record<string, PdfImage> = Object.fromEntries(order.map((k) => [k, byKey[k] as PdfImage]));
  return serializePdf(pages, logo, images);
};
