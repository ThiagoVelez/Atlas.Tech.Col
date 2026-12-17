import React from 'react';

/** Bloque gris que "respira" mientras llega el contenido real. */
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`rounded-xl bg-slate-200/70 motion-safe:animate-pulse ${className}`} aria-hidden="true" />
);

/** Barra superior estática: la página no salta cuando aparece la barra real. */
const NavbarShell: React.FC = () => (
  <div className="sticky top-0 z-50 px-2 sm:px-4 pt-2 sm:pt-3">
    <div className="max-w-7xl mx-auto h-16 sm:h-[4.5rem] px-3 sm:px-5 lg:px-6 rounded-2xl sm:rounded-3xl signature-glass-bar border border-white/80 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl" />
        <Skeleton className="w-36 h-6 hidden sm:block" />
      </div>
      <div className="hidden md:flex items-center gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="w-16 h-4" />
        ))}
      </div>
      <Skeleton className="w-28 h-10 rounded-full hidden md:block" />
    </div>
  </div>
);

/** Esqueleto de una página completa (mientras se descarga su código). */
export const PageSkeleton: React.FC = () => (
  <div className="min-h-screen bg-white" role="status" aria-live="polite">
    <span className="sr-only">Cargando página…</span>
    <NavbarShell />
    <div className="border-b border-brand-border bg-slate-50/70">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-5">
        <Skeleton className="w-40 h-7 rounded-full" />
        <Skeleton className="w-full max-w-3xl h-12 sm:h-14" />
        <Skeleton className="w-2/3 max-w-xl h-12 sm:h-14" />
        <Skeleton className="w-full max-w-2xl h-4" />
        <Skeleton className="w-5/6 max-w-xl h-4" />
        <div className="flex gap-3 pt-2">
          <Skeleton className="w-40 h-12" />
          <Skeleton className="w-44 h-12" />
        </div>
      </div>
    </div>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-3xl border border-brand-border p-6 space-y-4">
          <Skeleton className="w-12 h-12 rounded-2xl" />
          <Skeleton className="w-3/4 h-6" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-5/6 h-4" />
        </div>
      ))}
    </div>
  </div>
);
