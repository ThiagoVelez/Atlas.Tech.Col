import React from 'react';
import Picture from './Picture';
import { ArrowRight, BookOpen, Download, FolderGit2, Newspaper, type LucideIcon } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';

type ComingSoonProps = {
  title: string;
  text: string;
  badgeIcon: LucideIcon;
  action: { href: string; label: string; icon: LucideIcon };
};

/** Página de una sección que aún no tiene contenido: cartel de "Próximamente" y caminos para seguir. */
const ComingSoon: React.FC<ComingSoonProps> = ({ title, text, badgeIcon: BadgeIcon, action }) => (
  <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
    <Navbar />

    <main className="flex-grow">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid md:grid-cols-[220px_1fr] gap-8 md:gap-12 items-center">
        <div className="relative w-40 sm:w-48 md:w-full mx-auto">
          <Picture src="/mascota-atlas.webp" sizes="220px" alt="" className="w-full h-auto mix-blend-multiply mascot-bob" />
          <span
            aria-hidden="true"
            className="pixel-chip absolute top-[46%] -left-2 bg-white px-2 py-1 font-pixel text-xs text-brand-emeraldDark"
          >
            PRONTO
          </span>
        </div>

        <div className="text-center md:text-left">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tracking-wider uppercase">
            <BadgeIcon size={14} aria-hidden="true" />
            Próximamente
          </p>
          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">{title}</h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto md:mx-0">{text}</p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
            <a
              href={action.href}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-colors"
            >
              <action.icon size={16} aria-hidden="true" />
              {action.label}
            </a>
            <a
              href="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-white text-slate-800 border border-brand-border hover:border-brand-emerald transition-colors"
            >
              Volver al inicio
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </main>

    <Footer />
  </div>
);

export const NoticiasPage: React.FC = () => (
  <ComingSoon
    title="Noticias"
    text="Estamos preparando este espacio para contarte las novedades de Atlas Tech Col: proyectos nuevos, lanzamientos y eventos de tecnología en el Valle del Cauca."
    badgeIcon={Newspaper}
    action={{ href: '/blog', label: 'Mientras tanto, lee el blog', icon: BookOpen }}
  />
);

export const DescargasPage: React.FC = () => (
  <ComingSoon
    title="Descarga nuestras apps para PC"
    text="Muy pronto podrás descargar aquí las aplicaciones de escritorio de Atlas Tech Col para instalarlas en tu computador."
    badgeIcon={Download}
    action={{ href: '/que-hacemos', label: 'Mientras tanto, mira nuestros proyectos', icon: FolderGit2 }}
  />
);
