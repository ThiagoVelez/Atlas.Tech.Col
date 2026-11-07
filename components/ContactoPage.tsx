import React, { useState } from 'react';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Instagram,
  FileCheck2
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
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header de Navegación de la Página Contacto */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
            >
              <ArrowLeft size={18} />
              <span>Volver al Inicio</span>
            </a>
            <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>
            <div className="flex items-center gap-2">
              <img src="/LogoAC.png?v=1" alt="Atlas Tech Col Logo" className="h-9 w-auto object-contain" />
              <span className="font-black text-gray-900 text-lg hidden md:inline">Atlas Tech Col</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-emerald-800 border border-primary/20">
              <ShieldCheck size={14} className="text-primary" />
              Atención Segura & Encriptada
            </span>
          </div>
        </div>
      </header>

      {/* Hero Contacto */}
      <section className="relative py-12 md:py-16 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4 uppercase tracking-wider">
            <Mail size={14} /> Canal Oficial de Atención
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-gray-900 tracking-tight mb-4">
            Hablemos de tu Próximo Proyecto Tecnológico
          </h1>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed font-normal">
            Cuéntanos sobre tus desafíos de software, infraestructura o analítica. Nuestro equipo técnico evaluará tu caso y te brindará una propuesta adaptada y viable.
          </p>
        </div>
      </section>

      {/* Formulario y Canales */}
      <main className="flex-grow py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Panel Lateral Informativo */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm space-y-6">
              <h2 className="text-2xl font-black text-gray-900">
                Información de Contacto
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Estamos ubicados en el Valle del Cauca, atendiendo requerimientos en toda Colombia y la región andina.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-emerald-700 flex items-center justify-center shrink-0">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Sede Principal</p>
                    <p className="text-sm font-semibold text-gray-900">Cali, Valle del Cauca, Colombia</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Mail size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Correo Electrónico</p>
                    <p className="text-sm font-semibold text-gray-900">contacto@atlastechcol.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Clock size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Horario de Operación</p>
                    <p className="text-sm font-semibold text-gray-900">Lunes a Viernes: 8:00 AM - 6:00 PM</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Redes y Comunidad</p>
                <a
                  href="https://www.instagram.com/atlas.tech.col/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-gray-800 text-sm font-bold transition-colors w-full"
                >
                  <Instagram size={18} className="text-pink-600" />
                  <span>@atlas.tech.col en Instagram</span>
                </a>
              </div>
            </div>

            {/* Garantía de Seguridad */}
            <div className="bg-emerald-50 rounded-3xl border border-emerald-200 p-6 flex items-start gap-4 text-emerald-900">
              <ShieldCheck size={28} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm mb-1">Garantía de Confidencialidad</h3>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Tus datos son procesados bajo normativas de seguridad de la información. No compartimos tu información con terceros ni enviamos comunicaciones no solicitadas.
                </p>
              </div>
            </div>
          </div>

          {/* Formulario Principal de Contacto */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl border border-gray-200 p-8 sm:p-10 shadow-sm">
              {submitSuccess ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl mx-auto flex items-center justify-center">
                    <CheckCircle2 size={36} />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900">Mensaje Enviado con Éxito</h3>
                  <p className="text-gray-600 text-sm max-w-md mx-auto leading-relaxed">
                    {submitSuccess}
                  </p>
                  {ticketId && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl text-xs font-mono font-bold text-gray-700">
                      <FileCheck2 size={16} className="text-emerald-600" />
                      <span>Ticket: {ticketId}</span>
                    </div>
                  )}
                  <div className="pt-4">
                    <button
                      onClick={() => setSubmitSuccess(null)}
                      className="px-6 py-2.5 bg-gray-900 text-white font-bold text-sm rounded-xl hover:bg-primary hover:text-black transition-all"
                    >
                      Enviar otro mensaje
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 mb-1">Envíanos un Mensaje</h2>
                    <p className="text-sm text-gray-500">Completa el formulario y nos pondremos en contacto.</p>
                  </div>

                  {errorMessage && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-800 text-sm">
                      <AlertCircle size={18} className="shrink-0 text-red-600" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                        Nombre Completo *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Ej: Laura Gómez"
                        className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                        Correo Electrónico *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Ej: laura@empresa.com"
                        className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                        Teléfono / Celular
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="Ej: +57 300 123 4567"
                        className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                        Área de Interés *
                      </label>
                      <select
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition-all"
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
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                      Detalles del Requerimiento *
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Describe los objetivos de tu proyecto, plazo estimado o desafíos técnicos que requieres resolver..."
                      className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary focus:bg-white transition-all resize-none"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 bg-primary text-black font-black text-base rounded-xl hover:bg-primary/90 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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

      {/* Footer Contacto */}
      <footer className="bg-white py-8 mt-auto border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            Atlas Tech Col © 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4">
            <a href="/" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Página Principal
            </a>
            <span className="text-gray-300">•</span>
            <a href="/servicios" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Servicios
            </a>
            <span className="text-gray-300">•</span>
            <a href="/nosotros" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-gray-600 hover:text-primary transition-colors">
              Nosotros
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ContactoPage;
