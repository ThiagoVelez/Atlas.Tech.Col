import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Layers, Users, Mail, ArrowUpRight, ShieldCheck, Zap, Code } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import CTA from './components/CTA';
import TechEvents from './components/TechEvents';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';
import ErrorBoundary from './components/ErrorBoundary';
import { PageSkeleton } from './components/Skeletons';
import { AgroTechBand, CaseStudies, LatestPosts, Packages, ServicesGrid } from './components/HomeSections';
import OfferMarquee from './components/OfferMarquee';
import SiteBackground from './components/SiteBackground';
import { findService } from './content/servicios';
import { findPost } from './content/blog';
import { isInternalRoute, useCurrentPath, useInternalLinkInterceptor } from './utils/router';
import { usePageMeta } from './utils/seo';

/**
 * Cada página se descarga solo cuando se abre (el inicio va incluido para que cargue al instante).
 * Mientras llega su código se muestra un esqueleto, y al pasar el cursor por un enlace se
 * descarga por adelantado para que el cambio de página se sienta inmediato.
 */
const loaders = {
  servicios: () => import('./components/ServiciosPage'),
  aplicacionWeb: () => import('./components/AplicacionWebPage'),
  oferta: () => import('./components/OfertaPage'),
  queHacemos: () => import('./components/QueHacemosPage'),
  nosotros: () => import('./components/NosotrosPage'),
  contacto: () => import('./components/ContactoPage'),
  servicio: () => import('./components/ServiceDetailPage'),
  blog: () => import('./components/BlogPages'),
  ia: () => import('./components/IAChatPage'),
  cuenta: () => import('./components/CuentaPage'),
  perfil: () => import('./components/PerfilPage'),
  noticias: () => import('./components/NoticiasPage'),
  academia: () => import('./components/AcademiaPage'),
  descargas: () => import('./components/DescargasPage'),
  privacidad: () => import('./components/PrivacidadPage'),
  noEncontrada: () => import('./components/NotFoundPage'),
};

const ServiciosPage = lazy(loaders.servicios);
const QueHacemosPage = lazy(loaders.queHacemos);
const NosotrosPage = lazy(loaders.nosotros);
const ContactoPage = lazy(loaders.contacto);
const ServiceDetailPage = lazy(loaders.servicio);
const BlogIndexPage = lazy(() => loaders.blog().then((m) => ({ default: m.BlogIndexPage })));
const BlogPostPage = lazy(() => loaders.blog().then((m) => ({ default: m.BlogPostPage })));
const NoticiasPage = lazy(loaders.noticias);
const AcademiaPage = lazy(loaders.academia);
const AplicacionWebPage = lazy(loaders.aplicacionWeb);
const OfertaPage = lazy(loaders.oferta);
const IAPage = lazy(loaders.ia);
const CuentaPage = lazy(loaders.cuenta);
const PerfilPage = lazy(loaders.perfil);
const DescargasPage = lazy(loaders.descargas);
const PrivacidadPage = lazy(loaders.privacidad);
const NotFoundPage = lazy(loaders.noEncontrada);

/** Qué código descargar por adelantado para una ruta (null = inicio, ya incluido). */
const loaderFor = (path: string) => {
  if (path === '/servicios') return loaders.servicios;
  if (path.startsWith('/servicios/')) return loaders.servicio;
  if (path === '/que-hacemos') return loaders.queHacemos;
  if (path === '/nosotros') return loaders.nosotros;
  if (path === '/contacto') return loaders.contacto;
  if (path === '/blog' || path.startsWith('/blog/')) return loaders.blog;
  if (path === '/noticias') return loaders.noticias;
  if (path === '/academia') return loaders.academia;
  if (path === '/ia') return loaders.ia;
  if (path === '/cuenta') return loaders.cuenta;
  if (path === '/perfil') return loaders.perfil;
  if (path === '/aplicacion-web') return loaders.aplicacionWeb;
  if (path === '/negocio-en-linea') return loaders.oferta;
  if (path === '/descargas') return loaders.descargas;
  if (path === '/privacidad') return loaders.privacidad;
  return null;
};

/** Precarga el código de la página al pasar el cursor o enfocar un enlace interno. */
const usePrefetchOnIntent = () => {
  useEffect(() => {
    const done = new Set<string>();
    const onIntent = (event: Event) => {
      const anchor = (event.target as HTMLElement | null)?.closest?.('a');
      const href = anchor?.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      const path = new URL(href, window.location.origin).pathname.replace(/\/+$/, '') || '/';
      if (done.has(path)) return;
      done.add(path);
      loaderFor(path)?.().catch(() => done.delete(path));
    };
    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    document.addEventListener('touchstart', onIntent, { passive: true });
    return () => {
      document.removeEventListener('pointerover', onIntent);
      document.removeEventListener('focusin', onIntent);
      document.removeEventListener('touchstart', onIntent);
    };
  }, []);
};

