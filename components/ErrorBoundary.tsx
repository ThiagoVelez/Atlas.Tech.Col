import React from 'react';
import { RefreshCw } from 'lucide-react';

type Props = {
  children: React.ReactNode;
  /** Texto del aviso, según dónde ocurra el error. */
  label?: string;
  onClose?: () => void;
  /** true: el aviso se muestra como ventana encima de la página (para herramientas). */
  overlay?: boolean;
  /** Reemplazo propio cuando falla (por ejemplo null dentro de una escena 3D, donde no caben divs). */
  fallback?: React.ReactNode;
};
type State = { failed: boolean };

/**
 * Si una página o herramienta falla al cargar (por ejemplo, sin internet o tras publicar una versión
 * nueva del sitio), muestra un aviso con botón para reintentar en vez de dejar la pantalla en blanco.
 * No muestra detalles técnicos del error al visitante.
 */
class ErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[Atlas] Error al mostrar el contenido:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div
        role="alert"
        className={
          this.props.overlay
            ? 'fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm'
            : 'min-h-[50vh] flex items-center justify-center p-6'
        }
      >
        <div className="max-w-md w-full text-center rounded-3xl border border-brand-border bg-white shadow-card-soft p-8 space-y-4">
          <p className="font-display font-bold text-xl text-slate-900">{this.props.label ?? 'No pudimos cargar esta sección'}</p>
          <p className="text-sm text-slate-600">Revisa tu conexión e inténtalo de nuevo.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" /> Reintentar
            </button>
            {this.props.onClose && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ failed: false });
                  this.props.onClose?.();
                }}
                className="px-5 py-2.5 rounded-xl font-semibold text-sm border border-brand-border text-slate-700 hover:bg-slate-50"
              >
                Cerrar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
