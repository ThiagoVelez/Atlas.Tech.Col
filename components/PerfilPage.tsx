/**
 * Perfil de la cuenta, tipo red social: portada y foto que la persona cambia, nombre visible, @usuario,
 * biografía, ciudad y sitio web. /perfil es el propio (con "Editar perfil" y la pestaña Cuenta para
 * administrarla); /perfil?u=usuario muestra el perfil público de otra persona.
 * Diseño de la firma del sitio: vidrio líquido sobre el fondo de píxeles.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AtSign,
  CalendarDays,
  FileSearch,
  Lightbulb,
  PanelsTopLeft,
  Camera,
  Check,
  Copy,
  ImagePlus,
  KeyRound,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import SiteBackground from './SiteBackground';
import ProfileAvatar from './ProfileAvatar';
import { supabase } from '../utils/supabase';
import { useCurrentSearch } from '../utils/router';
import { cuentaUrl } from '../utils/returnPath';
import { signOutAndClear } from '../utils/auth';
import { MAX_PASSWORD, MIN_PASSWORD, passwordProblem } from '../utils/passwordPolicy';
import { IMAGE_ACCEPT } from '../utils/acrilico/logoImage';
import {
  LIMITS,
  deleteAccount,
  fetchProfileByUsername,
  imageUrl,
  normalizeUsername,
  normalizeWebsite,
  profileUrl,
  removeProfileImage,
  saveProfile,
  shownName,
  uploadProfileImage,
  useMyProfile,
  usernameAvailable,
  usernameProblem,
  type Profile,
} from '../utils/profile';

const joined = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
const joinedTitle = (iso: string) => joined(iso).replace(/^./, (c) => c.toUpperCase());

const inputClass =
  'block w-full rounded-xl border border-slate-200 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-emeraldDark focus:outline-none focus:ring-2 focus:ring-brand-emerald/25';
const ghostButton =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-white disabled:opacity-60';
const primaryButton =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[#0f6b4c] px-5 text-sm font-bold text-white transition-colors hover:bg-[#0c5a40] disabled:opacity-60';

// ── Cabecera: portada, foto, nombre ─────────────────────────────────────────

const ProfileHeader: React.FC<{
  profile: Profile;
  own: boolean;
  onEdit?: () => void;
  onError: (m: string) => void;
}> = ({ profile, own, onEdit, onError }) => {
  const banner = imageUrl('banners', profile.banner_path);
  const [busy, setBusy] = useState<'avatars' | 'banners' | null>(null);
  const [copied, setCopied] = useState(false);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  const upload = async (bucket: 'avatars' | 'banners', file: File | undefined) => {
    if (!file) return;
    setBusy(bucket);
    try {
      await uploadProfileImage(profile, bucket, file);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No pudimos subir la imagen.');
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}${profileUrl(profile.username)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onError(`No pudimos copiar. Tu enlace es ${url}`);
    }
  };

  return (
    <section className="liquid-glass overflow-hidden rounded-[28px]">
      {/* Portada 3:1 */}
      <div className="relative aspect-[3/1] w-full overflow-hidden">
        {banner ? <img src={banner} alt="" className="h-full w-full object-cover" /> : <div className="pixel-banner h-full w-full" aria-hidden="true" />}
        {own && (
          <div className="absolute right-3 top-3 flex gap-2">
            <button
              type="button"
              onClick={() => bannerInput.current?.click()}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-black/70 disabled:opacity-60"
            >
              {busy === 'banners' ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <ImagePlus size={14} aria-hidden="true" />}
              {banner ? 'Cambiar portada' : 'Agregar portada'}
            </button>
            {banner && (
              <button
                type="button"
                onClick={() => removeProfileImage(profile, 'banners').catch((e: Error) => onError(e.message))}
                disabled={busy !== null}
                aria-label="Quitar portada"
                className="inline-flex items-center rounded-full bg-black/55 p-2 text-white backdrop-blur-md hover:bg-black/70"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
            <input ref={bannerInput} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={(e) => void upload('banners', e.target.files?.[0]).then(() => (e.target.value = ''))} />
          </div>
        )}
      </div>

      <div className="px-5 pb-6 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* Foto que se monta sobre la portada */}
          <div className="relative -mt-10 sm:-mt-16">
            <span className="block rounded-full bg-white p-1.5 shadow-lg">
              <ProfileAvatar profile={profile} size={88} className="sm:!h-[136px] sm:!w-[136px]" />
            </span>
            {own && (
              <>
                <button
                  type="button"
                  onClick={() => avatarInput.current?.click()}
                  disabled={busy !== null}
                  aria-label={profile.avatar_path ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'}
                  className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#0f6b4c] text-white shadow-md ring-2 ring-white transition-colors hover:bg-[#0c5a40]"
                >
                  {busy === 'avatars' ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
                </button>
                <input ref={avatarInput} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={(e) => void upload('avatars', e.target.files?.[0]).then(() => (e.target.value = ''))} />
              </>
            )}
          </div>
          <div className="flex gap-2 pb-1">
            <button type="button" onClick={share} className={ghostButton}>
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'Enlace copiado' : 'Compartir'}
            </button>
            {own && (
              <button type="button" onClick={onEdit} className={primaryButton}>
                <Pencil size={15} aria-hidden="true" />
                Editar perfil
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 space-y-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{profile.display_name.trim() || profile.username}</h1>
            <p className="text-sm font-medium text-slate-500">@{profile.username}</p>
          </div>
          {profile.bio && <p className="max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{profile.bio}</p>}
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-500">
            {profile.location && (
              <li className="inline-flex items-center gap-1.5">
                <MapPin size={15} aria-hidden="true" /> {profile.location}
              </li>
            )}
            {profile.website && (
              <li className="inline-flex items-center gap-1.5">
                <Link2 size={15} aria-hidden="true" />
                <a href={profile.website} target="_blank" rel="noopener noreferrer nofollow ugc" className="font-semibold text-brand-emeraldDark hover:underline">
                  {profile.website.replace(/^https:\/\//, '').replace(/\/$/, '')}
                </a>
              </li>
            )}
            <li className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden="true" /> Se unió en {joined(profile.created_at)}
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};

// ── Editar perfil ───────────────────────────────────────────────────────────

const Counter: React.FC<{ value: string; max: number }> = ({ value, max }) => (
  <span className={`text-[11px] ${value.length > max * 0.9 ? 'text-amber-700' : 'text-slate-400'}`}>
    {value.length}/{max}
  </span>
);

const EditDialog: React.FC<{ profile: Profile; onClose: () => void }> = ({ profile, onClose }) => {
  const [form, setForm] = useState({
    display_name: profile.display_name,
    username: profile.username,
    bio: profile.bio,
    location: profile.location,
    website: profile.website,
  });
  const [free, setFree] = useState<boolean | null>(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const clean = normalizeUsername(form.username);
  const nameIssue = usernameProblem(clean);
  useEffect(() => {
    if (clean === profile.username) return setFree(true);
    setFree(null);
    if (usernameProblem(clean)) return;
    let alive = true;
    const id = window.setTimeout(async () => {
      const ok = await usernameAvailable(clean);
      if (alive) setFree(ok);
    }, 400);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [clean, profile.username]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nameIssue) return setError(`Nombre de usuario: ${nameIssue}`);
    if (free === false) return setError('Ese nombre de usuario ya está en uso.');
    const website = normalizeWebsite(form.website);
    if (website === null) return setError('El sitio web no es una dirección válida.');
    setSaving(true);
    try {
      await saveProfile(profile.id, {
        username: clean,
        display_name: form.display_name.trim().slice(0, LIMITS.display_name),
        bio: form.bio.trim().slice(0, LIMITS.bio),
        location: form.location.trim().slice(0, LIMITS.location),
        website,
      });
      // Si cambió el @usuario y se estaba viendo por enlace, la dirección se actualiza.
      if (new URLSearchParams(window.location.search).get('u')) window.history.replaceState(null, '', profileUrl(clean));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar los cambios.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="editar-perfil"
        className="liquid-glass max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px] sm:p-7"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="editar-perfil" className="font-display text-xl font-extrabold text-slate-900">
            Editar perfil
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full p-2 text-slate-500 hover:bg-white/70 hover:text-slate-900">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="flex justify-between text-sm font-semibold text-slate-900">
              Nombre <Counter value={form.display_name} max={LIMITS.display_name} />
            </span>
            <input ref={first} value={form.display_name} onChange={set('display_name')} maxLength={LIMITS.display_name} placeholder="Como quieres que te llamen" className={inputClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-900">Nombre de usuario</span>
            <span className="relative block">
              <AtSign size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value.replace(/\s/g, '').toLowerCase() }))}
                maxLength={21}
                autoCapitalize="none"
                spellCheck={false}
                className={`${inputClass} pl-9`}
              />
            </span>
            <span className={`block text-xs ${nameIssue || free === false ? 'text-rose-700' : 'text-slate-500'}`} aria-live="polite">
              {nameIssue ?? (free === false ? 'Ese nombre ya está en uso.' : free === null ? 'Revisando…' : `Tu enlace: ${window.location.host}${profileUrl(clean)}`)}
            </span>
          </label>
          <label className="block space-y-1.5">
            <span className="flex justify-between text-sm font-semibold text-slate-900">
              Biografía <Counter value={form.bio} max={LIMITS.bio} />
            </span>
            <textarea value={form.bio} onChange={set('bio')} maxLength={LIMITS.bio} rows={4} placeholder="Cuéntale a los demás quién eres o a qué te dedicas" className={`${inputClass} resize-none`} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-900">Ciudad</span>
              <input value={form.location} onChange={set('location')} maxLength={LIMITS.location} placeholder="Cali, Colombia" className={inputClass} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-900">Sitio web</span>
              <input value={form.website} onChange={set('website')} maxLength={LIMITS.website} inputMode="url" placeholder="tusitio.com" className={inputClass} />
            </label>
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={ghostButton}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              Guardar
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

// ── Pestaña Perfil: actividad ───────────────────────────────────────────────

const Activity: React.FC<{ profile: Profile; own: boolean }> = ({ profile, own }) => {
  const [conversations, setConversations] = useState<number | null>(null);
  useEffect(() => {
    if (!own || !supabase) return;
    let alive = true;
    void supabase
      .from('esmeralda_conversations')
      .select('id', { count: 'exact', head: true })
      .then(({ count }) => alive && setConversations(count ?? 0));
    return () => {
      alive = false;
    };
  }, [own]);

  const tools = [
    { href: '/ia', title: 'Esmeralda', text: 'Chatea con la IA de AtlasTechCol.', icon: Sparkles },
    { href: '/aplicacion-web?app=neon', title: 'Neón Studio 3D', text: 'Diseña carteles de neón flex.', icon: Lightbulb },
    { href: '/aplicacion-web?app=acrilico', title: 'Acrílico Studio 3D', text: 'Avisos en acrílico con vista 3D.', icon: PanelsTopLeft },
    { href: '/aplicacion-web?app=ats', title: 'Filtro ATS', text: 'Revisa tu hoja de vida.', icon: FileSearch },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
      <section className="liquid-glass space-y-3 rounded-3xl p-5">
        <h2 className="font-display text-lg font-bold text-slate-900">Actividad</h2>
        {own ? (
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-white">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MessageSquare size={13} aria-hidden="true" /> Conversaciones
              </dt>
              <dd className="mt-1 font-display text-2xl font-extrabold text-slate-900">{conversations ?? '–'}</dd>
            </div>
            <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-white">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <CalendarDays size={13} aria-hidden="true" /> Miembro desde
              </dt>
              <dd className="mt-1 font-display text-base font-extrabold text-slate-900">{joinedTitle(profile.created_at)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-slate-600">
            {shownName(profile)} es parte de la comunidad de AtlasTechCol desde {joined(profile.created_at)}.
          </p>
        )}
      </section>
      <section className="liquid-glass space-y-3 rounded-3xl p-5">
        <h2 className="font-display text-lg font-bold text-slate-900">{own ? 'Tus herramientas' : 'Herramientas de AtlasTechCol'}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {tools.map((t) => (
            <li key={t.href}>
              <a href={t.href} className="group flex h-full items-start gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-white transition-colors hover:bg-white">
                <span className="pixel-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <t.icon size={16} className="text-brand-emeraldDark" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-slate-900 group-hover:text-brand-emeraldDark">{t.title}</span>
                  <span className="block text-xs text-slate-500">{t.text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

// ── Pestaña Cuenta: administrar ─────────────────────────────────────────────

const AccountSettings: React.FC<{ email: string; createdAt: string }> = ({ email, createdAt }) => {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwState, setPwState] = useState<{ busy?: boolean; error?: string; ok?: boolean }>({});
  const [deleting, setDeleting] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleteState, setDeleteState] = useState<{ busy?: boolean; error?: string }>({});
  const [globalBusy, setGlobalBusy] = useState(false);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password, email);
    if (problem) return setPwState({ error: problem });
    if (password !== confirm) return setPwState({ error: 'Las contraseñas no coinciden.' });
    setPwState({ busy: true });
    const { error } = (await supabase?.auth.updateUser({ password })) ?? { error: new Error('Sin cuentas') };
    if (error) return setPwState({ error: /same|different/i.test(error.message) ? 'La contraseña nueva debe ser distinta a la actual.' : 'No pudimos cambiarla. Entra de nuevo e intenta otra vez.' });
    setPassword('');
    setConfirm('');
    setPwState({ ok: true });
  };

  const signOutEverywhere = async () => {
    setGlobalBusy(true);
    try {
      await supabase?.auth.signOut({ scope: 'global' });
    } finally {
      await signOutAndClear();
      window.location.assign('/cuenta');
    }
  };

  const remove = async () => {
    setDeleteState({ busy: true });
    try {
      await deleteAccount();
      await signOutAndClear();
      window.location.assign('/?cuenta=eliminada');
    } catch (e) {
      setDeleteState({ error: e instanceof Error ? e.message : 'No pudimos eliminar la cuenta.' });
    }
  };

  const card = 'liquid-glass space-y-4 rounded-3xl p-5 sm:p-6';
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={card}>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
          <UserRound size={18} className="text-brand-emeraldDark" aria-hidden="true" /> Datos de la cuenta
        </h2>
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs font-semibold text-slate-500">Correo (privado, solo lo ves tú)</dt>
            <dd className="break-all font-semibold text-slate-900">{email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-500">Cuenta creada</dt>
            <dd className="font-semibold text-slate-900">{new Date(createdAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
          </div>
          <div className="flex items-start gap-2 rounded-2xl bg-emerald-50/80 p-3 text-emerald-900 ring-1 ring-emerald-100">
            <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              <strong>Verificación en dos pasos activa.</strong> Para entrar siempre se pide el código de tu app de autenticación.
            </p>
          </div>
        </dl>
      </section>

      <form onSubmit={changePassword} className={card}>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
          <KeyRound size={18} className="text-brand-emeraldDark" aria-hidden="true" /> Cambiar contraseña
        </h2>
        <input type="text" autoComplete="username" value={email} readOnly hidden />
        <input type="password" required minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} autoComplete="new-password" placeholder="Contraseña nueva" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} aria-label="Contraseña nueva" />
        <input type="password" required maxLength={MAX_PASSWORD} autoComplete="new-password" placeholder="Repítela" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} aria-label="Repite la contraseña nueva" />
        <p className="text-xs text-slate-500">Mínimo {MIN_PASSWORD} caracteres. Mejor una frase larga.</p>
        {pwState.error && <p role="alert" className="text-sm text-rose-700">{pwState.error}</p>}
        {pwState.ok && <p role="status" className="text-sm font-semibold text-emerald-700">Listo: tu contraseña cambió.</p>}
        <button type="submit" disabled={pwState.busy} className={primaryButton}>
          {pwState.busy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
          Guardar contraseña
        </button>
      </form>

      <section className={card}>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
          <LogOut size={18} className="text-brand-emeraldDark" aria-hidden="true" /> Sesiones
        </h2>
        <p className="text-sm text-slate-600">¿Entraste desde un equipo que no es tuyo? Cierra la sesión en todos tus dispositivos a la vez.</p>
        <button type="button" onClick={signOutEverywhere} disabled={globalBusy} className={ghostButton}>
          {globalBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <LogOut size={15} aria-hidden="true" />}
          Cerrar sesión en todos los dispositivos
        </button>
      </section>

      <section className={`${card} ring-1 ring-rose-100`}>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-rose-800">
          <AlertTriangle size={18} aria-hidden="true" /> Eliminar cuenta
        </h2>
        <p className="text-sm text-slate-600">Se borran tu perfil, tus fotos y tus conversaciones con Esmeralda. No se puede deshacer.</p>
        {!deleting ? (
          <button type="button" onClick={() => setDeleting(true)} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-rose-200 bg-white/80 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50">
            <Trash2 size={15} aria-hidden="true" /> Quiero eliminar mi cuenta
          </button>
        ) : (
          <div className="space-y-3">
            <label className="block space-y-1.5 text-sm">
              <span className="font-semibold text-slate-900">
                Escribe <strong>ELIMINAR</strong> para confirmar
              </span>
              <input value={deleteText} onChange={(e) => setDeleteText(e.target.value)} autoCapitalize="characters" className={inputClass} />
            </label>
            {deleteState.error && <p role="alert" className="text-sm text-rose-700">{deleteState.error}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setDeleting(false)} className={ghostButton}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={deleteText !== 'ELIMINAR' || deleteState.busy}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-rose-700 px-4 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {deleteState.busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Trash2 size={15} aria-hidden="true" />}
                Eliminar para siempre
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

// ── Página ──────────────────────────────────────────────────────────────────

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative flex min-h-screen flex-col overflow-x-clip bg-white font-sans text-slate-700">
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      {/* El fondo de píxeles animado queda solo para iniciar sesión y registrarse (Cuenta). */}
      <SiteBackground />
    </div>
    <div className="relative z-10 flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-grow px-4 py-6 sm:px-6 sm:py-10">{children}</main>
      <Footer />
    </div>
  </div>
);

const Centered: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="liquid-glass mx-auto max-w-md space-y-4 rounded-[28px] p-6 text-center sm:p-8">{children}</div>;

export const PerfilPage: React.FC = () => {
  const search = useCurrentSearch();
  const params = new URLSearchParams(search);
  const wanted = params.get('u');
  const { user, profile: mine, loading, missing } = useMyProfile();
  const [other, setOther] = useState<Profile | null | undefined>(undefined);
  const [tab, setTab] = useState<'perfil' | 'cuenta'>(params.get('tab') === 'cuenta' ? 'cuenta' : 'perfil');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const viewingOther = !!wanted && (!mine || normalizeUsername(wanted) !== mine.username);
  useEffect(() => setTab(new URLSearchParams(search).get('tab') === 'cuenta' ? 'cuenta' : 'perfil'), [search]);

  useEffect(() => {
    if (!viewingOther || !wanted) return;
    setOther(undefined);
    let alive = true;
    fetchProfileByUsername(wanted)
      .then((p) => alive && setOther(p))
      .catch(() => alive && setOther(null));
    return () => {
      alive = false;
    };
  }, [viewingOther, wanted]);

  useEffect(() => {
    const p = viewingOther ? other : mine;
    document.title = p ? `${shownName(p)} (@${p.username}) · AtlasTechCol` : 'Perfil · AtlasTechCol';
  }, [viewingOther, other, mine]);

  useEffect(() => {
    if (!error) return;
    const id = window.setTimeout(() => setError(null), 6000);
    return () => window.clearTimeout(id);
  }, [error]);

  if (!supabase) {
    return (
      <Shell>
        <Centered>
          <p className="text-sm text-slate-600">Los perfiles necesitan cuentas y todavía no están activadas en este sitio.</p>
        </Centered>
      </Shell>
    );
  }

  const spinner = (
    <p className="flex justify-center py-24" role="status" aria-label="Cargando">
      <Loader2 className="animate-spin text-brand-emerald" aria-hidden="true" />
    </p>
  );

  if (viewingOther) {
    if (other === undefined) return <Shell>{spinner}</Shell>;
    if (!other)
      return (
        <Shell>
          <Centered>
            <h1 className="font-display text-xl font-extrabold text-slate-900">Este perfil no existe</h1>
            <p className="text-sm text-slate-600">Revisa el nombre de usuario o pídele a la persona su enlace.</p>
          </Centered>
        </Shell>
      );
    return (
      <Shell>
        <div className="space-y-5">
          <ProfileHeader profile={other} own={false} onError={setError} />
          <Activity profile={other} own={false} />
        </div>
      </Shell>
    );
  }

  if (loading) return <Shell>{spinner}</Shell>;

  if (!user) {
    return (
      <Shell>
        <Centered>
          <span className="pixel-tile mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
            <UserRound className="text-brand-emeraldDark" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Tu perfil en AtlasTechCol</h1>
          <p className="text-sm text-slate-600">Inicia sesión o regístrate gratis para tener tu perfil con foto, portada y nombre de usuario.</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <a href={cuentaUrl('register', '/perfil')} className={primaryButton}>
              <UserPlus size={15} aria-hidden="true" /> Registrarse gratis
            </a>
            <a href={cuentaUrl('login', '/perfil')} className={ghostButton}>
              <LogIn size={15} aria-hidden="true" /> Iniciar sesión
            </a>
          </div>
        </Centered>
      </Shell>
    );
  }

  if (missing || !mine) {
    return (
      <Shell>
        <Centered>
          <h1 className="font-display text-xl font-extrabold text-slate-900">Tu perfil se está preparando</h1>
          <p className="text-sm text-slate-600">Los perfiles todavía no están activos en este sitio. Vuelve en un rato.</p>
        </Centered>
      </Shell>
    );
  }

  const tabs = [
    { id: 'perfil' as const, label: 'Perfil', icon: UserRound },
    { id: 'cuenta' as const, label: 'Cuenta', icon: ShieldCheck },
  ];
  const changeTab = (id: 'perfil' | 'cuenta') => {
    setTab(id);
    window.history.replaceState(null, '', id === 'cuenta' ? '/perfil?tab=cuenta' : '/perfil');
  };

  return (
    <Shell>
      <div className="space-y-5">
        {mine.username.startsWith('usuario_') && (
          <div className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <p className="text-sm text-slate-700">
              <strong className="text-slate-900">Elige tu nombre de usuario.</strong> Así te verán los demás en lugar de un nombre provisional.
            </p>
            <button type="button" onClick={() => setEditing(true)} className={primaryButton}>
              <AtSign size={15} aria-hidden="true" /> Elegir nombre
            </button>
          </div>
        )}
        <ProfileHeader profile={mine} own onEdit={() => setEditing(true)} onError={setError} />

        <div role="tablist" aria-label="Secciones del perfil" className="liquid-glass inline-flex gap-1 rounded-full p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => changeTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${tab === t.id ? 'bg-[#0f6b4c] text-white shadow' : 'text-slate-700 hover:bg-white/70'}`}
            >
              <t.icon size={15} aria-hidden="true" /> {t.label}
            </button>
          ))}
        </div>

        {tab === 'perfil' ? <Activity profile={mine} own /> : <AccountSettings email={user.email ?? ''} createdAt={user.created_at} />}
      </div>

      {editing && <EditDialog profile={mine} onClose={() => setEditing(false)} />}
      {error && (
        <p role="alert" className="fixed bottom-4 left-1/2 z-[70] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl">
          {error}
        </p>
      )}
    </Shell>
  );
};

export default PerfilPage;
