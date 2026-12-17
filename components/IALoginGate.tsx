import React from 'react';
import { Loader2, Lock, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../utils/useAuth';
import { supabase } from '../utils/supabase';
import { cuentaUrl } from '../utils/returnPath';

/**
 * Las IA de las herramientas solo atienden a cuentas. Sin sesión (con los dos pasos completos) muestra
 * "Inicia sesión o regístrate gratis" en lugar de `children`; al entrar, /cuenta devuelve a esta página.
 * Es solo la parte visible: el servidor también rechaza (401) las peticiones sin sesión válida.
 */
export const IALoginGate: React.FC<{
  children: React.ReactNode;
  /** Versión de una línea, para espacios pequeños (fichas, paneles estrechos). */
  compact?: boolean;
  /** Qué hace la IA aquí, para el texto: "mejorar tu hoja de vida". */
  purpose?: string;
  className?: string;
}> = ({ children, compact = false, purpose, className = '' }) => {
  const { user, loading } = useAuth();
  if (user) return <>{children}</>;

  const here = typeof window === 'undefined' ? '/' : window.location.pathname + window.location.search;
  const register = cuentaUrl('register', here);
  const login = cuentaUrl('login', here);

  if (loading) {
    return (
      <p className={`flex justify-center py-3 ${className}`} role="status" aria-label="Cargando">
        <Loader2 size={18} className="animate-spin text-brand-emerald" aria-hidden="true" />
      </p>
    );
  }

  if (!supabase) {
    return (
      <p role="note" className={`rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600 ${className}`}>
        La IA necesita una cuenta y las cuentas todavía no están activadas en este sitio. Vuelve pronto.
      </p>
    );
  }

  if (compact) {
    return (
      <p className={`pointer-events-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-neutral-700 ${className}`}>
        <Lock size={12} className="shrink-0 text-emerald-700" aria-hidden="true" />
        <a href={login} className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900">
          Inicia sesión
        </a>
        o
        <a href={register} className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900">
          regístrate gratis
        </a>
        para usar la IA.
      </p>
    );
  }

  return (
    <div className={`pointer-events-auto rounded-2xl border border-emerald-200 bg-white p-4 text-center ${className}`}>
      <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
        <Lock size={18} aria-hidden="true" />
      </span>
      <p className="text-sm font-bold text-neutral-900">Inicia sesión o regístrate gratis</p>
      <p className="mt-1 text-xs leading-relaxed text-neutral-600">
        {purpose ? `Para ${purpose} con Esmeralda` : 'Para usar la IA de esta herramienta'} necesitas una cuenta gratuita. Así cuidamos el servicio y llevas la cuenta de tu uso.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <a
          href={register}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-brand-emeraldDark px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
        >
          <UserPlus size={15} aria-hidden="true" />
          Registrarse gratis
        </a>
        <a
          href={login}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
        >
          <LogIn size={15} aria-hidden="true" />
          Iniciar sesión
        </a>
      </div>
    </div>
  );
};

export default IALoginGate;