/** Elige la página según la ruta (misma pestaña, con historial del navegador). */
const renderPage = (path: string): React.ReactElement => {
  if (path === '/servicios') return <ServiciosPage />;
  if (path === '/que-hacemos') return <QueHacemosPage />;
  if (path === '/nosotros') return <NosotrosPage />;
  if (path === '/contacto') return <ContactoPage />;
  if (path === '/blog') return <BlogIndexPage />;
  if (path === '/noticias') return <NoticiasPage />;
  if (path === '/academia') return <AcademiaPage />;
  if (path === '/aplicacion-web') return <AplicacionWebPage />;
  if (path === '/negocio-en-linea') return <OfertaPage />;
  if (path === '/ia') return <IAPage />;
  if (path === '/cuenta') return <CuentaPage />;
  if (path === '/perfil') return <PerfilPage />;
  if (path === '/descargas') return <DescargasPage />;
  if (path === '/privacidad') return <PrivacidadPage />;
  if (path.startsWith('/servicios/')) {
    const service = findService(path.slice('/servicios/'.length));
    if (service) return <ServiceDetailPage service={service} />;
  }
  if (path.startsWith('/blog/')) {
    const post = findPost(path.slice('/blog/'.length));
    if (post) return <BlogPostPage post={post} />;
  }
  if (path !== '/' || !isInternalRoute(path)) return <NotFoundPage path={path} />;
  return <HomePage />;
};

const App: React.FC = () => {
  const currentPath = useCurrentPath();
  useInternalLinkInterceptor();
  usePrefetchOnIntent();
  usePageMeta(currentPath);

  // Cuenta (iniciar sesión y registrarse) trae su propio fondo de píxeles animado; Perfil pinta el de
  // la firma dentro de su propia capa. El resto comparte el fondo de firma estático.
  const ownBackground = currentPath === '/cuenta' || currentPath === '/perfil';

  return (
    <>
      {!ownBackground && <SiteBackground />}
      <ErrorBoundary key={currentPath} label="No pudimos cargar esta página">
        <Suspense fallback={<PageSkeleton />}>{renderPage(currentPath)}</Suspense>
      </ErrorBoundary>
    </>
  );
};

const HomePage: React.FC = () => {
  const [hasActiveModal] = useState(false);

  return (
    <div className="min-h-screen flex flex-col text-slate-700 relative overflow-x-clip font-sans">
      <Navbar hideOnMobile={hasActiveModal} />
      
      <main className="flex-grow relative z-10">
        <section id="inicio">
          <Hero />
        </section>

        <OfferMarquee />

        <ServicesGrid />
        <CaseStudies />
        <Packages />
        <AgroTechBand />

        {/* Secciones de Acceso Rápido a Portales Dedicados con estilo Stitch */}
        <section className="py-16 md:py-24 bg-white/20 border-y border-white/80 light-dot-grid relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm font-display">
                <ShieldCheck size={14} className="text-brand-emerald" />
                ARQUITECTURA MODULAR
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
                Explora Nuestros Módulos Dedicados
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Cada sección cuenta con su propio entorno y capacidades independientes para mayor agilidad, rendimiento y seguridad.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 sm:gap-8">
              {/* Tarjeta Portal Aplicación Web */}
              <a
                href="/aplicacion-web"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-brand-emerald shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-brand-emerald flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-emerald-100">
                    <Layers size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-brand-emerald transition-colors">
                      Aplicación Web
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-brand-emerald group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    El nuevo Filtro ATS para hojas de vida y apps demo para probar en el navegador: cotizaciones en PDF, códigos QR, precios e IVA, ETL de datos, Química 3D y más.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>Ver sección</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>

              {/* Tarjeta Portal Qué hacemos */}
              <a
                href="/que-hacemos"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-teal-400 shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-teal-100">
                    <Code size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-teal-600 transition-colors">
                      Qué Hacemos
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    Portafolio: páginas web, apps de escritorio en Kotlin y Rust, inteligencia artificial y los proyectos que puedes probar en vivo.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-teal-700">
                  <span>Ver sección</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>

              {/* Tarjeta Portal Nosotros */}
              <a
                href="/nosotros"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-teal-400 shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-teal-100">
                    <Users size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-teal-600 transition-colors">
                      Quiénes Somos
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    Sede principal en La Unión (Valle), principios arquitectónicos y expansión tecnológica en Cali, Bogotá, Medellín, Pereira, Armenia y Manizales.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-teal-700">
                  <span>Ver sección</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>

              {/* Tarjeta Portal Contacto */}
              <a
                href="/contacto"
                className="bg-white rounded-3xl p-8 border border-brand-border hover:border-emerald-500 shadow-card-soft hover:shadow-card-hover transition-all duration-300 transform hover:-translate-y-1.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border border-slate-200">
                    <Mail size={28} />
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-display text-slate-900 group-hover:text-brand-emerald transition-colors">
                      Centro de Contacto
                    </h3>
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-brand-emerald group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    Formulario seguro con emisión de tickets, canales directos de asesoría técnica y acuerdos de confidencialidad de datos.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Ver sección</span>
                  <ArrowUpRight size={14} />
                </div>
              </a>
            </div>
          </div>
        </section>

        {/* Sección Call to Action de Stitch */}
        <CTA />

        <LatestPosts />

        {/* Sección Eventos Tecnológicos */}
        <section id="eventos">
          <TechEvents />
        </section>
      </main>

      <Footer />
      <BackToTop hideOnMobile={hasActiveModal} />
    </div>
  );
};

export default App;
