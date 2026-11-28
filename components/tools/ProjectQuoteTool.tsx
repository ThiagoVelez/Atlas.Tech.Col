import React, { useMemo, useState } from 'react';
import { Check, ClipboardList, Copy, Send } from 'lucide-react';
import ToolModal, { Field, Segmented, fieldClass, formatCOP } from './ToolModal';
import { QUOTE_PRICES, type QuotePrices } from './quotePrices';
import { saveContactDraft } from '../../utils/contactDraft';
import { navigate } from '../../utils/router';

type SiteType = keyof QuotePrices['base'];
type FeatureId = keyof QuotePrices['features'];

const SITE_TYPES: { id: SiteType; title: string; description: string; pages: boolean; includedPages: number }[] = [
  { id: 'landing', title: 'Página de presentación', description: 'Una sola página con tu negocio, servicios y contacto.', pages: false, includedPages: 1 },
  { id: 'corporativo', title: 'Sitio con varias secciones', description: 'Inicio, nosotros, servicios, galería, contacto…', pages: true, includedPages: 5 },
  { id: 'tienda', title: 'Tienda en línea', description: 'Catálogo de productos, carrito y pedidos.', pages: true, includedPages: 5 },
  { id: 'webapp', title: 'Sistema web a medida', description: 'Inventario, citas, pedidos, gestión interna con usuarios.', pages: true, includedPages: 5 },
  { id: 'escritorio', title: 'Programa de escritorio', description: 'Aplicación para Windows que funciona sin internet.', pages: false, includedPages: 1 },
];

const FEATURES: { id: FeatureId; label: string }[] = [
  { id: 'contacto', label: 'Formulario de contacto' },
  { id: 'whatsapp', label: 'Botón de WhatsApp' },
  { id: 'blog', label: 'Blog o noticias' },
  { id: 'cms', label: 'Panel para editar el contenido yo mismo' },
  { id: 'login', label: 'Cuentas de usuario con contraseña' },
  { id: 'pagos', label: 'Pagos en línea' },
  { id: 'reservas', label: 'Reservas o citas' },
  { id: 'idiomas', label: 'Varios idiomas' },
  { id: 'ia', label: 'Funciones con inteligencia artificial' },
  { id: 'marca', label: 'Diseño de logo e identidad visual' },
];

const CONTENT = [
  { value: 'si', label: 'Sí, todo' },
  { value: 'parcial', label: 'Una parte' },
  { value: 'no', label: 'Aún no' },
] as const;

const TIMING = [
  { value: 'flexible', label: 'Sin afán' },
  { value: 'mes', label: 'En un mes' },
  { value: 'urgente', label: 'Urgente' },
] as const;

type Content = (typeof CONTENT)[number]['value'];
type Timing = (typeof TIMING)[number]['value'];

