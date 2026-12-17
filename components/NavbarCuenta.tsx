import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogIn, LogOut, Settings, Sparkles, UserPlus, UserRound } from 'lucide-react';
import { useMyProfile, shownName } from '../utils/profile';
import ProfileAvatar from './ProfileAvatar';
import { signOutAndClear } from '../utils/auth';
import { cuentaUrl } from '../utils/returnPath';

/** Correo recortado para la barra: "santiago.vel…@gmail.com" en vez del correo completo. */
export const abbreviateEmail = (email: string, max = 22) => {
  if (email.length <= max) return email;
  const [local, domain = ''] = email.split('@');
  const keep = Math.max(3, max - domain.length - 2);
  return `${local.slice(0, keep)}…@${domain}`;
};


/**
 * Acceso a la cuenta en la barra superior. Se carga aparte (React.lazy) para que el cliente de Supabase
 * no pese en la primera carga del sitio. Sin sesión: "Registrarse" e "Iniciar sesión". Con sesión: la
 * foto y el nombre del perfil (nunca el correo) con acceso al perfil, la configuración y cerrar sesión.
 */
export const NavbarCuenta: React.FC<{ variant: 'desktop' | 'mobile'; currentPath: string }> = ({ variant, currentPath }) => {
  const { user, profile, loading } = useMyProfile();
  const name = shownName(profile) || 'Mi cuenta';
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  if (loading) return null;

  const signOut = async () => {
    setOpen(false);
    await signOutAndClear();
  };

  if (variant === 'mobile') {
    const row = 'flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold transition-colors';
    return (
      <div className="mt-3 space-y-2 border-t border-brand-border pt-4" aria-label="Cuenta" role="group">
        {user ? (
          <>
            <a href="/perfil" className="flex items-center gap-3 rounded-xl px-1 pb-1">
              <ProfileAvatar profile={profile} size={40} />
              <span className="min-w-0 text-sm text-slate-600">
                <span className="block truncate font-semibold text-slate-900">{name}</span>
                {profile && <span className="block truncate">@{profile.username}</span>}
              </span>
            </a>
            <a href="/perfil" className={`${row} bg-emerald-50 text-brand-emeraldDark hover:bg-emerald-100`}>
              <UserRound size={18} aria-hidden="true" />
              Mi perfil
            </a>
            <button type="button" onClick={signOut} className={`${row} border border-brand-border text-slate-700 hover:bg-slate-50`}>
              <LogOut size={18} aria-hidden="true" />
              Cerrar sesión
            </button>
          </>
        ) : (
          <>
            <a href={cuentaUrl('register')} className={`${row} bg-brand-emerald text-white hover:bg-emerald-600`}>
              <UserPlus size={18} aria-hidden="true" />
              Registrarse
            </a>
            <a href={cuentaUrl('login')} className={`${row} border border-brand-border text-slate-700 hover:bg-slate-50`}>
              <LogIn size={18} aria-hidden="true" />
              Iniciar sesión
            </a>
          </>
        )}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center gap-1">
        {/* Con poco ancho, "Iniciar sesión" queda en el menú móvil y en la propia página de cuenta. */}
        <a
          href={cuentaUrl('login')}
          className="hidden 2xl:inline-flex items-center rounded-full px-3 py-2.5 text-sm font-semibold text-slate-600 hover:text-brand-emeraldDark whitespace-nowrap"
        >
          Iniciar sesión
        </a>
        <a
          href={cuentaUrl('register')}
          className="inline-flex items-center justify-center rounded-full border border-brand-emerald px-4 py-2.5 text-sm font-bold text-brand-emeraldDark transition-colors hover:bg-emerald-50 whitespace-nowrap"
        >
          Registrarse
        </a>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="menu-cuenta"
        aria-label={`Cuenta: ${name}`}
        className="inline-flex items-center gap-2 rounded-full border border-brand-border py-1.5 pl-1.5 pr-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        <ProfileAvatar profile={profile} size={32} />
        <span className="hidden 2xl:inline max-w-[11rem] truncate">{name}</span>
        <ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id="menu-cuenta" className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-brand-border bg-white p-2 shadow-card-hover">
          <a href="/perfil" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50">
            <ProfileAvatar profile={profile} size={40} />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-slate-900">{name}</span>
              {profile && <span className="block truncate text-xs text-slate-500">@{profile.username}</span>}
            </span>
          </a>
          <div className="my-1 h-px bg-slate-100" />
          <a href="/perfil" className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-3 font-semibold text-slate-900 hover:bg-slate-50">
            <UserRound size={16} aria-hidden="true" />
            Mi perfil
          </a>
          <a href="/perfil?tab=cuenta" className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-3 font-semibold text-slate-900 hover:bg-slate-50">
            <Settings size={16} aria-hidden="true" />
            Configuración de la cuenta
          </a>
          <a href="/ia" className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-3 font-semibold text-slate-900 hover:bg-slate-50">
            <Sparkles size={16} aria-hidden="true" />
            Esmeralda
          </a>
          <button type="button" onClick={signOut} className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-4 py-3 text-left font-semibold text-slate-900 hover:bg-slate-50">
            <LogOut size={16} aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
};

export default NavbarCuenta;
