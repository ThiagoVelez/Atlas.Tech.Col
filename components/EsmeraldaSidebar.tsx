import React, { useEffect, useRef } from 'react';
import { LogIn, LogOut, MessageSquare, PanelLeftClose, Settings, SquarePen, Trash2, X } from 'lucide-react';
import { EsmeraldaIcon } from './EsmeraldaPanel';

/** Una conversación de la lista. Hoy solo existe la actual; cuando se guarde el historial, llegarán más. */
export type ConversationSummary = { id: string; title: string };

type Props = {
  /** Escritorio: menú abierto (ancho) o recogido (solo íconos). Celular: menú visible o no. */
  open: boolean;
  onToggle: () => void;
  /** Cierra el menú en celular (fondo, Escape, o al elegir una acción). */
  onCloseMobile: () => void;
  mobileOpen: boolean;
  /** Distancia desde arriba: el alto real de la barra de navegación del sitio. */
  top: number;
  onNewChat: () => void;
  conversations: ConversationSummary[];
  activeId: string | null;
  /** Abrir una conversación guardada (solo con sesión). */
  onSelect?: (id: string) => void;
  /** Borrar una conversación guardada (solo con sesión). */
  onDelete?: (id: string) => void;
  /** Cuentas: null = no están activadas en el sitio; email null = visitante sin sesión. */
  account?: { email: string | null; onSignOut: () => void } | null;
  /** Celular: a dónde vuelve el foco al cerrar el menú (el botón que lo abrió). */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
};

const itemBase =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-heading transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark';

/**
 * Menú lateral de Esmeralda. En escritorio se abre y se recoge a una franja de íconos; en celular sale
 * desde la izquierda sobre el chat. Tiene la conversación nueva, el historial y la configuración.
 */
