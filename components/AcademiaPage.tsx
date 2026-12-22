import React from 'react';
import { ArrowRight, BookOpen, CalendarDays, Clock, Mic } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import Picture from './Picture';

const FORMATS = [
  { title: 'Cursos', text: 'Para aprender tecnología paso a paso.', icon: BookOpen },
  { title: 'Charlas', text: 'Temas de tecnología explicados en palabras sencillas.', icon: Mic },
  { title: 'Eventos', text: 'Encuentros para aprender y conocer a otras personas.', icon: CalendarDays },
];

/** Academia Atlas: aviso de "Próximamente" mientras no haya cursos ni eventos publicados. */
const AcademiaPage: React.FC = () => (
  <div className="min-h-screen text-slate-700 flex flex-col font-sans overflow-x-clip">
    <Navbar />

    <main className="flex-grow">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-20 pb-10 sm:pb-14 grid md:grid-cols-[1fr_240px] gap-8 md:gap-12 items-center">
        <div className="text-center md:text-left">
          <span className="pixel-badge inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider">
            <Clock size={14} className="text-brand-emerald" aria-hidden="true" />
            Próximamente
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
            Academia <span className="text-brand-emerald">Atlas</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto md:mx-0">
            Estamos preparando un espacio para compartir lo que sabemos y ayudar a más personas a aprender tecnología.
            Aquí publicaremos nuestros cursos, charlas y eventos.
          </p>
          <a
            href="/contacto"
            className="mt-7 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-emerald text-white hover:bg-emerald-600 shadow-glow-emerald transition-colors"
          >
            Cuéntanos qué quieres aprender
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div className="w-40 sm:w-48 md:w-full mx-auto">
          <Picture
            src="/mascota-atlas.webp"
            sizes="240px"
            alt=""
            className="w-full h-auto mascot-bob"
          />
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24" aria-labelledby="academia-formatos">
        <h2 id="academia-formatos" className="text-2xl font-extrabold font-display text-slate-900 tracking-tight mb-5 text-center md:text-left">
          Qué encontrarás aquí
        </h2>
        <ul className="grid sm:grid-cols-3 gap-4">
          {FORMATS.map(({ title, text, icon: Icon }) => (
            <li key={title} className="rounded-2xl border border-brand-border bg-white p-5">
              <span className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-brand-emerald flex items-center justify-center mb-4">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="font-display font-bold text-slate-900 mb-1">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>

    <Footer />
  </div>
);

export default AcademiaPage;
