/**
 * Ventana de confirmación de los estudios (Neón y Acrílico), en lugar del aviso del navegador: se ve
 * con el estilo de la app, y Escape o tocar fuera cancelan. El botón principal recibe el foco.
 */
import React, { useEffect, useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import NeonDialog from './NeonDialog';

type Props = {
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const ConfirmDialog: React.FC<Props> = ({ title, message, confirmLabel, cancelLabel = 'Cancelar', onConfirm, onCancel }) => {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => confirmRef.current?.focus(), []);
  return (
    <NeonDialog label={title} onClose={onCancel}>
      <div className="absolute inset-0" onClick={onCancel} aria-hidden="true" />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
          aria-label="Cerrar"
        >
          <X size={17} />
        </button>
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
          <RotateCcw size={20} />
        </span>
        <h3 className="pr-8 text-base font-bold text-neutral-900">{title}</h3>
        <div className="mt-1.5 text-sm leading-relaxed text-neutral-600">{message}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-10 rounded-lg px-4 text-sm font-semibold text-neutral-700 hover:bg-neutral-100">
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className="h-10 rounded-lg bg-neutral-900 px-4 text-sm font-semibold text-white hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </NeonDialog>
  );
};

export default ConfirmDialog;
