import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { mfaStep, type MfaStep } from './mfa';

/**
 * Usuario con sesión iniciada y verificación en dos pasos completa (null = visitante), si aún se está
 * leyendo la sesión y, si entró solo con la contraseña, qué le falta (`pending`): vincular la app de
 * autenticación ('enroll') o escribir su código ('verify'). Sin el segundo paso no cuenta como sesión.
 */
export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [pending, setPending] = useState<Exclude<MfaStep, 'ok'> | null>(null);
  const [loading, setLoading] = useState(supabase !== null);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;
    let run = 0;
    const apply = async (sessionUser: User | null) => {
      const mine = ++run;
      if (!sessionUser) {
        setUser(null);
        setPendingUser(null);
        setPending(null);
        setLoading(false);
        return;
      }
      const step = await mfaStep(client);
      if (!active || mine !== run) return;
      setUser(step === 'ok' ? sessionUser : null);
      setPendingUser(step === 'ok' ? null : sessionUser);
      setPending(step === 'ok' ? null : step);
      setLoading(false);
    };
    void client.auth.getSession().then(({ data }) => active && apply(data.session?.user ?? null));
    // El aviso llega dentro de una llamada de Supabase: se sale de ella antes de volver a consultar.
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => active && apply(session?.user ?? null), 0);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return { user, loading, pendingUser, pending };
};
