import React from 'react';
import ReactMarkdown from 'react-markdown';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { POSTS, type Post } from '../content/blog';
import { findService } from '../content/servicios';
import { isInternalRoute } from '../utils/router';
import ScheduleCallButton from './ScheduleCallButton';
import { PostGrid, formatPostDate } from './HomeSections';
import { PageLayout, PRIMARY_BUTTON, SECONDARY_BUTTON } from './serviceUi';

export const BlogIndexPage: React.FC = () => (
  <PageLayout>
    <section className="py-14 sm:py-20 bg-gradient-to-b from-slate-50 via-white to-white light-tech-grid border-b border-brand-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide font-display">
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" /> BLOG
        </span>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight text-slate-900">Guías para decidir mejor</h1>
        <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
          Respuestas claras a las preguntas que nos hacen los dueños de negocio: páginas web, datos, Power BI y tecnología para el campo.
        </p>
      </div>
    </section>
    <section className="py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <PostGrid posts={POSTS} />
      </div>
    </section>
  </PageLayout>
);

/**
 * Enlaces dentro de un artículo: los internos navegan sin recargar (los intercepta el router);
 * los externos se abren en otra pestaña sin dar acceso a esta página (noopener).
 * react-markdown ya descarta esquemas peligrosos como javascript:.
 */
const MarkdownLink: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement>> = ({ href = '', children }) => {
  const internal = href.startsWith('/') && !href.startsWith('//');
  if (internal) return <a href={href}>{children}</a>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  );
};

export const BlogPostPage: React.FC<{ post: Post }> = ({ post }) => {
  const service = post.service ? findService(post.service) : undefined;
  const others = POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <PageLayout>
      <article>
        <header className="py-12 sm:py-16 bg-gradient-to-b from-slate-50 via-white to-white border-b border-brand-border">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <a href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-emeraldDark">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Blog
            </a>
            <div className="flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span key={t} className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
                  {t}
                </span>
              ))}
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-slate-900 leading-tight">{post.title}</h1>
            <p className="text-lg text-slate-600 leading-relaxed">{post.description}</p>
            <p className="text-sm text-slate-500">
              Atlas Tech Col · <time dateTime={post.date}>{formatPostDate(post.date)}</time> · {post.readMinutes} min de lectura
            </p>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="prose prose-slate prose-lg max-w-none prose-headings:font-display prose-headings:tracking-tight prose-a:text-brand-emeraldDark prose-a:font-semibold prose-strong:text-slate-900">
            <ReactMarkdown components={{ a: MarkdownLink }}>{post.body}</ReactMarkdown>
          </div>

          <aside className="mt-14 rounded-3xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 p-7 sm:p-8 space-y-4">
            <h2 className="font-display font-extrabold text-2xl text-slate-900">¿Quieres aplicarlo en tu negocio?</h2>
            <p className="text-slate-600">Cuéntanos tu caso y te proponemos un primer paso concreto, sin costo.</p>
            <div className="flex flex-wrap gap-3">
              {service && isInternalRoute(`/servicios/${service.slug}`) && (
                <a href={`/servicios/${service.slug}`} className={`${PRIMARY_BUTTON} group`}>
                  Ver {service.name}
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </a>
              )}
              <ScheduleCallButton className={SECONDARY_BUTTON} context={post.title} />
            </div>
          </aside>
        </div>
      </article>

      {others.length > 0 && (
        <section className="pb-16 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display font-extrabold text-2xl text-slate-900 mb-6">Sigue leyendo</h2>
            <PostGrid posts={others} />
          </div>
        </section>
      )}
    </PageLayout>
  );
};
