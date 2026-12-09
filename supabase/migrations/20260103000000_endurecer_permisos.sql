-- Atlas Tech Col: endurecimiento de permisos (auditoría de seguridad). Se ejecuta a mano:
-- Supabase > SQL Editor > pegar este archivo > Run. Es seguro volver a correrlo.
-- No cambia el comportamiento de la página: solo quita permisos que no se usan y pone un tope de uso.

-- 1) Las funciones de trigger no necesitan permiso de ejecución para disparar el trigger. Por defecto
--    Postgres deja EXECUTE a PUBLIC: se retira para que nadie (anon/authenticated) pueda invocarlas.
revoke all on function public.touch_updated_at() from public, anon, authenticated;

-- 2) Tope de conversaciones guardadas por usuario: sin él, una cuenta podría llenar la base de datos
--    insertando filas sin fin (cada una puede pesar hasta 256 KB). 200 es mucho más de lo que usa una persona.
create or replace function public.limit_conversations_per_user() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Guardar de nuevo una conversación existente (upsert) también dispara este trigger: eso no suma filas.
  if exists (select 1 from public.esmeralda_conversations where id = new.id) then
    return new;
  end if;
  if (select count(*) from public.esmeralda_conversations where user_id = new.user_id) >= 200 then
    raise exception 'Se alcanzó el máximo de 200 conversaciones guardadas. Borra alguna para guardar otra.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_conversations_per_user() from public, anon, authenticated;

drop trigger if exists esmeralda_conversations_limit on public.esmeralda_conversations;
create trigger esmeralda_conversations_limit
  before insert on public.esmeralda_conversations
  for each row execute function public.limit_conversations_per_user();

-- 3) Permisos de tablas, explícitos y mínimos (se repiten por si en el panel se cambiaron a mano):
--    - esmeralda_conversations: nada para anon; el usuario con sesión solo select/insert/update/delete,
--      y las políticas RLS limitan cada operación a sus propias filas.
--    - contact_messages: ni anon ni authenticated; el servidor (service_role) solo inserta.
revoke all on public.esmeralda_conversations from anon, authenticated;
grant select, insert, update, delete on public.esmeralda_conversations to authenticated;

revoke all on public.contact_messages from anon, authenticated, service_role;
grant insert on public.contact_messages to service_role;

-- 4) Comprobación (opcional): no debe devolver ninguna fila con grantee = 'anon'.
-- select table_name, grantee, privilege_type from information_schema.role_table_grants
--   where table_schema = 'public' and grantee in ('anon', 'authenticated', 'service_role') order by 1, 2, 3;
