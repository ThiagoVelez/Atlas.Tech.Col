import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Github, MoveHorizontal, RotateCcw } from 'lucide-react';
import SplitMaskText from './SplitMaskText';
import { COFFEEWORKS_APPS_AT_BUILD, GITHUB_PROJECTS } from '../content/estadisticas';
import { useCoffeeWorksApps } from '../utils/useCoffeeWorksApps';

/* ------------------------------------------------------------------ */
/*  Datos: tomados de los README y del código de cada repositorio.     */
/* ------------------------------------------------------------------ */

type Project = {
  id: string;
  name: string;
  kind: string;
  summary: string;
  highlights: string[];
  stack: string[];
  note?: string;
  repo: string;
  /** Color de acento del proyecto. */
  accent: string;
  /** Versión oscura del acento, para textos sobre blanco. */
  ink: string;
  /** Fondo llamativo que se ve a través de las letras del nombre (text mask). */
  mask: string;
  Mockup: React.FC;
};

/* ------------------------------------------------------------------ */
/*  Maquetas dibujadas con código. Todo se mide en "em" para que       */
/*  escalen con el marco (el tamaño de letra base sale del ancho).     */
/* ------------------------------------------------------------------ */

const WinButtons: React.FC<{ tone?: string }> = ({ tone = 'text-white/50' }) => (
  <span className={`flex items-center gap-[0.9em] text-[0.8em] ${tone}`} aria-hidden="true">
    <span>—</span>
    <span>▢</span>
    <span>✕</span>
  </span>
);

const COFFEE_APPS: { name: string; desc: string; color: string; letter: string }[] = [
  { name: 'CoffeeDoc', desc: 'Documentos', color: '#3b82f6', letter: 'D' },
  { name: 'CoffeeCalc', desc: 'Hojas de cálculo', color: '#22c55e', letter: 'C' },
  { name: 'CoffeeView', desc: 'Presentaciones', color: '#f97316', letter: 'V' },
  { name: 'CoffeePDF', desc: 'Editor de PDF', color: '#ef4444', letter: 'P' },
  { name: 'CoffeePhoto', desc: 'Fotografía', color: '#a855f7', letter: 'F' },
  { name: 'CoffeeVector', desc: 'Ilustración', color: '#ec4899', letter: 'V' },
  { name: 'CoffeeSound', desc: 'Audio', color: '#14b8a6', letter: 'S' },
  { name: 'CoffeeUML', desc: 'Diagramas', color: '#eab308', letter: 'U' },
  { name: 'CoffeeLatex', desc: 'LaTeX', color: '#64748b', letter: 'L' },
];

