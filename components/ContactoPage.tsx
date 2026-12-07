import React, { useEffect, useRef, useState } from 'react';
import {
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  FileCheck2,
  ExternalLink,
  Copy,
  Check,
  MessageSquare,
  RefreshCw
} from 'lucide-react';
import Navbar from './Navbar';
import { takeContactDraft } from '../utils/contactDraft';
import { fetchOnce } from '../utils/http';
import { PRIVACY_POLICY_VERSION } from '../content/legal';

/** Nombre del formulario registrado en Netlify Forms (debe coincidir con el formulario oculto de index.html). */
const NETLIFY_FORM_NAME = 'contacto';
const CONTACT_EMAIL = 'atlastechcol@gmail.com';

/** Asuntos del formulario. Los botones del sitio solo pueden preseleccionar uno de esta lista. */
const SUBJECT_OPTIONS = [
  'Tu negocio en línea en 7 días',
  'Desarrollo de Páginas Web & Software Web',
  'Manejo y Plataformas de Software Web',
  'Soluciones Agropecuarias (AgroTech)',
  'Analítica & Pipelines de Datos (ETL)',
  'Análisis y Dashboards con Power BI',
  'Inteligencia Artificial y Automatización',
  'Agendar llamada gratuita (20 min)',
  'Otra Consulta Empresarial',
];

/** En el computador de desarrollo se usa el backend de FastAPI; publicado, Netlify Forms recibe el mensaje. */
const usesLocalBackend = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

type ContactPayload = { name: string; email: string; phone: string; subject: string; message: string };
type SendResult = { ticket?: string; mensaje?: string; destinatario?: string };

const makeReference = () => `ATLAS-${Date.now().toString(36).toUpperCase()}`;

/** Límites de cada campo (los mismos del backend local, backend/schemas/contact.py). */
const LIMITS = { name: 100, email: 120, phone: 30, message: 3000 } as const;

/** Texto de la autorización que queda guardado con cada mensaje como prueba (Ley 1581 de 2012). */
const consentRecord = () =>
  `Sí. Autorizó el tratamiento de sus datos según la política de privacidad vigente desde el ${PRIVACY_POLICY_VERSION} (${new Date().toISOString()}).`;

/** Limpia y recorta los campos antes de enviarlos: sin espacios sobrantes ni textos más largos de lo permitido. */
const cleanPayload = (payload: ContactPayload): ContactPayload => ({
  name: payload.name.trim().slice(0, LIMITS.name),
  email: payload.email.trim().slice(0, LIMITS.email),
  phone: payload.phone.replace(/[^0-9+()\- ]/g, '').trim().slice(0, LIMITS.phone),
  subject: SUBJECT_OPTIONS.includes(payload.subject) ? payload.subject : 'Otra Consulta Empresarial',
  message: payload.message.trim().slice(0, LIMITS.message),
});

/** Envía el mensaje a Netlify Forms. Netlify lo guarda y lo reenvía por correo si las notificaciones están activas. */
const sendToNetlify = async (payload: ContactPayload, botField: string): Promise<SendResult> => {
  const reference = makeReference();
  const body = new URLSearchParams({
    'form-name': NETLIFY_FORM_NAME,
    'bot-field': botField,
    reference,
    ...cleanPayload(payload),
    'autorizacion-datos': consentRecord(),
  });
  const response = await fetchOnce('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!response.ok) {
    throw new Error('No pudimos enviar tu mensaje en este momento. Intenta de nuevo o escríbenos por correo.');
  }
  return { ticket: reference };
};

/** Envía el mensaje al backend local (FastAPI), que valida, guarda y despacha el correo por SMTP. */
const sendToBackend = async (payload: ContactPayload): Promise<SendResult & { details?: string[] }> => {
  const response = await fetchOnce('/api/v1/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cleanPayload(payload)),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Error al procesar la solicitud. Verifica los campos requeridos.') as Error & {
      details?: string[];
    };
    if (Array.isArray(data.detalles)) {
      error.details = data.detalles.map((d: any) => `${String(d.campo).replace('body.', '')}: ${d.mensaje}`);
    }
    throw error;
  }
  return { ticket: data.ticket_id, mensaje: data.mensaje, destinatario: data.email_destinatario };
};

