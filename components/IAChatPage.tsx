import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, RotateCcw, SquarePen, Square } from 'lucide-react';
import Navbar from './Navbar';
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
        className="absolute -inset-1 rounded-full bg-[#2ee59d]/35 blur-md animate-pulse motion-reduce:animate-none"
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

  const composer = (
    <div className="w-full">
      <form
        className="rounded-[28px] border border-[#1f2b26] bg-[#111a16] px-3 pt-2 pb-2 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.6)] transition-colors focus-within:border-[#2ee59d]/60 focus-within:ring-2 focus-within:ring-[#2ee59d]/25"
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
          className="block w-full resize-none border-0 bg-transparent px-3 py-3 text-[16px] leading-relaxed text-[#e6f2ec] placeholder:text-[#8aa197] focus:outline-none focus:ring-0"
        />
        <div className="flex items-center justify-end">
          {busy ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Detener respuesta"
              className="w-10 h-10 rounded-full bg-[#e6f2ec] text-[#050d0a] flex items-center justify-center hover:bg-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2ee59d]"
            >
              <Square size={14} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Enviar mensaje"
              className="w-10 h-10 rounded-full bg-[#2ee59d] text-[#04261a] flex items-center justify-center hover:bg-[#5cf0b6] disabled:bg-[#1c2622] disabled:text-[#5b6f66] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2ee59d]"
            >
              <ArrowUp size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
      <p className="mt-3 text-center text-xs text-[#8aa197]">
        Esmeralda está en prueba y usa modelos gratuitos de terceros. No escribas datos personales.
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050d0a] text-[#e6f2ec] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="relative flex-grow flex flex-col">
        {/* El brillo de la gema: un resplandor esmeralda detrás del contenido, como el de Gemini pero verde. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 transition-opacity duration-700 ${empty ? 'opacity-100' : 'opacity-40'}`}
          style={{ background: 'radial-gradient(60% 50% at 50% 45%, rgba(46,229,157,0.16), rgba(5,13,10,0) 70%)' }}
        />

        {!empty && (
          <div className="z-10 sticky bg-[#050d0a] border-b border-[#1f2b26]" style={{ top: navHeight }}>
            <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <EsmeraldaIcon size={28} />
                <span className="font-display font-bold text-[#e6f2ec]">Esmeralda</span>
                <span className="text-xs text-[#8aa197]">Versión de prueba</span>
              </div>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[#e6f2ec] hover:bg-[#111a16] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2ee59d]"
              >
                <SquarePen size={16} aria-hidden="true" />
                Nueva conversación
              </button>
            </div>
          </div>
        )}

        {empty ? (
          <section className="relative z-10 flex-grow flex flex-col items-center justify-center px-4 sm:px-6 py-12">
            <div className="w-full max-w-3xl flex flex-col items-center text-center">
              <EsmeraldaIcon size={96} />
              <p className="mt-5 text-base sm:text-lg text-[#8aa197]">Hola, soy Esmeralda, la IA de AtlasTechCol.</p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#e6f2ec]">
                ¿Por dónde empezamos?
              </h1>
              <div className="mt-10 w-full">{composer}</div>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-[#1f2b26] bg-[#0c1511] px-4 py-2 text-sm text-[#cfe3d9] hover:border-[#2ee59d]/50 hover:bg-[#111a16] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2ee59d]"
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
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-[#1a2621] px-5 py-3 text-[#e6f2ec]">
                      {m.content}
                    </p>
                  </div>
                ) : (
                  <div key={i} className="flex gap-4">
                    <EsmeraldaIcon size={32} glowing={phase !== 'idle' && i === messages.length - 1} className="mt-0.5" />
                    <div className="min-w-0 flex-1 break-words leading-relaxed text-[#d7e8df] space-y-4 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-white [&_h3]:pt-1 [&_hr]:border-[#1f2b26] [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mt-1.5 [&_li::marker]:text-[#2ee59d] [&_strong]:text-white [&_code]:rounded-md [&_code]:bg-white/10 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em] [&_code]:text-[#a7f3d0] [&_a]:text-[#5cf0b6] [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-white">
                      {renderText(m.content)}
                    </div>
                  </div>
                ),
              )}

              {phase === 'thinking' && (
                <div className="flex items-center gap-4">
                  <EsmeraldaIcon size={32} glowing />
                  <span className="text-sm text-[#8aa197]">Pensando…</span>
                </div>
              )}

              {error && !busy && (
                <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
                  <span className="flex-1 min-w-[12rem]">{error}</span>
                  <button
                    type="button"
                    onClick={retry}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/40 px-3 py-1.5 font-semibold text-rose-50 hover:bg-rose-500/20 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-300"
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Reintentar
                  </button>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="sticky bottom-0 pb-4 pt-6 bg-gradient-to-t from-[#050d0a] via-[#050d0a] to-transparent">{composer}</div>
          </section>
        )}
      </main>
    </div>
  );
};

export default IAChatPage;
