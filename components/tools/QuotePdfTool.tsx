import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, ImagePlus, Plus, Printer, Trash2, X } from 'lucide-react';
import ToolModal, { Field, fieldClass, formatCOP, parseAmount } from './ToolModal';

type Line = { id: number; description: string; qty: string; price: string; iva: string };
type Business = { name: string; id: string; phone: string; email: string; city: string; logo: string | null };

const STORAGE_KEY = 'atlas:cotizacion-negocio';
const MAX_LOGO_BYTES = 1.5 * 1024 * 1024;

/** Fecha local en formato AAAA-MM-DD (toISOString usaría la hora UTC y podría dar el día siguiente). */
const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => isoLocal(new Date());
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return isoLocal(d);
};
const formatDate = (iso: string) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

const loadBusiness = (): Business => {
  const empty = { name: '', id: '', phone: '', email: '', city: '', logo: null };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
  } catch {
    return empty;
  }
};

let nextId = 1;
const newLine = (): Line => ({ id: nextId++, description: '', qty: '1', price: '', iva: '19' });

/** El documento de la cotización: se usa en la vista previa y en la versión que se imprime. */
const QuoteDocument: React.FC<{
  business: Business;
  client: { name: string; id: string };
  meta: { number: string; date: string; validUntil: string };
  lines: Line[];
  notes: string;
  totals: { subtotal: number; byRate: [string, number][]; total: number };
}> = ({ business, client, meta, lines, notes, totals }) => (
  <div className="quote-doc bg-white text-slate-800 text-[13px] leading-relaxed">
    <div className="flex items-start justify-between gap-6 pb-5 border-b-2 border-slate-900">
      <div className="flex items-start gap-4 min-w-0">
        {business.logo && <img src={business.logo} alt="" className="w-16 h-16 object-contain shrink-0" />}
        <div className="min-w-0">
          <p className="text-lg font-bold text-slate-900 break-words">{business.name || 'Nombre de tu negocio'}</p>
          {business.id && <p>NIT / C.C. {business.id}</p>}
          {business.city && <p>{business.city}</p>}
          {(business.phone || business.email) && <p className="break-words">{[business.phone, business.email].filter(Boolean).join(' · ')}</p>}
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-xl font-bold text-slate-900">Cotización</p>
        {meta.number && <p>No. {meta.number}</p>}
        <p>{formatDate(meta.date)}</p>
      </div>
    </div>

    <div className="py-4">
      <p className="text-slate-500">Para</p>
      <p className="font-semibold text-slate-900">{client.name || 'Nombre del cliente'}</p>
      {client.id && <p>NIT / C.C. {client.id}</p>}
    </div>

    <table className="w-full border-collapse">
      <thead>
        <tr className="bg-slate-100 text-left">
          <th className="py-2 px-2 font-semibold">Descripción</th>
          <th className="py-2 px-2 font-semibold text-right w-14">Cant.</th>
          <th className="py-2 px-2 font-semibold text-right w-28">Valor unit.</th>
          <th className="py-2 px-2 font-semibold text-right w-14">IVA</th>
          <th className="py-2 px-2 font-semibold text-right w-28">Total</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => {
          const qty = parseAmount(l.qty);
          const price = parseAmount(l.price);
          return (
            <tr key={l.id} className="border-b border-slate-200 align-top">
              <td className="py-2 px-2 break-words">{l.description || '—'}</td>
              <td className="py-2 px-2 text-right tabular-nums">{qty.toLocaleString('es-CO')}</td>
              <td className="py-2 px-2 text-right tabular-nums">{formatCOP(price)}</td>
              <td className="py-2 px-2 text-right">{l.iva}%</td>
              <td className="py-2 px-2 text-right tabular-nums">{formatCOP(qty * price)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>

    <div className="flex justify-end pt-4">
      <dl className="w-64 space-y-1">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatCOP(totals.subtotal)}</dd>
        </div>
        {totals.byRate.map(([rate, value]) => (
          <div key={rate} className="flex justify-between">
            <dt>IVA {rate}%</dt>
            <dd className="tabular-nums">{formatCOP(value)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t-2 border-slate-900 pt-1.5 text-base font-bold text-slate-900">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatCOP(totals.total)}</dd>
        </div>
      </dl>
    </div>

    {(notes || meta.validUntil) && (
      <div className="mt-6 pt-4 border-t border-slate-200 space-y-1">
        {meta.validUntil && <p>Esta cotización es válida hasta el {formatDate(meta.validUntil)}.</p>}
        {notes && <p className="whitespace-pre-wrap">{notes}</p>}
      </div>
    )}
  </div>
);

export const QuotePdfTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [business, setBusiness] = useState<Business>(loadBusiness);
  const [remember, setRemember] = useState(() => !!localStorage.getItem(STORAGE_KEY));
  const [client, setClient] = useState({ name: '', id: '' });
  const [meta, setMeta] = useState(() => ({ number: '001', date: today(), validUntil: addDays(today(), 15) }));
  const [lines, setLines] = useState<Line[]>(() => [newLine()]);
  const [notes, setNotes] = useState('Forma de pago: 50% al aprobar y 50% al entregar.');
  const [logoError, setLogoError] = useState<string | null>(null);

  // Recordar los datos del negocio solo si la persona lo pide (se guardan en este navegador).
  useEffect(() => {
    try {
      if (remember) localStorage.setItem(STORAGE_KEY, JSON.stringify(business));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* almacenamiento lleno o bloqueado */
    }
  }, [business, remember]);

  const totals = useMemo(() => {
    let subtotal = 0;
    const rates = new Map<string, number>();
    for (const l of lines) {
      const base = parseAmount(l.qty) * parseAmount(l.price);
      subtotal += base;
      if (l.iva !== '0') rates.set(l.iva, (rates.get(l.iva) ?? 0) + (base * Number(l.iva)) / 100);
    }
    const byRate = [...rates.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));
    return { subtotal, byRate, total: subtotal + byRate.reduce((s, [, v]) => s + v, 0) };
  }, [lines]);

  const setLine = (id: number, key: keyof Line, value: string) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, [key]: value } : l)));

  const onLogo = (file?: File) => {
    setLogoError(null);
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > MAX_LOGO_BYTES) {
      setLogoError('El logo debe ser una imagen de máximo 1,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setBusiness((b) => ({ ...b, logo: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const print = () => {
    const title = document.title;
    document.title = `Cotizacion-${meta.number || 'sin-numero'}-${(client.name || 'cliente').replace(/[^\p{L}\p{N}]+/gu, '-')}`;
    document.body.classList.add('printing-quote');
    const done = () => {
      document.body.classList.remove('printing-quote');
      document.title = title;
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
  };

  const doc = <QuoteDocument business={business} client={client} meta={meta} lines={lines} notes={notes} totals={totals} />;

  return (
    <ToolModal
      title="Generador de cotizaciones"
      subtitle="Arma la cotización de tu negocio y guárdala en PDF"
      icon={FileText}
      tone="bg-violet-50 text-violet-600 border-violet-200"
      onClose={onClose}
      width="sm:max-w-6xl"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 p-4 sm:p-7">
        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="font-display font-bold text-slate-900">Tu negocio</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Nombre o razón social" htmlFor="qp-bn">
                <input id="qp-bn" className={fieldClass} value={business.name} onChange={(e) => setBusiness({ ...business, name: e.target.value })} />
              </Field>
              <Field label="NIT o cédula (opcional)" htmlFor="qp-bid">
                <input id="qp-bid" className={fieldClass} value={business.id} onChange={(e) => setBusiness({ ...business, id: e.target.value })} />
              </Field>
              <Field label="Teléfono" htmlFor="qp-bp">
                <input id="qp-bp" inputMode="tel" className={fieldClass} value={business.phone} onChange={(e) => setBusiness({ ...business, phone: e.target.value })} />
              </Field>
              <Field label="Correo" htmlFor="qp-be">
                <input id="qp-be" type="email" className={fieldClass} value={business.email} onChange={(e) => setBusiness({ ...business, email: e.target.value })} />
              </Field>
              <Field label="Ciudad" htmlFor="qp-bc">
                <input id="qp-bc" className={fieldClass} value={business.city} onChange={(e) => setBusiness({ ...business, city: e.target.value })} />
              </Field>
              <div>
                <p className="block text-sm font-semibold text-slate-700 mb-1.5">Logo (opcional)</p>
                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-slate-300 text-sm text-slate-600 cursor-pointer hover:bg-slate-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-emerald">
                    <ImagePlus size={16} /> {business.logo ? 'Cambiar logo' : 'Subir logo'}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} />
                  </label>
                  {business.logo && (
                    <button type="button" onClick={() => setBusiness({ ...business, logo: null })} aria-label="Quitar logo" className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                      <X size={16} />
                    </button>
                  )}
                </div>
                {logoError && <p className="mt-1 text-xs text-rose-600">{logoError}</p>}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded border-slate-300 text-brand-emerald focus:ring-brand-emerald" />
              Recordar los datos de mi negocio en este navegador
            </label>
          </section>

          <section className="space-y-3">
            <h3 className="font-display font-bold text-slate-900">Cliente y fechas</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Nombre del cliente" htmlFor="qp-cn">
                <input id="qp-cn" className={fieldClass} value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} />
              </Field>
              <Field label="NIT o cédula del cliente (opcional)" htmlFor="qp-cid">
                <input id="qp-cid" className={fieldClass} value={client.id} onChange={(e) => setClient({ ...client, id: e.target.value })} />
              </Field>
              <Field label="Número de cotización" htmlFor="qp-no">
                <input id="qp-no" className={fieldClass} value={meta.number} onChange={(e) => setMeta({ ...meta, number: e.target.value })} />
              </Field>
              <Field label="Fecha" htmlFor="qp-date">
                <input id="qp-date" type="date" className={fieldClass} value={meta.date} onChange={(e) => setMeta({ ...meta, date: e.target.value })} />
              </Field>
              <Field label="Válida hasta" htmlFor="qp-valid">
                <input id="qp-valid" type="date" className={fieldClass} value={meta.validUntil} onChange={(e) => setMeta({ ...meta, validUntil: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="font-display font-bold text-slate-900">Productos o servicios</h3>
            <ul className="space-y-3">
              {lines.map((l, i) => (
                <li key={l.id} className="rounded-2xl border border-slate-200 p-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Descripción del producto ${i + 1}`}
                      className={fieldClass}
                      placeholder="Descripción"
                      value={l.description}
                      onChange={(e) => setLine(l.id, 'description', e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.id !== l.id) : ls))}
                      disabled={lines.length === 1}
                      aria-label={`Quitar producto ${i + 1}`}
                      className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center disabled:opacity-30"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-[70px_1fr_96px] gap-2">
                    <input aria-label={`Cantidad del producto ${i + 1}`} inputMode="decimal" className={fieldClass} value={l.qty} onChange={(e) => setLine(l.id, 'qty', e.target.value)} />
                    <input aria-label={`Valor unitario del producto ${i + 1}`} inputMode="decimal" className={fieldClass} placeholder="Valor unitario" value={l.price} onChange={(e) => setLine(l.id, 'price', e.target.value)} />
                    <select aria-label={`IVA del producto ${i + 1}`} className={fieldClass} value={l.iva} onChange={(e) => setLine(l.id, 'iva', e.target.value)}>
                      <option value="19">IVA 19%</option>
                      <option value="5">IVA 5%</option>
                      <option value="0">Sin IVA</option>
                    </select>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setLines((ls) => [...ls, newLine()])}
              disabled={lines.length >= 40}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Plus size={16} /> Agregar producto
            </button>
          </section>

          <Field label="Condiciones y notas" htmlFor="qp-notes">
            <textarea id="qp-notes" rows={3} className={`${fieldClass} resize-none`} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        <div className="xl:sticky xl:top-0 self-start space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display font-bold text-slate-900">Vista previa</h3>
            <button
              type="button"
              onClick={print}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-emerald text-white text-sm font-bold hover:bg-emerald-600 shadow-glow-emerald"
            >
              <Printer size={16} /> Guardar PDF
            </button>
          </div>
          <p className="text-xs text-slate-500">
            En la ventana de impresión elige <strong>Guardar como PDF</strong> como destino. Nada de esto se envía a internet.
          </p>
          <div className="rounded-2xl border border-slate-200 shadow-card-soft p-5 sm:p-7 overflow-x-auto">
            <div className="min-w-[520px]">{doc}</div>
          </div>
        </div>
      </div>

      {/* Copia que solo aparece al imprimir (fuera de la ventana con scroll) */}
      {createPortal(<div className="quote-print-root">{doc}</div>, document.body)}
    </ToolModal>
  );
};

export default QuotePdfTool;
