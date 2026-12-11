import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Ventana sobre toda la pantalla (fuera de la caja del editor). Dentro de la caja, en el celular la
 * tapaba la barra de herramientas o quedaba fuera de la vista; aquí siempre queda centrada y visible.
 * Escape cierra y la página de atrás no se desplaza mientras está abierta.
 */
const NeonDialog: React.FC<{ label: string; onClose?: () => void; children: React.ReactNode }> = ({ label, onClose, children }) => {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={label}>
      {children}
    </div>,
    document.body,
  );
};

export default NeonDialog;
