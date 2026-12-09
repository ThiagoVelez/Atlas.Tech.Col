-- Atlas Tech Col: conversaciones de Esmeralda por usuario y mensajes del formulario de contacto.
-- Se ejecuta a mano: Supabase > SQL Editor > pegar este archivo > Run. Es seguro volver a correrlo.
-- Los usuarios (registro, inicio de sesión, recuperar contraseña) los maneja Supabase Auth (auth.users).

-- ---------------------------------------------------------------------------------------------
-- Conversaciones de Esmeralda: una fila por conversación; cada usuario ve y modifica solo las suyas.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.esmeralda_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  -- Lista de mensajes [{ "role": "user" | "assistant", "content": "...", "sources": {...} }].
  messages jsonb not null default '[]'::jsonb
    check (jsonb_typeof(messages) = 'array' and pg_column_size(messages) <= 262144),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists esmeralda_conversations_user_updated_idx
  on public.esmeralda_conversations (user_id, updated_at desc);

alter table public.esmeralda_conversations enable row level security;

-- Sin sesión (anon) no se puede nada; con sesión (authenticated), solo las filas propias.
revoke all on public.esmeralda_conversations from anon;
grant select, insert, update, delete on public.esmeralda_conversations to authenticated;

drop policy if exists "conversaciones_select_propias" on public.esmeralda_conversations;
create policy "conversaciones_select_propias" on public.esmeralda_conversations
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "conversaciones_insert_propias" on public.esmeralda_conversations;
create policy "conversaciones_insert_propias" on public.esmeralda_conversations
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "conversaciones_update_propias" on public.esmeralda_conversations;
create policy "conversaciones_update_propias" on public.esmeralda_conversations
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "conversaciones_delete_propias" on public.esmeralda_conversations;
create policy "conversaciones_delete_propias" on public.esmeralda_conversations
  for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists esmeralda_conversations_touch on public.esmeralda_conversations;
create trigger esmeralda_conversations_touch
  before update on public.esmeralda_conversations
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Mensajes del formulario de contacto: solo los inserta el servidor (función /api/contact, con la
-- clave secreta). RLS activado y SIN políticas: desde el navegador nadie puede leer ni escribir.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  ticket text not null unique check (char_length(ticket) <= 20),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) between 5 and 120),
  phone text check (char_length(phone) <= 30),
  subject text not null check (char_length(subject) between 2 and 150),
  message text not null check (char_length(message) between 3 and 3000),
  -- Versión de la política de privacidad que el visitante autorizó (Ley 1581 de 2012).
  consent_policy_version text check (char_length(consent_policy_version) <= 40),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
-- La clave secreta (rol service_role) salta RLS, así que el servidor puede insertar sin políticas.
