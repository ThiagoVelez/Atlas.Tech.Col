import { useEffect, useState } from 'react';

/**
 * Devuelve `value` solo cuando deja de cambiar durante `delay` ms. El campo de texto sigue
 * respondiendo al instante; lo que se retrasa es el trabajo caro (filtrar, buscar, pedir a una API).
 * Al borrar el texto (cadena vacía) se aplica de inmediato para que la lista vuelva sin espera.
 */
export const useDebouncedValue = <T,>(value: T, delay = 250): T => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    if (value === '' || value === null || value === undefined) {
      setDebounced(value);
      return;
    }
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
