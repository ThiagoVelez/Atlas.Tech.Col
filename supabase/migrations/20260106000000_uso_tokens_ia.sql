-- Uso de la IA en tokens, como lo cuentan ChatGPT, Gemini o Claude: cuánto lleva cada cuenta de Esmeralda
-- hoy y esta semana, y cada visitante en las herramientas públicas hoy. Lo escribe y lo lee solo el
-- servidor (service_role); la página lo ve por /api/uso. Los visitantes van por un resumen HMAC de su IP.

create table if not exists public.ia_token_usage (
  bucket text not null check (char_length(bucket) between 1 and 120),
  day date not null,
  tokens bigint not null default 0 check (tokens >= 0),
  primary key (bucket, day)
);

alter table public.ia_token_usage enable row level security;
revoke all on public.ia_token_usage from public, anon, authenticated;

-- Suma los tokens de una respuesta al día dado (el servidor lo calcula en hora de Colombia).
create or replace function public.ia_tokens_add(p_bucket text, p_day date, p_tokens integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_bucket is null or char_length(p_bucket) not between 1 and 120 or p_day is null
     or p_tokens is null or p_tokens < 1 or p_tokens > 200000 then
    return;
  end if;
  insert into public.ia_token_usage as u (bucket, day, tokens)
    values (p_bucket, p_day, p_tokens)
    on conflict (bucket, day) do update set tokens = u.tokens + excluded.tokens;
  if random() < 0.01 then
    delete from public.ia_token_usage where day < p_day - 14;
  end if;
end;
$$;

-- Tokens usados desde un día (inclusive): el de hoy y el de la semana salen de aquí.
create or replace function public.ia_tokens_used(p_bucket text, p_since date) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(tokens), 0)::bigint from public.ia_token_usage where bucket = p_bucket and day >= p_since;
$$;

revoke all on function public.ia_tokens_add(text, date, integer) from public, anon, authenticated;
revoke all on function public.ia_tokens_used(text, date) from public, anon, authenticated;
grant execute on function public.ia_tokens_add(text, date, integer) to service_role;
grant execute on function public.ia_tokens_used(text, date) to service_role;
