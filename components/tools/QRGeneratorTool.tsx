import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode } from 'lucide-react';
import ToolModal, { Field, Segmented, downloadBlob, fieldClass } from './ToolModal';

type Kind = 'url' | 'whatsapp' | 'wifi' | 'texto';
type Level = 'L' | 'M' | 'Q' | 'H';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'url', label: 'Enlace' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'wifi', label: 'WiFi' },
  { value: 'texto', label: 'Texto' },
];

/** En el formato WIFI: los caracteres \ ; , : " se escapan con barra invertida. */
const escapeWifi = (v: string) => v.replace(/([\\;,:"])/g, '\\$1');

const onlyDigits = (v: string) => v.replace(/\D/g, '');

/** Arma el contenido del QR según el tipo; devuelve null y un aviso si falta algo. */
export const buildContent = (
  kind: Kind,
  f: { url: string; country: string; phone: string; message: string; ssid: string; password: string; security: string; hidden: boolean; text: string }
): { value: string | null; problem?: string } => {
  switch (kind) {
    case 'url': {
      const raw = f.url.trim();
      if (!raw) return { value: null, problem: 'Escribe la dirección de tu página o perfil.' };
      const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
      try {
        const u = new URL(withScheme);
        if (!['http:', 'https:'].includes(u.protocol)) return { value: null, problem: 'Usa una dirección que empiece por http:// o https://.' };
        return { value: u.toString() };
      } catch {
        return { value: null, problem: 'Esa dirección no parece válida. Ejemplo: atlastechcol.com' };
      }
    }
    case 'whatsapp': {
      const phone = onlyDigits(f.phone);
      if (phone.length < 7) return { value: null, problem: 'Escribe el número de celular sin espacios ni guiones.' };
      const text = f.message.trim() ? `?text=${encodeURIComponent(f.message.trim())}` : '';
      return { value: `https://wa.me/${onlyDigits(f.country)}${phone}${text}` };
    }
    case 'wifi': {
      if (!f.ssid.trim()) return { value: null, problem: 'Escribe el nombre de la red WiFi.' };
      if (f.security !== 'nopass' && !f.password) return { value: null, problem: 'Escribe la contraseña de la red.' };
      const pass = f.security === 'nopass' ? '' : `P:${escapeWifi(f.password)};`;
      return { value: `WIFI:T:${f.security};S:${escapeWifi(f.ssid.trim())};${pass}${f.hidden ? 'H:true;' : ''};` };
    }
    case 'texto':
      return f.text.trim() ? { value: f.text } : { value: null, problem: 'Escribe el texto que quieres guardar en el código.' };
  }
};

export const QRGeneratorTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [kind, setKind] = useState<Kind>('url');
  const [form, setForm] = useState({
    url: '',
    country: '57',
    phone: '',
    message: '',
    ssid: '',
    password: '',
    security: 'WPA',
    hidden: false,
    text: '',
  });
  const [fg, setFg] = useState('#0f172a');
  const [bg, setBg] = useState('#ffffff');
  const [level, setLevel] = useState<Level>('M');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));

  const content = useMemo(() => buildContent(kind, form), [kind, form]);
  const options = useMemo(() => ({ errorCorrectionLevel: level, margin: 2, color: { dark: fg, light: bg } }), [level, fg, bg]);

  // Contraste: si el código es más claro que el fondo, muchos lectores no lo leen.
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [l1, l2] = [lum(fg), lum(bg)];
  const contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const lowContrast = contrast < 4 || l1 > l2;

  useEffect(() => {
    let cancelled = false;
    if (!content.value) {
      setDataUrl(null);
      return;
    }
    QRCode.toDataURL(content.value, { ...options, width: 1024 })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl(null);
          setError('El contenido es demasiado largo para un código QR. Acórtalo o baja el nivel de corrección.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [content.value, options]);

  const fileBase = `qr-${kind}`;

  const downloadPng = async () => {
    if (!dataUrl) return;
    const blob = await (await fetch(dataUrl)).blob();
    downloadBlob(blob, `${fileBase}.png`);
  };

  const downloadSvg = async () => {
    if (!content.value) return;
    const svg = await QRCode.toString(content.value, { ...options, type: 'svg' });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${fileBase}.svg`);
  };

  return (
    <ToolModal
      title="Generador de códigos QR"
      subtitle="Enlaces, WhatsApp, WiFi o texto, listos para imprimir"
      icon={QrCode}
      tone="bg-slate-50 text-slate-800 border-slate-200"
      onClose={onClose}
    >
      <div className="grid md:grid-cols-[1fr_320px] gap-6 p-4 sm:p-7">
        <div className="space-y-5">
          <Segmented label="Tipo de código" options={KINDS} value={kind} onChange={setKind} />

          {kind === 'url' && (
            <Field label="Dirección" htmlFor="qr-url" hint="Tu página, catálogo, Instagram o cualquier enlace.">
              <input id="qr-url" className={fieldClass} inputMode="url" placeholder="atlastechcol.com" value={form.url} onChange={set('url')} />
            </Field>
          )}

          {kind === 'whatsapp' && (
            <>
              <div className="grid grid-cols-[90px_1fr] gap-3">
                <Field label="Indicativo" htmlFor="qr-cc">
                  <input id="qr-cc" className={fieldClass} inputMode="numeric" value={form.country} onChange={set('country')} />
                </Field>
                <Field label="Celular" htmlFor="qr-phone">
                  <input id="qr-phone" className={fieldClass} inputMode="tel" placeholder="3001234567" value={form.phone} onChange={set('phone')} />
                </Field>
              </div>
              <Field label="Mensaje inicial (opcional)" htmlFor="qr-msg" hint="Lo que aparecerá escrito cuando el cliente abra el chat.">
                <textarea id="qr-msg" rows={3} className={`${fieldClass} resize-none`} placeholder="Hola, quiero hacer un pedido" value={form.message} onChange={set('message')} />
              </Field>
            </>
          )}

          {kind === 'wifi' && (
            <>
              <Field label="Nombre de la red (SSID)" htmlFor="qr-ssid">
                <input id="qr-ssid" className={fieldClass} value={form.ssid} onChange={set('ssid')} autoComplete="off" />
              </Field>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Seguridad" htmlFor="qr-sec">
                  <select id="qr-sec" className={fieldClass} value={form.security} onChange={set('security')}>
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Sin contraseña</option>
                  </select>
                </Field>
                {form.security !== 'nopass' && (
                  <Field label="Contraseña" htmlFor="qr-pass">
                    <input id="qr-pass" className={fieldClass} value={form.password} onChange={set('password')} autoComplete="off" />
                  </Field>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.hidden} onChange={set('hidden')} className="rounded border-slate-300 text-brand-emerald focus:ring-brand-emerald" />
                La red está oculta
              </label>
              <p className="text-xs text-slate-500">La contraseña no sale de tu navegador: el código se genera aquí mismo.</p>
            </>
          )}

          {kind === 'texto' && (
            <Field label="Texto" htmlFor="qr-text">
              <textarea id="qr-text" rows={5} className={`${fieldClass} resize-none`} value={form.text} onChange={set('text')} />
            </Field>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <Field label="Color del código" htmlFor="qr-fg">
              <input id="qr-fg" type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white p-1 cursor-pointer" />
            </Field>
            <Field label="Color de fondo" htmlFor="qr-bg">
              <input id="qr-bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white p-1 cursor-pointer" />
            </Field>
            <Field label="Resistencia a daños" htmlFor="qr-level" hint="Más alta = se lee aunque se raye.">
              <select id="qr-level" className={fieldClass} value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                <option value="L">Baja (7%)</option>
                <option value="M">Media (15%)</option>
                <option value="Q">Alta (25%)</option>
                <option value="H">Máxima (30%)</option>
              </select>
            </Field>
          </div>
          {lowContrast && (
            <p role="alert" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Con estos colores es posible que el celular no lea el código. Usa un código oscuro sobre un fondo claro.
            </p>
          )}
        </div>

        <div className="md:sticky md:top-0 self-start flex flex-col items-center gap-4">
          <div className="w-full aspect-square max-w-[320px] rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
            {dataUrl ? (
              <img src={dataUrl} alt="Vista previa del código QR" className="w-full h-full object-contain" />
            ) : (
              <p className="px-6 text-center text-sm text-slate-500">{error || content.problem}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 w-full max-w-[320px]">
            <button
              type="button"
              onClick={downloadPng}
              disabled={!dataUrl}
              className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-emerald text-white text-sm font-bold hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download size={16} /> PNG
            </button>
            <button
              type="button"
              onClick={downloadSvg}
              disabled={!dataUrl}
              className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download size={16} /> SVG
            </button>
          </div>
          <p className="text-xs text-slate-500 text-center max-w-[320px]">
            PNG para redes y documentos. SVG para imprimir en grande sin perder calidad. Prueba el código con tu celular antes de imprimirlo.
          </p>
        </div>
      </div>
    </ToolModal>
  );
};

export default QRGeneratorTool;
