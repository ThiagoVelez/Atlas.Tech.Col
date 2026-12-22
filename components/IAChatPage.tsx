import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Globe, Plus, RotateCcw, SquarePen, Square, X } from 'lucide-react';
import Navbar from './Navbar';
import EsmeraldaSidebar from './EsmeraldaSidebar';
import EsmeraldaSources from './EsmeraldaSources';
import IAAccesoRequerido from './IAAccesoRequerido';
import { streamChat, type ChatMessage } from '../utils/ia/chatClient';
import LevelPicker, { useLevel } from './LevelPicker';
import { renderText } from '../utils/ia/renderText';
import { supabase } from '../utils/supabase';
import { useAuth } from '../utils/useAuth';
import UsageMeter from './UsageMeter';
import {
  deleteConversation,
  listConversations,
  loadConversation,
  newConversationId,
  saveConversation,
  titleFrom,
  type ConversationSummary,
} from '../utils/ia/conversations';

const SUGGESTIONS = [
  '¿Qué servicios ofrece Atlas Tech Col?',
  'Ayúdame a planear la página web de mi negocio',
  'Explícame qué es un ATS',
];

type Phase = 'idle' | 'searching' | 'thinking' | 'writing';

type Sources = { provider: 'tavily' | 'wikipedia' | 'none'; items: { title: string; url: string }[] };
/** Un mensaje de la página: lo que va al servidor más las fuentes, que solo se muestran. */
type UIMessage = ChatMessage & { sources?: Sources };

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

/**
 * Chat con Esmeralda, la IA de AtlasTechCol. Solo para cuentas: la conversación se guarda en la cuenta
 * (Supabase) y el menú lateral muestra el historial. El servidor exige además la sesión en cada mensaje.
 */
