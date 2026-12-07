import React, { useEffect, useState } from 'react';
import Picture from './Picture';
import { Menu, X, ArrowRight } from 'lucide-react';
import { useCurrentPath } from '../utils/router';

const NAV_LINKS = [
  { name: 'Inicio', href: '/' },
  { name: 'Servicios', href: '/servicios' },
  { name: 'Qué hacemos', href: '/que-hacemos' },
  { name: 'Nosotros', href: '/nosotros' },
  { name: 'Blog', href: '/blog' },
  { name: 'Noticias', href: '/noticias' },
  { name: 'Aplicación Web', href: '/aplicacion-web' },
  { name: 'IA de AtlasTechCol', href: '/ia' },
  { name: 'Descarga nuestras apps para PC', href: '/descargas' },
];

export const Navbar: React.FC<{ hideOnMobile?: boolean }> = ({ hideOnMobile = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const currentPath = useCurrentPath();

  // Cerrar el menú móvil al cambiar de página (incluido Atrás/Adelante).
  useEffect(() => {
    setIsMenuOpen(false);
  }, [currentPath]);

  // Una sección queda activa también en sus subpáginas (/servicios/power-bi, /blog/...).
  const isActive = (href: string) => currentPath === href || (href !== '/' && currentPath.startsWith(`${href}/`));
  const isContacto = currentPath === '/contacto';

  return (
    <header className={`sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-brand-border/90 shadow-sm transition-all duration-300 ${hideOnMobile ? 'hidden md:block' : ''}`}>
      <div className="max-w-7xl 2xl:max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
        {/* Logo y marca */}
        <div className="flex items-center gap-4 min-w-0">
          <a
            aria-label="Atlas Tech Col Inicio"
            className="flex items-center gap-2.5 sm:gap-3.5 group focus:outline-none min-w-0"
            href="/"
          >
            <div className="w-10 h-10 sm:w-14 sm:h-14 2xl:w-12 2xl:h-12 shrink-0 rounded-2xl bg-white border border-brand-border flex items-center justify-center p-1.5 sm:p-2 shadow-sm group-hover:border-brand-emerald group-hover:scale-105 transition-all duration-300">
              <Picture
                src="/logo-simbolo.png"
                sizes="56px"
                priority
                alt="Atlas Tech Col Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-display font-extrabold text-xl sm:text-3xl 2xl:text-2xl text-slate-900 tracking-tight whitespace-nowrap">
              Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
            </span>
          </a>

          <div className="hidden md:flex 2xl:hidden items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 tracking-wider">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-emerald opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-emerald"></span>
            </span>
            <span>TECNOLOGÍA DEL FUTURO HOY</span>
          </div>
        </div>

        {/* Menú de navegación principal */}
        <nav className="hidden 2xl:flex items-center gap-0.5 text-sm font-medium text-slate-600" aria-label="Principal">
          {NAV_LINKS.map((link) => (
            <a
              key={link.name}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={`px-2.5 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
                isActive(link.href)
                  ? 'text-brand-emeraldDark bg-emerald-50'
                  : 'hover:text-brand-emeraldDark hover:bg-slate-50'
              }`}
            >
              {link.name}
            </a>
          ))}
        </nav>

        {/* Botón de contacto */}
        <div className="hidden 2xl:flex items-center gap-3">
          <a
            href="/contacto"
            aria-current={isContacto ? 'page' : undefined}
            className="relative inline-flex items-center justify-center px-4 lg:px-6 py-2.5 rounded-full font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald hover:shadow-lg transition-all duration-300 transform active:scale-95 group whitespace-nowrap"
          >
            <span>Contactar</span>
            <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-1" />
          </a>
        </div>

        {/* Botón hamburguesa móvil */}
        <div className="2xl:hidden flex items-center">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none transition-colors"
            aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Menú móvil desplegable */}
      {isMenuOpen && (
        <nav className="2xl:hidden bg-white/98 backdrop-blur-xl border-b border-brand-border px-4 py-4 space-y-1.5 shadow-xl" aria-label="Principal móvil">
          {NAV_LINKS.map((link) => (
            <a
              key={link.name}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={`flex items-center justify-between p-3 rounded-xl font-semibold text-base transition-colors ${
                isActive(link.href)
                  ? 'bg-emerald-50 text-brand-emeraldDark'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span>{link.name}</span>
              {isActive(link.href) && <span className="w-2 h-2 rounded-full bg-brand-emerald" />}
            </a>
          ))}
          <div className="pt-2">
            <a
              href="/contacto"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-all"
            >
              <span>Contactar Equipo</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
