import React from 'react';
import { CheckCircle2, Coffee, Download, ExternalLink, Github, Monitor, ShieldCheck } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { useDesktopApps } from '../utils/useDesktopApps';
import { downloadUrl, releasePageUrl, type DesktopApp, type DownloadFile } from '../content/descargas';

const FileRow: React.FC<{ app: DesktopApp; file: DownloadFile; primary: boolean }> = ({ app, file, primary }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-brand-border bg-white">
    <div className="min-w-0">
      <p className="font-bold text-slate-900">
        {file.os} <span className="font-medium text-slate-500">· {file.format}</span>
      </p>
      <p className="text-xs text-slate-500 mt-0.5">{file.size}</p>
    </div>
    <a
      href={downloadUrl(app, file)}
      rel="noopener"
      className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-colors shrink-0 ${
        primary
          ? 'bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald'
          : 'bg-white text-slate-800 border border-brand-border hover:border-brand-emerald'
      }`}
    >
      <Download size={16} aria-hidden="true" />
      Descargar para {file.os}
    </a>
  </div>
);

const AppCard: React.FC<{ app: DesktopApp }> = ({ app }) => (
  <article className="rounded-3xl border border-brand-border bg-slate-50/60 shadow-card-soft overflow-hidden">
    <div className="grid lg:grid-cols-[1fr_1.1fr]">
      <div className="p-6 sm:p-8 bg-slate-900 text-slate-200 flex flex-col gap-5">
        <div className="flex items-center gap-4">
          {app.icon ? (
            <img src={app.icon} alt="" width={64} height={64} className="w-16 h-16 shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-glow-emerald shrink-0">
              <Coffee size={32} className="text-white" aria-hidden="true" />
            </div>
          )}
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-white">{app.name}</h2>
            <p className="text-sm text-slate-400">
              Versión {app.version}
              {app.stage ? ` ${app.stage}` : ''} · {app.releasedAt}
            </p>
          </div>
        </div>
        <p className="font-semibold text-white">{app.tagline}</p>
        <p className="text-sm leading-relaxed text-slate-300">{app.description}</p>
        <ul className="space-y-2 text-sm">
          {app.features.map((f) => (
            <li key={f} className="flex gap-2">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
          {app.stack.map((s) => (
            <span key={s} className="px-2.5 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/20 text-emerald-200 text-xs font-semibold">
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="p-6 sm:p-8 flex flex-col gap-4">
        <p className="inline-flex items-center gap-2 text-sm text-slate-600">
          <Monitor size={16} className="text-brand-emerald" aria-hidden="true" />
          Requisitos: {app.requirements}
        </p>

        {app.stage && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
            Es una versión <strong>{app.stage}</strong>: ya se puede usar, pero puede tener errores. Si encuentras uno,{' '}
            <a href="/contacto" className="font-bold underline underline-offset-2">cuéntanos</a>.
          </p>
        )}

        <div className="space-y-3">
          {app.files.map((file, i) => (
            <FileRow key={file.fileName} app={app} file={file} primary={i === 0} />
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 space-y-2">
          <p className="flex items-center gap-2 font-bold text-slate-800">
            <ShieldCheck size={16} className="text-brand-emerald" aria-hidden="true" />
            Si Windows muestra “Windows protegió su PC”
          </p>
          <p>
            Aparece porque el instalador todavía no tiene firma digital, no porque tenga un virus. Haz clic en{' '}
            <strong>Más información</strong> y luego en <strong>Ejecutar de todas formas</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <a href={releasePageUrl(app)} rel="noopener" className="inline-flex items-center gap-1.5 text-brand-emeraldDark hover:underline">
            <ExternalLink size={14} aria-hidden="true" />
            Notas de esta versión
          </a>
          <a href={`${app.repo}/releases`} rel="noopener" className="inline-flex items-center gap-1.5 text-brand-emeraldDark hover:underline">
            <Github size={14} aria-hidden="true" />
            Código y versiones anteriores
          </a>
        </div>
      </div>
    </div>
  </article>
);

export const DescargasPage: React.FC = () => {
  // Versión, fecha e instaladores salen del último Release de GitHub (se actualizan solos).
  const apps = useDesktopApps();
  return (
  <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans overflow-x-clip">
    <Navbar />

    <main className="flex-grow">
      <section className="py-14 lg:py-20 bg-gradient-to-b from-slate-50 via-white to-white light-tech-grid border-b border-brand-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <p className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 tracking-wide shadow-sm font-display">
            <Download size={14} className="text-brand-emerald" aria-hidden="true" />
            APPS DE ESCRITORIO
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Descarga nuestras apps para PC
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Aplicaciones de Atlas Tech Col para instalar en tu computador. Son gratis y funcionan sin internet.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        {apps.map((app) => (
          <AppCard key={app.id} app={app} />
        ))}
        <p className="text-center text-sm text-slate-500">
          Los instaladores se descargan desde GitHub, donde también está el código de cada app.
        </p>
      </section>
    </main>

    <Footer />
  </div>
  );
};

export default DescargasPage;
