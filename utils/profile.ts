/**
 * Perfil público de la cuenta (tabla `profiles` de Supabase, migración 20260107): nombre de usuario,
 * nombre visible, biografía, foto y portada. Las imágenes se recortan y se pasan a WebP en el navegador
 * antes de subirlas a Storage, en la carpeta de la cuenta.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { useAuth } from './useAuth';

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  location: string;
  website: string;
  avatar_path: string | null;
  banner_path: string | null;
  created_at: string;
};

export type ProfileEdit = Pick<Profile, 'username' | 'display_name' | 'bio' | 'location' | 'website'>;

export const LIMITS = { username: 20, display_name: 50, bio: 280, location: 60, website: 120 } as const;
const COLUMNS = 'id, username, display_name, bio, location, website, avatar_path, banner_path, created_at';
const RESERVED = new Set(['admin', 'administrador', 'root', 'soporte', 'support', 'ayuda', 'atlas', 'atlastech', 'atlastechcol', 'atlas.tech.col', 'esmeralda', 'ia', 'api', 'perfil', 'cuenta', 'contacto', 'oficial', 'staff', 'moderador', 'null', 'undefined', 'usuario', 'user', 'www', 'mail', 'seguridad']);

/** Lo que tenga de malo un nombre de usuario (mismas reglas que la base de datos), o null si sirve. */
export const usernameProblem = (raw: string): string | null => {
  const u = raw.trim().toLowerCase();
  if (u.length < 3) return 'Mínimo 3 caracteres.';
  if (u.length > LIMITS.username) return `Máximo ${LIMITS.username} caracteres.`;
  if (!/^[a-z0-9_.]+$/.test(u)) return 'Solo letras sin tilde, números, punto y guion bajo.';
  if (/^\.|\.$|\.\./.test(u)) return 'Sin punto al inicio, al final ni dos seguidos.';
  if (RESERVED.has(u)) return 'Ese nombre está reservado.';
  return null;
};

export const normalizeUsername = (raw: string) => raw.trim().toLowerCase().replace(/^@/, '');

/** Sitio web: vacío o https:// (se agrega si la persona escribió solo el dominio). */
export const normalizeWebsite = (raw: string): string | null => {
  const v = raw.trim();
  if (!v) return '';
  const withScheme = /^https?:\/\//i.test(v) ? v.replace(/^http:/i, 'https:') : `https://${v}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || /\s/.test(withScheme)) return null;
    return withScheme.slice(0, LIMITS.website);
  } catch {
    return null;
  }
};

/** Dirección pública de una imagen del perfil. */
export const imageUrl = (bucket: 'avatars' | 'banners', path: string | null | undefined): string | null => {
  if (!path || !supabase) return null;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
};

/** Nombre para mostrar: el visible, o @usuario. */
export const shownName = (p: Pick<Profile, 'display_name' | 'username'> | null | undefined) => (p ? p.display_name.trim() || `@${p.username}` : '');

export const profileUrl = (username: string) => `/perfil?u=${encodeURIComponent(username)}`;

// ── Estado compartido del perfil propio (la barra y la página lo ven igual) ──

let mine: Profile | null = null;
let mineFor: string | null = null;
const listeners = new Set<(p: Profile | null) => void>();
const publish = (p: Profile | null) => {
  mine = p;
  listeners.forEach((l) => l(p));
};

export const fetchProfileById = async (id: string): Promise<Profile | null> => {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
};

export const fetchProfileByUsername = async (username: string): Promise<Profile | null> => {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('username', normalizeUsername(username)).maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
};

export const usernameAvailable = async (username: string): Promise<boolean | null> => {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('username_available', { p_username: normalizeUsername(username) });
  return error ? null : data === true;
};

