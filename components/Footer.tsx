import React, { useState } from 'react';
import Picture from './Picture';
import {
  ShieldCheck,
  FileText,
  Building2,
  X,
  ExternalLink
} from 'lucide-react';

const FOOTER_SERVICES: [string, string][] = [
  ['/servicios/paginas-web', 'Páginas Web & Software Web'],
  ['/servicios/datos-etl', 'Análisis & ETL de Datos'],
  ['/servicios/power-bi', 'Análisis y Dashboards con Power BI'],
  ['/servicios/inteligencia-artificial', 'Inteligencia Artificial'],
  ['/servicios/agrotech', 'Soluciones AgroTech'],
];

export const Footer: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  return (
    <footer className="signature-glass-surface text-slate-500 py-16 text-sm relative border-t border-white/80 font-sans">
      <div className="pixel-strip absolute inset-x-0 top-0 opacity-70 pointer-events-none" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-brand-border">
          {/* Columna Marca y Bio */}
          <div className="lg:col-span-2 space-y-5">
            <a className="flex items-center gap-3.5" href="/">
              <div className="w-12 h-12 rounded-2xl bg-white border border-brand-border flex items-center justify-center p-2 shadow-sm">
                <Picture
                  src="/logo-simbolo.png"
                  sizes="48px"
                  alt="Atlas Tech Col Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display font-extrabold text-2xl text-slate-900 tracking-tight">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
              </span>
            </a>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-sm">
              Innovación y desarrollo de software desde La Unión, Valle del Cauca, Colombia para el mundo. Liderando el desarrollo de software seguro a medida.
            </p>

            {/* Red Social Oficial: Únicamente Instagram */}
            <div className="flex items-center gap-3 pt-1">
              <a
                aria-label="Instagram Atlas Tech Col"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-brand-border hover:border-brand-emerald hover:text-brand-emerald text-xs font-bold text-slate-700 transition-colors shadow-sm"
                href="https://www.instagram.com/atlas.tech.col/"
              >
                <Picture
                  src="/instagram-icon.png"
                  sizes="16px"
                  alt=""
                  className="w-4 h-4 object-contain"
                />
                <span>@atlas.tech.col</span>
              </a>
            </div>
          </div>

          {/* Columna: Compañía */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4 font-display">
              Compañía
            </h5>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li>
                <a
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1"
                  href="/nosotros"
                >
                  <span>Sobre Nosotros</span>
                </a>
              </li>
              <li>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="hover:text-brand-emeraldDark transition-colors text-left"
                >
                  Identidad Corporativa
                </button>
              </li>
              <li>
                <a
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1"
                  href="/nosotros"
                >
                  <span>Objetivos Estratégicos</span>
                </a>
              </li>
              <li>
                <a
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1"
                  href="/nosotros"
                >
                  <span>Sede & Expansión</span>
                </a>
              </li>
              <li>
                <a className="hover:text-brand-emeraldDark transition-colors" href="/blog">
                  Blog
                </a>
              </li>
              <li>
                <a className="hover:text-brand-emeraldDark transition-colors" href="/servicios#trabaja-con-nosotros">
                  Trabaja con nosotros
                </a>
              </li>
            </ul>
          </div>

          {/* Columna: Servicios */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4 font-display">
              Servicios
            </h5>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li>
                <a
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1"
                  href="/servicios"
                >
                  <span>Catálogo de Servicios</span>
                </a>
              </li>
              {FOOTER_SERVICES.map(([href, label]) => (
                <li key={href}>
                  <a className="hover:text-brand-emeraldDark transition-colors" href={href}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna: Legal */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4 font-display">
              Legal & Contacto
            </h5>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li>
                <button
                  onClick={() => setIsPrivacyOpen(true)}
                  className="hover:text-brand-emeraldDark transition-colors text-left"
                >
                  Privacidad
                </button>
              </li>
              <li>
                <button
                  onClick={() => setIsTermsOpen(true)}
                  className="hover:text-brand-emeraldDark transition-colors text-left"
                >
                  Términos de Servicio
                </button>
              </li>
              <li>
                <a
                  href="mailto:atlastechcol@gmail.com"
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1 font-semibold text-slate-800"
                >
                  <span>atlastechcol@gmail.com</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Barra Inferior de Copyright y Estatus Activo */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 Atlas Tech Col · La Unión, Valle del Cauca, Colombia. Todos los derechos reservados.</p>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-brand-border">
            <span className="w-2 h-2 rounded-full bg-brand-emerald animate-pulse"></span>
            <span className="text-slate-600 font-medium">Sistemas Operativos Activos</span>
          </div>
        </div>
      </div>

      {/* Modal Sobre Nosotros */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-brand-border">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <div className="w-14 h-14 bg-emerald-50 text-brand-emerald rounded-2xl flex items-center justify-center mb-4 border border-emerald-200">
                <Building2 className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold font-display text-slate-900 mb-1">Sobre Atlas Tech Col</h3>
              <p className="text-xs font-bold text-brand-emeraldDark uppercase tracking-wider">
                Ingeniería de Software & Cloud
              </p>
            </div>

            <div className="space-y-4 text-slate-600 leading-relaxed text-sm">
              <p>
                Somos una organización de tecnología con sede en <strong className="text-slate-900">La Unión, Valle del Cauca</strong>, enfocada en{' '}
                <strong className="text-slate-900">páginas web de alto impacto, análisis de datos con Power BI y software web a medida</strong>.
              </p>
              <p>
                Nuestra misión es democratizar el acceso a ingeniería digital avanzada, impulsando a las empresas a escalar mediante:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-xs">
                <li>Diseño y desarrollo de páginas web modernas y responsivas.</li>
                <li>Análisis de datos y dashboards en Power BI.</li>
                <li>Inteligencia artificial, automatización y soluciones AgroTech.</li>
              </ul>
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <a
                  href="/nosotros"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-emerald text-white rounded-xl font-bold text-xs hover:bg-emerald-600 transition-colors"
                >
                  <span>Ver Página Completa de Nosotros</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Privacidad */}
      {isPrivacyOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsPrivacyOpen(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-brand-border max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsPrivacyOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <div className="w-14 h-14 bg-emerald-50 text-brand-emerald rounded-2xl flex items-center justify-center mb-4 border border-emerald-200">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold font-display text-slate-900 mb-1">Política de Privacidad</h3>
              <p className="text-xs font-bold text-brand-emeraldDark uppercase tracking-wider">
                Cumplimiento y Protección de Datos
              </p>
            </div>

            <div className="space-y-4 text-slate-600 leading-relaxed text-sm">
              <p>
                Solo recogemos los datos que nos envías por el formulario de contacto (nombre, correo, teléfono opcional y mensaje), y los usamos únicamente para responder tu solicitud. No los vendemos ni los usamos para publicidad.
              </p>
              <p className="text-xs">
                Contamos las visitas con Cloudflare Web Analytics, sin cookies y sin datos que te identifiquen. Puedes conocer, corregir o pedir que eliminemos tus datos escribiendo a <a href="mailto:atlastechcol@gmail.com" className="text-brand-emerald font-semibold">atlastechcol@gmail.com</a>.
              </p>
              <a
                href="/privacidad"
                onClick={() => setIsPrivacyOpen(false)}
                className="inline-flex items-center gap-1.5 font-bold text-brand-emeraldDark hover:underline"
              >
                Leer la política completa (Ley 1581 de 2012)
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal Términos */}
      {isTermsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsTermsOpen(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-brand-border max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsTermsOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <div className="w-14 h-14 bg-emerald-50 text-brand-emerald rounded-2xl flex items-center justify-center mb-4 border border-emerald-200">
                <FileText className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold font-display text-slate-900 mb-1">Términos y Condiciones</h3>
              <p className="text-xs font-bold text-brand-emeraldDark uppercase tracking-wider">
                Acuerdo de Prestación y Uso
              </p>
            </div>

            <div className="space-y-4 text-slate-600 leading-relaxed text-sm">
              <p>
                Al acceder y utilizar los servicios de <strong>Atlas Tech Col</strong>, el usuario acepta los presentes términos y condiciones de servicio.
              </p>
              <h4 className="font-bold text-slate-900 mt-3 text-xs uppercase tracking-wider">1. Propiedad Intelectual</h4>
              <p className="text-xs">
                El código fuente, arquitectura, marcas y elementos gráficos son titularidad de Atlas Tech Col o de sus respectivos licenciatarios.
              </p>
              <h4 className="font-bold text-slate-900 mt-3 text-xs uppercase tracking-wider">2. Disponibilidad y Seguridad</h4>
              <p className="text-xs">
                Nos comprometemos a mantener altos estándares de estabilidad operacional y protocolos de mitigación de vulnerabilidades continuos.
              </p>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
