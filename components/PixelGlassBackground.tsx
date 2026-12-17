/**
 * Fondo animado en pixel art para la cuenta: una cuadrícula de píxeles verdes que se encienden y se
 * apagan, y bloques de píxeles que suben despacio, detrás de vidrio líquido (desenfoque y brillo).
 * Solo verde, blanco y negro. Se detiene con la pestaña oculta y queda quieto con "reducir movimiento".
 */
import React, { useEffect, useRef } from 'react';

const CELL = 14;
const GREENS = ['#00d26a', '#00b85c', '#059669', '#6ee7a8', '#bff5d6'];

type Spark = { x: number; y: number; life: number; speed: number; color: string };
type Block = { x: number; y: number; size: number; vy: number; color: string; shape: number[][] };

/** Siluetas de 5x5 (1 = píxel encendido): rombo, cruz, corazón de píxeles y cuadro hueco. */
const SHAPES: number[][][] = [
  [
    [0, 0, 1, 0, 0],
    [0, 1, 1, 1, 0],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 0],
  ],
  [
    [0, 0, 1, 0, 0],
    [0, 0, 1, 0, 0],
    [1, 1, 1, 1, 1],
    [0, 0, 1, 0, 0],
    [0, 0, 1, 0, 0],
  ],
  [
    [0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 0],
  ],
  [
    [1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1],
    [1, 0, 0, 0, 1],
    [1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1],
  ],
];

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

const PixelGlassBackground: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let sparks: Spark[] = [];
    let blocks: Block[] = [];

    const newBlock = (anywhere: boolean): Block => {
      const size = pick([6, 8, 10]);
      return {
        x: Math.floor(Math.random() * (w / size)) * size,
        y: anywhere ? Math.random() * h : h + Math.random() * 120,
        size,
        vy: 6 + Math.random() * 10,
        color: pick(GREENS),
        shape: pick(SHAPES),
      };
    };
    const newSpark = (): Spark => ({
      x: Math.floor(Math.random() * (w / CELL)),
      y: Math.floor(Math.random() * (h / CELL)),
      life: 0,
      speed: 0.25 + Math.random() * 0.5,
      color: pick(GREENS),
    });

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const area = (w * h) / 10000;
      sparks = Array.from({ length: Math.round(area * 1.6) }, () => ({ ...newSpark(), life: Math.random() }));
      blocks = Array.from({ length: Math.max(6, Math.round(area * 0.12)) }, () => newBlock(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      // Cuadrícula tenue.
      ctx.fillStyle = 'rgba(5, 150, 105, 0.07)';
      for (let x = 0; x < w; x += CELL) for (let y = 0; y < h; y += CELL) ctx.fillRect(x, y, 2, 2);
      // Píxeles que titilan.
      for (const s of sparks) {
        ctx.globalAlpha = Math.sin(Math.min(1, s.life) * Math.PI) * 0.55;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
      }
      // Bloques de píxeles que suben.
      for (const b of blocks) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = b.color;
        b.shape.forEach((row, j) => row.forEach((on, i) => on && ctx.fillRect(b.x + i * b.size, Math.round(b.y) + j * b.size, b.size - 1, b.size - 1)));
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      sparks = sparks.map((s) => {
        s.life += dt * s.speed;
        return s.life >= 1 ? newSpark() : s;
      });
      blocks = blocks.map((b) => {
        b.y -= b.vy * dt;
        return b.y < -b.size * 6 ? newBlock(false) : b;
      });
      draw();
      raf = requestAnimationFrame(tick);
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    if (!still) raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-br from-white via-[#f2faf5] to-[#e3f3e9]" />
      {/* Unión suave con el panel de la mascota (mismo verde claro), sin línea que corte. */}
      <div className="absolute inset-y-0 left-0 hidden w-40 bg-gradient-to-r from-[#eef4ef] to-transparent md:block" />
      {/* Manchas de luz verde que se mueven despacio: el vidrio las deforma y les da brillo. */}
      <div className="glass-blob absolute -left-16 top-[12%] h-72 w-72 rounded-full bg-[#00d26a]/25 blur-3xl" />
      <div className="glass-blob glass-blob-slow absolute bottom-[8%] right-[-4rem] h-80 w-80 rounded-full bg-[#059669]/20 blur-3xl" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full [image-rendering:pixelated] md:[mask-image:linear-gradient(to_right,transparent,black_10rem)]" />
    </div>
  );
};

export default PixelGlassBackground;