const CoffeeWorksMockup: React.FC = () => {
  const coffeeWorksApps = useCoffeeWorksApps();
  return (
  <div className="h-full flex flex-col bg-[#0f172a] text-slate-200">
    <div className="flex items-center justify-between px-[1em] py-[0.55em] bg-[#020617] border-b border-white/5">
      <span className="flex items-center gap-[0.5em] text-[0.8em] font-semibold">
        <span className="w-[1.1em] h-[1.1em] rounded-[0.25em] bg-[#10b981]" />
        CoffeeWorks
      </span>
      <WinButtons />
    </div>
    <div className="flex-1 min-h-0 flex">
      <div className="w-[26%] shrink-0 border-r border-white/5 p-[0.8em] space-y-[0.35em] text-[0.72em]">
        {['Inicio', 'Office', 'Multimedia', 'Desarrollador', 'Ilustración'].map((c, i) => (
          <div
            key={c}
            className={`px-[0.6em] py-[0.4em] rounded-[0.4em] truncate ${i === 0 ? 'bg-[#10b981] text-white font-bold' : 'text-white/60'}`}
          >
            {c}
          </div>
        ))}
      </div>
      <div className="flex-1 min-w-0 p-[1em] flex flex-col gap-[0.8em] overflow-hidden">
        <div>
          <p className="font-bold text-[1.05em] leading-tight">Buenos días, listo para crear</p>
          <p className="text-[0.7em] text-white/50">{coffeeWorksApps} aplicaciones, todas sin conexión</p>
        </div>
        <div className="grid grid-cols-3 gap-[0.55em] flex-1 min-h-0 content-start">
          {COFFEE_APPS.map((app) => (
            <div key={app.name} className="rounded-[0.55em] bg-white/[0.04] border border-white/5 p-[0.55em] flex flex-col gap-[0.35em]">
              <span
                className="w-[1.7em] h-[1.7em] rounded-[0.4em] flex items-center justify-center text-[0.75em] font-bold text-white"
                style={{ backgroundColor: app.color }}
              >
                {app.letter}
              </span>
              <span className="text-[0.68em] font-semibold truncate">{app.name}</span>
              <span className="text-[0.58em] text-white/45 truncate">{app.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
  );
};

const TRIAGE = [
  { color: '#dc2626', level: 'Inmediato', time: '0 min', who: 'Pac. 0418' },
  { color: '#f97316', level: 'Muy urgente', time: '10 min', who: 'Pac. 0421' },
  { color: '#eab308', level: 'Urgente', time: '60 min', who: 'Pac. 0415' },
  { color: '#16a34a', level: 'Normal', time: '120 min', who: 'Pac. 0422' },
  { color: '#2563eb', level: 'No urgente', time: '240 min', who: 'Pac. 0419' },
];

const SaludConectaMockup: React.FC = () => (
  <div className="h-full flex flex-col bg-[#f4f7fb] text-slate-800">
    <div className="flex items-center justify-between px-[1em] py-[0.6em] bg-[#0b3b74] text-white">
      <span className="text-[0.82em] font-bold">SaludConecta IPS</span>
      <span className="text-[0.65em] text-white/70">Urgencias</span>
    </div>
    <div className="flex-1 min-h-0 grid grid-cols-[1.15fr_1fr] gap-[0.8em] p-[0.9em]">
      <div className="rounded-[0.6em] bg-white border border-slate-200 p-[0.7em] flex flex-col gap-[0.4em] min-h-0 overflow-hidden">
        <p className="text-[0.72em] font-bold text-slate-500">Triaje Manchester</p>
        {TRIAGE.map((t) => (
          <div key={t.level} className="flex items-center gap-[0.5em] rounded-[0.4em] bg-slate-50 pr-[0.5em] overflow-hidden">
            <span className="w-[0.35em] self-stretch" style={{ backgroundColor: t.color }} />
            <span className="flex-1 min-w-0 py-[0.35em]">
              <span className="block text-[0.68em] font-semibold truncate">{t.level}</span>
              <span className="block text-[0.58em] text-slate-500 truncate">{t.who}</span>
            </span>
            <span className="text-[0.6em] font-bold" style={{ color: t.color }}>{t.time}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-[0.7em] min-h-0">
        <div className="rounded-[0.6em] bg-red-50 border border-red-200 p-[0.7em]">
          <p className="text-[0.72em] font-bold text-red-700">Fórmula bloqueada</p>
          <p className="text-[0.62em] text-red-900/80 leading-snug mt-[0.3em]">
            Alergia registrada: penicilina. La amoxicilina es de la misma familia.
          </p>
          <p className="text-[0.58em] font-mono text-red-700/70 mt-[0.4em]">validado en menos de 150 ms</p>
        </div>
        <div className="rounded-[0.6em] bg-white border border-slate-200 p-[0.7em] flex-1 min-h-0">
          <p className="text-[0.72em] font-bold text-slate-600">Historia clínica</p>
          <div className="mt-[0.4em] space-y-[0.3em]">
            <span className="block h-[0.45em] rounded-full bg-slate-200 w-full" />
            <span className="block h-[0.45em] rounded-full bg-slate-200 w-4/5" />
            <span className="block h-[0.45em] rounded-full bg-slate-200 w-3/5" />
          </div>
          <p className="mt-[0.6em] inline-flex items-center gap-[0.35em] rounded-full bg-emerald-50 border border-emerald-200 px-[0.6em] py-[0.2em] text-[0.58em] font-bold text-emerald-700">
            ✓ Sellada SHA-256
          </p>
        </div>
      </div>
    </div>
  </div>
);

const EduColMockup: React.FC = () => (
  <div className="h-full flex bg-[#fff7ed] text-[#3b2a1a]">
    <div className="w-[22%] shrink-0 bg-white border-r border-orange-100 p-[0.8em] space-y-[0.35em] text-[0.68em]">
      <p className="font-bold text-[1.1em] text-[#1e3a8a] mb-[0.6em]">EduCol 3D</p>
      {['Materias', 'Notas', 'Horario', 'Reels', 'Chat'].map((c, i) => (
        <div key={c} className={`flex items-center justify-between px-[0.55em] py-[0.4em] rounded-[0.45em] ${i === 0 ? 'bg-[#facc15] font-bold' : 'text-slate-500'}`}>
          <span className="truncate">{c}</span>
          {c === 'Chat' && <span className="rounded-full bg-rose-500 text-white text-[0.85em] px-[0.45em] font-bold">3</span>}
        </div>
      ))}
    </div>
    <div className="flex-1 min-w-0 p-[1em] flex flex-col gap-[0.8em] overflow-hidden">
      <p className="font-bold text-[1.05em] leading-tight">Hola de nuevo</p>
      <div className="grid grid-cols-2 gap-[0.7em] flex-1 min-h-0">
        <div className="row-span-2 rounded-[0.8em] bg-[#1e3a8a] text-white p-[0.8em] flex flex-col overflow-hidden">
          <span className="text-[0.62em] font-bold text-[#facc15]">Laboratorio 3D</span>
          <span className="text-[0.85em] font-bold">Biología</span>
          <div className="flex-1 flex items-center justify-center [perspective:30em]">
            <div className="edu-cube relative w-[4.6em] h-[4.6em] [transform-style:preserve-3d]">
              {[
                'rotateY(0deg)',
                'rotateY(90deg)',
                'rotateY(180deg)',
                'rotateY(-90deg)',
                'rotateX(90deg)',
                'rotateX(-90deg)',
              ].map((r, i) => (
                <span
                  key={r}
                  className="absolute inset-0 border-2 border-[#facc15]/80"
                  style={{
                    transform: `${r} translateZ(2.3em)`,
                    backgroundColor: i % 2 ? 'rgba(250,204,21,0.18)' : 'rgba(56,189,248,0.22)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-[0.8em] bg-white border border-orange-100 p-[0.7em] flex flex-col justify-center gap-[0.5em] overflow-hidden">
          {[
            { m: 'Matemáticas', n: '4.3', w: '86%', c: '#22c55e' },
            { m: 'Química', n: '4.0', w: '80%', c: '#38bdf8' },
            { m: 'Sociales', n: '4.6', w: '92%', c: '#f97316' },
          ].map((s) => (
            <div key={s.m}>
              <span className="flex justify-between text-[0.62em] font-semibold">
                <span className="truncate">{s.m}</span>
                <span className="text-slate-500">{s.n}</span>
              </span>
              <span className="mt-[0.25em] block h-[0.4em] rounded-full bg-orange-100 overflow-hidden">
                <span className="block h-full" style={{ width: s.w, backgroundColor: s.c }} />
              </span>
            </div>
          ))}
        </div>
        <div className="rounded-[0.8em] bg-white border border-orange-100 p-[0.7em] flex flex-col justify-center gap-[0.35em] overflow-hidden">
          <span className="block text-[0.68em] font-bold">Chat del curso</span>
          <span className="block w-4/5 rounded-[0.5em] bg-orange-100 px-[0.5em] py-[0.25em] text-[0.56em]">¿Hay tarea?</span>
          <span className="block w-4/5 ml-auto rounded-[0.5em] bg-[#1e3a8a] text-white px-[0.5em] py-[0.25em] text-[0.56em]">Sí, la guía 4</span>
        </div>
      </div>
    </div>
  </div>
);

const ORDER = [
  { qty: 2, item: 'Bandeja paisa', area: 'cocina' },
  { qty: 1, item: 'Sancocho', area: 'cocina' },
  { qty: 1, item: 'Ajiaco', area: 'cocina' },
  { qty: 3, item: 'Limonada', area: 'barra' },
  { qty: 1, item: 'Jugo de lulo', area: 'barra' },
];

const RestauranteMockup: React.FC = () => (
  <div className="h-full flex items-center justify-center gap-[1.4em] bg-[#1d2a22] px-[1.2em] py-[1em]">
    {/* Celular del mesero */}
    <div className="h-[92%] aspect-[9/17] rounded-[1.4em] border-[0.35em] border-[#0d130f] bg-white flex flex-col overflow-hidden shadow-2xl">
      <div className="bg-[#b91c1c] text-white px-[0.8em] py-[0.6em]">
        <p className="text-[0.6em] text-white/75">Mesero</p>
        <p className="text-[0.9em] font-bold">Mesa 7</p>
      </div>
      <div className="flex-1 min-h-0 p-[0.7em] space-y-[0.45em] overflow-hidden">
        {ORDER.map((o) => (
          <div key={o.item} className="flex items-center justify-between gap-[0.4em] rounded-[0.45em] bg-slate-50 px-[0.5em] py-[0.4em]">
            <span className="text-[0.62em] font-semibold text-slate-700 truncate">{o.item}</span>
            <span className="text-[0.62em] font-bold text-[#b91c1c]">x{o.qty}</span>
          </div>
        ))}
      </div>
      <div className="p-[0.7em] space-y-[0.5em]">
        <p className="flex justify-between text-[0.62em] text-slate-500">
          <span>8 productos</span>
          <span className="font-bold text-slate-700">Mesa abierta</span>
        </p>
        <div className="rounded-[0.5em] bg-[#b91c1c] text-white text-center text-[0.65em] font-bold py-[0.55em]">Enviar a cocina</div>
      </div>
    </div>
    {/* Comanda impresa */}
    <div className="w-[46%] max-w-[17em] self-start mt-[5%] bg-[#fbfaf5] text-[#222] font-mono px-[0.8em] pt-[0.8em] pb-[1.2em] shadow-2xl [clip-path:polygon(0_0,100%_0,100%_calc(100%-0.6em),90%_100%,80%_calc(100%-0.6em),70%_100%,60%_calc(100%-0.6em),50%_100%,40%_calc(100%-0.6em),30%_100%,20%_calc(100%-0.6em),10%_100%,0_calc(100%-0.6em))]">
      <p className="text-[0.75em] font-bold text-center">COCINA</p>
      <p className="text-[0.58em] text-center text-[#555]">Mesa 7 · 12:41</p>
      <p className="my-[0.5em] border-t border-dashed border-[#999]" />
      {ORDER.filter((o) => o.area === 'cocina').map((o) => (
        <p key={o.item} className="text-[0.62em] leading-relaxed truncate">
          {o.qty} {o.item}
        </p>
      ))}
      <p className="my-[0.5em] border-t border-dashed border-[#999]" />
      <p className="text-[0.55em] text-[#555]">Las bebidas salen por barra</p>
    </div>
  </div>
);

const LANES: { label: string; color: string; tasks: string[] }[] = [
  { label: 'HIGH', color: '#f43f5e', tasks: ['webhook#88', 'email#91'] },
  { label: 'MED', color: '#f59e0b', tasks: ['report#57', 'resize#42', 'email#93'] },
  { label: 'LOW', color: '#00ADD8', tasks: ['report#60'] },
];

const GopherQueueMockup: React.FC = () => (
  <div className="h-full flex flex-col bg-[#071923] text-[#d7f3fb] p-[1em] gap-[0.8em]">
    <div className="flex items-center justify-between">
      <span className="text-[0.85em] font-bold">GopherQueue</span>
      <span className="flex items-center gap-[0.4em] text-[0.62em] text-[#7dd3e8]">
        <span className="w-[0.5em] h-[0.5em] rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none" />
        en vivo
      </span>
    </div>
    <div className="space-y-[0.45em]">
      {LANES.map((lane) => (
        <div key={lane.label} className="flex items-center gap-[0.5em]">
          <span className="w-[3.2em] shrink-0 text-[0.6em] font-mono font-bold" style={{ color: lane.color }}>
            {lane.label}
          </span>
          <div className="flex-1 min-w-0 flex gap-[0.35em] rounded-[0.4em] bg-white/[0.04] border border-white/5 p-[0.35em] overflow-hidden">
            {lane.tasks.map((t) => (
              <span key={t} className="shrink-0 rounded-[0.3em] px-[0.45em] py-[0.15em] text-[0.58em] font-mono" style={{ backgroundColor: `${lane.color}26`, color: lane.color }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
    <div className="grid grid-cols-2 gap-[0.5em] flex-1 min-h-0">
      {[
        { w: 'worker-1', job: 'resize#41', busy: true },
        { w: 'worker-2', job: 'email#90', busy: true },
        { w: 'worker-3', job: 'reintento 2/3', busy: true },
        { w: 'worker-4', job: 'esperando', busy: false },
      ].map((w) => (
        <div key={w.w} className="rounded-[0.5em] bg-white/[0.04] border border-white/5 p-[0.55em] flex flex-col justify-center min-h-0">
          <span className="flex items-center gap-[0.4em] text-[0.62em] font-mono font-bold">
            <span className={`w-[0.5em] h-[0.5em] rounded-full ${w.busy ? 'bg-[#00ADD8] animate-pulse motion-reduce:animate-none' : 'bg-white/20'}`} />
            {w.w}
          </span>
          <span className="text-[0.56em] font-mono text-white/50 truncate">{w.job}</span>
        </div>
      ))}
    </div>
    <div className="font-mono text-[0.56em] text-white/45 truncate">POST /api/tasks  →  202 Accepted</div>
  </div>
);

const CobrosMockup: React.FC = () => (
  <div className="h-full flex flex-col bg-[#f8f7fc] text-slate-800">
    <div className="flex items-center gap-[0.5em] px-[0.9em] py-[0.6em] bg-white border-b border-violet-100">
      <span className="rounded-[0.35em] bg-amber-100 text-amber-700 text-[0.62em] font-bold px-[0.5em] py-[0.15em]">POST</span>
      <span className="flex-1 min-w-0 rounded-[0.4em] bg-slate-50 border border-slate-200 px-[0.6em] py-[0.25em] text-[0.68em] font-mono truncate">/api/cobros</span>
      <span className="rounded-[0.4em] bg-[#6d28d9] text-white text-[0.62em] font-bold px-[0.7em] py-[0.3em]">Enviar</span>
    </div>
    <div className="flex-1 min-h-0 grid grid-cols-2 gap-[0.7em] p-[0.9em]">
      <div className="rounded-[0.6em] bg-white border border-slate-200 p-[0.7em] font-mono text-[0.6em] leading-relaxed overflow-hidden">
        <p className="font-sans font-bold text-slate-500 mb-[0.4em]">Body</p>
        <p>{'{'}</p>
        <p className="pl-[1em]"><span className="text-violet-700">"idAlquiler"</span>: 1024,</p>
        <p className="pl-[1em]"><span className="text-violet-700">"montoPenalidad"</span>: 5000</p>
        <p>{'}'}</p>
      </div>
      <div className="rounded-[0.6em] bg-white border border-slate-200 p-[0.7em] font-mono text-[0.6em] leading-relaxed overflow-hidden">
        <p className="font-sans font-bold text-emerald-600 mb-[0.4em]">201 Created</p>
        <p><span className="text-violet-700">"success"</span>: true,</p>
        <p><span className="text-violet-700">"estado"</span>: "PENDIENTE",</p>
        <p className="truncate"><span className="text-violet-700">"montoTotal"</span>: …</p>
      </div>
    </div>
    <div className="mx-[0.9em] mb-[0.9em] rounded-[0.6em] bg-[#1e1b4b] text-white px-[0.8em] py-[0.6em] flex items-center justify-between gap-[0.5em] text-[0.62em] font-semibold">
      <span>REST · Laravel</span>
      <span className="flex-1 border-t border-dashed border-white/40" />
      <span className="text-[#c4b5fd]">WS-Security</span>
      <span className="flex-1 border-t border-dashed border-white/40" />
      <span>SOAP · Alquileres</span>
    </div>
  </div>
);

const PROJECTS: Project[] = [
  {
    id: 'coffeeworks',
    name: 'CoffeeWorks',
    kind: 'Suite de escritorio para Windows',
    summary:
      `Una suite ofimática de código abierto que funciona sin internet. Un launcher instala y gestiona ${COFFEEWORKS_APPS_AT_BUILD} aplicaciones de oficina, multimedia, desarrollo e ilustración.`,
    highlights: [
      'Cada aplicación es un programa propio hecho con Tauri 2: Rust por dentro, React y TypeScript en la interfaz.',
      'Corrector ortográfico compartido en español e inglés que revisa en segundo plano sin frenar la escritura.',
      'Se instala completa con un solo asistente para Windows.',
    ],
    stack: ['Rust', 'Tauri 2', 'React', 'TypeScript'],
    repo: GITHUB_PROJECTS.coffeeworks,
    accent: '#10b981',
    ink: '#047857',
    mask: 'linear-gradient(100deg,#059669,#0d9488,#0284c7,#16a34a,#059669)',
    Mockup: CoffeeWorksMockup,
  },
  {
    id: 'saludconecta',
    name: 'SaludConecta IPS',
    kind: 'Software hospitalario',
    summary:
      'Plataforma para una IPS que acompaña al paciente de principio a fin: admisión, triaje, historia clínica y fórmula médica, bajo la normativa colombiana de salud.',
    highlights: [
      'Triaje con el protocolo de Manchester e historia clínica sellada con SHA-256 para que nadie la altere después de cerrada.',
      'Bloquea en menos de 150 ms una fórmula que choca con una alergia del paciente, incluida la misma familia de medicamentos.',
      'Exporta RIPS en JSON e intercambia datos con HL7 FHIR R4.',
    ],
    stack: ['Go', 'GoFiber', 'React', 'MySQL', 'PWA'],
    note: 'Proyecto final en equipo de Ingeniería de Software II (COTECNOVA). Mi rol: líder técnico y arquitecto de software.',
    repo: GITHUB_PROJECTS.felipe,
    accent: '#60a5fa',
    ink: '#1d4ed8',
    mask: 'linear-gradient(100deg,#2563eb,#0891b2,#7c3aed,#db2777,#2563eb)',
    Mockup: SaludConectaMockup,
  },
  {
    id: 'educol',
    name: 'EduCol 3D',
    kind: 'Plataforma educativa web',
    summary:
      'Gestión académica, campus virtual y red social escolar en un mismo sistema, con vistas para rectoría, coordinación, administración, docentes y estudiantes.',
    highlights: [
      'Notas, asistencia, horarios y evaluaciones.',
      'Red social del colegio con reels y comentarios, y chat en tiempo real con contador de mensajes sin leer.',
      'Visores y laboratorios en 3D con Three.js y React Three Fiber.',
    ],
    stack: ['React', 'Three.js', 'Node.js', 'Express', 'MySQL'],
    repo: GITHUB_PROJECTS.escuela3d,
    accent: '#facc15',
    ink: '#a16207',
    mask: 'linear-gradient(100deg,#a16207,#ea580c,#db2777,#4f46e5,#a16207)',
    Mockup: EduColMockup,
  },
  {
    id: 'restaurante',
    name: 'Pedidos para restaurante',
    kind: 'Sistema para la red local',
    summary:
      'Los meseros toman el pedido desde su celular, la comanda se imprime sola en cocina y en barra, y la cuenta se cobra en caja. Funciona en la red del restaurante, sin internet.',
    highlights: [
      'Cada mesero entra escaneando un código QR y escribiendo su PIN de 4 dígitos.',
      'Imprime directamente en las impresoras de red de cocina y barra.',
      'Arranca solo al encender el computador y se reinicia si se cae.',
    ],
    stack: ['React', 'TypeScript', 'Node.js', 'Fastify', 'WebSockets'],
    repo: GITHUB_PROJECTS.gourmet,
    accent: '#f87171',
    ink: '#b91c1c',
    mask: 'linear-gradient(100deg,#dc2626,#ea580c,#be185d,#9333ea,#dc2626)',
    Mockup: RestauranteMockup,
  },
  {
    id: 'gopherqueue',
    name: 'GopherQueue',
    kind: 'Motor de tareas en Go',
    summary:
      'Una cola de tareas en segundo plano que reparte trabajos pesados entre varios workers, respeta prioridades y sigue en pie cuando una tarea falla.',
    highlights: [
      'Cola con prioridad alta, media y baja sobre un heap, sin espera activa.',
      'Reintentos con backoff exponencial, tiempo límite por tarea y apagado ordenado.',
      'API HTTP para encolar tareas y escalar workers, con panel en tiempo real.',
    ],
    stack: ['Go', 'Goroutines', 'API HTTP'],
    repo: GITHUB_PROJECTS.go,
    accent: '#22c3e6',
    ink: '#0e7490',
    mask: 'linear-gradient(100deg,#0891b2,#0d9488,#2563eb,#7c3aed,#0891b2)',
    Mockup: GopherQueueMockup,
  },
  {
    id: 'cobros',
    name: 'API de cobros y penalidades',
    kind: 'Microservicio REST',
    summary:
      'Servicio que genera los cobros y registra los pagos de un sistema de alquiler de bicicletas. No toca la base de alquileres: todo lo valida consultando un servicio SOAP protegido con WS-Security.',
    highlights: [
      'Endpoints REST para crear cobros, consultarlos y registrar pagos con tarjeta, transferencia o efectivo.',
      'Autenticación con tokens (Laravel Sanctum) y validación de cada petición.',
      'Tablas con llaves foráneas y restricciones CHECK, y una colección de Postman para probarlo todo.',
    ],
    stack: ['PHP', 'Laravel', 'SOAP', 'MySQL'],
    note: 'Proyecto académico, entrega del segundo corte.',
    repo: GITHUB_PROJECTS.yenny,
    accent: '#a78bfa',
    ink: '#6d28d9',
    mask: 'linear-gradient(100deg,#7c3aed,#c026d3,#e11d48,#4f46e5,#7c3aed)',
    Mockup: CobrosMockup,
  },
];

const GITHUB_PROFILE = 'https://github.com/ThiagoVelez';

/* ------------------------------------------------------------------ */
/*  Tarjeta de proyecto                                                */
/* ------------------------------------------------------------------ */

const MockupFrame: React.FC<{ project: Project; className?: string }> = ({ project, className = '' }) => {
  const { Mockup } = project;
  return (
    <div
      aria-hidden="true"
      className={`relative rounded-2xl overflow-hidden border border-slate-200 bg-white [container-type:inline-size] ${className}`}
      style={{ boxShadow: `0 0 0 1px ${project.accent}40, 0 30px 70px -30px ${project.accent}99` }}
    >
      <div className="absolute inset-0 text-[clamp(9px,3cqw,18px)] leading-normal font-sans">
        <Mockup />
      </div>
    </div>
  );
};

const ProjectInfo: React.FC<{ project: Project; play: boolean; compact?: boolean; headingId?: string }> = ({
  project,
  play,
  compact = false,
  headingId,
}) => (
  <div className="flex flex-col min-h-0">
    <p className="inline-flex items-center gap-2.5 text-sm font-semibold" style={{ color: project.ink }}>
      <span className="w-6 h-[3px] rounded-full" style={{ backgroundColor: project.accent }} aria-hidden="true" />
      {project.kind}
    </p>
    <SplitMaskText
      id={headingId}
      text={project.name}
      mask={project.mask}
      play={play}
      className={`font-display font-extrabold tracking-tight leading-[1.08] mt-2 pb-1 ${compact ? 'text-3xl' : 'text-4xl xl:text-5xl'}`}
    />
    <p className={`text-slate-600 leading-relaxed mt-3 ${compact ? 'text-sm' : 'text-[15px]'}`}>{project.summary}</p>
    <ul className={`mt-4 space-y-2 ${compact ? 'hidden md:block' : '[@media(max-height:720px)]:hidden'}`}>
      {project.highlights.map((h) => (
        <li key={h} className="flex gap-2.5 text-sm text-slate-500 leading-snug">
          <span className="mt-[0.45em] w-1.5 h-1.5 shrink-0 rounded-sm" style={{ backgroundColor: project.accent }} />
          <span>{h}</span>
        </li>
      ))}
    </ul>
    <div className="flex flex-wrap gap-1.5 mt-5">
      {project.stack.map((s) => (
        <span
          key={s}
          className="px-2 py-0.5 rounded-md bg-white border text-xs font-medium text-slate-700"
          style={{ borderColor: `${project.accent}80` }}
        >
          {s}
        </span>
      ))}
    </div>
    {project.note && <p className="mt-4 text-xs text-slate-500 leading-relaxed">{project.note}</p>}
    <a
      href={project.repo}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-5 self-start inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-900 hover:border-slate-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors"
      style={{ outlineColor: project.ink }}
    >
      <Github size={16} />
      Ver el código
      <span className="sr-only">de {project.name} en GitHub (abre en otra pestaña)</span>
    </a>
  </div>
);

/** Luces de color del proyecto al frente: lo único que cambia de color sobre el fondo blanco. */
const AccentGlow: React.FC<{ color: string }> = ({ color }) => (
  <>
    <div
      aria-hidden="true"
      className="absolute -top-1/3 left-1/2 -translate-x-1/2 w-[70vw] h-[70vh] rounded-full blur-[120px] opacity-[0.16] transition-colors duration-700 pointer-events-none"
      style={{ backgroundColor: color }}
    />
    <div
      aria-hidden="true"
      className="absolute -bottom-1/3 -right-[10vw] w-[45vw] h-[55vh] rounded-full blur-[120px] opacity-[0.10] transition-colors duration-700 pointer-events-none"
      style={{ backgroundColor: color }}
    />
    <div aria-hidden="true" className="absolute top-0 inset-x-0 h-1 transition-colors duration-700" style={{ backgroundColor: color }} />
  </>
);

/* ------------------------------------------------------------------ */
/*  Modo según pantalla y preferencias                                 */
/* ------------------------------------------------------------------ */

type Mode = 'corridor' | 'carousel' | 'list';

const WIDE_QUERY = '(min-width: 1024px) and (min-height: 600px)';
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

const readMode = (): Mode => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'list';
  if (window.matchMedia(REDUCE_QUERY).matches) return 'list';
  return window.matchMedia(WIDE_QUERY).matches ? 'corridor' : 'carousel';
};

const useMode = (): Mode => {
  const [mode, setMode] = useState<Mode>(readMode);
  useEffect(() => {
    const queries = [window.matchMedia(WIDE_QUERY), window.matchMedia(REDUCE_QUERY)];
    const onChange = () => setMode(readMode());
    queries.forEach((q) => q.addEventListener('change', onChange));
    return () => queries.forEach((q) => q.removeEventListener('change', onChange));
  }, []);
  return mode;
};

const Heading: React.FC<{ id: string; className?: string }> = ({ id, className = '' }) => (
  <div className={className}>
    <h2 id={id} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-slate-900 tracking-tight">
      Proyectos que he construido
    </h2>
    <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
      Software de escritorio, plataformas web y servicios de backend. Cada uno tiene su código público en GitHub.
    </p>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Escritorio: pasillo con scroll horizontal fijo                     */
/* ------------------------------------------------------------------ */

const NAV_OFFSET = 80; // alto del Navbar en pantallas grandes (h-20)
const BRAND_ACCENT = '#10b981';

const Corridor: React.FC = () => {
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const maxXRef = useRef(0);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const [active, setActive] = useState(0);

  const update = useCallback(() => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!outer || !sticky || !track) return;
    const total = outer.offsetHeight - sticky.clientHeight;
    const rawTop = outer.getBoundingClientRect().top;
    const p = total > 0 ? Math.min(1, Math.max(0, (NAV_OFFSET - rawTop) / total)) : 0;
    const x = p * maxXRef.current;
    track.style.transform = `translate3d(${-x}px,0,0)`;
    if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;

    // Proyecto al frente: el que tenga el centro más cerca del centro de la pantalla.
    const center = x + sticky.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    track.querySelectorAll<HTMLElement>('[data-card]').forEach((card, i) => {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActive(best);
  }, []);

  useLayoutEffect(() => {
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!sticky || !track) return;
    const measure = () => {
      maxXRef.current = Math.max(0, track.offsetWidth - sticky.clientWidth);
      setHeight(maxXRef.current + sticky.clientHeight);
      update();
    };
    measure();
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    ro.observe(sticky);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [update]);

  // Posición vertical de la página que deja una tarjeta centrada en el pasillo.
  const scrollTopFor = (card: HTMLElement): number | null => {
    const sticky = stickyRef.current;
    const outer = outerRef.current;
    const maxX = maxXRef.current;
    if (!sticky || !outer || maxX <= 0) return null;
    const x = Math.min(maxX, Math.max(0, card.offsetLeft + card.offsetWidth / 2 - sticky.clientWidth / 2));
    const total = outer.offsetHeight - sticky.clientHeight;
    const outerTop = outer.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
    return outerTop + (x / maxX) * total;
  };

  // Con teclado: al enfocar un enlace de una tarjeta, desplazar la página hasta ella.
  // Se espera un instante para corregir cualquier desplazamiento automático que haga el navegador al enfocar.
  const handleFocus = (e: React.FocusEvent) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    window.setTimeout(() => {
      const top = card ? scrollTopFor(card) : null;
      if (top === null) return;
      window.scrollTo({ left: 0, top, behavior: 'instant' as ScrollBehavior });
      update();
    }, 0);
  };

  // Desde el final del pasillo, regresar al primer proyecto recorriendo el pasillo hacia atrás.
  const backToFirst = () => {
    const first = trackRef.current?.querySelector<HTMLElement>('article[data-card]');
    const top = first ? scrollTopFor(first) : null;
    if (!first || top === null) return;
    const reduce = window.matchMedia(REDUCE_QUERY).matches;
    window.scrollTo({ left: 0, top, behavior: reduce ? ('instant' as ScrollBehavior) : 'smooth' });
    // Al terminar, el foco pasa al primer proyecto para que el teclado siga desde ahí.
    let done = false;
    const focusFirst = () => {
      if (done) return;
      done = true;
      window.removeEventListener('scrollend', focusFirst);
      first.focus({ preventScroll: true });
    };
    window.addEventListener('scrollend', focusFirst);
    window.setTimeout(focusFirst, reduce ? 0 : 1500);
  };

  const current = PROJECTS[Math.max(0, active - 1)];
  const showingProject = active >= 1 && active <= PROJECTS.length;
  const accent = showingProject ? current.accent : BRAND_ACCENT;

  return (
    <div ref={outerRef} style={{ height }} className="relative">
      <div ref={stickyRef} className="sticky top-20 h-[calc(100vh-5rem)] overflow-clip bg-white">
        <div aria-hidden="true" className="absolute inset-0 light-dot-grid opacity-70 pointer-events-none" />
        <AccentGlow color={accent} />

        <div
          ref={trackRef}
          onFocus={handleFocus}
          className="relative h-full w-max flex items-stretch gap-28 py-10 pb-20 will-change-transform pl-[max(2rem,calc((100vw-80rem)/2+2rem))] pr-[max(2rem,calc((100vw-80rem)/2+2rem))]"
        >
          <div data-card className="w-[24rem] shrink-0 flex flex-col justify-center">
            <Heading id="pasillo-titulo" />
            <p className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <MoveHorizontal size={18} />
              Sigue bajando para recorrer el pasillo
            </p>
          </div>

          {PROJECTS.map((project, i) => (
            <article
              key={project.id}
              data-card
              aria-labelledby={`proyecto-${project.id}`}
              tabIndex={-1}
              className="w-[min(1040px,calc(100vw-9rem))] shrink-0 grid grid-cols-[1.15fr_1fr] gap-10 items-center outline-none"
            >
              <MockupFrame project={project} className="w-full aspect-[4/3] max-h-full" />
              <ProjectInfo project={project} play={active === i + 1} headingId={`proyecto-${project.id}`} />
            </article>
          ))}

          <div data-card className="w-[22rem] shrink-0 flex flex-col justify-center">
            <p className="font-display text-2xl font-bold text-slate-900">Hay más en mi GitHub</p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Pruebas, experimentos y proyectos de clase que no caben en este pasillo.
            </p>
            <a
              href={GITHUB_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 self-start inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 transition-colors"
            >
              <Github size={16} />
              Ver todos los repositorios
            </a>
            <button
              type="button"
              onClick={backToFirst}
              className="mt-3 self-start inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-colors"
            >
              <RotateCcw size={16} />
              Volver al primer proyecto
            </button>
          </div>
        </div>

        {/* Progreso del recorrido */}
        <div className="absolute bottom-0 inset-x-0 pb-6 pl-[max(2rem,calc((100vw-80rem)/2+2rem))] pr-[max(2rem,calc((100vw-80rem)/2+2rem))]">
          <div className="flex items-center gap-4">
            <p className="text-sm font-semibold text-slate-600 tabular-nums w-80 truncate" aria-live="polite">
              {showingProject ? `${active} de ${PROJECTS.length}: ${current.name}` : `${PROJECTS.length} proyectos`}
            </p>
            <div className="flex-1 h-[3px] rounded-full bg-slate-200 overflow-hidden">
              <div
                ref={barRef}
                className="h-full origin-left rounded-full transition-colors duration-700"
                style={{ transform: 'scaleX(0)', backgroundColor: accent }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Móvil y tablet: carrusel que se desliza con el dedo                */
/* ------------------------------------------------------------------ */

/*
 * Carrusel infinito: se pintan tres copias seguidas de los proyectos y se arranca
 * en la del medio. Cuando el deslizamiento termina en una copia de los extremos,
 * se salta sin animación a la misma tarjeta de la copia del medio. Como las tres
 * copias son idénticas, el salto no se ve y siempre hay proyectos a ambos lados.
 */
const COUNT = PROJECTS.length;
const LOOP = [...PROJECTS, ...PROJECTS, ...PROJECTS];
const HAS_SCROLLEND = typeof window !== 'undefined' && 'onscrollend' in window;

const Carousel: React.FC = () => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Índice dentro de LOOP (0 … 3·COUNT-1). Arranca en la copia del medio.
  const [active, setActive] = useState(COUNT);
  const settleTimer = useRef(0);

  const cards = () => scrollerRef.current?.querySelectorAll<HTMLElement>('[data-card]');

  const leftFor = (el: HTMLElement, card: HTMLElement) => card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;

  const nearest = (): number => {
    const el = scrollerRef.current;
    const list = cards();
    if (!el || !list) return COUNT;
    const center = el.scrollLeft + el.clientWidth / 2;
    let best = COUNT;
    let bestDist = Infinity;
    list.forEach((card, i) => {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };

  // Si quedó en una copia de los extremos, saltar a la misma tarjeta en la del medio.
  const recenter = useCallback(() => {
    const el = scrollerRef.current;
    const list = cards();
    if (!el || !list || list.length < 3 * COUNT) return;
    const i = nearest();
    if (i >= COUNT && i < 2 * COUNT) return;
    const copyWidth = list[COUNT].offsetLeft - list[0].offsetLeft;
    el.scrollTo({ left: el.scrollLeft + (i < COUNT ? copyWidth : -copyWidth), behavior: 'instant' as ScrollBehavior });
    setActive(i < COUNT ? i + COUNT : i - COUNT);
  }, []);

  // Posición inicial: primer proyecto de la copia del medio.
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    const card = cards()?.[COUNT];
    if (el && card) el.scrollTo({ left: leftFor(el, card), behavior: 'instant' as ScrollBehavior });
  }, []);

  // Recentrar cuando termina el deslizamiento (scrollend; si el navegador no lo tiene, una pausa corta).
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !HAS_SCROLLEND) return;
    el.addEventListener('scrollend', recenter);
    return () => el.removeEventListener('scrollend', recenter);
  }, [recenter]);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  const onScroll = () => {
    setActive(nearest());
    if (!HAS_SCROLLEND) {
      clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(recenter, 150);
    }
  };

  const goTo = (index: number) => {
    const el = scrollerRef.current;
    const list = cards();
    if (!el || !list) return;
    const card = list[Math.min(list.length - 1, Math.max(0, index))];
    el.scrollTo({ left: leftFor(el, card), behavior: 'smooth' });
  };

  const real = active % COUNT;
  const project = PROJECTS[real];

  return (
    <div className="relative overflow-hidden bg-white py-14 sm:py-20">
      <AccentGlow color={project.accent} />
      <Heading id="pasillo-titulo" className="relative px-4 sm:px-6 mb-8 sm:mb-10" />

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="relative flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 sm:px-6 pt-2 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="region"
        aria-roledescription="carrusel"
        aria-labelledby="pasillo-titulo"
      >
        {LOOP.map((p, i) => {
          // Solo la copia del medio es "real"; las de los lados son espejo y no reciben foco.
          const clone = i < COUNT || i >= 2 * COUNT;
          return (
            <article
              key={`${p.id}-${i}`}
              data-card
              aria-roledescription={clone ? undefined : 'diapositiva'}
              aria-label={clone ? undefined : `${(i % COUNT) + 1} de ${COUNT}: ${p.name}`}
              aria-hidden={clone || undefined}
              inert={clone || undefined}
              className="snap-center shrink-0 w-[86%] sm:w-[62%] md:w-[48%] rounded-3xl bg-white border border-slate-200 shadow-card-soft p-4 sm:p-5 flex flex-col gap-5"
            >
              <MockupFrame project={p} className="w-full aspect-[4/3]" />
              {/* Todas las copias del proyecto al frente animan a la vez: así el salto entre copias no repite la entrada. */}
              <ProjectInfo project={p} play={i % COUNT === real} compact />
            </article>
          );
        })}
      </div>

      <div className="relative mt-4 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {PROJECTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => goTo(active - real + i)}
              aria-label={`Ir a ${p.name}`}
              aria-current={i === real ? 'true' : undefined}
              className="h-2 rounded-full transition-all duration-300"
              style={{ width: i === real ? 24 : 8, backgroundColor: i === real ? project.accent : '#cbd5e1' }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Proyecto anterior"
            className="w-10 h-10 rounded-full border border-slate-300 bg-white text-slate-900 flex items-center justify-center hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label="Proyecto siguiente"
            className="w-10 h-10 rounded-full border border-slate-300 bg-white text-slate-900 flex items-center justify-center hover:bg-slate-100 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="relative mt-8 px-4 sm:px-6">
        <a
          href={GITHUB_PROFILE}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"
        >
          <Github size={16} />
          Ver todos mis repositorios en GitHub
        </a>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Animaciones reducidas: lista normal                                */
/* ------------------------------------------------------------------ */

const List: React.FC = () => (
  <div className="bg-white py-14 sm:py-20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <Heading id="pasillo-titulo" className="mb-10" />
      <div className="grid md:grid-cols-2 gap-6">
        {PROJECTS.map((p) => (
          <article key={p.id} className="rounded-3xl bg-white border border-slate-200 shadow-card-soft p-5 flex flex-col gap-5">
            <MockupFrame project={p} className="w-full aspect-[4/3]" />
            <ProjectInfo project={p} play compact />
          </article>
        ))}
      </div>
      <a
        href={GITHUB_PROFILE}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"
      >
        <Github size={16} />
        Ver todos mis repositorios en GitHub
      </a>
    </div>
  </div>
);

export const ProjectsCorridor: React.FC = () => {
  const mode = useMode();
  return (
    <section
      id="proyectos-destacados"
      aria-labelledby="pasillo-titulo"
      className="relative bg-white border-y border-brand-border scroll-mt-20"
    >
      {mode === 'corridor' && <Corridor />}
      {mode === 'carousel' && <Carousel />}
      {mode === 'list' && <List />}
    </section>
  );
};

export default ProjectsCorridor;
