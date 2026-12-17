-- Atlas Tech Col: perfil público de cada cuenta (tipo red social): nombre de usuario, nombre visible,
-- biografía, foto de perfil y portada. Se ejecuta a mano: Supabase > SQL Editor > pegar este archivo > Run.
-- Es seguro volver a correrlo.
--
-- El perfil es público (cualquiera puede verlo en /perfil?u=usuario): por eso NO guarda el correo ni nada
-- privado. Cada cuenta edita solo el suyo y, como en las conversaciones, con la verificación en dos pasos.

-- ---------------------------------------------------------------------------------------------
-- Tabla
-- ---------------------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- 3 a 20: minúsculas, números, punto y guion bajo; sin punto al inicio, al final ni dos seguidos.
  username text not null
    check (username ~ '^[a-z0-9_.]{3,20}$' and username !~ '(^\.|\.$|\.\.)'),
  display_name text not null default '' check (char_length(display_name) <= 50),
  bio text not null default '' check (char_length(bio) <= 280),
  location text not null default '' check (char_length(location) <= 60),
  website text not null default '' check (char_length(website) <= 120 and (website = '' or website ~ '^https://[^\s]+$')),
  avatar_path text check (avatar_path is null or char_length(avatar_path) <= 200),
  banner_path text check (banner_path is null or char_length(banner_path) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_key on public.profiles (username);

-- Nombres que podrían confundirse con la empresa o con el sitio.
create or replace function public.is_reserved_username(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p in ('admin', 'administrador', 'root', 'soporte', 'support', 'ayuda', 'atlas', 'atlastech', 'atlastechcol',
               'atlas.tech.col', 'esmeralda', 'ia', 'api', 'perfil', 'cuenta', 'contacto', 'oficial', 'staff', 'moderador',
               'null', 'undefined', 'usuario', 'user', 'www', 'mail', 'seguridad');
$$;

alter table public.profiles drop constraint if exists profiles_username_not_reserved;
alter table public.profiles add constraint profiles_username_not_reserved check (not public.is_reserved_username(username));

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Permisos: todos leen; cada cuenta crea y edita solo el suyo, con dos pasos y solo estas columnas.
-- ---------------------------------------------------------------------------------------------
alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert (id, username, display_name, bio, location, website, avatar_path, banner_path) on public.profiles to authenticated;
grant update (username, display_name, bio, location, website, avatar_path, banner_path) on public.profiles to authenticated;

drop policy if exists "perfiles_select_todos" on public.profiles;
create policy "perfiles_select_todos" on public.profiles for select to anon, authenticated using (true);

-- Las imágenes solo pueden estar en la carpeta de la propia cuenta.
drop policy if exists "perfiles_insert_propio" on public.profiles;
create policy "perfiles_insert_propio" on public.profiles for insert to authenticated
  with check (
    (select auth.uid()) = id
    and (avatar_path is null or avatar_path like (select auth.uid())::text || '/%')
    and (banner_path is null or banner_path like (select auth.uid())::text || '/%')
  );

drop policy if exists "perfiles_update_propio" on public.profiles;
create policy "perfiles_update_propio" on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and (avatar_path is null or avatar_path like (select auth.uid())::text || '/%')
    and (banner_path is null or banner_path like (select auth.uid())::text || '/%')
  );

drop policy if exists "perfiles requieren dos pasos" on public.profiles;
create policy "perfiles requieren dos pasos" on public.profiles
  as restrictive for insert to authenticated
  with check ((select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "perfiles editar con dos pasos" on public.profiles;
create policy "perfiles editar con dos pasos" on public.profiles
  as restrictive for update to authenticated
  using ((select auth.jwt() ->> 'aal') = 'aal2')
  with check ((select auth.jwt() ->> 'aal') = 'aal2');

-- ---------------------------------------------------------------------------------------------
-- Perfil automático al registrarse: con el nombre de usuario que eligió en el registro si es válido y
-- está libre; si no, uno provisional (usuario + 8 caracteres) que puede cambiar en su perfil.
-- ---------------------------------------------------------------------------------------------
create or replace function public.handle_new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_wanted text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  v_name text := left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 50);
  v_fallback text := 'usuario_' || left(replace(new.id::text, '-', ''), 8);
begin
  if v_wanted !~ '^[a-z0-9_.]{3,20}$' or v_wanted ~ '(^\.|\.$|\.\.)' or public.is_reserved_username(v_wanted)
     or exists (select 1 from public.profiles where username = v_wanted) then
    v_wanted := v_fallback;
  end if;
  insert into public.profiles (id, username, display_name) values (new.id, v_wanted, v_name)
    on conflict (id) do nothing;
  return new;
exception when unique_violation then
  -- Otro registro tomó el mismo nombre en el mismo instante: se usa el provisional.
  insert into public.profiles (id, username, display_name) values (new.id, v_fallback, v_name) on conflict do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_profile() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_profile();

-- Cuentas que ya existían: un perfil provisional para cada una.
insert into public.profiles (id, username)
  select u.id, 'usuario_' || left(replace(u.id::text, '-', ''), 8) from auth.users u
  on conflict (id) do nothing;

-- ¿Está libre este nombre? (para el registro, antes de crear la cuenta). Los perfiles ya son públicos.
create or replace function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select lower(p_username) ~ '^[a-z0-9_.]{3,20}$'
     and lower(p_username) !~ '(^\.|\.$|\.\.)'
     and not public.is_reserved_username(lower(p_username))
     and not exists (select 1 from public.profiles where username = lower(p_username));
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Imágenes: dos carpetas públicas de lectura. Cada cuenta sube y borra solo en <su id>/..., con dos
-- pasos, hasta 2 MB (foto) o 4 MB (portada) y solo imágenes. La página las convierte a WebP antes.
-- ---------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/webp', 'image/jpeg', 'image/png']),
  ('banners', 'banners', true, 4194304, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "imagenes_perfil_ver_propias" on storage.objects;
create policy "imagenes_perfil_ver_propias" on storage.objects for select to authenticated
  using (bucket_id in ('avatars', 'banners') and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "imagenes_perfil_subir_propias" on storage.objects;
create policy "imagenes_perfil_subir_propias" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('avatars', 'banners')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "imagenes_perfil_borrar_propias" on storage.objects;
create policy "imagenes_perfil_borrar_propias" on storage.objects for delete to authenticated
  using (
    bucket_id in ('avatars', 'banners')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select auth.jwt() ->> 'aal') = 'aal2'
  );
