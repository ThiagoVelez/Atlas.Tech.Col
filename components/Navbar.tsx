import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Picture from './Picture';
import { Menu, X, ArrowRight, ChevronDown } from 'lucide-react';
import { useCurrentPath } from '../utils/router';

// El acceso a la cuenta carga aparte (trae el cliente de Supabase) y solo existe si el sitio tiene Supabase configurado.
const NavbarCuenta = lazy(() => import('./NavbarCuenta'));
const ACCOUNTS_ENABLED = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

type NavLink = { name: string; href: string; description?: string };

/** Enlaces principales, del más al menos importante para un cliente (Inicio va primero por costumbre). */
const NAV_LINKS: NavLink[] = [
  { name: 'Inicio', href: '/' },
  { name: 'Servicios', href: '/servicios' },
  { name: 'Esmeralda IA', href: '/ia' },
  { name: 'Qué hacemos', href: '/que-hacemos' },
  { name: 'Aplicación Web', href: '/aplicacion-web' },
  { name: 'Academia Atlas', href: '/academia' },
];

/** Secciones secundarias, agrupadas en "Más" y también por importancia. */
const MORE_LINKS: NavLink[] = [
  { name: 'Nosotros', href: '/nosotros', description: 'Quiénes somos, misión y visión' },
  { name: 'Descarga nuestras apps para PC', href: '/descargas', description: 'CoffeeWorks para Windows y Linux' },
  { name: 'Blog', href: '/blog', description: 'Guías prácticas para tu negocio' },
  { name: 'Noticias', href: '/noticias', description: 'Novedades, lanzamientos y mensajes' },
  { name: 'Trabaja con nosotros', href: '/servicios#trabaja-con-nosotros', description: 'Convocatorias para practicantes y freelancers · Próximamente' },
];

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
          className="absolute right-0 top-full mt-2 w-80 rounded-2xl signature-glass-panel p-2"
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
  const mobileMenuRef = useRef<HTMLElement>(null);
  const currentPath = useCurrentPath();

  // Grupo "Más" del menú móvil: plegado, salvo que la página actual sea una de sus secciones.
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  // Cerrar el menú móvil al cambiar de página (incluido Atrás/Adelante).
  useEffect(() => {
    setIsMenuOpen(false);
  }, [currentPath]);

  // Con el menú móvil abierto, la página de atrás queda bloqueada como en un diálogo modal:
  // no se desplaza, Escape lo cierra y, si la pantalla crece hasta el menú de escritorio, se cierra solo.
  useEffect(() => {
    if (!isMenuOpen) return;
    setIsMoreOpen(MORE_LINKS.some((l) => isActive(l.href)));

    const html = document.documentElement;
    const body = document.body;
    const previous = { overflow: html.style.overflow, padding: body.style.paddingRight };
    const scrollbar = window.innerWidth - html.clientWidth;
    // Solo en <html>: si <body> recibe overflow:hidden se vuelve contenedor de desplazamiento
    // y la barra superior (sticky) deja de quedarse arriba.
    html.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    // Safari en iPhone a veces ignora overflow:hidden: se cancela cualquier arrastre fuera del menú.
    const onTouchMove = (e: TouchEvent) => {
      if (!mobileMenuRef.current?.contains(e.target as Node)) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 1280px)');
    const onDesktop = () => desktop.matches && setIsMenuOpen(false);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onDesktop);
    return () => {
      html.style.overflow = previous.overflow;
      body.style.paddingRight = previous.padding;
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onDesktop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMenuOpen]);

  // Una sección queda activa también en sus subpáginas (/servicios/power-bi, /blog/...).
  const isActive = (href: string) => currentPath === href || (href !== '/' && currentPath.startsWith(`${href}/`));
  const isContacto = currentPath === '/contacto';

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
      {/* Barra flotante: una cápsula de vidrio con bordes redondeados, separada del borde de la pantalla. */}
      <header className={`sticky top-0 z-50 px-2 sm:px-4 pt-2 sm:pt-3 ${hideOnMobile ? 'hidden md:block' : ''}`}>
        <div
          className={`relative max-w-7xl 2xl:max-w-[88rem] mx-auto rounded-2xl sm:rounded-3xl border border-white/80 transition-all duration-300 ${
            isMenuOpen ? 'bg-white shadow-xl' : 'signature-glass-bar'
          }`}
        >
        {/* La franja de píxeles se recorta con las esquinas (sin recortar los menús desplegables). */}
        <div className="absolute inset-0 rounded-[inherit] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="pixel-strip absolute inset-x-0 bottom-0 opacity-70" />
        </div>
        <div className="px-3 sm:px-5 lg:px-6 h-16 sm:h-[4.5rem] flex items-center justify-between gap-3">
          {/* Logo y marca */}
          <div className="flex items-center gap-4 min-w-0 xl:shrink-0">
            <a
              aria-label="Atlas Tech Col Inicio"
              className="flex items-center gap-2.5 sm:gap-3.5 group focus:outline-none min-w-0"
              href="/"
            >
              <div className="w-10 h-10 sm:w-14 sm:h-14 xl:w-12 xl:h-12 shrink-0 rounded-2xl liquid-glass flex items-center justify-center p-1.5 sm:p-2 group-hover:border-brand-emerald group-hover:scale-105 transition-all duration-300">
                <Picture
                  src="/logo-simbolo.png"
                  sizes="56px"
                  priority
                  alt="Atlas Tech Col Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display font-extrabold text-xl sm:text-3xl xl:text-2xl text-slate-900 tracking-tight whitespace-nowrap">
                Atlas<span className="text-brand-emerald">Tech</span><span className="text-slate-900">Col</span>
              </span>
            </a>

            <div className="hidden md:flex xl:hidden items-center gap-2 px-3 py-1 rounded-full liquid-glass text-xs font-semibold text-slate-600 tracking-wider">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-emerald opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-emerald"></span>
              </span>
              <span>TECNOLOGÍA DEL FUTURO HOY</span>
            </div>
          </div>

          {/* Menú de navegación principal */}
          <nav className="hidden xl:flex items-center gap-0.5 2xl:gap-1 text-sm font-medium text-slate-600" aria-label="Principal">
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
            {ACCOUNTS_ENABLED && (
              <Suspense fallback={null}>
                <NavbarCuenta variant="desktop" currentPath={currentPath} />
              </Suspense>
            )}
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
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-controls="menu-movil"
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none transition-colors"
              aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Menú móvil: ocupa toda la pantalla bajo la barra y bloquea la página de atrás */}
        {isMenuOpen && (
          <nav
            id="menu-movil"
            ref={mobileMenuRef}
            className="xl:hidden absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-2xl sm:rounded-3xl bg-white border border-brand-border px-4 py-4 space-y-1.5 shadow-xl"
            aria-label="Principal móvil"
          >
            {NAV_LINKS.map(mobileLink)}
            <button
              type="button"
              onClick={() => setIsMoreOpen((o) => !o)}
              aria-expanded={isMoreOpen}
              aria-controls="menu-movil-mas"
              className={`w-full flex items-center justify-between p-3 rounded-xl font-semibold text-base transition-colors ${
                isMoreOpen || MORE_LINKS.some((l) => isActive(l.href)) ? 'text-brand-emeraldDark' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>Más</span>
              <ChevronDown size={18} className={`transition-transform ${isMoreOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {isMoreOpen && (
              <div id="menu-movil-mas" className="ml-3 pl-3 border-l-2 border-emerald-100 space-y-1">
                {MORE_LINKS.map(mobileLink)}
              </div>
            )}
            {ACCOUNTS_ENABLED && (
              <Suspense fallback={null}>
                <NavbarCuenta variant="mobile" currentPath={currentPath} />
              </Suspense>
            )}
          </nav>
        )}
        </div>
      </header>
    </>
  );
};

export default Navbar;
