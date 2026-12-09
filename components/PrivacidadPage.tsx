import React from 'react';
import { ShieldCheck } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { PRIVACY_POLICY_VERSION } from '../content/legal';

const CONTACT_EMAIL = 'atlastechcol@gmail.com';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="text-xl font-bold font-display text-slate-900">{title}</h2>
    <div className="space-y-3 text-slate-600 leading-relaxed">{children}</div>
  </section>
);

/**
 * Política de tratamiento de datos personales (Ley 1581 de 2012 y Decreto 1074 de 2015, Colombia).
 * Si cambia lo que el sitio recoge o a quién se le envía, actualiza esta página y su fecha.
 */
export const PrivacidadPage: React.FC = () => (
  <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
    <Navbar />

    <main className="flex-grow">
      <section className="py-12 lg:py-16 bg-gradient-to-b from-slate-50 via-white to-white light-tech-grid border-b border-brand-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
            <ShieldCheck size={14} className="text-brand-emerald" aria-hidden="true" />
            PROTECCIÓN DE DATOS PERSONALES
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Política de privacidad y tratamiento de datos
          </h1>
          <p className="text-slate-600">
            Vigente desde el {PRIVACY_POLICY_VERSION}. Aplica la Ley 1581 de 2012 y el Decreto 1074 de 2015 de Colombia.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <Section title="1. Quién es el responsable">
          <p>
            <strong>Atlas Tech Col</strong>, con sede en La Unión, Valle del Cauca, Colombia. Para cualquier asunto sobre tus datos
            escríbenos a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-emeraldDark underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="2. Qué datos recogemos y para qué">
          <p>
            <strong>Formulario de contacto.</strong> Tu nombre, correo, teléfono (opcional), el área de interés y tu mensaje, junto
            con la fecha y hora en que autorizaste el tratamiento. Los usamos solo para responder tu solicitud, enviarte la propuesta
            o cotización que pediste y hacerle seguimiento. No te enviaremos publicidad ni venderemos o cederemos tus datos.
          </p>
          <p>
            <strong>Medición de visitas.</strong> Si está activa, usamos Cloudflare Web Analytics, que no usa cookies ni guarda datos
            que te identifiquen: solo cifras agregadas como páginas vistas y país.
          </p>
          <p>
            <strong>Filtro ATS (informe por correo).</strong> Tu hoja de vida se analiza dentro de tu navegador y nunca se envía a
            nuestros servidores. Solo si pides el informe por correo y lo autorizas, tratamos tu correo, el código y el puntaje del
            informe y el PDF con los resultados (sin tu hoja de vida, el nombre del archivo ni tus datos de contacto). Los usamos
            únicamente para enviarte ese informe: no te escribiremos para nada más. Normalmente el envío es automático, por medio de
            Brevo, y no guardamos copia; si ese envío falla, la solicitud nos llega por el formulario del sitio, con la fecha y hora de
            tu autorización, y te la reenviamos a mano.
          </p>
          <p>
            <strong>Herramientas y demos.</strong> Funcionan dentro de tu navegador: los archivos y datos que uses en ellas no se envían
            a nuestros servidores, salvo el informe del Filtro ATS que pidas por correo. Si en la herramienta de cotizaciones marcas “recordar”, los datos de tu negocio se guardan solo en tu
            navegador y puedes borrarlos desmarcando la opción.
          </p>
          <p>El sitio no usa cookies de publicidad ni de seguimiento.</p>
        </Section>

        <Section title="3. Con quién se comparten">
          <p>
            Para funcionar, el sitio usa proveedores que tratan los datos por cuenta nuestra, con servidores fuera de Colombia
            (principalmente en Estados Unidos y la Unión Europea):
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li><strong>Netlify</strong>: aloja el sitio y guarda los mensajes del formulario y las solicitudes del informe ATS.</li>
            <li><strong>Brevo</strong> (Sendinblue SAS, Francia): envía por correo el informe del Filtro ATS.</li>
            <li><strong>Google (Gmail)</strong>: recibe el aviso por correo de cada mensaje nuevo.</li>
            <li><strong>Cloudflare</strong>: medición de visitas, sin datos personales.</li>
            <li><strong>GitHub</strong>: aloja los instaladores de la sección de descargas.</li>
          </ul>
          <p>Al autorizar el tratamiento aceptas esta transferencia para las finalidades descritas.</p>
        </Section>

        <Section title="4. Cuánto tiempo los guardamos">
          <p>
            Conservamos los mensajes del formulario hasta 12 meses después del último contacto contigo y luego los eliminamos, salvo
            que sigamos trabajando juntos o una ley nos obligue a guardarlos más tiempo.
          </p>
          <p>
            Cuando el informe del Filtro ATS se envía en automático no guardamos copia; Brevo conserva solo un registro técnico del
            envío (destinatario, fecha y estado) por un tiempo limitado. Si nos llega por el formulario, la solicitud (tu correo y el
            PDF) se elimina de Netlify y de nuestro correo a más tardar 30 días después de enviarte el informe.
          </p>
        </Section>

        <Section title="5. Tus derechos">
          <p>Como titular de los datos puedes, en cualquier momento y sin costo:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Conocer, actualizar y corregir tus datos.</li>
            <li>Pedir prueba de la autorización que nos diste.</li>
            <li>Saber qué uso les hemos dado.</li>
            <li>Revocar la autorización y pedir que los eliminemos.</li>
            <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
          </ul>
        </Section>

        <Section title="6. Cómo ejercerlos">
          <p>
            Escribe a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-emeraldDark underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>{' '}
            con el asunto <strong>“Datos personales”</strong>, tu nombre y lo que necesitas. Respondemos las consultas en máximo 10
            días hábiles y los reclamos (corrección, eliminación, revocatoria) en máximo 15 días hábiles.
          </p>
        </Section>

        <Section title="7. Cómo los protegemos">
          <p>
            Aplicamos controles de seguridad alineados con buenas prácticas como la norma ISO/IEC 27001 (Atlas Tech Col no cuenta con
            certificación ISO/IEC 27001):
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li><strong>Minimización:</strong> pedimos solo los datos necesarios; tu hoja de vida se analiza en tu dispositivo y no sale de él.</li>
            <li><strong>Cifrado en tránsito:</strong> el sitio solo funciona por HTTPS y aplica cabeceras de seguridad que impiden ejecutar código de terceros.</li>
            <li><strong>Acceso restringido:</strong> solo las cuentas del responsable pueden ver los mensajes y las solicitudes.</li>
            <li><strong>Retención limitada:</strong> borramos los datos en los plazos de la sección 4.</li>
            <li><strong>Protección contra abuso:</strong> filtros contra bots, validación de cada solicitud en el servidor y límites de envíos repetidos.</li>
            <li><strong>Claves protegidas:</strong> las claves de los servicios de correo se guardan en la configuración privada del alojamiento, nunca en el código del sitio.</li>
          </ul>
          <p>
            Si detectas un problema de seguridad, repórtalo a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-emeraldDark underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="8. Cambios a esta política">
          <p>Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha de vigencia.</p>
        </Section>
      </div>
    </main>

    <Footer />
  </div>
);

export default PrivacidadPage;
