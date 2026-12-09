import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, RotateCcw, Square, Sparkles } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { streamChat, type ChatMessage } from '../utils/ia/chatClient';
import { renderText } from '../utils/ia/renderText';

const SUGGESTIONS = [
  '¿Qué servicios ofrece Atlas Tech Col?',
  'Ayúdame a planear la página web de mi negocio',
  'Explícame qué es un ATS',
];

type Phase = 'idle' | 'thinking' | 'writing';

/** Chat con la IA de AtlasTechCol. La conversación vive solo en memoria: se borra al recargar. */
const IAChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const busy = phase !== 'idle';

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, phase, error]);

  // El campo crece con el texto hasta unas 6 líneas.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
    // La barra de desplazamiento solo aparece cuando el texto pasa del alto máximo.
    el.style.overflowY = el.scrollHeight > 168 ? 'auto' : 'hidden';
  }, [draft]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = async (conversation: ChatMessage[]) => {
    setError(null);
    setPhase('thinking');
    const controller = new AbortController();
    abortRef.current = controller;
    let answer = '';

    await streamChat(conversation, {
      signal: controller.signal,
      onEvent: (event) => {
        if (event.type === 'reasoning') {
          if (!answer) setPhase('thinking');
        } else if (event.type === 'content') {
          answer += event.text;
          setPhase('writing');
          setMessages([...conversation, { role: 'assistant', content: answer }]);
        } else if (event.type === 'error') {
          setError(event.message);
        }
      },
    });

    abortRef.current = null;
    setPhase('idle');
    inputRef.current?.focus();
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const conversation: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(conversation);
    setDraft('');
    void run(conversation);
  };

  const retry = () => {
    // Reenvía la conversación hasta la última pregunta, sin la respuesta incompleta.
    const lastUser = messages.map((m) => m.role).lastIndexOf('user');
    if (lastUser === -1 || busy) return;
    const conversation = messages.slice(0, lastUser + 1);
    setMessages(conversation);
    void run(conversation);
  };

  const stop = () => abortRef.current?.abort();

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setDraft('');
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(draft);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-grow">
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col min-h-[calc(100svh-5rem)]">
          <header className="flex items-center justify-between gap-3 pb-5 border-b border-brand-border">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center">
                <Bot size={22} aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold font-display text-slate-900 leading-tight">IA de AtlasTechCol</h1>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Versión de prueba</p>
              </div>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-700 border border-brand-border hover:border-brand-emerald transition-colors"
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Nueva conversación</span>
                <span className="sm:hidden">Nueva</span>
              </button>
            )}
          </header>

          <div className="flex-grow py-6 space-y-5" aria-live="polite" aria-busy={busy}>
            {messages.length === 0 ? (
              <div className="text-center py-8 sm:py-14">
                <Sparkles size={28} className="mx-auto text-brand-emerald" aria-hidden="true" />
                <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold font-display text-slate-900">¿En qué te ayudo hoy?</h2>
                <p className="mt-2 text-slate-600">Pregúntame lo que quieras o empieza con una de estas ideas.</p>
                <div className="mt-6 grid gap-2.5 sm:grid-cols-3 text-left">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-2xl border border-brand-border bg-white px-4 py-3 text-sm text-slate-700 hover:border-brand-emerald hover:bg-emerald-50/50 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-emerald-600 px-4 py-2.5 text-white">
                      {m.content}
                    </p>
                  </div>
                ) : (
                  <div key={i} className="flex gap-3">
                    <span className="shrink-0 w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center">
                      <Bot size={16} aria-hidden="true" />
                    </span>
                    <div className="ia-text min-w-0 break-words text-slate-800 leading-relaxed space-y-3 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mt-1 [&_strong]:text-slate-900 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:text-[0.9em]">
                      {renderText(m.content)}
                    </div>
                  </div>
                ),
              )
            )}

            {phase === 'thinking' && (
              <div className="flex items-center gap-3 text-slate-500">
                <span className="shrink-0 w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-brand-emerald flex items-center justify-center">
                  <Bot size={16} aria-hidden="true" />
                </span>
                <span className="text-sm font-medium animate-pulse motion-reduce:animate-none">Pensando…</span>
              </div>
            )}

            {error && !busy && (
              <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <span className="flex-1 min-w-[12rem]">{error}</span>
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 font-bold text-rose-800 border border-rose-200 hover:border-rose-400 transition-colors"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Reintentar
                </button>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="sticky bottom-3 rounded-3xl border border-brand-border bg-white p-2 shadow-card-soft focus-within:border-brand-emerald transition-colors"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <div className="flex items-end gap-2">
              <label htmlFor="ia-mensaje" className="sr-only">
                Escribe tu mensaje
              </label>
              <textarea
                id="ia-mensaje"
                ref={inputRef}
                rows={1}
                value={draft}
                maxLength={4000}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Escribe tu mensaje…"
                className="flex-1 resize-none border-0 bg-transparent px-3 py-2.5 text-[16px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0"
              />
              {busy ? (
                <button
                  type="button"
                  onClick={stop}
                  aria-label="Detener respuesta"
                  className="shrink-0 w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center hover:bg-slate-700 transition-colors"
                >
                  <Square size={16} fill="currentColor" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Enviar mensaje"
                  className="shrink-0 w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors"
                >
                  <ArrowUp size={20} aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
          <p className="mt-3 text-center text-xs text-slate-500">
            Versión de prueba con modelos gratuitos de terceros. No escribas datos personales.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default IAChatPage;
