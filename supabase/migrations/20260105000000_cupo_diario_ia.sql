-- Cupo diario de las herramientas de IA públicas (Filtro ATS, Neón IA, Química), compartido por todas
-- las instancias de las funciones de Netlify: el freno por minuto vive en la memoria de cada instancia
-- y no alcanza contra alguien insistente. Solo el servidor (service_role) lo usa; nadie lo lee desde la página.
-- No guarda direcciones IP: la clave es un resumen SHA-256 con el día, que no se puede revertir ni cruzar entre días.

create table if not exists public.ia_daily_usage (
  bucket text not null check (char_length(bucket) between 1 and 120),
  day date not null default (now() at time zone 'utc')::date,
  hits integer not null default 0 check (hits >= 0),
  primary key (bucket, day)
);

alter table public.ia_daily_usage enable row level security;
revoke all on public.ia_daily_usage from public, anon, authenticated;

-- Suma un uso y dice si sigue dentro del cupo. Atómica (una sola sentencia): dos peticiones a la vez no
-- se saltan el tope. De paso borra los días viejos para que la tabla no crezca.
create or replace function public.ia_consume(p_bucket text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  used integer;
begin
  if p_bucket is null or char_length(p_bucket) not between 1 and 120 or p_limit is null or p_limit < 1 then
    return false;
  end if;
  insert into public.ia_daily_usage as u (bucket, day, hits)
    values (p_bucket, (now() at time zone 'utc')::date, 1)
    on conflict (bucket, day) do update set hits = u.hits + 1
    returning hits into used;
  if random() < 0.01 then
    delete from public.ia_daily_usage where day < (now() at time zone 'utc')::date - 2;
  end if;
  return used <= p_limit;
end;
$$;

revoke all on function public.ia_consume(text, integer) from public, anon, authenticated;
grant execute on function public.ia_consume(text, integer) to service_role;
