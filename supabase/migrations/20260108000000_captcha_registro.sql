-- Atlas Tech Col: captcha ALTCHA (código abierto, sin terceros) en el registro de cuentas.
-- Se ejecuta a mano: Supabase > SQL Editor > pegar este archivo > Run. Es seguro volver a correrlo.
--
-- El navegador pide un reto, gasta un momento de cálculo (PBKDF2) en resolverlo y envía la solución con el
-- registro. Supabase llama a public.verificar_captcha_registro antes de crear la cuenta: sin una solución
-- válida, vigente y sin usar, no se crea, aunque un bot llame directo a la API.
--
-- PARA QUE SE EXIJA, después de publicar el sitio: Supabase > Authentication > Hooks > "Before User Created" >
-- tipo Postgres > esquema public > verificar_captcha_registro. Al revés (hook antes que el sitio) nadie podría
-- registrarse. Para apagarlo basta con desactivar el hook.
--
-- Límites conocidos: no cubre inicio de sesión ni recuperar contraseña (ese hook es de planes de pago). Supabase
-- solo llama al hook si el correo no tiene cuenta, así que quien registre sin captcha puede deducir por la
-- respuesta si un correo ya existe. Con el hook activo tampoco funcionan las invitaciones desde el panel.

-- Esquema privado: la API no lo publica.
create schema if not exists captcha;
revoke all on schema captcha from public, anon, authenticated;

-- Clave al azar con la que se firman los retos. Se genera aquí y nunca sale de la base de datos.
create table if not exists captcha.secret (
  only_row boolean primary key default true check (only_row),
  key bytea not null
);
insert into captcha.secret (key)
  values (sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid())))
  on conflict do nothing;

-- Retos ya usados: cada uno sirve para un solo registro. Se borran al vencer. No guarda datos personales.
create table if not exists captcha.used (
  nonce text primary key,
  expires_at timestamptz not null
);

revoke all on captcha.secret, captcha.used from public, anon, authenticated;

-- HMAC-SHA256 (claves de hasta 64 bytes) con la función sha256 de Postgres, sin extensiones.
create or replace function captcha.pad(p_key bytea, p_byte integer) returns bytea
language plpgsql immutable strict set search_path = '' as $$
declare
  v bytea := p_key || decode(repeat('00', 64 - length(p_key)), 'hex');
