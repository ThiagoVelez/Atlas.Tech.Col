import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, PanelLeftOpen, RotateCcw, SquarePen, Square } from 'lucide-react';
import Navbar from './Navbar';
import EsmeraldaSidebar from './EsmeraldaSidebar';
import { streamChat, type ChatMessage } from '../utils/ia/chatClient';
import { renderText } from '../utils/ia/renderText';

const SUGGESTIONS = [
  '¿Qué servicios ofrece Atlas Tech Col?',
  'Ayúdame a planear la página web de mi negocio',
  'Explícame qué es un ATS',
];

type Phase = 'idle' | 'thinking' | 'writing';

/** Ícono de Esmeralda. `glowing` lo hace brillar mientras piensa (se apaga si se pide menos movimiento). */
const EsmeraldaIcon: React.FC<{ size: number; glowing?: boolean; className?: string }> = ({ size, glowing, className = '' }) => (
  <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
    {glowing && (
      <span
        aria-hidden="true"
        className="absolute -inset-1 rounded-full bg-brand-emerald/25 blur-md animate-pulse motion-reduce:animate-none"
      />
    )}
    <picture className="relative">
      <source type="image/avif" srcSet={size > 96 ? '/esmeralda-256.avif' : '/esmeralda-96.avif'} />
      <img
        src={size > 96 ? '/esmeralda-256.webp' : '/esmeralda-96.webp'}
        width={size}
        height={size}
        alt=""
        className="block"
        style={{ width: size, height: size }}
      />
    </picture>
  </span>
);

