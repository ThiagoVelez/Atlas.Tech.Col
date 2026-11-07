import React, { useState } from 'react';
import {
  ShieldCheck,
  FileText,
  Building2,
  X,
  ExternalLink
} from 'lucide-react';

export const Footer: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  return (
    <footer className="bg-white text-slate-500 py-16 text-sm relative border-t border-brand-border font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-brand-border">
          {/* Columna Marca y Bio */}
          <div className="lg:col-span-2 space-y-5">
            <a className="flex items-center gap-3" href="#inicio">
              <div className="w-10 h-10 rounded-xl bg-slate-50 border border-brand-border flex items-center justify-center p-1.5 shadow-sm">
                <img
                  src="/LogoAC.png?v=1"
                  alt="Atlas Tech Col Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display font-bold text-xl text-slate-900">
                Atlas<span className="text-brand-emerald">Tech</span>Col
              </span>
            </a>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-sm">
              Innovación y desarrollo de software desde el Valle del Cauca, Colombia para el mundo. Liderando la ingeniería cloud y el desarrollo seguro a medida.
            </p>

            {/* Redes Sociales Oficiales */}
            <div className="flex items-center gap-3 pt-1">
              {/* Instagram */}
              <a
                aria-label="Instagram Atlas Tech Col"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-slate-50 border border-brand-border hover:border-brand-emerald hover:text-brand-emerald flex items-center justify-center transition-colors text-slate-600 shadow-sm"
                href="https://www.instagram.com/atlas.tech.col/"
              >
                <img
                  src="/instagram-icon.png"
                  alt="Instagram"
                  className="w-4 h-4 object-contain filter grayscale hover:grayscale-0 transition-all"
                />
              </a>

              {/* Threads */}
              <a
                aria-label="Threads Atlas Tech Col"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-slate-50 border border-brand-border hover:border-brand-emerald hover:text-brand-emerald flex items-center justify-center transition-colors text-slate-600 shadow-sm"
                href="https://www.threads.net/@atlas.tech.col"
              >
                <img
                  src="/threads-icon.png"
                  alt="Threads"
                  className="w-4 h-4 object-contain filter grayscale hover:grayscale-0 transition-all"
                />
              </a>

              {/* Pexels */}
              <a
                aria-label="Pexels Atlas Tech Col"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-slate-50 border border-brand-border hover:border-brand-emerald hover:text-brand-emerald flex items-center justify-center transition-colors text-slate-600 shadow-sm"
                href="https://www.pexels.com/es-es/@atlas-tech-col-2158642499/"
              >
                <img
                  src="/pexels-icon.png"
                  alt="Pexels"
                  className="w-4 h-4 object-contain filter grayscale hover:grayscale-0 transition-all"
                />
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
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Sobre Nosotros</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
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
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Objetivos Estratégicos</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
              <li>
                <a
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1"
                  href="/nosotros"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Expansión Nacional</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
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
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Catálogo de Servicios</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
              <li><span>Desarrollo Web & Cloud</span></li>
              <li><span>Ciberseguridad OWASP</span></li>
              <li><span>Consultoría IT</span></li>
              <li><span>Análisis & ETL de Datos</span></li>
              <li><span>Soluciones AgroTech</span></li>
            </ul>
          </div>

          {/* Columna: Legal */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4 font-display">
              Legal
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
                  href="/contacto"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand-emeraldDark transition-colors inline-flex items-center gap-1"
                >
                  <span>Seguridad de Datos</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Barra Inferior de Copyright y Estatus Activo */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 Atlas Tech Col. Todos los derechos reservados.</p>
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
                Somos una organización de tecnología del Valle del Cauca enfocada en el desarrollo de{' '}
                <strong className="text-slate-900">software de alto rendimiento, ciberseguridad y arquitectura cloud</strong>.
              </p>
              <p>
                Nuestra misión es democratizar el acceso a ingeniería digital avanzada, impulsando a las empresas a escalar mediante:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-xs">
                <li>Automatización de procesos empresariales y flujos de trabajo.</li>
                <li>Ingeniería de datos segura para toma de decisiones estratégicas.</li>
                <li>Arquitectura cloud de alta disponibilidad y tolerancia a fallos.</li>
              </ul>
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <a
                  href="/nosotros"
                  target="_blank"
                  rel="noopener noreferrer"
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
                En <strong>Atlas Tech Col</strong> valoramos la privacidad y aplicamos las directivas de seguridad ISO/IEC 27001 para la protección de información sensible.
              </p>
              <h4 className="font-bold text-slate-900 mt-3 text-xs uppercase tracking-wider">1. Recolección de Información</h4>
              <p className="text-xs">
                Solo recopilamos la información estrictamente necesaria enviada mediante nuestro formulario de contacto para canalizar solicitudes técnicas o comerciales.
              </p>
              <h4 className="font-bold text-slate-900 mt-3 text-xs uppercase tracking-wider">2. Confidencialidad</h4>
              <p className="text-xs">
                Los datos suministrados nunca serán comercializados, transferidos ni expuestos a terceros sin autorización previa y explícita.
              </p>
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
