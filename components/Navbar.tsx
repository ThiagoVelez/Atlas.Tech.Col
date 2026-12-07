import React, { useEffect, useRef, useState } from 'react';
import Picture from './Picture';
import { Menu, X, ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { useCurrentPath } from '../utils/router';
import { OFFER } from '../content/oferta';

type NavLink = { name: string; href: string; description?: string };

/** Enlaces principales: lo que un cliente busca primero. */
const NAV_LINKS: NavLink[] = [
  { name: 'Inicio', href: '/' },
  { name: 'Servicios', href: '/servicios' },
  { name: 'Aplicación Web', href: '/aplicacion-web' },
  { name: 'Qué hacemos', href: '/que-hacemos' },
  { name: 'Nosotros', href: '/nosotros' },
  { name: 'Blog', href: '/blog' },
];

/** Secciones secundarias, agrupadas en "Más". */
const MORE_LINKS: NavLink[] = [
  { name: 'Descarga nuestras apps para PC', href: '/descargas', description: 'CoffeeWorks para Windows y Linux' },
  { name: 'IA de AtlasTechCol', href: '/ia', description: 'Asistente con inteligencia artificial · Próximamente' },
  { name: 'Noticias', href: '/noticias', description: 'Novedades y lanzamientos · Próximamente' },
];

const OFFER_PATH = `/${OFFER.slug}`;

/** Barra superior con la oferta principal (no aparece en la propia página de la oferta). */
const OfferBar: React.FC = () => (
  <a
    href={OFFER_PATH}
    className="group block bg-slate-900 text-white text-xs sm:text-sm hover:bg-slate-800 transition-colors"
  >
    <span className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-center gap-2">
      <Sparkles size={14} className="text-emerald-400 shrink-0" aria-hidden="true" />
      <span className="truncate">
        <span className="font-semibold">{OFFER.headline}.</span>
        <span className="hidden sm:inline text-slate-300"> Precio fijo y a tu nombre.</span>
      </span>
      <span className="inline-flex items-center gap-1 font-bold text-emerald-400 shrink-0">
        Ver oferta
        <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </span>
  </a>
);

/** Menú desplegable "Más" (escritorio): se cierra con Escape, al hacer clic fuera o al cambiar de página. */
const MoreMenu: React.FC<{ currentPath: string; isActive: (href: string) => boolean }> = ({ currentPath, isActive }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const anyActive = MORE_LINKS.some((l) => isActive(l.href));

  useEffect(() => setOpen(false), [currentPath]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="menu-mas"
        className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
          anyActive || open ? 'text-brand-emeraldDark bg-emerald-50' : 'hover:text-brand-emeraldDark hover:bg-slate-50'
        }`}
      >
        Más
        <ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          id="menu-mas"
          className="absolute right-0 top-full mt-2 w-80 rounded-2xl bg-white border border-brand-border shadow-card-hover p-2"
        >
          {MORE_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={`block rounded-xl px-4 py-3 transition-colors ${isActive(link.href) ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}
            >
              <span className={`block font-semibold ${isActive(link.href) ? 'text-brand-emeraldDark' : 'text-slate-900'}`}>{link.name}</span>
              {link.description && <span className="block text-xs text-slate-500 mt-0.5 font-normal">{link.description}</span>}
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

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
  const showOfferBar = currentPath !== OFFER_PATH;

  const mobileLink = (link: NavLink) => (
    <a
      key={link.href}
      href={link.href}
      aria-current={isActive(link.href) ? 'page' : undefined}
      className={`flex items-center justify-between p-3 rounded-xl font-semibold text-base transition-colors ${
        isActive(link.href) ? 'bg-emerald-50 text-brand-emeraldDark' : 'hover:bg-slate-50 text-slate-700'
      }`}
    >
      <span>{link.name}</span>
      {isActive(link.href) && <span className="w-2 h-2 rounded-full bg-brand-emerald" />}
    </a>
  );

  return (
    <>
      {showOfferBar && !hideOnMobile && <OfferBar />}
      <header className={`sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-brand-border/90 shadow-sm transition-all duration-300 ${hideOnMobile ? 'hidden md:block' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Logo y marca */}
          <div className="flex items-center gap-4 min-w-0">
            <a
              aria-label="Atlas Tech Col Inicio"
              className="flex items-center gap-2.5 sm:gap-3.5 group focus:outline-none min-w-0"
              href="/"
            >
              <div className="w-10 h-10 sm:w-14 sm:h-14 xl:w-12 xl:h-12 2xl:w-14 2xl:h-14 shrink-0 rounded-2xl bg-white border border-brand-border flex items-center justify-center p-1.5 sm:p-2 shadow-sm group-hover:border-brand-emerald group-hover:scale-105 transition-all duration-300">
                <Picture
                  src="/logo-simbolo.png"
                  sizes="56px"
                  priority
                  alt="Atlas Tech Col Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display font-extrabold text-xl sm:text-3xl xl:text-2xl 2xl:text-3xl text-slate-900 tracking-tight whitespace-nowrap">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
              </span>
            </a>

            <div className="hidden md:flex xl:hidden items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 tracking-wider">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-emerald opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-emerald"></span>
              </span>
              <span>TECNOLOGÍA DEL FUTURO HOY</span>
            </div>
          </div>

          {/* Menú de navegación principal */}
          <nav className="hidden xl:flex items-center gap-0.5 2xl:gap-1.5 text-sm font-medium text-slate-600" aria-label="Principal">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? 'page' : undefined}
                className={`px-2.5 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
                  isActive(link.href) ? 'text-brand-emeraldDark bg-emerald-50' : 'hover:text-brand-emeraldDark hover:bg-slate-50'
                }`}
              >
                {link.name}
              </a>
            ))}
            <MoreMenu currentPath={currentPath} isActive={isActive} />
          </nav>

          {/* Botón de contacto */}
          <div className="hidden xl:flex items-center gap-3">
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
          <div className="xl:hidden flex items-center">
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
          <nav className="xl:hidden bg-white/98 backdrop-blur-xl border-b border-brand-border px-4 py-4 space-y-1.5 shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto" aria-label="Principal móvil">
            {NAV_LINKS.map(mobileLink)}
            <p className="px-3 pt-3 pb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Más</p>
            {MORE_LINKS.map(mobileLink)}
            <div className="pt-3 space-y-2">
              <a
                href={OFFER_PATH}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-sm bg-slate-900 text-white hover:bg-slate-800 transition-all"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>{OFFER.shortName}</span>
              </a>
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
    </>
  );
};

export default Navbar;