const EsmeraldaSidebar: React.FC<Props> = ({
  open,
  onToggle,
  onCloseMobile,
  mobileOpen,
  top,
  onNewChat,
  conversations,
  activeId,
  onSelect,
  onDelete,
  account,
  returnFocusTo,
}) => {
  const settingsRef = useRef<HTMLDialogElement>(null);
  const closeMobileRef = useRef<HTMLButtonElement>(null);

  const drawerRef = useRef<HTMLElement>(null);
  const wasMobileOpen = useRef(false);

  // En celular, al abrir el menú el foco pasa a él (teclado y lectores de pantalla). Al cerrarlo vuelve al
  // botón que lo abrió, salvo que una acción ya lo haya llevado a otro lado (por ejemplo, al escribir).
  useEffect(() => {
    if (mobileOpen) closeMobileRef.current?.focus();
    else if (wasMobileOpen.current) {
      const active = document.activeElement;
      if (!active || active === document.body || drawerRef.current?.contains(active)) returnFocusTo?.current?.focus();
    }
    wasMobileOpen.current = mobileOpen;
  }, [mobileOpen, returnFocusTo]);

  // Mientras está abierto en celular, Tab da la vuelta dentro del menú en vez de irse al chat de atrás.
  const keepFocusInside = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab') return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // En celular, Escape cierra el menú.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !settingsRef.current?.open) onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const newChat = () => {
    onNewChat();
    onCloseMobile();
  };

  // Recogido solo aplica en escritorio: en celular el menú siempre se ve completo.
  const collapsed = !open && !mobileOpen;

  const content = (expanded: boolean, mobile: boolean) => (
    <div className="flex h-full flex-col gap-1 p-3">
      <div className={`flex items-center ${expanded ? 'justify-between' : 'justify-center'} pb-2`}>
        {expanded && (
          <div className="flex min-w-0 items-center gap-2.5 pl-1">
            <EsmeraldaIcon size={28} />
            <div className="min-w-0 leading-tight">
              <p className="font-display font-bold text-brand-heading">Esmeralda</p>
              <p className="text-xs text-brand-muted">Versión de prueba</p>
            </div>
          </div>
        )}
        {mobile ? (
          <button
            ref={closeMobileRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú de Esmeralda"
            className="rounded-full p-2 text-brand-body transition-colors hover:bg-white hover:text-brand-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
          >
            <X size={20} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls="esmeralda-menu"
            aria-label={open ? 'Recoger menú de Esmeralda' : 'Abrir menú de Esmeralda'}
            title={open ? 'Recoger menú' : 'Abrir menú'}
            className="rounded-full p-2 text-brand-body transition-colors hover:bg-white hover:text-brand-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
          >
            {/* Recogido, el botón para abrir es el ícono de Esmeralda. */}
            {open ? <PanelLeftClose size={20} aria-hidden="true" /> : <EsmeraldaIcon size={24} />}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={newChat}
        title={expanded ? undefined : 'Nueva conversación'}
        aria-label={expanded ? undefined : 'Nueva conversación'}
        className={`${itemBase} ${expanded ? '' : 'justify-center px-0'}`}
      >
        <SquarePen size={18} aria-hidden="true" className="shrink-0" />
        {expanded && 'Nueva conversación'}
      </button>

      {expanded && (
        <nav aria-label="Historial de conversaciones" className="mt-4 min-h-0 flex-1 overflow-y-auto">
          <h2 className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">Historial</h2>
          {conversations.length > 0 && (
            <ul className="space-y-0.5">
              {conversations.map((c) => {
                const current = c.id === activeId;
                const rowClass = `flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                  current ? 'bg-brand-emeraldLight font-semibold text-brand-heading' : 'text-brand-body'
                }`;
                const label = (
                  <>
                    <MessageSquare size={16} aria-hidden="true" className="shrink-0 text-brand-emeraldDark" />
                    <span className="truncate">{c.title}</span>
                  </>
                );
                return (
                  <li key={c.id} className="group flex items-center gap-0.5">
                    {onSelect ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(c.id);
                          onCloseMobile();
                        }}
                        aria-current={current ? 'true' : undefined}
                        className={`${rowClass} text-left hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark`}
                      >
                        {label}
                      </button>
                    ) : (
                      <span aria-current={current ? 'true' : undefined} className={rowClass}>
                        {label}
                      </span>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(c.id)}
                        aria-label={`Borrar la conversación: ${c.title}`}
                        className="shrink-0 rounded-full p-2 text-brand-muted hover:bg-white hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="px-3 pt-2 text-xs leading-relaxed text-brand-muted">
            {account?.email
              ? 'Tus conversaciones se guardan en tu cuenta.'
              : account
                ? 'Sin cuenta las conversaciones se borran al recargar. Inicia sesión para guardarlas.'
                : 'Por ahora las conversaciones no se guardan: se borran al recargar la página.'}
          </p>
        </nav>
      )}
      {!expanded && <div className="flex-1" />}

      {account && (
        account.email ? (
          <div className="space-y-0.5">
            {expanded && <p className="truncate px-3 text-xs text-brand-muted" title={account.email}>{account.email}</p>}
            <button
              type="button"
              onClick={account.onSignOut}
              title={expanded ? undefined : 'Cerrar sesión'}
              aria-label={expanded ? undefined : 'Cerrar sesión'}
              className={`${itemBase} ${expanded ? '' : 'justify-center px-0'}`}
            >
              <LogOut size={18} aria-hidden="true" className="shrink-0" />
              {expanded && 'Cerrar sesión'}
            </button>
          </div>
        ) : (
          <a
            href="/cuenta"
            title={expanded ? undefined : 'Iniciar sesión'}
            aria-label={expanded ? undefined : 'Iniciar sesión'}
            className={`${itemBase} ${expanded ? '' : 'justify-center px-0'}`}
          >
            <LogIn size={18} aria-hidden="true" className="shrink-0" />
            {expanded && 'Iniciar sesión'}
          </a>
        )
      )}

      <button
        type="button"
        onClick={() => settingsRef.current?.showModal()}
        title={expanded ? undefined : 'Configuración'}
        aria-label={expanded ? undefined : 'Configuración'}
        className={`${itemBase} ${expanded ? '' : 'justify-center px-0'}`}
      >
        <Settings size={18} aria-hidden="true" className="shrink-0" />
        {expanded && 'Configuración'}
      </button>
    </div>
  );

  return (
    <>
      {/* Escritorio: columna fija a la izquierda, debajo de la barra de navegación. */}
      <aside
        id="esmeralda-menu"
        aria-label="Menú de Esmeralda"
        className={`relative z-20 hidden shrink-0 border-r border-brand-border bg-brand-surfaceSubtle transition-[width] duration-200 motion-reduce:transition-none lg:block ${
          collapsed ? 'w-[68px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky" style={{ top, height: `calc(100dvh - ${top}px)` }}>
          {content(!collapsed, false)}
        </div>
      </aside>

      {/* Celular y tableta: el menú sale desde la izquierda sobre el chat. */}
      <div className="lg:hidden">
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className={`fixed inset-x-0 bottom-0 z-40 bg-brand-dark/30 transition-opacity duration-200 motion-reduce:transition-none ${
            mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
          style={{ top }}
        />
        <aside
          ref={drawerRef}
          aria-label="Menú de Esmeralda"
          inert={!mobileOpen}
          onKeyDown={keepFocusInside}
          className={`fixed bottom-0 left-0 z-40 w-[min(85vw,300px)] border-r border-brand-border bg-brand-surfaceSubtle shadow-xl transition-transform duration-200 motion-reduce:transition-none ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          style={{ top }}
        >
          {content(true, true)}
        </aside>
      </div>

      <dialog
        ref={settingsRef}
        aria-labelledby="esmeralda-config-titulo"
        className="w-[min(92vw,440px)] rounded-3xl border border-brand-border bg-white p-0 text-brand-body shadow-2xl backdrop:bg-brand-dark/40"
        onClick={(e) => {
          // Un clic en el fondo (fuera de la tarjeta) cierra la ventana.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 id="esmeralda-config-titulo" className="font-display text-xl font-bold text-brand-heading">
              Configuración
            </h2>
            <button
              type="button"
              onClick={() => settingsRef.current?.close()}
              aria-label="Cerrar configuración"
              className="rounded-full p-2 text-brand-body transition-colors hover:bg-brand-surfaceSubtle hover:text-brand-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <dl className="mt-5 space-y-4 text-sm leading-relaxed">
            <div className="rounded-2xl bg-brand-surfaceSubtle p-4">
              <dt className="font-semibold text-brand-heading">Privacidad</dt>
              <dd className="mt-1">
                {account?.email
                  ? 'Como tienes sesión iniciada, tus conversaciones se guardan en tu cuenta y solo tú puedes verlas; puedes borrarlas desde el historial. '
                  : 'Sin sesión, este sitio no guarda tus conversaciones: viven en esta pestaña y se borran al recargar. '}
                Para responder, tus mensajes se envían a un modelo de IA de un tercero, por eso no escribas datos
                personales. Si activas la búsqueda en internet, tu pregunta también se envía al buscador (Tavily o
                Wikipedia).
              </dd>
            </div>
            <div className="rounded-2xl bg-brand-surfaceSubtle p-4">
              <dt className="font-semibold text-brand-heading">Sobre Esmeralda</dt>
              <dd className="mt-1">
                Es la IA de AtlasTechCol, en versión de prueba. Usa modelos gratuitos de terceros, así que a veces puede
                tardar o estar ocupada.
              </dd>
            </div>
          </dl>
          <p className="mt-5 text-xs text-brand-muted">Pronto habrá más opciones aquí.</p>
        </div>
      </dialog>
    </>
  );
};

export default EsmeraldaSidebar;
