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
  ExternalLink
} from 'lucide-react';

export const ContactoPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Desarrollo de Software a Medida',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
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
        throw new Error(data.error || 'Error al enviar el formulario. Verifica los campos.');
      }

      setSubmitSuccess(data.mensaje || 'Solicitud recibida con éxito.');
      setTicketId(data.ticket_id || 'ATLAS-CONFIRMADO');
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'Desarrollo de Software a Medida',
        message: ''
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Error de conexión con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-brand-emerald/20 selection:text-brand-dark">
      {/* Header Sticky con Tema Blanco de Stitch */}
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
            <a href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-brand-border flex items-center justify-center p-1.5 shadow-sm">
                <img src="/LogoAC.png?v=1" alt="Atlas Tech Col Logo" className="w-full h-full object-contain" />
              </div>
              <span className="font-display font-extrabold text-xl text-slate-900 tracking-tight">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-500 font-semibold text-xs ml-0.5">Col</span>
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
                Estamos ubicados en el Valle del Cauca, atendiendo requerimientos de ingeniería en toda Colombia y la región andina.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-brand-emerald flex items-center justify-center shrink-0 border border-emerald-100">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Sede Principal</p>
                    <p className="text-sm font-semibold text-slate-900">Cali, Valle del Cauca, Colombia</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 border border-teal-100">
                    <Mail size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Correo Electrónico</p>
                    <p className="text-sm font-semibold text-slate-900">contacto@atlastechcol.com</p>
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
                  <a
                    href="https://www.threads.net/@atlas.tech.col"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors border border-brand-border"
                  >
                    <span>@atlas.tech.col en Threads</span>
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
              {submitSuccess ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-brand-emerald rounded-2xl mx-auto flex items-center justify-center border border-emerald-200">
                    <CheckCircle2 size={36} />
                  </div>
                  <h3 className="text-2xl font-bold font-display text-slate-900">Mensaje Enviado con Éxito</h3>
                  <p className="text-slate-600 text-sm max-w-md mx-auto leading-relaxed">
                    {submitSuccess}
                  </p>
                  {ticketId && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl text-xs font-mono font-bold text-slate-700 border border-slate-200">
                      <FileCheck2 size={16} className="text-brand-emerald" />
                      <span>Ticket: {ticketId}</span>
                    </div>
                  )}
                  <div className="pt-4">
                    <button
                      onClick={() => setSubmitSuccess(null)}
                      className="px-6 py-2.5 bg-brand-emerald text-white font-bold text-sm rounded-xl hover:bg-emerald-600 shadow-glow-emerald transition-all"
                    >
                      Enviar otro mensaje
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
                    <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-800 text-sm">
                      <AlertCircle size={18} className="shrink-0 text-red-600" />
                      <span>{errorMessage}</span>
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
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all"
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
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all"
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
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Área de Interés *
                      </label>
                      <select
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all"
                      >
                        <option value="Desarrollo de Software a Medida">Desarrollo de Software a Medida</option>
                        <option value="Arquitectura Cloud & DevOps">Arquitectura Cloud & DevOps</option>
                        <option value="Ciberseguridad & Auditoría">Ciberseguridad & Auditoría</option>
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
                      className="w-full px-4 py-3 bg-slate-50 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-emerald focus:bg-white transition-all resize-none"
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
