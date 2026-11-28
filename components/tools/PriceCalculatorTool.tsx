import React, { useMemo, useState } from 'react';
import { Percent } from 'lucide-react';
import ToolModal, { Field, Segmented, fieldClass, formatCOP, parseAmount } from './ToolModal';

type Mode = 'margen' | 'precio';

const IVA_OPTIONS = [
  { value: '19', label: '19% (general)' },
  { value: '5', label: '5% (reducido)' },
  { value: '0', label: 'No cobro IVA' },
];

const Row: React.FC<{ label: string; value: string; strong?: boolean; hint?: string }> = ({ label, value, strong, hint }) => (
  <div className={`flex items-baseline justify-between gap-4 py-2.5 ${strong ? '' : 'border-b border-slate-100'}`}>
    <span className={strong ? 'font-bold text-slate-900' : 'text-sm text-slate-600'}>
      {label}
      {hint && <span className="block text-xs text-slate-400 font-normal">{hint}</span>}
    </span>
    <span className={`tabular-nums text-right ${strong ? 'text-2xl font-extrabold text-slate-900' : 'font-semibold text-slate-900'}`}>{value}</span>
  </div>
);

export const PriceCalculatorTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [mode, setMode] = useState<Mode>('margen');
  const [cost, setCost] = useState('20.000');
  const [margin, setMargin] = useState('35');
  const [finalPrice, setFinalPrice] = useState('35.000');
  const [iva, setIva] = useState('19');
  const [fixed, setFixed] = useState('');

  const r = useMemo(() => {
    const c = parseAmount(cost);
    const t = Number(iva) / 100;
    let base: number;
    let m: number;
    if (mode === 'margen') {
      m = parseAmount(margin) / 100;
      if (m >= 1) return { error: 'El margen debe ser menor que 100%.' };
      base = c / (1 - m);
    } else {
      base = parseAmount(finalPrice) / (1 + t);
      m = base > 0 ? (base - c) / base : 0;
    }
    if (c <= 0) return { error: 'Escribe el costo de una unidad.' };
    if (base <= 0) return { error: 'Escribe el precio al que vendes.' };
    const tax = base * t;
    const total = base + tax;
    const profit = base - c;
    const fixedCosts = parseAmount(fixed);
    return {
      base,
      tax,
      total,
      rounded: Math.ceil(total / 100) * 100,
      profit,
      margin: m,
      markup: profit / c,
      breakEven: fixedCosts > 0 && profit > 0 ? Math.ceil(fixedCosts / profit) : null,
      fixedCosts,
    };
  }, [mode, cost, margin, finalPrice, iva, fixed]);

  const pct = (n: number) => `${(n * 100).toLocaleString('es-CO', { maximumFractionDigits: 1 })}%`;

  return (
    <ToolModal
      title="Calculadora de precios e IVA"
      subtitle="Precio de venta, ganancia y punto de equilibrio en pesos"
      icon={Percent}
      tone="bg-rose-50 text-rose-600 border-rose-200"
      onClose={onClose}
      width="sm:max-w-4xl"
    >
      <div className="grid md:grid-cols-2 gap-6 p-4 sm:p-7">
        <div className="space-y-5">
          <Segmented
            label="Qué quieres calcular"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'margen', label: 'Quiero saber a cuánto vender' },
              { value: 'precio', label: 'Ya tengo el precio' },
            ]}
          />
          <Field label="Costo de una unidad (sin IVA)" htmlFor="pc-cost" hint="Lo que te cuesta producir o comprar cada unidad.">
            <input id="pc-cost" inputMode="decimal" className={fieldClass} value={cost} onChange={(e) => setCost(e.target.value)} />
          </Field>
          {mode === 'margen' ? (
            <Field label="Margen que quieres ganar (%)" htmlFor="pc-margin" hint="Qué parte del precio de venta (sin IVA) es ganancia.">
              <input id="pc-margin" inputMode="decimal" className={fieldClass} value={margin} onChange={(e) => setMargin(e.target.value)} />
            </Field>
          ) : (
            <Field label="Precio de venta al público (con IVA)" htmlFor="pc-final">
              <input id="pc-final" inputMode="decimal" className={fieldClass} value={finalPrice} onChange={(e) => setFinalPrice(e.target.value)} />
            </Field>
          )}
          <Field label="IVA" htmlFor="pc-iva" hint="Si no eres responsable de IVA, elige «No cobro IVA». Ante dudas, consulta a tu contador.">
            <select id="pc-iva" className={fieldClass} value={iva} onChange={(e) => setIva(e.target.value)}>
              {IVA_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Gastos fijos del mes (opcional)" htmlFor="pc-fixed" hint="Arriendo, servicios, nómina… para calcular cuánto debes vender.">
            <input id="pc-fixed" inputMode="decimal" className={fieldClass} placeholder="Ej: 2.500.000" value={fixed} onChange={(e) => setFixed(e.target.value)} />
          </Field>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 self-start" aria-live="polite">
          {'error' in r ? (
            <p className="text-sm text-slate-600">{r.error}</p>
          ) : (
            <>
              <Row label="Precio de venta al público" value={formatCOP(r.total)} strong />
              {mode === 'margen' && <p className="text-xs text-slate-500 -mt-1 mb-3">Redondeado a la centena: {formatCOP(r.rounded)}</p>}
              <Row label="Precio sin IVA" value={formatCOP(r.base)} />
              <Row label={`IVA (${iva}%)`} value={formatCOP(r.tax)} hint="Lo cobras al cliente y lo declaras a la DIAN." />
              <Row label="Ganancia por unidad" value={formatCOP(r.profit)} />
              <Row label="Margen sobre el precio" value={pct(r.margin)} />
              <Row label="Aumento sobre el costo" value={pct(r.markup)} hint="Cuánto le sumas al costo (markup)." />
              {r.profit <= 0 && (
                <p role="alert" className="mt-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  Con este precio vendes a pérdida: el precio sin IVA no cubre el costo.
                </p>
              )}
              {r.breakEven !== null && (
                <div className="mt-4 rounded-xl bg-white border border-slate-200 p-4">
                  <p className="text-sm text-slate-600">Para cubrir {formatCOP(r.fixedCosts)} de gastos fijos necesitas vender</p>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {r.breakEven.toLocaleString('es-CO')} unidades al mes
                  </p>
                  <p className="text-xs text-slate-500">Desde la unidad siguiente empiezas a tener ganancia.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ToolModal>
  );
};

export default PriceCalculatorTool;
