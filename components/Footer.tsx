
import React, { useState } from 'react';

const Footer: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  return (
    <footer className="bg-white border-t border-gray-100 py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-12 lg:gap-24">
          <div className="col-span-1 sm:col-span-2 md:col-span-1 text-center sm:text-left">
            <div className="flex items-center gap-1 mb-6 justify-center sm:justify-start">
              {/* Footer Logo Mark */}
              <div className="h-32 sm:h-40 flex-shrink-0 flex items-center justify-center w-full sm:w-auto overflow-visible">
                  <img 
                    src="/LogoAC.png?v=1" 
                    alt="Atlas Tech Col Logo"
                    className="w-full h-full object-contain scale-[2] sm:scale-[2.5] drop-shadow-md"
                  />
              </div>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed mb-6">
              Innovación y desarrollo de software desde el Valle del Cauca, Colombia para el mundo. Liderando la transformación digital con IA.
            </p>
            <div className="flex items-center justify-center sm:justify-start mt-6 space-x-4">
              <a 
                href="https://www.instagram.com/atlas.tech.col/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-gray-400 hover:text-primary transition-colors group p-2"
                title="Síguenos en Instagram"
              >
                <img 
                  src="/instagram-icon.png" 
                  alt="Instagram" 
                  className="w-8 h-8 object-contain group-hover:scale-110 transition-transform filter grayscale group-hover:grayscale-0"
                />
              </a>
              <a 
                href="https://www.threads.net/@atlas.tech.col" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-gray-400 hover:text-primary transition-colors group p-2"
                title="Síguenos en Threads"
              >
                <img 
                  src="/threads-icon.png" 
                  alt="Threads" 
                  className="w-9 h-9 object-contain group-hover:scale-110 transition-transform filter grayscale group-hover:grayscale-0"
                />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 mb-6 uppercase text-xs tracking-[0.2em]">Compañía</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li>
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="hover:text-primary transition-colors text-left"
                >
                  Sobre Nosotros
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 mb-6 uppercase text-xs tracking-[0.2em]">Servicios</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li><p>Desarrollo Web</p></li>
              <li><p>Inteligencia Artificial</p></li>
              <li><p>Consultoría IT</p></li>
              <li><p>Análisis de Datos</p></li>
              <li><p>Investigación</p></li>
              <li><p>Creación de Documentos</p></li>
              <li><p>Creación de Imágenes usando IA</p></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 mb-6 uppercase text-xs tracking-[0.2em]">Legal</h4>
            <ul className="space-y-4 text-sm text-gray-500">
              <li>
                <button 
                  onClick={() => setIsPrivacyOpen(true)}
                  className="hover:text-primary transition-colors text-left"
                >
                  Privacidad
                </button>
              </li>
              <li>
                <button 
                  onClick={() => setIsTermsOpen(true)}
                  className="hover:text-primary transition-colors text-left"
                >
                  Términos
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-100 mt-16 pt-8 flex flex-col md:flex-row justify-between items-center text-sm text-gray-400">
          <p>© 2024 Atlas Tech Col. Todos los derechos reservados.</p>
          <div className="flex items-center gap-3 mt-4 md:mt-0">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            <span className="font-medium">Sistemas Operativos Activos</span>
          </div>
        </div>
      </div>

      {/* About Us Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-[fadeIn_0.3s_ease-out]">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <span className="material-icons">close</span>
            </button>
            
            <div className="mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <span className="text-3xl">🚀</span>
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-2">Sobre Atlas Tech Col</h3>
              <p className="text-sm font-bold text-primary uppercase tracking-wider">Startup en Crecimiento</p>
            </div>
            
            <div className="space-y-4 text-gray-600 leading-relaxed">
              <p>
                Somos una startup innovadora del Valle del Cauca enfocada en la revolución de la <strong className="text-gray-900">Inteligencia Artificial</strong>.
              </p>
              <p>
                Nuestra misión es democratizar el acceso a tecnologías avanzadas, ayudando a empresas a escalar mediante:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-sm">
                <li>Automatización de procesos complejos.</li>
                <li>Análisis de datos para la toma de decisiones estratégicas.</li>
                <li>Investigación tecnológica de vanguardia.</li>
              </ul>
              <p className="pt-4 border-t border-gray-100 text-sm italic">
                "Transformamos ideas en soluciones digitales inteligentes."
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Modal */}
      {isPrivacyOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsPrivacyOpen(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-[fadeIn_0.3s_ease-out] max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsPrivacyOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <span className="material-icons">close</span>
            </button>
            
            <div className="mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <span className="text-3xl">🔒</span>
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-2">Política de Privacidad</h3>
              <p className="text-sm font-bold text-primary uppercase tracking-wider">Protección de Datos</p>
            </div>
            
            <div className="space-y-4 text-gray-600 leading-relaxed text-sm">
              <p>
                En <strong>Atlas Tech Col</strong>, valoramos su privacidad y nos comprometemos a proteger sus datos personales.
              </p>
              <h4 className="font-bold text-gray-900 mt-4">1. Recolección de Información</h4>
              <p>
                Recopilamos información limitada necesaria para mejorar nuestros servicios y la experiencia del usuario. No compartimos datos con terceros sin su consentimiento explícito.
              </p>
              <h4 className="font-bold text-gray-900 mt-4">2. Uso de Datos</h4>
              <p>
                Utilizamos los datos para análisis internos, mejoras de servicios de IA y comunicación directa con nuestros clientes.
              </p>
              <h4 className="font-bold text-gray-900 mt-4">3. Seguridad</h4>
              <p>
                Implementamos medidas de seguridad de vanguardia para proteger su información contra accesos no autorizados.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Terms Modal */}
      {isTermsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsTermsOpen(false)}
          ></div>
          <div className="relative bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-[fadeIn_0.3s_ease-out] max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsTermsOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <span className="material-icons">close</span>
            </button>
            
            <div className="mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                <span className="text-3xl">📜</span>
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-2">Términos y Condiciones</h3>
              <p className="text-sm font-bold text-primary uppercase tracking-wider">Acuerdo de Uso</p>
            </div>
            
            <div className="space-y-4 text-gray-600 leading-relaxed text-sm">
              <p>
                Al utilizar los servicios de <strong>Atlas Tech Col</strong>, usted acepta cumplir con los siguientes términos.
              </p>
              <h4 className="font-bold text-gray-900 mt-4">1. Uso de Servicios</h4>
              <p>
                Nuestros servicios de software e IA están destinados para uso profesional y empresarial. El mal uso o intento de ingeniería inversa está prohibido.
              </p>
              <h4 className="font-bold text-gray-900 mt-4">2. Propiedad Intelectual</h4>
              <p>
                Todo el código, diseños y algoritmos desarrollados por Atlas Tech Col son propiedad intelectual de la empresa, a menos que se especifique lo contrario en un contrato.
              </p>
              <h4 className="font-bold text-gray-900 mt-4">3. Limitación de Responsabilidad</h4>
              <p>
                No nos hacemos responsables por daños indirectos derivados del uso de nuestros servicios.
              </p>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
