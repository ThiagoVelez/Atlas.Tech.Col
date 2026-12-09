import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check as CheckIcon,
  CircleAlert,
  Download,
  FileSearch,
  FileText,
  Info,
  Lightbulb,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ToolModal, { Field, fieldClass } from './ToolModal';
import { ACCEPTED_CV, CVReadError, extractCV, type ExtractedCV } from '../../utils/ats/extract';
import { analyzeCV, formatYears, type ATSOptions, type ATSResult, type CategoryResult, type Check } from '../../utils/ats/analyze';
import { COUNTRIES, EDUCATION_LEVELS, EXPERIENCE_LEVELS, JOB_AREAS, SCHEDULES } from '../../utils/ats/catalog';
import { buildATSReportPdf, makeReportCode } from '../../utils/ats/reportPdf';
import { ATS_RETENTION_DAYS, EMAIL_MAX, isValidEmail, secondsUntilNextSend, sendATSReport, type SendMode } from '../../utils/ats/sendReport';
import { downloadPdfBlob } from '../../utils/requestPdf';

type Step = 'subir' | 'datos' | 'analizando' | 'resultado';

const GREEN = '#00d26a';
const GREEN_DARK = '#047857';
const BLACK = '#0a0a0a';

/** Color según el puntaje: verde (bien), verde oscuro (regular), negro (bajo). */
const scoreColor = (score: number) => (score >= 70 ? GREEN : score >= 50 ? GREEN_DARK : BLACK);
const scoreWord = (score: number) => (score >= 85 ? 'Excelente' : score >= 70 ? 'Bueno' : score >= 50 ? 'Regular' : 'Bajo');

const DEFAULT_OPTIONS: ATSOptions = {
  country: 'co',
  area: 'software',
  jobTitle: '',
  schedule: 'completo',
  education: 'profesional',
  experience: 'junior',
  offer: '',
};

const STEPS: { id: Step; label: string }[] = [
  { id: 'subir', label: 'Sube tu CV' },
  { id: 'datos', label: 'Tu búsqueda' },
  { id: 'resultado', label: 'Resultados' },
];

