/**
 * Panel de la herramienta Curvas (el neón como vector): qué se puede hacer con el trazo elegido y
 * los botones del nodo elegido (suave o esquina, borrar), menos nodos y listo.
 */
import React from 'react';
import { Check, Minimize2, Spline, Trash2 } from 'lucide-react';
import type { VPath } from '../../../utils/neon/vector';

const btn =
  'inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emerald disabled:opacity-40';

export const CurveEditor: React.FC<{
  path: VPath;
  activeNode: number | null;
  /** La explicación se muestra hasta que se empieza a editar; después el panel queda en una línea. */
  showHint: boolean;
  onCorner: (corner: boolean) => void;
  onDeleteNode: () => void;
  onSimplify: () => void;
  onDone: () => void;
}> = ({ path, activeNode, showHint, onCorner, onDeleteNode, onSimplify, onDone }) => {
  const node = activeNode !== null ? path.nodes[activeNode] : null;
  const minNodes = path.closed ? 3 : 2;
  return (
    <div
      className="absolute left-1/2 bottom-2 -translate-x-1/2 w-[min(97%,40rem)] rounded-xl bg-white/95 backdrop-blur shadow-xl border border-neutral-200 p-2.5 space-y-2"
      role="group"
      aria-label="Editar curvas"
    >
      {showHint && (
        <p className="flex items-start gap-1.5 text-xs text-neutral-600">
          <Spline size={14} className="mt-0.5 shrink-0 text-brand-emerald" aria-hidden />
          <span>
            <b className="text-neutral-800">Arrastra la línea</b> para curvarla (para una S, arrastra un lado hacia arriba y el otro hacia abajo). Toca dos veces la línea para
            agregar un nodo; arrastra los nodos y sus manijas.
          </span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {node ? (
          <>
            <span className="text-xs font-semibold text-neutral-500 mr-0.5">Nodo</span>
            <div className="flex gap-1 p-0.5 bg-neutral-100 rounded-lg" role="group" aria-label="Tipo de nodo">
              <button
                type="button"
                aria-pressed={!node.corner}
                onClick={() => onCorner(false)}
                title="La curva pasa por el nodo sin quiebre; las manijas se mueven juntas"
                className={`${btn} border-transparent ${!node.corner ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white'}`}
              >
                Suave
              </button>
              <button
                type="button"
                aria-pressed={!!node.corner}
                onClick={() => onCorner(true)}
                title="Quiebre en punta; cada manija va por su lado"
                className={`${btn} border-transparent ${node.corner ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white'}`}
              >
                Esquina
              </button>
            </div>
            <button type="button" onClick={onDeleteNode} disabled={path.nodes.length <= minNodes} className={`${btn} border-neutral-300 text-neutral-700 hover:bg-neutral-100`}>
              <Trash2 size={14} /> Borrar nodo
            </button>
          </>
        ) : (
          <span className="text-xs text-neutral-500">{showHint ? 'Toca un nodo (cuadro) para verlo con sus manijas.' : 'Curvas'}</span>
        )}
        <span className="flex-1" />
        <button
          type="button"
          onClick={onSimplify}
          title="Ajusta la curva con menos nodos: queda más lisa"
          className={`${btn} border-neutral-300 text-neutral-700 hover:bg-neutral-100`}
        >
          <Minimize2 size={14} /> Menos nodos
        </button>
        <button type="button" onClick={onDone} className={`${btn} border-brand-emerald bg-brand-emerald text-white`}>
          <Check size={14} /> Listo
        </button>
      </div>
    </div>
  );
};

export default CurveEditor;
