/**
 * Uso de la IA en tokens, para el contador de la página (como el de ChatGPT, Gemini o Claude).
 * Se pide a /api/uso al abrir y se actualiza solo con el evento 'usage' que manda cada respuesta.
 */
import { useCallback, useEffect, useState } from 'react';
import { sessionToken } from './session';
import type { UsageSnapshot, UsageTool, UsageWindow } from '../../netlify/lib/ia/tokenQuota';

export type { UsageSnapshot, UsageTool, UsageWindow };

const listeners = new Set<(s: UsageSnapshot) => void>();
const latest = new Map<UsageTool, UsageSnapshot>();

const isWindow = (w: unknown): w is UsageWindow =>
  !!w &&
  typeof w === 'object' &&
  Number.isFinite((w as UsageWindow).used) &&
  Number.isFinite((w as UsageWindow).limit) &&
  (w as UsageWindow).limit > 0 &&
  typeof (w as UsageWindow).resetAt === 'string' &&
  !Number.isNaN(Date.parse((w as UsageWindow).resetAt));

/** El uso llega del servidor, pero se revisa igual antes de mostrarlo. */
export const parseUsage = (raw: unknown): UsageSnapshot | null => {
  const s = raw as UsageSnapshot | null;
  if (!s || typeof s !== 'object' || !['chat', 'ats', 'neon', 'quimica'].includes(s.tool) || !isWindow(s.day)) return null;
  if (s.week !== undefined && !isWindow(s.week)) return null;
  return { tool: s.tool, day: s.day, ...(s.week ? { week: s.week } : {}) };
};

export const publishUsage = (raw: unknown) => {
  const s = parseUsage(raw);
  if (!s) return;
  latest.set(s.tool, s);
  listeners.forEach((l) => l(s));
};

/** Porcentaje usado (0 a 100, entero). */
export const percent = (w: UsageWindow) => Math.max(0, Math.min(100, Math.round((w.used / w.limit) * 100)));

/** El tramo que más se acerca a su tope manda en el círculo. */
export const worstPercent = (s: UsageSnapshot) => Math.max(percent(s.day), s.week ? percent(s.week) : 0);

/** 12.345 -> "12,3 k"; 250.000 -> "250 k". */
export const formatTokens = (n: number) => {
  if (n < 1000) return String(Math.round(n));
  const k = n / 1000;
  return `${k < 100 ? k.toLocaleString('es-CO', { maximumFractionDigits: 1 }) : Math.round(k)} k`;
};

/** "Se restablecerá el jue, 12:00 a.m." en hora de Colombia. */
export const resetLabel = (iso: string) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString('es-CO', { timeZone: 'America/Bogota', weekday: 'short' }).replace('.', '');
  const time = d.toLocaleTimeString('es-CO', { timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit' });
  return `Se restablecerá el ${day}, ${time}`;
};

/** Frase de arriba del panel, como "Vas bien…". */
export const usageSummary = (s: UsageSnapshot) => {
  const p = worstPercent(s);
  const which = s.week && percent(s.week) >= percent(s.day) ? 'de la semana' : 'de hoy';
  if (p >= 100) return `Llegaste al límite ${which}. Podrás seguir cuando se restablezca.`;
  if (p >= 80) return `Te queda poco del uso ${which}. Úsalo con calma hasta que se restablezca.`;
  if (p >= 50) return `Vas a mitad del uso ${which}. Te alcanza, pero ve con medida.`;
  return 'Vas bien. Te queda uso de sobra hasta el próximo restablecimiento.';
};

/** Uso de una herramienta: lo pide al abrir y lo actualiza con cada respuesta. null = sin contador. */
/** Por qué no hay contador, cuando hay sesión: falta configuración, falta la migración o Supabase falló. */
export type UsageOff = 'config' | 'migracion' | 'supabase' | 'red';

export const useUsage = (tool: UsageTool, accessToken?: string | null, enabled = true) => {
  const [usage, setUsage] = useState<UsageSnapshot | null>(() => latest.get(tool) ?? null);
  const [off, setOff] = useState<UsageOff | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      // Cada cuenta tiene su propio uso: sin sesión no hay contador.
      const token = accessToken ?? (await sessionToken());
      if (!token) {
        setOff(null);
        return setUsage(null);
      }
      const res = await fetch(`/api/uso?h=${tool}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = (await res.json().catch(() => ({}))) as { usage?: unknown; reason?: unknown };
      if (res.status === 401) {
        setOff(null);
        return setUsage(null);
      }
      if (!res.ok || !data.usage) {
        const reason = data.reason === 'config' || data.reason === 'migracion' || data.reason === 'supabase' ? data.reason : 'supabase';
        setOff(reason);
        return setUsage(null);
      }
      setOff(null);
      publishUsage(data.usage);
    } catch {
      // Sin conexión: el contador se queda como estaba.
      if (!latest.get(tool)) setOff('red');
    }
  }, [tool, accessToken, enabled]);

  useEffect(() => {
    const onUsage = (s: UsageSnapshot) => {
      if (s.tool !== tool) return;
      setOff(null);
      setUsage(s);
    };
    listeners.add(onUsage);
    void refresh();
    return () => {
      listeners.delete(onUsage);
    };
  }, [tool, refresh]);

  return { usage, off, refresh };
};