const Stepper: React.FC<{ step: Step }> = ({ step }) => {
  const current = step === 'analizando' ? 2 : STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-semibold" aria-label="Pasos">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2 sm:gap-3 min-w-0" aria-current={i === current ? 'step' : undefined}>
          <span
            className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
              i < current ? 'bg-brand-emerald border-brand-emerald text-white' : i === current ? 'border-brand-emerald text-emerald-700 bg-white' : 'border-neutral-200 text-neutral-400 bg-white'
            }`}
          >
            {i < current ? <CheckIcon size={14} /> : i + 1}
          </span>
          <span className={`truncate ${i === current ? 'text-neutral-900' : 'text-neutral-400 hidden sm:inline'}`}>{s.label}</span>
          {i < STEPS.length - 1 && <span aria-hidden="true" className="w-4 sm:w-10 h-px bg-neutral-200 shrink-0" />}
        </li>
      ))}
    </ol>
  );
};

/* --------------------------------- Paso 1 --------------------------------- */

const UploadStep: React.FC<{ cv: ExtractedCV | null; onCV: (cv: ExtractedCV | null) => void; onNext: () => void }> = ({ cv, onCV, onNext }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError(null);
    onCV(null);
    try {
      onCV(await extractCV(file));
    } catch (e) {
      setError(e instanceof CVReadError ? e.message : 'No pudimos leer el archivo. Intenta con otro formato.');
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const words = cv ? cv.text.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xl sm:text-2xl font-extrabold font-display text-neutral-900">Sube tu hoja de vida</h3>
        <p className="mt-1 text-sm text-neutral-600">La leemos como lo hace un sistema ATS (Applicant Tracking System), el software que usan las empresas para filtrar candidatos.</p>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          read(e.dataTransfer.files[0]);
        }}
        className={`block cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? 'border-brand-emerald bg-emerald-50' : 'border-neutral-300 bg-neutral-50 hover:border-brand-emerald hover:bg-emerald-50/50'
        }`}
      >
        <input ref={inputRef} type="file" accept={ACCEPTED_CV} className="sr-only" onChange={(e) => read(e.target.files?.[0])} />
        {reading ? (
          <span className="flex flex-col items-center gap-2 text-neutral-700">
            <Loader2 size={32} className="animate-spin text-brand-emerald" />
            <span className="font-semibold">Leyendo tu hoja de vida…</span>
          </span>
        ) : (
          <span className="flex flex-col items-center gap-2">
            <span className="w-14 h-14 rounded-2xl bg-white border border-neutral-200 flex items-center justify-center text-brand-emerald shadow-sm">
              <Upload size={26} />
            </span>
            <span className="font-bold text-neutral-900">Toca para elegir el archivo o arrástralo aquí</span>
            <span className="text-xs text-neutral-500">PDF, Word (.docx) o texto (.txt) · máximo 10 MB</span>
          </span>
        )}
      </label>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-900">
          <X size={18} className="shrink-0 mt-0.5" />
          {error}
        </p>
      )}

      {cv && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <FileText size={24} className="text-emerald-700 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-neutral-900 truncate">{cv.fileName}</p>
            <p className="text-xs text-emerald-800">
              {words} palabras leídas · {cv.pages} {cv.pages === 1 ? 'página' : 'páginas'}
            </p>
          </div>
          <CheckIcon size={20} className="text-emerald-700 shrink-0" />
        </div>
      )}

      <p className="flex items-start gap-2 text-xs text-neutral-500">
        <Lock size={14} className="shrink-0 mt-0.5 text-brand-emerald" />
        Tu hoja de vida se analiza en tu propio dispositivo: no se sube a ningún servidor ni la guardamos.
      </p>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!cv}
          onClick={onNext}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Siguiente
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

/* --------------------------------- Paso 2 --------------------------------- */

const OptionsStep: React.FC<{ options: ATSOptions; onChange: (o: ATSOptions) => void; onBack: () => void; onNext: () => void }> = ({
  options,
  onChange,
  onBack,
  onNext,
}) => {
  const set = <K extends keyof ATSOptions>(key: K, value: ATSOptions[K]) => onChange({ ...options, [key]: value });
  const needsOffer = options.area === 'otro' && options.offer.trim().split(/\s+/).filter(Boolean).length < 30;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
    >
      <div>
        <h3 className="text-xl sm:text-2xl font-extrabold font-display text-neutral-900">¿A qué trabajo aspiras?</h3>
        <p className="mt-1 text-sm text-neutral-600">Con esto ajustamos las reglas: cada país, cargo y nivel se filtra distinto.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="País donde buscas trabajo" htmlFor="ats-pais">
          <select id="ats-pais" className={fieldClass} value={options.country} onChange={(e) => set('country', e.target.value as ATSOptions['country'])}>
            {COUNTRIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tipo de trabajo (área)" htmlFor="ats-area">
          <select id="ats-area" className={fieldClass} value={options.area} onChange={(e) => set('area', e.target.value)}>
            {JOB_AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cargo al que aspiras (opcional)" htmlFor="ats-cargo" hint="Por ejemplo: Desarrollador frontend, Auxiliar contable.">
          <input id="ats-cargo" className={fieldClass} value={options.jobTitle} maxLength={80} onChange={(e) => set('jobTitle', e.target.value)} />
        </Field>
        <Field label="Tipo de jornada" htmlFor="ats-jornada">
          <select id="ats-jornada" className={fieldClass} value={options.schedule} onChange={(e) => set('schedule', e.target.value)}>
            {SCHEDULES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nivel de estudios" htmlFor="ats-estudios">
          <select id="ats-estudios" className={fieldClass} value={options.education} onChange={(e) => set('education', e.target.value as ATSOptions['education'])}>
            {EDUCATION_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nivel de experiencia" htmlFor="ats-experiencia">
          <select id="ats-experiencia" className={fieldClass} value={options.experience} onChange={(e) => set('experience', e.target.value as ATSOptions['experience'])}>
            {EXPERIENCE_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        label={options.area === 'otro' ? 'Texto de la oferta de empleo' : 'Texto de la oferta de empleo (opcional, recomendado)'}
        htmlFor="ats-oferta"
        hint="Pega la descripción de la vacante: comparamos tu CV con las palabras exactas que pide la empresa."
      >
        <textarea id="ats-oferta" rows={5} className={fieldClass} value={options.offer} onChange={(e) => set('offer', e.target.value)} />
      </Field>
      {needsOffer && (
        <p className="text-xs text-neutral-600 flex items-start gap-2">
          <Info size={14} className="shrink-0 mt-0.5" />
          Para "Otra área" pega la oferta (al menos 30 palabras); sin ella no podemos medir las palabras clave y esa parte no contará en el puntaje.
        </p>
      )}

      <div className="flex justify-between gap-3">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-white border border-neutral-200 text-neutral-800 hover:border-brand-emerald transition-colors">
          <ArrowLeft size={16} />
          Atrás
        </button>
        <button type="submit" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 transition-colors">
          Analizar mi CV
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  );
};

/* -------------------------------- Analizando -------------------------------- */

const ANALYSIS_STEPS = ['Leyendo el texto como un ATS', 'Buscando secciones y datos de contacto', 'Comparando palabras clave del cargo', 'Midiendo logros, extensión y redacción', 'Calculando tu puntaje'];

const Analyzing: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [done, setDone] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      onDone();
      return;
    }
    const timer = window.setInterval(() => setDone((d) => d + 1), 320);
    return () => window.clearInterval(timer);
  }, [onDone]);
  useEffect(() => {
    if (done > ANALYSIS_STEPS.length) onDone();
  }, [done, onDone]);

  return (
    <div className="py-8 flex flex-col items-center text-center" role="status" aria-live="polite">
      <FileSearch size={44} className="text-brand-emerald animate-pulse" />
      <h3 className="mt-3 text-xl font-extrabold font-display text-neutral-900">Analizando tu hoja de vida…</h3>
      <ul className="mt-5 space-y-2.5 text-left">
        {ANALYSIS_STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-2.5 text-sm ${i < done ? 'text-neutral-900' : 'text-neutral-400'}`}>
            {i < done ? <CheckIcon size={16} className="text-brand-emerald" /> : <Loader2 size={16} className={i === done ? 'animate-spin' : 'opacity-0'} />}
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
};