export const ProjectQuoteTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [type, setType] = useState<SiteType>('corporativo');
  const [pages, setPages] = useState(5);
  const [features, setFeatures] = useState<FeatureId[]>(['contacto', 'whatsapp']);
  const [content, setContent] = useState<Content>('parcial');
  const [timing, setTiming] = useState<Timing>('flexible');
  const [domain, setDomain] = useState<'tengo' | 'necesito'>('necesito');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const site = SITE_TYPES.find((s) => s.id === type)!;

  const toggle = (id: FeatureId) => setFeatures((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  const range = useMemo(() => {
    if (!QUOTE_PRICES) return null;
    const [min, max] = QUOTE_PRICES.base[type];
    const extraPages = site.pages ? Math.max(0, pages - site.includedPages) : 0;
    const extra = extraPages * QUOTE_PRICES.perExtraPage + features.reduce((s, f) => s + (QUOTE_PRICES!.features[f] ?? 0), 0);
    return [min + extra, max + extra] as const;
  }, [type, pages, features, site]);

  const summary = useMemo(() => {
    const lines = [
      'Hola, armé mi proyecto con el cotizador de la página:',
      '',
      `• Tipo: ${site.title}`,
      site.pages ? `• Secciones o pantallas: ${pages}` : null,
      `• Funciones: ${features.length ? FEATURES.filter((f) => features.includes(f.id)).map((f, i) => (i === 0 ? f.label : f.label.charAt(0).toLowerCase() + f.label.slice(1))).join(', ') : 'ninguna adicional'}`,
      `• Textos y fotos listos: ${CONTENT.find((c) => c.value === content)!.label.toLowerCase()}`,
      `• Para cuándo: ${TIMING.find((t) => t.value === timing)!.label.toLowerCase()}`,
      type !== 'escritorio' ? `• Dominio y hosting: ${domain === 'tengo' ? 'ya los tengo' : 'los necesito'}` : null,
      range ? `• Rango estimado en la página: ${formatCOP(range[0])} – ${formatCOP(range[1])}` : null,
      notes.trim() ? `\nDetalles: ${notes.trim()}` : null,
    ];
    return lines.filter((l) => l !== null).join('\n');
  }, [site, pages, features, content, timing, domain, type, range, notes]);

  const send = () => {
    saveContactDraft({
      subject: type === 'escritorio' ? 'Otra Consulta Empresarial' : 'Desarrollo de Páginas Web & Software Web',
      message: summary,
    });
    navigate('/contacto');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sin permiso de portapapeles */
    }
  };

  return (
    <ToolModal
      title="Cotizador de página web"
      subtitle="Arma tu proyecto y envíanoslo para darte el valor"
      icon={ClipboardList}
      tone="bg-emerald-50 text-brand-emerald border-emerald-200"
      onClose={onClose}
    >
      <div className="grid lg:grid-cols-[1fr_340px] gap-6 p-4 sm:p-7">
        <div className="space-y-6">
          <fieldset>
            <legend className="text-sm font-semibold text-slate-700 mb-2">¿Qué necesitas?</legend>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {SITE_TYPES.map((s) => (
                <label
                  key={s.id}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-emerald ${
                    type === s.id ? 'border-brand-emerald bg-emerald-50/60' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="tipo"
                    value={s.id}
                    checked={type === s.id}
                    onChange={() => {
                      setType(s.id);
                      setPages(s.includedPages);
                    }}
                    className="sr-only"
                  />
                  <span className="block text-sm font-bold text-slate-900">{s.title}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{s.description}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {site.pages && (
            <Field label={`Secciones o pantallas: ${pages}`} htmlFor="pq-pages" hint="Cuenta cada página distinta del sitio o pantalla del sistema.">
              <input id="pq-pages" type="range" min={2} max={20} value={pages} onChange={(e) => setPages(Number(e.target.value))} className="w-full accent-emerald-500" />
            </Field>
          )}

          <fieldset>
            <legend className="text-sm font-semibold text-slate-700 mb-2">Funciones que quieres</legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {FEATURES.map((f) => (
                <label key={f.id} className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 cursor-pointer hover:border-slate-300">
                  <input
                    type="checkbox"
                    checked={features.includes(f.id)}
                    onChange={() => toggle(f.id)}
                    className="rounded border-slate-300 text-brand-emerald focus:ring-brand-emerald"
                  />
                  {f.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">¿Tienes los textos y las fotos?</p>
              <Segmented label="Textos y fotos" options={CONTENT.map((c) => ({ ...c }))} value={content} onChange={setContent} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">¿Para cuándo lo necesitas?</p>
              <Segmented label="Plazo" options={TIMING.map((t) => ({ ...t }))} value={timing} onChange={setTiming} />
            </div>
          </div>

          {type !== 'escritorio' && (
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">Dominio (tunegocio.com) y hosting</p>
              <Segmented
                label="Dominio y hosting"
                options={[
                  { value: 'necesito', label: 'Los necesito' },
                  { value: 'tengo', label: 'Ya los tengo' },
                ]}
                value={domain}
                onChange={setDomain}
              />
            </div>
          )}

          <Field label="Cuéntanos más (opcional)" htmlFor="pq-notes">
            <textarea
              id="pq-notes"
              rows={3}
              maxLength={1200}
              className={`${fieldClass} resize-none`}
              placeholder="A qué se dedica tu negocio, páginas que te gustan, ideas…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>

        <aside className="lg:sticky lg:top-0 self-start rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
          <h3 className="font-display font-bold text-slate-900">Resumen de tu proyecto</h3>
          {range ? (
            <div>
              <p className="text-xs text-slate-500">Rango estimado</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatCOP(range[0])} – {formatCOP(range[1])}
              </p>
              <p className="text-xs text-slate-500 mt-1">El valor final depende de los detalles; te lo confirmamos por escrito.</p>
            </div>
          ) : (
            <p className="text-sm text-slate-600">Envíanos este resumen y te respondemos con el valor y el tiempo de entrega.</p>
          )}
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700 bg-white border border-slate-200 rounded-xl p-3 max-h-64 overflow-y-auto">
            {summary}
          </pre>
          <button
            type="button"
            onClick={send}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-emerald text-white text-sm font-bold hover:bg-emerald-600 shadow-glow-emerald"
          >
            <Send size={16} /> Enviar a Atlas Tech Col
          </button>
          <button
            type="button"
            onClick={copy}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100"
          >
            {copied ? <Check size={16} className="text-brand-emerald" /> : <Copy size={16} />}
            {copied ? 'Resumen copiado' : 'Copiar resumen'}
          </button>
          <p className="text-xs text-slate-500">Al enviar se abre el formulario de contacto con este resumen ya escrito; solo agregas tu nombre y correo.</p>
        </aside>
      </div>
    </ToolModal>
  );
};

export default ProjectQuoteTool;
