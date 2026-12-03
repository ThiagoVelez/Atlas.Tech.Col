import React from 'react';
import Picture from './Picture';
import { ArrowRight, Code, Home, Layers, Mail } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';

const SUGGESTIONS = [
  { href: '/', label: 'Inicio', description: 'La página principal de Atlas Tech Col.', icon: Home },
  { href: '/servicios', label: 'Servicios', description: 'Herramientas que puedes probar en línea.', icon: Layers },
  { href: '/que-hacemos', label: 'Qué hacemos', description: 'Proyectos y forma de trabajo.', icon: Code },
  { href: '/contacto', label: 'Contacto', description: 'Cuéntanos tu proyecto.', icon: Mail },
];

/** Se muestra cuando la dirección no corresponde a ninguna página del sitio. */
export const NotFoundPage: React.FC<{ path: string }> = ({ path }) => (
  <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
    <Navbar />

    <main className="flex-grow">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid md:grid-cols-[220px_1fr] gap-8 md:gap-12 items-center">
        <div className="relative w-40 sm:w-48 md:w-full mx-auto">
          <Picture
            src="/mascota-atlas.webp"
            sizes="220px"
            alt=""
            className="w-full h-auto mix-blend-multiply mascot-bob"
          />
          <span
            aria-hidden="true"
            className="pixel-chip absolute top-[46%] -left-2 bg-white px-2 py-1 font-pixel text-xs text-rose-600"
          >
            ERROR 404
          </span>
        </div>

        <div className="text-center md:text-left">
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            No encontramos esta página
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto md:mx-0">
            La dirección <code className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[0.9em] break-all">{path}</code>{' '}
            no existe o cambió de lugar. Revisa que esté bien escrita o sigue por alguna de estas secciones.
          </p>
          <a
            href="/"
            className="mt-7 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-colors"
          >
            Volver al inicio
            <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <h2 className="sr-only">Secciones del sitio</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SUGGESTIONS.map(({ href, label, description, icon: Icon }) => (
            <li key={href}>
              <a
                href={href}
                className="group h-full flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-5 hover:border-brand-emerald hover:shadow-card-hover transition-all"
              >
                <span className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-brand-emerald flex items-center justify-center">
                  <Icon size={20} />
                </span>
                <span className="font-bold text-slate-900 group-hover:text-brand-emeraldDark">{label}</span>
                <span className="text-sm text-slate-500 leading-snug">{description}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>

    <Footer />
  </div>
);

export default NotFoundPage;