/* -------------------------------- Resultados -------------------------------- */

const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="w-36 h-36 sm:w-40 sm:h-40" role="img" aria-label={`Puntaje total: ${score} de 100`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#e5e5e5" strokeWidth="10" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={scoreColor(score)}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="62" textAnchor="middle" className="font-display" fontSize="30" fontWeight="800" fill={BLACK}>
        {score}
      </text>
      <text x="60" y="82" textAnchor="middle" fontSize="11" fill="#737373">
        de 100
      </text>
    </svg>
  );
};

const CheckRow: React.FC<{ check: Check }> = ({ check }) => {
  const icon =
    check.status === 'ok' ? (
      <CheckIcon size={15} className="text-emerald-600" aria-label="Bien" />
    ) : check.status === 'warn' ? (
      <CircleAlert size={15} className="text-neutral-700" aria-label="Mejorable" />
    ) : check.status === 'bad' ? (
      <X size={15} className="text-neutral-900" aria-label="Falta" />
    ) : (
      <Info size={15} className="text-neutral-500" aria-label="Información" />
    );
  return (
    <li className="flex items-start gap-2 text-sm text-neutral-700">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{check.text}</span>
    </li>
  );
};

const CategoryCard: React.FC<{ cat: CategoryResult }> = ({ cat }) => (
  <article className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h4 className="font-bold font-display text-neutral-900">{cat.label}</h4>
        <p className="text-xs text-neutral-500">{cat.measured ? `Pesa ${cat.weight}% del puntaje total` : 'No evaluado · no cuenta en el total'}</p>
      </div>
      <p className="text-right shrink-0">
        <span className="text-2xl font-extrabold font-display" style={{ color: cat.measured ? scoreColor(cat.score) : '#a3a3a3' }}>
          {cat.measured ? cat.score : '—'}
        </span>
        <span className="text-xs text-neutral-500">/100</span>
      </p>
    </div>

    {/* Barra individual de la categoría */}
    <div className="mt-3 h-3 rounded-full bg-neutral-100 overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={cat.score} aria-label={`${cat.label}: ${cat.score} de 100`}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${cat.measured ? cat.score : 0}%`, background: scoreColor(cat.score) }} />
    </div>
    {cat.measured && <p className="mt-1.5 text-xs font-semibold" style={{ color: scoreColor(cat.score) }}>{scoreWord(cat.score)}</p>}

    <p className="mt-3 text-sm text-neutral-600 leading-relaxed">
      <span className="font-semibold text-neutral-800">Cómo se calcula: </span>
      {cat.explanation}
    </p>

    <ul className="mt-3 space-y-1.5">
      {cat.checks.map((c, i) => (
        <CheckRow key={i} check={c} />
      ))}
    </ul>

    {cat.tips.length > 0 && (
      <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
          <Lightbulb size={13} />
          Cómo mejorar
        </p>
        <ul className="mt-2 space-y-1.5 list-disc pl-5 text-sm text-neutral-800">
          {cat.tips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </div>
    )}
  </article>
);

/* --------------------------- Informe en PDF --------------------------- */

const ReportSection: React.FC<{ result: ATSResult; options: ATSOptions }> = ({ result, options }) => {
  // Un código por resultado: el mismo en el PDF descargado y en el enviado por correo.
  const [code] = useState(makeReportCode);
  const [downloading, setDownloading] = useState(false);
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [botField, setBotField] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<SendMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      const pdf = await buildATSReportPdf(result, options, code);
      downloadPdfBlob(pdf, `informe-ats-${code}.pdf`);
    } catch {
      setError('No pudimos crear el PDF. Intenta de nuevo.');
    } finally {
      setDownloading(false);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email.trim())) return setError('Escribe un correo válido.');
    if (!consent) return setError('Para enviarte el informe necesitamos tu autorización de tratamiento de datos.');
    const wait = secondsUntilNextSend();
    if (wait > 0) return setError(`Espera ${wait} segundos antes de enviar otra solicitud.`);
    setSending(true);
    try {
      const pdf = await buildATSReportPdf(result, options, code);
      setSent(await sendATSReport({ email, code, total: result.total, pdf, botField }));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'No pudimos enviar la solicitud. Intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="rounded-3xl border-2 border-brand-emerald bg-white p-5 sm:p-7" aria-labelledby="ats-informe">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h4 id="ats-informe" className="text-lg font-extrabold font-display text-neutral-900">Recibe tu informe completo en PDF</h4>
          <p className="mt-1 text-sm text-neutral-600">
            Todos los cálculos, las gráficas y las recomendaciones para mejorar tu hoja de vida. Código del informe: <strong className="font-mono text-neutral-900">{code}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-neutral-900 text-white hover:bg-black disabled:opacity-60 transition-colors"
        >
          {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          Descargar PDF
        </button>
      </div>

      <div className="mt-5 border-t border-neutral-200 pt-5">
        {sent ? (
          <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-neutral-800 flex gap-3">
            <CheckIcon size={20} className="shrink-0 text-emerald-700 mt-0.5" />
            {sent === 'auto' ? (
              <p>
                <strong>¡Listo, ya te lo enviamos!</strong> El informe <strong className="font-mono">{code}</strong> va en camino a{' '}
                <strong>{email.trim().toLowerCase()}</strong> y suele llegar en menos de un minuto. Si no lo ves, revisa la carpeta de spam o promociones.
              </p>
            ) : (
              <p>
                <strong>Solicitud recibida.</strong> Te enviaremos el informe <strong className="font-mono">{code}</strong> a <strong>{email.trim().toLowerCase()}</strong> en un
                máximo de 24 horas hábiles. Si no lo ves, revisa la carpeta de spam. Mientras tanto puedes descargarlo con el botón de arriba.
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={send} noValidate name="informe-ats" className="space-y-4">
            <p className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <Mail size={16} className="text-emerald-700" />
              ¿Lo prefieres por correo?
            </p>
            {/* Campo trampa para bots: las personas no lo ven. */}
            <p className="hidden" aria-hidden="true">
              <label>
                No llenar: <input name="bot-field" tabIndex={-1} autoComplete="off" value={botField} onChange={(e) => setBotField(e.target.value)} />
              </label>
            </p>
            <Field label="Tu correo electrónico" htmlFor="ats-email">
              <input
                id="ats-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={EMAIL_MAX}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
                className={fieldClass}
              />
            </Field>
            <label className="flex items-start gap-3 text-xs text-neutral-700 leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
                className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
              />
              <span>
                Autorizo a Atlas Tech Col, conforme a la Ley 1581 de 2012 y el Decreto 1074 de 2015, a tratar mi correo y este informe{' '}
                <strong>únicamente para enviármelo</strong>. Entiendo que el informe no incluye mi hoja de vida ni mis datos de contacto, que el envío se procesa con
                Brevo, Netlify y Google (Gmail) como encargados, con servidores fuera de Colombia, que no se guarda copia más allá de {ATS_RETENTION_DAYS} días después del envío y que puedo conocer, actualizar,
                rectificar o suprimir mis datos y revocar esta autorización en cualquier momento. He leído la{' '}
                <a href="/privacidad" target="_blank" rel="noopener" className="font-bold text-emerald-700 underline underline-offset-2">
                  política de tratamiento de datos
                </a>
                .
              </span>
            </label>
            <button
              type="submit"
              disabled={sending}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 disabled:opacity-60 transition-colors"
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              {sending ? 'Enviando…' : 'Enviarme el informe'}
            </button>
            <p className="text-xs text-neutral-500 flex items-start gap-1.5">
              <Lock size={13} className="shrink-0 mt-0.5" />
              Conexión cifrada (HTTPS). Normalmente llega en menos de un minuto. No usamos tu correo para publicidad ni lo compartimos.
            </p>
          </form>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-neutral-900 flex items-start gap-2">
            <CircleAlert size={16} className="shrink-0 mt-0.5" />
            {error}
          </p>
        )}
      </div>
    </section>
  );
};

const Results: React.FC<{ result: ATSResult; cv: ExtractedCV; options: ATSOptions; onEdit: () => void; onRestart: () => void }> = ({
  result,
  cv,
  options,
  onEdit,
  onRestart,
}) => {
  const data = result.categories.map((c) => ({ name: c.short, score: c.measured ? c.score : 0, measured: c.measured }));
  const weakest = [...result.categories].filter((c) => c.measured).sort((a, b) => a.score - b.score)[0];
  const country = COUNTRIES.find((c) => c.value === options.country)?.label;
  const area = JOB_AREAS.find((a) => a.value === options.area)?.label;

  return (
    <div className="space-y-6">
      {/* Resumen */}
      <section className="rounded-3xl border border-neutral-200 bg-gradient-to-b from-emerald-50/60 to-white p-5 sm:p-8 grid md:grid-cols-[auto_1fr] gap-6 items-center">
        <div className="mx-auto">
          <ScoreRing score={result.total} />
        </div>
        <div className="text-center md:text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Puntaje ATS de tu hoja de vida</p>
          <h3 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-neutral-900">
            {result.verdict.label}: {result.total}/100
          </h3>
          <p className="mt-2 text-neutral-600">{result.verdict.text}</p>
          {weakest && (
            <p className="mt-2 text-sm text-neutral-700">
              Tu punto más débil: <strong>{weakest.label.toLowerCase()}</strong> ({weakest.score}/100).
            </p>
          )}
          <p className="mt-3 text-xs text-neutral-500">
            {cv.fileName} · {result.stats.words} palabras · {area} · {country}
            {result.stats.years !== null ? ` · ${formatYears(result.stats.years)} años de experiencia detectados` : ''}
          </p>
        </div>
      </section>

      {/* Gráficas */}
      <section className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
          <h4 className="font-bold font-display text-neutral-900">Mapa de fortalezas</h4>
          <p className="text-xs text-neutral-500">Entre más grande el área verde, más completo tu CV.</p>
          <div className="h-72 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={data} outerRadius="62%" margin={{ top: 8, right: 30, bottom: 8, left: 30 }}>
                <PolarGrid stroke="#e5e5e5" />
                <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: '#404040' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="score" stroke={GREEN_DARK} fill={GREEN} fillOpacity={0.35} isAnimationActive={false} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
          <h4 className="font-bold font-display text-neutral-900">Puntaje por categoría</h4>
          <p className="text-xs text-neutral-500">Verde: bien · verde oscuro: regular · negro: bajo.</p>
          <div className="h-72 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#737373' }} />
                <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 11, fill: '#404040' }} />
                <Tooltip formatter={(v) => [`${v}/100`, 'Puntaje']} cursor={{ fill: '#f5f5f5' }} />
                <Bar dataKey="score" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.measured ? scoreColor(d.score) : '#d4d4d4'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Consejos prioritarios */}
      {result.topTips.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
          <h4 className="font-bold font-display text-neutral-900 flex items-center gap-2">
            <Lightbulb size={18} className="text-emerald-700" />
            Lo que más sube tu puntaje (en este orden)
          </h4>
          <ol className="mt-3 space-y-2 list-decimal pl-5 text-sm text-neutral-800">
            {result.topTips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        </section>
      )}

      {/* Palabras clave */}
      {result.keywords.source !== 'ninguna' && (result.keywords.found.length > 0 || result.keywords.missing.length > 0) && (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <h4 className="font-bold font-display text-neutral-900">Palabras clave {result.keywords.source === 'oferta' ? 'de la oferta' : 'de tu área'}</h4>
          <div className="mt-3 grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Están en tu CV ({result.keywords.found.length})</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.keywords.found.length === 0 && <span className="text-sm text-neutral-500">Ninguna todavía.</span>}
                {result.keywords.found.map((w) => (
                  <span key={w} className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                    {w}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-700">No aparecen ({result.keywords.missing.length})</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.keywords.missing.map((w) => (
                  <span key={w} className="px-2.5 py-1 rounded-lg bg-neutral-50 border border-neutral-200 text-xs font-semibold text-neutral-700">
                    {w}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Detalle por categoría */}
      <section>
        <h4 className="text-lg font-extrabold font-display text-neutral-900">Detalle de cada puntaje</h4>
        <div className="mt-3 grid lg:grid-cols-2 gap-4">
          {result.categories.map((c) => (
            <CategoryCard key={c.id} cat={c} />
          ))}
        </div>
      </section>

      <ReportSection result={result} options={options} />

      <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-600 leading-relaxed">
        <strong className="text-neutral-800">Sobre este puntaje.</strong> Se calcula con reglas fijas y públicas (las ves en cada categoría): el mismo CV con las mismas opciones
        siempre obtiene el mismo resultado. Cada empresa configura su ATS a su manera, así que tómalo como una guía para mejorar, no como una garantía de que te
        llamen. Nadie ve tu hoja de vida: el análisis se hizo en tu dispositivo, y el informe por correo solo lleva los resultados.
      </section>

      <div className="flex flex-col sm:flex-row gap-3 justify-end">
        <button type="button" onClick={onEdit} className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-white border border-neutral-200 text-neutral-800 hover:border-brand-emerald transition-colors">
          <ArrowLeft size={16} />
          Cambiar opciones
        </button>
        <button type="button" onClick={onRestart} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 transition-colors">
          <RotateCcw size={16} />
          Analizar otra hoja de vida
        </button>
      </div>
    </div>
  );
};

/* ---------------------------------- App ---------------------------------- */

export const ATSFilterTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState<Step>('subir');
  const [cv, setCV] = useState<ExtractedCV | null>(null);
  const [options, setOptions] = useState<ATSOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<ATSResult | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const go = (next: Step) => {
    setStep(next);
    topRef.current?.scrollIntoView({ block: 'nearest' });
  };

  const finishAnalysis = React.useCallback(() => {
    setStep((s) => (s === 'analizando' ? 'resultado' : s));
  }, []);

  return (
    <ToolModal
      title="Filtro ATS para hojas de vida"
      subtitle="En Línea · Gratis · Tu CV no sale de tu dispositivo"
      icon={FileSearch}
      tone="bg-emerald-50 text-brand-emerald border-emerald-200"
      onClose={onClose}
    >
      <div ref={topRef} className="p-4 sm:p-7 space-y-6">
        <Stepper step={step} />
        {step === 'subir' && <UploadStep cv={cv} onCV={setCV} onNext={() => go('datos')} />}
        {step === 'datos' && (
          <OptionsStep
            options={options}
            onChange={setOptions}
            onBack={() => go('subir')}
            onNext={() => {
              if (!cv) return go('subir');
              setResult(analyzeCV(cv, options));
              go('analizando');
            }}
          />
        )}
        {step === 'analizando' && <Analyzing onDone={finishAnalysis} />}
        {step === 'resultado' && result && cv && (
          <Results
            result={result}
            cv={cv}
            options={options}
            onEdit={() => go('datos')}
            onRestart={() => {
              setCV(null);
              setResult(null);
              go('subir');
            }}
          />
        )}
      </div>
    </ToolModal>
  );
};

export default ATSFilterTool;