export const ContactoPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Desarrollo de Páginas Web & Software Web',
    message: ''
  });

  const [submittedData, setSubmittedData] = useState<{
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    ticketId: string;
    destinatario: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  // Candado síncrono: el estado de React tarda un render en aplicarse, así que un doble clic
  // muy rápido podría enviar el mismo mensaje dos veces. La referencia se bloquea al instante.
  const submitLock = useRef(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[]>([]);
  const [copiedTicket, setCopiedTicket] = useState(false);
  // Campo trampa para bots: las personas no lo ven ni lo llenan.
  const [botField, setBotField] = useState('');
  // Autorización de tratamiento de datos (Ley 1581 de 2012): obligatoria para enviar.
  const [consent, setConsent] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  // Si se llega desde el cotizador, el mensaje viene ya escrito.
  useEffect(() => {
    const draft = takeContactDraft();
    if (draft) {
      setFormData((f) => ({
        ...f,
        subject: SUBJECT_OPTIONS.includes(draft.subject) ? draft.subject : 'Otra Consulta Empresarial',
        message: draft.message,
      }));
      setDraftNotice(draft.notice ?? 'Tu resumen del cotizador ya está en el mensaje. Agrega tu nombre y correo, y envíalo.');
      requestAnimationFrame(() => document.querySelector('#root form')?.scrollIntoView({ block: 'start' }));
    }
  }, []);

  const handleCopyTicket = (ticket: string) => {
    navigator.clipboard.writeText(ticket);
    setCopiedTicket(true);
    setTimeout(() => setCopiedTicket(false), 2500);
  };

  const handleResetForm = () => {
    setSubmitSuccess(null);
    setSubmittedData(null);
    setTicketId(null);
    setErrorMessage(null);
    setErrorDetails([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current || !consent) return;
    submitLock.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorDetails([]);
    setSubmitSuccess(null);

    try {
      const data = usesLocalBackend() ? await sendToBackend(formData) : await sendToNetlify(formData, botField);

      const assignedTicket = data.ticket || makeReference();
      setTicketId(assignedTicket);
      setSubmitSuccess(data.mensaje || 'Recibimos tu mensaje.');
      setSubmittedData({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        subject: formData.subject,
        message: formData.message,
        ticketId: assignedTicket,
        destinatario: data.destinatario || CONTACT_EMAIL
      });

      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'Desarrollo de Páginas Web & Software Web',
        message: ''
      });
      setConsent(false);
    } catch (err: any) {
      if (Array.isArray(err?.details)) setErrorDetails(err.details);
      setErrorMessage(
        err instanceof TypeError
          ? 'No hay conexión. Revisa tu internet e intenta de nuevo, o escríbenos por correo.'
          : err?.message || 'No pudimos enviar tu mensaje. Intenta de nuevo o escríbenos por correo.'
      );
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-brand-emerald/20 selection:text-brand-dark">
      <Navbar />

      {/* Hero Contacto con Fondo Digital Claro Stitch */}
      <section className="relative py-14 lg:py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 light-tech-grid border-b border-brand-border overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl relative z-10 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
            <Mail size={14} className="text-brand-emerald" />
            CANAL OFICIAL DE ATENCIÓN
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Hablemos de tu Próximo <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-brand-emerald to-teal-500">
              Proyecto Tecnológico
            </span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            Cuéntanos sobre tus desafíos de software, infraestructura cloud o analítica de datos. Nuestro equipo técnico evaluará tu caso y te brindará una propuesta adaptada y viable.
          </p>
        </div>
      </section>

      {/* Formulario y Canales Informativos */}
      <main className="flex-grow py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Panel Lateral Informativo Stitch */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl border border-brand-border p-8 shadow-card-soft space-y-6">
              <h2 className="text-2xl font-bold font-display text-slate-900">
                Información de Contacto
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed font-normal">
                Estamos ubicados en La Unión, Valle del Cauca, atendiendo requerimientos de ingeniería en toda Colombia y la región andina.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-brand-emerald flex items-center justify-center shrink-0 border border-emerald-100">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Sede Principal</p>
                    <p className="text-sm font-semibold text-slate-900">La Unión, Valle del Cauca, Colombia</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 border border-teal-100">
                    <Mail size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Correo Electrónico</p>
                    <a
                      href="mailto:atlastechcol@gmail.com"
                      className="text-sm font-semibold text-slate-900 hover:text-brand-emerald transition-colors"
                    >
                      atlastechcol@gmail.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200">
                    <Clock size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Horario de Operación</p>
                    <p className="text-sm font-semibold text-slate-900">Lunes a Viernes: 8:00 AM - 6:00 PM</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Redes y Comunidad</p>
                <div className="flex flex-col gap-2">
                  <a
                    href="https://www.instagram.com/atlas.tech.col/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors border border-brand-border"
                  >
                    <span>@atlas.tech.col en Instagram</span>
                    <ExternalLink size={14} className="text-slate-400" />
                  </a>
                </div>
              </div>
            </div>

            {/* Garantía de Seguridad */}
            <div className="bg-emerald-50/80 rounded-3xl border border-emerald-200 p-6 flex items-start gap-4 text-emerald-900 shadow-sm">
              <ShieldCheck size={28} className="text-brand-emerald shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm mb-1 text-slate-900">Garantía de Confidencialidad</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tus datos son procesados bajo normativas de seguridad de la información. No compartimos tu información con terceros ni emitimos comunicaciones no solicitadas.
                </p>
              </div>
            </div>
          </div>

          {/* Formulario Principal de Contacto */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl border border-brand-border p-8 sm:p-10 shadow-card-soft">
              {submitSuccess && submittedData ? (
                <div className="py-4 space-y-6">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-emerald-50 text-brand-emerald rounded-2xl mx-auto flex items-center justify-center border border-emerald-200 shadow-sm">
                      <CheckCircle2 size={36} />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                      <ShieldCheck size={14} className="text-brand-emerald" />
                      <span>Mensaje enviado</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">
                      Gracias, {submittedData.name.split(' ')[0]}
                    </h3>
                    <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
                      {submitSuccess} Te responderemos a {submittedData.email} lo antes posible.
                    </p>
                  </div>

                  {/* Tarjeta de Ticket Radicado con opción de copiado */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-brand-emerald shadow-sm shrink-0">
                        <FileCheck2 size={20} />
                      </div>
                      <div>
                        <p className="text-xs uppercase font-bold text-slate-400 tracking-wider">Código de referencia</p>
                        <p className="text-lg font-mono font-extrabold text-slate-900">{ticketId}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyTicket(ticketId || '')}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 shadow-sm transition-all"
                    >
                      {copiedTicket ? (
                        <>
                          <Check size={14} className="text-brand-emerald" />
                          <span>¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} className="text-slate-500" />
                          <span>Copiar código</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Resumen de la Solicitud Registrada */}
                  <div className="bg-slate-50/60 border border-slate-200 rounded-2xl p-5 space-y-3 text-sm">
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-xs uppercase font-bold text-slate-500">Enviado a:</span>
                      <span className="font-semibold text-brand-dark flex items-center gap-1.5">
                        <Mail size={14} className="text-brand-emerald" />
                        {submittedData.destinatario}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-bold">Remitente</p>
                        <p className="text-slate-800 font-medium">{submittedData.name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-bold">Correo de Contacto</p>
                        <p className="text-slate-800 font-medium">{submittedData.email}</p>
                      </div>
                    </div>
                    {submittedData.phone && (
                      <div className="pt-1">
                        <p className="text-xs text-slate-400 uppercase font-bold">Teléfono / Celular</p>
                        <p className="text-slate-800 font-medium">{submittedData.phone}</p>
                      </div>
                    )}
                    <div className="pt-1">
                      <p className="text-xs text-slate-400 uppercase font-bold">Área de Interés</p>
                      <p className="text-slate-800 font-medium">{submittedData.subject}</p>
                    </div>
                  </div>

                  {/* Botones de Acción Inmediata: WhatsApp, Gmail y Nuevo Mensaje */}
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Enviar copia por WhatsApp */}
                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                          `Hola Atlas Tech Col, registré una solicitud en su sitio web.\n\nTicket: ${submittedData.ticketId}\nNombre: ${submittedData.name}\nCorreo: ${submittedData.email}\nÁrea: ${submittedData.subject}\n\nDetalles:\n${submittedData.message}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                      >
                        <MessageSquare size={16} />
                        <span>Enviar copia por WhatsApp</span>
                      </a>

                      {/* Abrir en Gmail o Cliente de Correo */}
                      <a
                        href={`mailto:atlastechcol@gmail.com?subject=${encodeURIComponent(
                          `[Ticket: ${submittedData.ticketId}] Consulta - ${submittedData.subject}`
                        )}&body=${encodeURIComponent(
                          `Hola equipo Atlas Tech Col,\n\nRemito copia de mi requerimiento registrado con el Ticket ${submittedData.ticketId}:\n\nNombre: ${submittedData.name}\nCorreo: ${submittedData.email}\nTeléfono: ${submittedData.phone || 'No especificado'}\nÁrea de Interés: ${submittedData.subject}\n\nDetalles:\n${submittedData.message}\n\nQuedo atento a su respuesta.`
                        )}`}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                      >
                        <Mail size={16} />
                        <span>Abrir copia en Gmail</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
                    >
                      <RefreshCw size={14} />
                      <span>Enviar otro mensaje o requerimiento</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form name={NETLIFY_FORM_NAME} onSubmit={handleSubmit} className="space-y-6">
                  <p className="hidden" aria-hidden="true">
                    <label>
                      No llenes este campo:
                      <input
                        name="bot-field"
                        tabIndex={-1}
                        autoComplete="off"
                        value={botField}
                        onChange={(e) => setBotField(e.target.value)}
                      />
                    </label>
                  </p>
                  <div>
                    <h2 className="text-2xl font-bold font-display text-slate-900 mb-1">Envíanos un Mensaje</h2>
                    <p className="text-sm text-slate-500">Completa el formulario y nos pondremos en contacto prontamente.</p>
                  </div>

                  {draftNotice && (
                    <p role="status" className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-sm text-emerald-900">
                      {draftNotice}
                    </p>
                  )}

                  {errorMessage && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-sm space-y-2">
                      <div className="flex items-center gap-3">
                        <AlertCircle size={18} className="shrink-0 text-red-600" />
                        <span className="font-semibold">{errorMessage}</span>
                      </div>
                      {errorDetails.length > 0 && (
                        <ul className="list-disc list-inside text-xs text-red-700 pl-2 space-y-0.5">
                          {errorDetails.map((det, i) => (
                            <li key={i}>{det}</li>
                          ))}
                        </ul>
                      )}
                      <div className="pt-2 border-t border-red-200/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <span className="text-xs text-red-700">¿Deseas enviar tu mensaje directamente por correo?</span>
                        <a
                          href={`mailto:atlastechcol@gmail.com?subject=${encodeURIComponent(`Consulta - ${formData.subject}`)}&body=${encodeURIComponent(`Nombre: ${formData.name}\nCorreo: ${formData.email}\nTeléfono: ${formData.phone}\n\n${formData.message}`)}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-800 rounded-lg text-xs font-bold transition-colors w-fit"
                        >
                          <Mail size={13} />
                          <span>Escribir a atlastechcol@gmail.com</span>
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Nombre Completo *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={LIMITS.name}
                        name="name"
                        autoComplete="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Ej: Laura Gómez"
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Correo Electrónico *
                      </label>
                      <input
                        type="email"
                        required
                        maxLength={LIMITS.email}
                        name="email"
                        autoComplete="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Ej: laura@empresa.com"
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Teléfono / Celular
                      </label>
                      <input
                        type="tel"
                        maxLength={LIMITS.phone}
                        name="phone"
                        autoComplete="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="Ej: +57 300 123 4567"
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Área de Interés *
                      </label>
                      <select
                        name="subject"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900"
                      >
                        {SUBJECT_OPTIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      Detalles del Requerimiento *
                    </label>
                    <textarea
                      required
                      minLength={3}
                      maxLength={LIMITS.message}
                      rows={5}
                      name="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Describe los objetivos de tu proyecto, plazo estimado o desafíos técnicos que requieres resolver..."
                      className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900 resize-none"
                    ></textarea>
                  </div>

                  <label className="flex items-start gap-3 text-sm text-slate-600 leading-relaxed cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      name="autorizacion-datos"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-emerald focus:ring-brand-emerald"
                    />
                    <span>
                      Autorizo a Atlas Tech Col a tratar mis datos para responder esta solicitud, según su{' '}
                      <a href="/privacidad" target="_blank" rel="noopener" className="font-semibold text-brand-emeraldDark underline underline-offset-2">
                        política de privacidad
                      </a>{' '}
                      (Ley 1581 de 2012). *
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting || !consent}
                    className="w-full py-4 bg-brand-emerald text-white font-bold text-base rounded-2xl hover:bg-emerald-600 shadow-glow-emerald hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-98"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>Enviando solicitud segura...</span>
                      </>
                    ) : (
                      <>
                        <span>Enviar Solicitud</span>
                        <Send size={18} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer Contacto con estilo Stitch */}
      <footer className="bg-white py-10 mt-auto border-t border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Atlas Tech Col © 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <a href="/" className="hover:text-brand-emerald transition-colors">
              Página Principal
            </a>
            <span className="text-slate-300">•</span>
            <a href="/servicios" className="hover:text-brand-emerald transition-colors">
              Servicios
            </a>
            <span className="text-slate-300">•</span>
            <a href="/nosotros" className="hover:text-brand-emerald transition-colors">
              Nosotros
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ContactoPage;
