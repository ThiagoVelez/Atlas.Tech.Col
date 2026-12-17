/**
 * Fondo de firma de todo el sitio: vidrio líquido sobre pixel art. Va fijo detrás de cada página
 * (z negativo) y se ve a través de las tarjetas de vidrio (ver ".signature" en index.css).
 *
 * Liviano a propósito: la cuadrícula de píxeles y las manchas de luz son CSS; el lienzo solo mueve
 * unos pocos píxeles que suben despacio, a ~20 cuadros por segundo, y se detiene si la pestaña no se
 * ve o si la persona pidió menos movimiento.
 */
import React, { useEffect, useRef } from 'react';

const GREENS = ['#00d26a', '#10b981', '#34d399', '#059669', '#a7f3d0'];
const FRAME_MS = 50;

type Pixel = { x: number; y: number; size: number; speed: number; color: string; alpha: number; drift: number };

const spawn = (w: number, h: number, anywhere: boolean): Pixel => ({
  x: Math.random() * w,
  y: anywhere ? Math.random() * h : h + 10,
  size: [4, 6, 8, 10][Math.floor(Math.random() * 4)],
  speed: 6 + Math.random() * 14,
  color: GREENS[Math.floor(Math.random() * GREENS.length)],
  alpha: 0.1 + Math.random() * 0.25,
  drift: (Math.random() - 0.5) * 6,
});

export const SiteBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let pixels: Pixel[] = [];
    const resize = () => {
      w = canvas.width = Math.ceil(window.innerWidth / 2);
      h = canvas.height = Math.ceil(window.innerHeight / 2);
      // Pocos píxeles: uno por cada ~28.000 px² de pantalla, máximo 30.
      const count = Math.min(30, Math.round((w * h) / 7000));
      pixels = Array.from({ length: count }, () => spawn(w, h, true));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pixels) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        // Coordenadas enteras: bordes nítidos, como pixel art.
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size / 2, p.size / 2);
      }
      ctx.globalAlpha = 1;
    };

    if (still) {
      draw();
      return () => window.removeEventListener('resize', resize);
    }

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt * 1000;
      if (acc >= FRAME_MS) {
        const step = acc / 1000;
        acc = 0;
        for (let i = 0; i < pixels.length; i++) {
          const p = pixels[i];
          p.y -= p.speed * step;
          p.x += p.drift * step;
          if (p.y < -10) pixels[i] = spawn(w, h, false);
        }
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="site-background pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="site-pixel-grid absolute inset-0" />
      <div className="glass-blob absolute -left-24 top-[8%] h-[28rem] w-[28rem] rounded-full bg-[#00d26a]/[0.13] blur-3xl" />
      <div className="glass-blob glass-blob-slow absolute -right-24 top-[45%] h-[32rem] w-[32rem] rounded-full bg-[#059669]/[0.11] blur-3xl" />
      <div className="glass-blob glass-blob-slow absolute left-[35%] top-[25%] h-[22rem] w-[22rem] rounded-full bg-[#a7f3d0]/[0.18] blur-3xl" />
      <div className="glass-blob absolute bottom-[-10rem] left-[30%] h-[26rem] w-[26rem] rounded-full bg-[#34d399]/[0.10] blur-3xl" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
    </div>
  );
};

export default SiteBackground;