begin
  for i in 0..63 loop
    v := set_byte(v, i, get_byte(v, i) # p_byte);
  end loop;
  return v;
end;
$$;

create or replace function captcha.hmac(p_key bytea, p_message bytea) returns bytea
language sql immutable strict set search_path = '' as $$
  select sha256(captcha.pad(p_key, 92) || sha256(captcha.pad(p_key, 54) || p_message));
$$;

-- PBKDF2-HMAC-SHA256 de 32 bytes: lo mismo que calcula el navegador con crypto.subtle.
create or replace function captcha.pbkdf2(p_password bytea, p_salt bytea, p_cost integer) returns text
language plpgsql immutable strict set search_path = '' as $$
declare
  v_inner bytea := captcha.pad(p_password, 54);
  v_outer bytea := captcha.pad(p_password, 92);
  u bytea := sha256(v_outer || sha256(v_inner || p_salt || '\x00000001'::bytea));
  acc bit(256) := ('x' || encode(u, 'hex'))::bit(256);
  hex text := '';
begin
  for i in 2..p_cost loop
    u := sha256(v_outer || sha256(v_inner || u));
    acc := acc # ('x' || encode(u, 'hex'))::bit(256);
  end loop;
  for i in 0..7 loop
    hex := hex || lpad(to_hex(substring(acc from i * 32 + 1 for 32)::bit(32)::integer), 8, '0');
  end loop;
  return hex;
end;
$$;

-- Reto nuevo, con el formato de ALTCHA v3. No guarda nada: la firma demuestra después que salió de aquí.
-- Dificultad: unas 256 pruebas de 5.000 vueltas. Si se cambia, cambiarla también en la verificación.
create or replace function public.altcha_challenge() returns json
language sql volatile security definer set search_path = '' as $$
  select json_build_object(
    'parameters', json_build_object(
      'algorithm', 'PBKDF2/SHA-256', 'nonce', c.nonce, 'salt', c.nonce,
      'cost', 5000, 'keyLength', 32, 'keyPrefix', '00', 'expiresAt', c.expires),
    'signature', encode(captcha.hmac(s.key, convert_to(c.nonce || '.' || c.expires, 'UTF8')), 'hex'))
  from captcha.secret s,
    (select replace(gen_random_uuid()::text, '-', '') as nonce,
            floor(extract(epoch from now()))::bigint + 600 as expires) c;
$$;

revoke all on function public.altcha_challenge() from public;
grant execute on function public.altcha_challenge() to anon, authenticated;

-- Hook "Before User Created". La solución llega en los datos del registro como "nonce.vence.contador.firma".
create or replace function public.verificar_captcha_registro(event jsonb) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  v_token text := event #>> '{user,user_metadata,altcha}';
  v_part text[];
  v_key bytea;
  v_reject constant jsonb := '{"error": {"http_code": 422, "message": "captcha: verificacion requerida o vencida"}}';
begin
  if v_token is null or v_token !~ '^[0-9a-f]{32}\.[0-9]{10}\.[0-9]{1,7}\.[0-9a-f]{64}$' then
    return v_reject;
  end if;
  v_part := string_to_array(v_token, '.');

  if v_part[2]::bigint < extract(epoch from now()) then
    return v_reject;
  end if;

  select key into strict v_key from captcha.secret;
  if encode(captcha.hmac(v_key, convert_to(v_part[1] || '.' || v_part[2], 'UTF8')), 'hex') <> v_part[4] then
    return v_reject;
  end if;

  -- Se gasta antes de comprobar el cálculo: un reto permite un solo intento, también con peticiones simultáneas.
  delete from captcha.used where expires_at < now();
  insert into captcha.used (nonce, expires_at) values (v_part[1], to_timestamp(v_part[2]::bigint))
    on conflict do nothing;
  if not found then
    return v_reject;
  end if;

  if captcha.pbkdf2(decode(v_part[1], 'hex') || int4send(v_part[3]::integer), decode(v_part[1], 'hex'), 5000) not like '00%' then
    return v_reject;
  end if;
  return '{}'::jsonb;
end;
$$;

-- El hook lo ejecuta solo Supabase Auth, con los permisos justos (sin security definer, como pide Supabase).
revoke all on function public.verificar_captcha_registro(jsonb) from public, anon, authenticated;
revoke all on function captcha.pad(bytea, integer), captcha.hmac(bytea, bytea), captcha.pbkdf2(bytea, bytea, integer)
  from public, anon, authenticated;
grant usage on schema public, captcha to supabase_auth_admin;
grant execute on function public.verificar_captcha_registro(jsonb) to supabase_auth_admin;
grant execute on function captcha.pad(bytea, integer), captcha.hmac(bytea, bytea), captcha.pbkdf2(bytea, bytea, integer)
  to supabase_auth_admin;
grant select on captcha.secret to supabase_auth_admin;
grant select, insert, delete on captcha.used to supabase_auth_admin;

-- RLS: el SQL Editor de Supabase ofrece activarlo en las tablas nuevas. Sin estas políticas el hook no podría leer
-- la clave y daría error 500 en cada registro con captcha. Se activa siempre y solo se deja pasar a Supabase Auth.
alter table captcha.secret enable row level security;
alter table captcha.used enable row level security;
drop policy if exists "auth lee la clave" on captcha.secret;
create policy "auth lee la clave" on captcha.secret for select to supabase_auth_admin using (true);
drop policy if exists "auth gasta los retos" on captcha.used;
create policy "auth gasta los retos" on captcha.used for all to supabase_auth_admin using (true) with check (true);
