/**
 * Chat con Esmeralda dentro de Neón Studio 3D: describe el cartel y ella lo dibuja en el
 * tablero (sin iniciar sesión). El resultado entra al historial, así que Ctrl+Z lo deshace.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Sparkles, Square } from 'lucide-react';
import { keepMounting } from '../../../utils/neon/acrylic';
import UsageMeter from '../../UsageMeter';
import IALoginGate from '../../IALoginGate';
import { useAuth } from '../../../utils/useAuth';
import { requestNeonDrawing } from '../../../utils/neon/aiClient';
import { isDesignEmpty } from '../../../utils/neon/colors';
import { MAX_PROMPT_CHARS } from '../../../netlify/lib/ia/neon';
import type { NeonEditor } from './useNeonEditor';

type Message = { id: number; from: 'persona' | 'ia'; text: string; error?: boolean };

const EXAMPLES = ['Un hotdog con letras que digan PERRO CALIENTE', 'Una taza de café humeante con la palabra CAFÉ', 'Un corazón rosado con el texto ABIERTO'];

export const NeonChat: React.FC<{ editor: NeonEditor }> = ({ editor }) => {
  const { user } = useAuth();
  const hasContent = !isDesignEmpty(editor.design);
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');
  const [modify, setModify] = useState(hasContent);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (!hasContent) setModify(false);
  }, [hasContent]);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const add = (m: Omit<Message, 'id'>) => setMessages((list) => [...list, { ...m, id: nextId.current++ }]);

  const send = async (text: string) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (clean.length < 3 || busy) return;
    add({ from: 'persona', text: clean });
    setPrompt('');
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const result = await requestNeonDrawing(clean, editor.design, modify && hasContent, { signal: controller.signal });
    abortRef.current = null;
    setBusy(false);
    if (controller.signal.aborted) return add({ from: 'ia', text: 'Cancelado.' });
    if (result.ok) {
      editor.set(keepMounting(editor.design, result.design));
      editor.select(null);
      // Listo para reacomodar las piezas arrastrándolas.
      editor.setTool('seleccionar');
      setModify(true);
      add({ from: 'ia', text: 'Listo, dibujé el cartel. Arrastra cualquier pieza para acomodarla, o pídeme cambios.' });
    } else {
      add({ from: 'ia', text: result.error, error: true });
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-4 pt-4 pb-3 border-b border-neutral-200">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900">
            <Sparkles size={16} className="text-brand-emerald" aria-hidden="true" />
            Esmeralda dibuja por ti
          </h3>
          <UsageMeter tool="neon" />
        </div>
        <p className="mt-1 text-xs text-neutral-500">Arma el cartel con íconos de neón y texto; luego lo ajustas a mano.</p>
      </div>

      {!user ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
          <IALoginGate purpose="diseñar tu cartel">{null}</IALoginGate>
        </div>
      ) : (
      <>
      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-neutral-500">Prueba con:</p>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => send(ex)}
                disabled={busy}
                className="w-full text-left text-xs px-3 py-2 rounded-lg border border-neutral-200 hover:border-brand-emerald hover:bg-emerald-50 text-neutral-700 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.from === 'persona' ? 'flex justify-end' : 'flex justify-start'}>
            <p
              className={`max-w-[88%] text-sm px-3 py-2 rounded-2xl ${
                m.from === 'persona'
                  ? 'bg-neutral-900 text-white rounded-br-md'
                  : m.error
                    ? 'bg-neutral-100 text-neutral-800 border border-neutral-300 rounded-bl-md'
                    : 'bg-emerald-50 text-neutral-800 border border-emerald-200 rounded-bl-md'
              }`}
            >
              {m.text}
            </p>
          </div>
        ))}
        {busy && (
          <p className="flex items-center gap-2 text-xs text-neutral-500">
            <Loader2 size={14} className="animate-spin text-brand-emerald" aria-hidden="true" /> Esmeralda está dibujando…
          </p>
        )}
      </div>

      <form
        className="p-3 border-t border-neutral-200 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(prompt);
        }}
      >
        <label className={`flex items-center gap-2 text-xs ${hasContent ? 'text-neutral-700' : 'text-neutral-400'}`}>
          <input
            type="checkbox"
            checked={modify && hasContent}
            disabled={!hasContent || busy}
            onChange={(e) => setModify(e.target.checked)}
            className="rounded border-neutral-300 text-brand-emerald focus:ring-brand-emerald"
          />
          Modificar el diseño actual
        </label>
        <div className="flex items-end gap-2">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value.slice(0, MAX_PROMPT_CHARS))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(prompt);
              }
            }}
            rows={2}
            maxLength={MAX_PROMPT_CHARS}
            placeholder="Describe el cartel: un hotdog con letras rojas…"
            aria-label="Describe el cartel para Esmeralda"
            className="flex-1 min-w-0 resize-none rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-brand-emerald focus:ring-brand-emerald"
            disabled={busy}
          />
          {busy ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="w-10 h-10 shrink-0 rounded-xl bg-neutral-900 text-white flex items-center justify-center" aria-label="Cancelar">
              <Square size={16} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={prompt.trim().length < 3}
              className="w-10 h-10 shrink-0 rounded-xl bg-brand-emerald text-white flex items-center justify-center disabled:opacity-40"
              aria-label="Enviar a Esmeralda"
            >
              <Send size={16} />
            </button>
          )}
        </div>
        <p className="text-[11px] text-neutral-400 text-right">
          {prompt.length}/{MAX_PROMPT_CHARS}
        </p>
      </form>
      </>
      )}
    </div>
  );
};

export default NeonChat;