/** Perfil de la sesión abierta (null sin sesión o si aún no existe la tabla). */
export const useMyProfile = () => {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(user && mineFor === user.id ? mine : null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const p = await fetchProfileById(user.id);
      mineFor = user.id;
      publish(p);
      setMissing(!p);
    } catch {
      // La tabla no existe todavía (falta la migración) o no hay conexión.
      setMissing(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    listeners.add(setProfile);
    return () => {
      listeners.delete(setProfile);
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    if (mineFor === user.id && mine) {
      setProfile(mine);
      setLoading(false);
      return;
    }
    void refresh();
  }, [user, authLoading, refresh]);

  return { user, profile, loading: authLoading || loading, missing, refresh, setProfile: publish };
};

const friendlyError = (message: string) => {
  if (/profiles_username_key|duplicate key/i.test(message)) return 'Ese nombre de usuario ya está en uso.';
  if (/reserved/i.test(message)) return 'Ese nombre de usuario está reservado.';
  if (/row-level security|permission/i.test(message)) return 'Tu sesión venció. Entra de nuevo con tu código de verificación.';
  if (/check constraint/i.test(message)) return 'Revisa los datos: alguno no tiene el formato permitido.';
  return 'No pudimos guardar los cambios. Intenta de nuevo.';
};

export const saveProfile = async (id: string, edit: ProfileEdit): Promise<Profile> => {
  if (!supabase) throw new Error('Las cuentas no están activadas.');
  const { data, error } = await supabase.from('profiles').update(edit).eq('id', id).select(COLUMNS).single();
  if (error) throw new Error(friendlyError(error.message));
  publish(data as Profile);
  return data as Profile;
};

// ── Imágenes ────────────────────────────────────────────────────────────────

export const IMAGE_SPECS = {
  avatars: { width: 512, height: 512, quality: 0.86 },
  banners: { width: 1500, height: 500, quality: 0.82 },
} as const;

/** Recorta al centro con la proporción pedida y lo pasa a WebP (o JPEG si el navegador no hace WebP). */
export const cropToBlob = async (source: HTMLCanvasElement, bucket: 'avatars' | 'banners'): Promise<Blob> => {
  const spec = IMAGE_SPECS[bucket];
  const target = spec.width / spec.height;
  const sw = source.width;
  const sh = source.height;
  const crop = sw / sh > target ? { w: sh * target, h: sh } : { w: sw, h: sw / target };
  const out = document.createElement('canvas');
  const scale = Math.min(1, spec.width / crop.w);
  out.width = Math.max(1, Math.round(crop.w * scale));
  out.height = Math.max(1, Math.round(crop.h * scale));
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no pudo procesar la imagen.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, (sw - crop.w) / 2, (sh - crop.h) / 2, crop.w, crop.h, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/webp', spec.quality));
  if (blob && blob.type === 'image/webp') return blob;
  const jpeg = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/jpeg', spec.quality));
  if (!jpeg) throw new Error('Tu navegador no pudo procesar la imagen.');
  return jpeg;
};

/** Sube la foto o la portada, la guarda en el perfil y borra la anterior. */
export const uploadProfileImage = async (profile: Profile, bucket: 'avatars' | 'banners', file: File): Promise<Profile> => {
  if (!supabase) throw new Error('Las cuentas no están activadas.');
  const { decodeImageFile } = await import('./acrilico/logoImage');
  const canvas = await decodeImageFile(file);
  const blob = await cropToBlob(canvas, bucket);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${profile.id}/${bucket === 'avatars' ? 'foto' : 'portada'}-${Date.now()}.${ext}`;
  const up = await supabase.storage.from(bucket).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
  if (up.error) throw new Error(/row-level|security|policy/i.test(up.error.message) ? 'Tu sesión venció. Entra de nuevo con tu código de verificación.' : 'No pudimos subir la imagen. Intenta con otra.');
  const column = bucket === 'avatars' ? 'avatar_path' : 'banner_path';
  const previous = profile[column];
  const { data, error } = await supabase.from('profiles').update({ [column]: path }).eq('id', profile.id).select(COLUMNS).single();
  if (error) {
    await supabase.storage.from(bucket).remove([path]);
    throw new Error(friendlyError(error.message));
  }
  if (previous) await supabase.storage.from(bucket).remove([previous]);
  publish(data as Profile);
  return data as Profile;
};

export const removeProfileImage = async (profile: Profile, bucket: 'avatars' | 'banners'): Promise<Profile> => {
  if (!supabase) throw new Error('Las cuentas no están activadas.');
  const column = bucket === 'avatars' ? 'avatar_path' : 'banner_path';
  const previous = profile[column];
  const { data, error } = await supabase.from('profiles').update({ [column]: null }).eq('id', profile.id).select(COLUMNS).single();
  if (error) throw new Error(friendlyError(error.message));
  if (previous) await supabase.storage.from(bucket).remove([previous]);
  publish(data as Profile);
  return data as Profile;
};

/** Elimina la cuenta en el servidor (DELETE /api/cuenta) y cierra la sesión en este navegador. */
export const deleteAccount = async (): Promise<void> => {
  if (!supabase) throw new Error('Las cuentas no están activadas.');
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  const res = await fetch('/api/cuenta', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ confirm: 'ELIMINAR' }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'No pudimos eliminar la cuenta.');
  }
  publish(null);
};
