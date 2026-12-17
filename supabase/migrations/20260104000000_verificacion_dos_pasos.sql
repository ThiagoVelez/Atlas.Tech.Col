-- Atlas Tech Col: verificación en dos pasos obligatoria para las conversaciones de Esmeralda.
-- Se ejecuta a mano: Supabase > SQL Editor > pegar este archivo > Run. Es seguro volver a correrlo.
--
-- Política RESTRICTIVA: se suma (con AND) a las políticas que ya limitan cada fila a su dueño. Una sesión
-- abierta solo con la contraseña (aal1) no puede leer ni guardar conversaciones; hace falta el código de
-- la app de autenticación (aal2), igual que en el servidor de Esmeralda (netlify/lib/ia/auth.ts).
-- Antes, en Supabase > Authentication > Multi-Factor, debe estar activado TOTP (viene activado por defecto).

drop policy if exists "conversaciones requieren dos pasos" on public.esmeralda_conversations;
create policy "conversaciones requieren dos pasos"
  on public.esmeralda_conversations
  as restrictive
  for all
  to authenticated
  using ((select auth.jwt() ->> 'aal') = 'aal2')
  with check ((select auth.jwt() ->> 'aal') = 'aal2');
