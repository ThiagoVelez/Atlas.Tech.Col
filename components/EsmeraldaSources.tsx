import React from 'react';
import { Globe } from 'lucide-react';

type Props = {
  provider: 'tavily' | 'wikipedia' | 'none';
  items: { title: string; url: string }[];
};

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/**
 * Fuentes de una respuesta con búsqueda en internet. Salen de la búsqueda real (no del texto del
 * modelo), en el mismo orden que los números [1], [2]… que cita Esmeralda.
 */
const EsmeraldaSources: React.FC<Props> = ({ provider, items }) => {
  if (provider === 'none' || items.length === 0) {
    return (
      <p className="flex items-center gap-2 text-xs text-brand-muted">
        <Globe size={14} aria-hidden="true" className="shrink-0" />
        No se pudo buscar en internet esta vez; la respuesta usa lo que Esmeralda ya sabe.
      </p>
    );
  }
  return (
    <div className="rounded-2xl border border-brand-border bg-brand-surfaceSubtle px-4 py-3">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
        <Globe size={14} aria-hidden="true" />
        Fuentes{provider === 'wikipedia' ? ' (Wikipedia)' : ''}
      </p>
      <ol className="mt-2 space-y-1.5 text-sm">
        {items.map((item, i) => (
          <li key={item.url + i} className="flex min-w-0 gap-2">
            <span className="shrink-0 font-semibold text-brand-emeraldDark">[{i + 1}]</span>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 truncate text-brand-heading underline-offset-2 hover:text-brand-emeraldDark hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-emeraldDark"
            >
              {item.title}
              <span className="ml-1.5 text-xs text-brand-muted">{domainOf(item.url)}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default EsmeraldaSources;