const EsmeraldaChat: React.FC = () => {
  const [messages, setMessages] = useState<UIMessage[]>([]);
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
  const [conversationId, setConversationId] = useState(newConversationId);
  // Historial guardado (solo con sesión). Sin sesión, la lista se arma con la conversación actual.
  const { user } = useAuth();
  // Token de la sesión para el contador de uso (se renueva cuando Supabase renueva la sesión).
  const [usageToken, setUsageToken] = useState<string | null>(null);
  useEffect(() => {
    if (!supabase || !user) return setUsageToken(null);
    void supabase.auth.getSession().then(({ data }) => setUsageToken(data.session?.access_token ?? null));
  }, [user]);
  const [saved, setSaved] = useState<ConversationSummary[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const userId = user?.id ?? null;
  // Botón +: modo de búsqueda en internet (dura toda la conversación hasta quitarlo).
  const [searchMode, setSearchMode] = useState(false);
  const [level, setLevel] = useLevel();
  const [plusOpen, setPlusOpen] = useState(false);
  const plusRef = useRef<HTMLDivElement>(null);
  const searchItemRef = useRef<HTMLButtonElement>(null);
  const plusButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Al iniciar o cerrar sesión se carga o se limpia el historial de esa cuenta.
  useEffect(() => {
    setSaved([]);
    if (!supabase || !userId) return;
    let active = true;
    listConversations(supabase)
      .then((list) => active && setSaved(list))
      .catch(() => active && setNotice('No pudimos cargar tu historial.'));
    return () => {
      active = false;
    };
  }, [userId]);

  /** Guarda la conversación en la cuenta; si falla, la conversación sigue en pantalla y se avisa. */
  const persist = async (id: string, conversation: UIMessage[]) => {
    if (!supabase || !userId || !conversation.length) return;
    try {
      await saveConversation(supabase, id, conversation);
      const title = titleFrom(conversation);
      setSaved((list) => [{ id, title }, ...list.filter((c) => c.id !== id)]);
    } catch {
      setNotice('No pudimos guardar esta conversación en tu cuenta.');
    }
  };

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

  // El menú del + se cierra con Escape (el foco vuelve al +), con un clic afuera o al salir con Tab;
  // al abrirlo, el foco va a su opción.
  useEffect(() => {
    if (!plusOpen) return;
    searchItemRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!plusRef.current?.contains(e.target as Node)) setPlusOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlusOpen(false);
        plusButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [plusOpen]);

  const run = async (conversation: UIMessage[]) => {
    setError(null);
    setNotice(null);
    const id = conversationId;
    setPhase(searchMode ? 'searching' : 'thinking');
    followRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    let answer = '';
    let sources: Sources | undefined;

    // El token se pide justo antes de enviar: supabase-js lo renueva si estaba por vencer.
    const { data: sessionData } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
    const accessToken = sessionData.session?.access_token;

    await streamChat(conversation, {
      signal: controller.signal,
      accessToken,
      search: searchMode,
      level,
      onEvent: (event) => {
        if (event.type === 'sources') {
          sources = { provider: event.provider, items: event.items };
          if (!answer) setPhase('thinking');
        } else if (event.type === 'reasoning') {
          if (!answer) setPhase('thinking');
        } else if (event.type === 'content') {
          answer += event.text;
          setPhase('writing');
          setMessages([...conversation, { role: 'assistant', content: answer, ...(sources ? { sources } : {}) }]);
        } else if (event.type === 'error') {
          setError(event.message);
        }
      },
    });

    abortRef.current = null;
    setPhase('idle');
    inputRef.current?.focus();
    // Con sesión, se guarda la pregunta y la respuesta (aunque la respuesta haya quedado incompleta).
    if (userId) void persist(id, answer ? [...conversation, { role: 'assistant', content: answer, ...(sources ? { sources } : {}) }] : conversation);
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const conversation: UIMessage[] = [...messages, { role: 'user', content }];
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
    setSearchMode(false);
    setPlusOpen(false);
    setNotice(null);
    setConversationId(newConversationId());
    inputRef.current?.focus();
  };

  const openSaved = async (id: string) => {
    if (!supabase || busy || id === conversationId) return;
    abortRef.current?.abort();
    try {
      const loaded = await loadConversation(supabase, id);
      setMessages(loaded);
      setConversationId(id);
      setError(null);
      setNotice(null);
      setDraft('');
      setSearchMode(false);
      followRef.current = true;
    } catch {
      setNotice('No pudimos abrir esa conversación.');
    }
  };

  const removeSaved = async (id: string) => {
    if (!supabase || busy) return;
    try {
      await deleteConversation(supabase, id);
      setSaved((list) => list.filter((c) => c.id !== id));
      if (id === conversationId) reset();
    } catch {
      setNotice('No pudimos borrar esa conversación.');
    }
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    reset();
  };

  // El título de la conversación es el comienzo de la primera pregunta.
  const firstQuestion = messages.find((m) => m.role === 'user')?.content.trim();
  const current: ConversationSummary[] = firstQuestion ? [{ id: conversationId, title: titleFrom(messages) }] : [];
  // Con sesión: lo guardado, más la conversación actual si aún no se guardó.
  const conversations = userId ? [...current.filter((c) => !saved.some((s) => s.id === c.id)), ...saved] : current;

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(draft);
    }
  };

  const composer = (
    <div className="w-full">
      <form
        className="flex items-end gap-2 rounded-[28px] border border-brand-border bg-brand-surfaceSubtle py-2 pl-2 pr-2 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)] transition-colors focus-within:border-brand-emeraldDark/50 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-emerald/20"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label htmlFor="ia-mensaje" className="sr-only">
          Escribe tu mensaje para Esmeralda
        </label>
        {/* Botón + con las funciones extra; por ahora, la búsqueda en internet. */}
        <div
          ref={plusRef}
          // Solo al pasar el foco a otro elemento (Tab). Con relatedTarget nulo (toque en celular, donde los
          // botones no reciben foco) no se cierra: el clic afuera ya lo maneja el listener de abajo.
          onBlur={(e) => {
            const next = e.relatedTarget as Node | null;
            if (plusOpen && next && !e.currentTarget.contains(next)) setPlusOpen(false);
          }}
          className="relative flex shrink-0 items-center gap-1.5"
        >
          <button
            ref={plusButtonRef}
            type="button"
            onClick={() => setPlusOpen((v) => !v)}
            aria-label="Más opciones"
            aria-haspopup="menu"
            aria-expanded={plusOpen}
            aria-controls="ia-mas-opciones"
            className="w-10 h-10 rounded-full flex items-center justify-center text-brand-body hover:bg-white hover:text-brand-heading transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
          >
            <Plus size={20} aria-hidden="true" />
          </button>
          {plusOpen && (
            <div
              id="ia-mas-opciones"
              role="menu"
              aria-label="Más opciones"
              className="absolute bottom-full left-0 z-40 mb-2 w-64 rounded-2xl border border-brand-border bg-white p-1.5 shadow-xl"
            >
              <button
                ref={searchItemRef}
                type="button"
                role="menuitemcheckbox"
                aria-checked={searchMode}
                onClick={() => {
                  setSearchMode((v) => !v);
                  setPlusOpen(false);
                  inputRef.current?.focus();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-brand-heading hover:bg-brand-surfaceSubtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
              >
                <Globe size={18} aria-hidden="true" className="shrink-0 text-brand-emeraldDark" />
                <span className="flex-1">Búsqueda en internet</span>
                {searchMode && <Check size={16} aria-hidden="true" className="shrink-0 text-brand-emeraldDark" />}
              </button>
            </div>
          )}
          {searchMode && (
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-emeraldLight pl-2.5 pr-1 text-sm font-semibold text-emerald-800">
              <Globe size={14} aria-hidden="true" />
              {/* En celular solo el globo, para dejarle espacio al texto. */}
              <span className="hidden sm:inline">Búsqueda</span>
              <button
                type="button"
                onClick={() => setSearchMode(false)}
                aria-label="Quitar búsqueda en internet"
                className="rounded-full p-1 hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          )}
        </div>
        <textarea
          id="ia-mensaje"
          ref={inputRef}
          rows={1}
          value={draft}
          maxLength={4000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          // Con la búsqueda activa el texto es más corto: en celular, al lado de la pastilla, cabe en una línea.
          placeholder={searchMode ? 'Busca en internet' : 'Pregúntale a Esmeralda'}
          className="block min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-[16px] leading-relaxed text-brand-heading placeholder:text-brand-muted focus:outline-none focus:ring-0"
        />
        {/* El nivel y el botón van en la misma fila que el texto y bajan con él cuando el mensaje crece. */}
        <div className="flex shrink-0 items-center gap-1">
          <LevelPicker level={level} onChange={setLevel} disabled={busy} />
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
          returnFocusTo={menuButtonRef}
          open={menuOpen}
          onToggle={() => setMenuOpen((v) => !v)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={closeMobileMenu}
          top={navHeight}
          onNewChat={reset}
          conversations={conversations}
          activeId={conversations.some((c) => c.id === conversationId) ? conversationId : null}
          onSelect={userId ? openSaved : undefined}
          onDelete={userId ? removeSaved : undefined}
          account={supabase ? { email: user?.email ?? null, onSignOut: signOut } : null}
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
            ref={menuButtonRef}
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menú de Esmeralda"
            aria-expanded={mobileMenuOpen}
            className="rounded-full p-2.5 text-brand-body bg-white/80 backdrop-blur hover:bg-brand-surfaceSubtle hover:text-brand-heading transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
          >
            <EsmeraldaIcon size={24} />
          </button>
          <div className="flex items-center gap-1.5">
          <UsageMeter tool="chat" accessToken={usageToken} />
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
        </div>
        {/* Escritorio: el contador de uso arriba a la derecha. */}
        <div className="pointer-events-none sticky z-30 hidden h-0 justify-end px-4 lg:flex" style={{ top: navHeight }}>
          <div className="pointer-events-auto pt-3">
            <UsageMeter tool="chat" accessToken={usageToken} />
          </div>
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
                    <div className="min-w-0 flex-1 space-y-4">
                      <div className="min-w-0 flex-1 break-words leading-relaxed text-brand-body space-y-4 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-brand-heading [&_h3]:pt-1 [&_hr]:border-brand-border [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mt-1.5 [&_li::marker]:text-brand-emeraldDark [&_strong]:text-brand-heading [&_code]:rounded-md [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em] [&_code]:text-emerald-800 [&_a]:text-brand-emeraldDark [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-emerald-800">
                        {renderText(m.content, m.sources ? { allowedLinks: m.sources.items.map((item) => item.url) } : {})}
                      </div>
                      {m.sources && <EsmeraldaSources provider={m.sources.provider} items={m.sources.items} />}
                    </div>
                  </div>
                ),
              )}

              {(phase === 'thinking' || phase === 'searching') && (
                <div className="flex items-center gap-4">
                  <EsmeraldaIcon size={32} glowing />
                  <span className="text-sm text-brand-muted">{phase === 'searching' ? 'Buscando en internet…' : 'Pensando…'}</span>
                </div>
              )}

              {notice && (
                <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {notice}
                </p>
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
              {/* El margen deja el final por encima de la barra de escribir, que queda fija abajo. */}
              <div ref={endRef} className="scroll-mb-48" />
            </div>

            <div className="sticky bottom-0 pb-4 pt-6 bg-gradient-to-t from-white via-white to-transparent">{composer}</div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
};

/** Puerta de /ia: sin sesión muestra la invitación a registrarse; con sesión, el chat. */
const IAChatPage: React.FC = () => {
  const { user, loading } = useAuth();
  if (!supabase) return <IAAccesoRequerido accountsEnabled={false} />;
  if (loading) return <IAAccesoRequerido loading />;
  if (!user) return <IAAccesoRequerido />;
  return <EsmeraldaChat />;
};

export default IAChatPage;
