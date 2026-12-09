import React from 'react';
import { Loader2, LogIn, UserPlus } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { cuentaUrl } from '../utils/returnPath';

/**
 * Lo que ve quien entra a /ia sin sesión: una invitación a crear una cuenta o iniciar sesión.
 * Es solo la parte visible; el servidor también rechaza (401) los mensajes sin sesión válida.
 */
export const IAAccesoRequerido: React.FC<{ loading?: boolean; accountsEnabled?: boolean }> = ({ loading = false, accountsEnabled = true }) => (
  <div className="min-h-screen bg-white text-brand-heading flex flex-col font-sans overflow-x-clip">
    <Navbar />
    <main className="flex-grow">
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16 text-center space-y-6">
        <picture>
          <source type="image/avif" srcSet="/esmeralda-256.avif" />
          <img src="/esmeralda-256.webp" width={112} height={112} alt="" className="mx-auto h-28 w-28 object-contain" />
        </picture>
        <h1 className="text-3xl font-extrabold font-display tracking-tight text-slate-900">Esmeralda, la IA de AtlasTechCol</h1>
        {loading ? (
          <p className="flex justify-center py-6" role="status" aria-label="Cargando">
            <Loader2 className="animate-spin text-brand-emerald" aria-hidden="true" />
          </p>
        ) : !accountsEnabled ? (
          <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Esmeralda necesita una cuenta y las cuentas todavía no están activadas en este sitio. Vuelve pronto.
          </p>
        ) : (
          <>
            <p className="text-slate-600">
              Para chatear con Esmeralda necesitas una cuenta gratuita. Así cuidamos el servicio y guardamos tus conversaciones para que las retomes.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href={cuentaUrl('register', '/ia')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-emeraldDark px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <UserPlus size={16} aria-hidden="true" />
                Registrarse
              </a>
              <a
                href={cuentaUrl('login', '/ia')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-brand-border px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                <LogIn size={16} aria-hidden="true" />
                Iniciar sesión
              </a>
            </div>
          </>
        )}
      </div>
    </main>
    <Footer />
  </div>
);

export default IAAccesoRequerido;
