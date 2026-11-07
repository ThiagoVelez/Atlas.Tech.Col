import React, { useState } from 'react';
import { ExternalLink, Menu, X, ArrowRight } from 'lucide-react';

export const Navbar: React.FC<{ hideOnMobile?: boolean }> = ({ hideOnMobile = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Inicio', href: '#inicio', target: '_self' },
    { name: 'Servicios', href: '/servicios', target: '_blank' },
    { name: 'Nosotros', href: '/nosotros', target: '_blank' },
  ];

  return (
    <header className={`sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-brand-border/90 shadow-sm transition-all duration-300 ${hideOnMobile ? 'hidden md:block' : ''}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Logo Agrandado y Texto Homogéneo AtlasTechCol */}
        <div className="flex items-center gap-4">
          <a
            aria-label="Atlas Tech Col Inicio"
            className="flex items-center gap-3.5 group focus:outline-none"
            href="#inicio"
          >
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border border-brand-border flex items-center justify-center p-2 shadow-sm group-hover:border-brand-emerald group-hover:scale-105 transition-all duration-300">
              <img
                src="/LogoAC.png?v=1"
                alt="Atlas Tech Col Logo"
                className="w-full h-full object-contain scale-110"
              />
            </div>
            <span className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
              Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
            </span>
          </a>

          {/* Badge de status tecnológico en modo claro */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 tracking-wider">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-emerald opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-emerald"></span>
            </span>
            <span>TECNOLOGÍA DEL FUTURO HOY</span>
          </div>
        </div>

        {/* Menú de Navegación Principal */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              target={link.target}
              rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-brand-emeraldDark font-semibold"
            >
              <span>{link.name}</span>
              {link.target === '_blank' && (
                <ExternalLink className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
              )}
            </a>
          ))}
        </nav>

        {/* Botón de Contacto CTA */}
        <div className="hidden md:flex items-center gap-3">
          <a
            href="/contacto"
            target="_blank"
            rel="noopener noreferrer"
            className="relative inline-flex items-center justify-center px-6 py-2.5 rounded-full font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald hover:shadow-lg transition-all duration-300 transform active:scale-95 group"
          >
            <span>Contactar</span>
            <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-1" />
          </a>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none transition-colors"
            aria-label="Abrir menú"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Menú Móvil Desplegable */}
      {isMenuOpen && (
        <div className="md:hidden bg-white/98 backdrop-blur-xl border-b border-brand-border px-4 py-5 space-y-3 shadow-xl">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              target={link.target}
              rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 text-slate-700 font-semibold text-base transition-colors"
            >
              <span>{link.name}</span>
              {link.target === '_blank' && (
                <ExternalLink className="w-4 h-4 text-slate-400" />
              )}
            </a>
          ))}
          <div className="pt-2">
            <a
              href="/contacto"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-all"
            >
              <span>Contactar Equipo</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