/** Chat con Esmeralda, la IA de AtlasTechCol. La conversación vive solo en memoria: se borra al recargar. */
const IAChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  // Altura real de la barra de navegación: la barra de Esmeralda se pega justo debajo.
  const [navHeight, setNavHeight] = useState(64);
  // Menú lateral: en escritorio arranca abierto; en celular, cerrado hasta que se pida.
  const [menuOpen, setMenuOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Identifica la conversación actual en el historial; cambia con cada conversación nueva.
  const [conversationId, setConversationId] = useState(() => String(Date.now()));

  const busy = phase !== 'idle';
  const empty = messages.length === 0;

  // Solo baja con la respuesta si el lector ya estaba abajo: si subió a releer, no lo arrastra.
  useEffect(() => {
    const onScroll = () => {
      followRef.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (followRef.current) endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, phase, error]);

  // El campo crece con el texto hasta unas 6 líneas; la barra solo aparece si pasa de ahí.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
    el.style.overflowY = el.scrollHeight > 168 ? 'auto' : 'hidden';
  }, [draft]);

  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const observer = new ResizeObserver(() => setNavHeight(header.getBoundingClientRect().height));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = async (conversation: ChatMessage[]) => {
    setError(null);
    setPhase('thinking');
    followRef.current = true;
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

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setDraft('');
    setConversationId(String(Date.now()));
    inputRef.current?.focus();
  };

  // El título de la conversación es el comienzo de la primera pregunta.
  const firstQuestion = messages.find((m) => m.role === 'user')?.content.trim();
  const conversations = firstQuestion
    ? [{ id: conversationId, title: firstQuestion.length > 60 ? `${firstQuestion.slice(0, 60)}…` : firstQuestion }]
    : [];

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(draft);
    }
  };

  const composer = (
    <div className="w-full">
      <form
        className="flex items-end gap-2 rounded-[28px] border border-brand-border bg-brand-surfaceSubtle py-2 pl-5 pr-2 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)] transition-colors focus-within:border-brand-emeraldDark/50 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-emerald/20"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label htmlFor="ia-mensaje" className="sr-only">
          Escribe tu mensaje para Esmeralda
        </label>
        <textarea
          id="ia-mensaje"
          ref={inputRef}
          rows={1}
          value={draft}
          maxLength={4000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Pregúntale a Esmeralda"
          className="block min-w-0 flex-1 resize-none border-0 bg-transparent px-0 py-2 text-[16px] leading-relaxed text-brand-heading placeholder:text-brand-muted focus:outline-none focus:ring-0"
        />
        {/* El botón va en la misma fila que el texto y baja con él cuando el mensaje crece. */}
        <div className="shrink-0">
          {busy ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Detener respuesta"
              className="w-10 h-10 rounded-full bg-brand-heading text-white flex items-center justify-center hover:bg-brand-dark transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emeraldDark"
            >
              <Square size={14} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Enviar mensaje"
              className="w-10 h-10 rounded-full bg-brand-emeraldDark text-white flex items-center justify-center hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emeraldDark"
            >
              <ArrowUp size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
      <p className="mt-3 text-center text-xs text-brand-muted">
        Esmeralda está en prueba y usa modelos gratuitos de terceros. No escribas datos personales.
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-brand-heading flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="relative flex-grow flex">
        <EsmeraldaSidebar
          open={menuOpen}
          onToggle={() => setMenuOpen((v) => !v)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={closeMobileMenu}
          top={navHeight}
          onNewChat={reset}
          conversations={conversations}
          activeId={conversations.length ? conversationId : null}
        />

        <div className="relative flex min-w-0 flex-grow flex-col">
        {/* El brillo de la gema: un resplandor esmeralda detrás del contenido, como el de Gemini pero verde y sobre blanco. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 transition-opacity duration-700 ${empty ? 'opacity-100' : 'opacity-40'}`}
          style={{ background: 'radial-gradient(60% 50% at 50% 45%, rgba(0,210,106,0.12), rgba(255,255,255,0) 70%)' }}
        />

        {/* Celular y tableta: el menú de Esmeralda se abre desde aquí; en escritorio ya está a la izquierda. */}
        <div className="z-30 sticky flex h-12 items-center justify-between px-2 lg:hidden" style={{ top: navHeight }}>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menú de Esmeralda"
            aria-expanded={mobileMenuOpen}
            className="rounded-full p-2.5 text-brand-body bg-white/80 backdrop-blur hover:bg-brand-surfaceSubtle hover:text-brand-heading transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
          >
            <PanelLeftOpen size={20} aria-hidden="true" />
          </button>
          {!empty && (
            <button
              type="button"
              onClick={reset}
              aria-label="Nueva conversación"
              className="rounded-full p-2.5 text-brand-body bg-white/80 backdrop-blur hover:bg-brand-surfaceSubtle hover:text-brand-heading transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
            >
              <SquarePen size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        {empty ? (
          <section className="relative z-10 flex-grow flex flex-col items-center justify-center px-4 sm:px-6 py-12">
            <div className="w-full max-w-3xl flex flex-col items-center text-center">
              <EsmeraldaIcon size={96} />
              <p className="mt-5 text-base sm:text-lg text-brand-muted">Hola, soy Esmeralda, la IA de AtlasTechCol.</p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-medium tracking-tight text-brand-heading">
                ¿Por dónde empezamos?
              </h1>
              <div className="mt-10 w-full">{composer}</div>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-brand-border bg-white px-4 py-2 text-sm text-brand-body hover:border-brand-emeraldDark/40 hover:bg-brand-emeraldLight hover:text-brand-heading transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <section className="relative z-10 flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 flex flex-col">
            <div role="log" aria-live="polite" aria-busy={busy} className="flex-grow py-8 space-y-8">
              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-brand-emeraldLight px-5 py-3 text-brand-heading">
                      {m.content}
                    </p>
                  </div>
                ) : (
                  <div key={i} className="flex gap-4">
                    <EsmeraldaIcon size={32} glowing={phase !== 'idle' && i === messages.length - 1} className="mt-0.5" />
                    <div className="min-w-0 flex-1 break-words leading-relaxed text-brand-body space-y-4 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-brand-heading [&_h3]:pt-1 [&_hr]:border-brand-border [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mt-1.5 [&_li::marker]:text-brand-emeraldDark [&_strong]:text-brand-heading [&_code]:rounded-md [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em] [&_code]:text-emerald-800 [&_a]:text-brand-emeraldDark [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-emerald-800">
                      {renderText(m.content)}
                    </div>
                  </div>
                ),
              )}

              {phase === 'thinking' && (
                <div className="flex items-center gap-4">
                  <EsmeraldaIcon size={32} glowing />
                  <span className="text-sm text-brand-muted">Pensando…</span>
                </div>
              )}

              {error && !busy && (
                <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  <span className="flex-1 min-w-[12rem]">{error}</span>
                  <button
                    type="button"
                    onClick={retry}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-400"
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Reintentar
                  </button>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="sticky bottom-0 pb-4 pt-6 bg-gradient-to-t from-white via-white to-transparent">{composer}</div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
};

export default IAChatPage;
