import React, { useState } from 'react';
import {
  ArrowLeft,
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
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[]>([]);
  const [copiedTicket, setCopiedTicket] = useState(false);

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
    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorDetails([]);
    setSubmitSuccess(null);

    try {
      const response = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.detalles && Array.isArray(data.detalles)) {
          const detailMsgs = data.detalles.map((d: any) => `${d.campo.replace('body.', '')}: ${d.mensaje}`);
          setErrorDetails(detailMsgs);
        }
        throw new Error(data.error || 'Error al procesar la solicitud. Verifica los campos requeridos.');
      }

      const assignedTicket = data.ticket_id || `ATLAS-${Date.now().toString(36).toUpperCase()}`;
      setTicketId(assignedTicket);
      setSubmitSuccess(data.mensaje || 'Tu solicitud ha sido recibida y registrada con éxito.');
      setSubmittedData({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        subject: formData.subject,
        message: formData.message,
        ticketId: assignedTicket,
        destinatario: data.email_destinatario || 'atlastechcol@gmail.com'
      });

      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'Desarrollo de Software a Medida',
        message: ''
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Error de conexión con el servidor backend.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-brand-emerald/20 selection:text-brand-dark">
      {/* Header Sticky con Tema Blanco de Stitch, Logo Agrandado y Col del mismo tamaño */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-brand-border/90 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shadow-sm"
            >
              <ArrowLeft size={16} />
              <span>Volver al Inicio</span>
            </a>
            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
            <a href="/" className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white border border-brand-border flex items-center justify-center p-2 shadow-sm">
                <img src="/LogoAC.png?v=1" alt="Atlas Tech Col Logo" className="w-full h-full object-contain scale-110" />
              </div>
              <span className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
              </span>
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600">
              <span className="w-2 h-2 rounded-full bg-brand-emerald"></span>
              <span>ATENCIÓN SEGURA & ENCRIPTADA</span>
            </div>
          </div>
        </div>
      </header>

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
                      <span>SOLICITUD CONFIRMADA & ASEGURADA</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">
                      Mensaje Registrado con Éxito
                    </h3>
                    <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
                      {submitSuccess} Tu solicitud ha sido radicada de forma permanente y dirigida al equipo técnico institucional.
                    </p>
                  </div>

                  {/* Tarjeta de Ticket Radicado con opción de copiado */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-brand-emerald shadow-sm shrink-0">
                        <FileCheck2 size={20} />
                      </div>
                      <div>
                        <p className="text-xs uppercase font-bold text-slate-400 tracking-wider">Número de Ticket Oficial</p>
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
                          <span>Copiar Ticket</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Resumen de la Solicitud Registrada */}
                  <div className="bg-slate-50/60 border border-slate-200 rounded-2xl p-5 space-y-3 text-sm">
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-xs uppercase font-bold text-slate-500">Destinatario Oficial:</span>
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
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold font-display text-slate-900 mb-1">Envíanos un Mensaje</h2>
                    <p className="text-sm text-slate-500">Completa el formulario y nos pondremos en contacto prontamente.</p>
                  </div>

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
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900"
                      >
                        <option value="Desarrollo de Páginas Web & Software Web">Desarrollo de Páginas Web & Software Web</option>
                        <option value="Desarrollo de Apps Móviles en Kotlin">Desarrollo de Apps Móviles en Kotlin</option>
                        <option value="Manejo y Plataformas de Software Web">Manejo y Plataformas de Software Web</option>
                        <option value="Arquitectura Cloud & DevOps">Arquitectura Cloud & DevOps</option>
                        <option value="Soluciones Agropecuarias (AgroTech)">Soluciones Agropecuarias (AgroTech)</option>
                        <option value="Analítica & Pipelines de Datos (ETL)">Analítica & Pipelines de Datos (ETL)</option>
                        <option value="Otra Consulta Empresarial">Otra Consulta Empresarial</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      Detalles del Requerimiento *
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Describe los objetivos de tu proyecto, plazo estimado o desafíos técnicos que requieres resolver..."
                      className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all text-slate-900 resize-none"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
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
            <a href="/servicios" target="_blank" rel="noopener noreferrer" className="hover:text-brand-emerald transition-colors">
              Servicios
            </a>
            <span className="text-slate-300">•</span>
            <a href="/nosotros" target="_blank" rel="noopener noreferrer" className="hover:text-brand-emerald transition-colors">
              Nosotros
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ContactoPage;
