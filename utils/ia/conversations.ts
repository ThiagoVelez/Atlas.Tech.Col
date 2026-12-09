/**
 * Historial de Esmeralda guardado en Supabase para quien tiene sesión. La seguridad la dan las
 * políticas RLS de la tabla (cada usuario solo ve las suyas); aquí solo se arman y limpian las filas.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ChatMessage } from './chatClient';

const TABLE = 'esmeralda_conversations';
export const MAX_TITLE = 60;
const MAX_SAVED_MESSAGES = 100;

export type StoredMessage = ChatMessage & { sources?: { provider: 'tavily' | 'wikipedia' | 'none'; items: { title: string; url: string }[] } };
export type ConversationSummary = { id: string; title: string };

/** Identificador de conversación (uuid); funciona también sin contexto seguro (http en la red local). */
export const newConversationId = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

/** El título es el comienzo de la primera pregunta. */
export const titleFrom = (messages: ChatMessage[]): string => {
  const first = messages.find((m) => m.role === 'user')?.content.replace(/\s+/g, ' ').trim() ?? '';
  if (!first) return 'Conversación';
  return first.length > MAX_TITLE ? `${first.slice(0, MAX_TITLE)}…` : first;
};

/** Deja solo lo que se guarda de cada mensaje y descarta lo que no tenga la forma esperada. */
export const sanitizeMessages = (raw: unknown): StoredMessage[] => {
  if (!Array.isArray(raw)) return [];
  const out: StoredMessage[] = [];
  for (const item of raw.slice(0, MAX_SAVED_MESSAGES)) {
    if (!item || typeof item !== 'object') continue;
    const { role, content, sources } = item as Record<string, any>;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string' || !content) continue;
    const message: StoredMessage = { role, content };
    if (role === 'assistant' && sources && Array.isArray(sources.items) && ['tavily', 'wikipedia', 'none'].includes(sources.provider)) {
      const items = sources.items
        .filter((s: any) => typeof s?.title === 'string' && typeof s?.url === 'string' && /^https?:\/\//i.test(s.url))
        .map((s: any) => ({ title: String(s.title).slice(0, 300), url: String(s.url).slice(0, 2000) }));
      message.sources = { provider: sources.provider, items };
    }
    out.push(message);
  }
  return out;
};

export const listConversations = async (db: SupabaseClient): Promise<ConversationSummary[]> => {
  const { data, error } = await db.from(TABLE).select('id,title').order('updated_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []).map((r: { id: string; title: string }) => ({ id: r.id, title: r.title }));
};

export const loadConversation = async (db: SupabaseClient, id: string): Promise<StoredMessage[]> => {
  const { data, error } = await db.from(TABLE).select('messages').eq('id', id).maybeSingle();
  if (error) throw error;
  return sanitizeMessages(data?.messages);
};

/** Crea o actualiza la conversación (el user_id lo pone la base con auth.uid()). */
export const saveConversation = async (db: SupabaseClient, id: string, messages: StoredMessage[]): Promise<void> => {
  const clean = sanitizeMessages(messages);
  if (!clean.length) return;
  const { error } = await db.from(TABLE).upsert({ id, title: titleFrom(clean), messages: clean }, { onConflict: 'id' });
  if (error) throw error;
};

export const deleteConversation = async (db: SupabaseClient, id: string): Promise<void> => {
  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) throw error;
};
