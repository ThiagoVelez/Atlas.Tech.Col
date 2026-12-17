import React from 'react';
import { BarChart3, BrainCircuit, Cloud, Database, Globe, MonitorSmartphone, Sprout } from 'lucide-react';
import type { ServiceIcon } from '../content/servicios';
import { saveContactDraft } from '../utils/contactDraft';
import { navigate } from '../utils/router';
import Navbar from './Navbar';
import Footer from './Footer';
import BackToTop from './BackToTop';

type IconType = React.ComponentType<{ className?: string; size?: number; 'aria-hidden'?: boolean }>;

export const SERVICE_ICONS: Record<ServiceIcon, IconType> = {
  web: Globe,
  apps: MonitorSmartphone,
  powerbi: BarChart3,
  datos: Database,
  cloud: Cloud,
  agro: Sprout,
  ia: BrainCircuit,
};

/** Tono de color por servicio (clases completas para que Tailwind las incluya). */
export const SERVICE_TONES: Record<ServiceIcon, string> = {
  web: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  apps: 'bg-teal-50 text-teal-600 border-teal-200',
  powerbi: 'bg-amber-50 text-amber-600 border-amber-200',
  datos: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  cloud: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  agro: 'bg-lime-50 text-lime-700 border-lime-200',
  ia: 'bg-teal-50 text-teal-600 border-teal-200',
};

/**
 * Enlace al formulario de contacto con el asunto y un mensaje base ya escritos.
 * El borrador va por sessionStorage (no en la URL).
 */
export const ContactAboutLink: React.FC<{
  subject: string;
  message: string;
  notice?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ subject, message, notice, className, children }) => {
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    saveContactDraft({ subject, message, notice: notice ?? 'Ya dejamos el asunto y un mensaje base. Ajusta lo que quieras y envíalo.' });
    navigate('/contacto');
  };
  return (
    <a href="/contacto" onClick={onClick} className={className}>
      {children}
    </a>
  );
};

/** Estructura común de las páginas nuevas (barra, contenido, pie). */
export const PageLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip selection:bg-brand-emerald/20 selection:text-brand-dark">
    <Navbar />
    <main className="flex-grow">{children}</main>
    <Footer />
    <BackToTop />
  </div>
);

export const PRIMARY_BUTTON =
  'inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald hover:shadow-lg transition-all duration-300';

export const SECONDARY_BUTTON =
  'inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-semibold text-sm bg-white border border-brand-border hover:border-brand-emerald hover:bg-emerald-50/40 text-slate-800 transition-all duration-300 shadow-sm';
