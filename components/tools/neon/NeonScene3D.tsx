/**
 * Vista 3D de Neón Studio 3D: pared con foto real, acrílico con separadores y tubos de neón.
 * Día: luz natural y tubos tenues. Noche: pared oscura, tubos encendidos y su luz tiñendo la pared.
 * Calidad ligera (por defecto): halo con capas aditivas. Alta: sombras y bloom (UnrealBloomPass).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { PdfImage } from '../../../utils/requestPdf';
import { colorHex } from '../../../utils/neon/colors';
import { designPaths, metersByColor } from '../../../utils/neon/geometry';
import { acrylicRect, acrylicShape, silhouetteWidthCm, type CmRect } from '../../../utils/neon/acrylic';
import type { NeonColorId, NeonDesign } from '../../../utils/neon/types';
import { designWall, type Wall } from '../../../utils/neon/walls';
import {
  ACRYLIC_GAP_M,
  ACRYLIC_THICKNESS_M,
  TUBE_RADIUS_M,
  TUBE_Z_M,
  acrylicSize,
  buildTubeSpecs,
  nightLightLevels,
  type TubeSpec,
} from './neonMeshes';

export type NeonMode = 'dia' | 'noche';
export type NeonQuality = 'ligera' | 'alta';
export type NeonView = 'frente' | 'angulo';
export type NeonCapture = (view: NeonView) => Promise<PdfImage>;

import { captureDistance, shotCrop } from '../../../utils/neon/shot';

const DEG = Math.PI / 180;
/** Giro permitido: la pared es una foto, así que nunca se debe ver su borde. */
export const AZIMUTH_LIMIT = 60 * DEG;
export const ELEVATION_LIMIT = 25 * DEG;
const ANGLE_VIEW = { azimuth: 35 * DEG, elevation: 10 * DEG };
const FOV = 40;

const white = new THREE.Color('#ffffff');
const mixWhite = (hex: string, amount: number) => new THREE.Color(hex).lerp(white, amount);

/** Distancia de cámara para ver el cartel con aire alrededor. */
const frameDistance = (w: number, h: number) => (Math.max(w, h * 1.6) * 1.55) / (2 * Math.tan((FOV / 2) * DEG));


// ── Pared ────────────────────────────────────────────────────────────────────

/** Carga la foto de la pared. `settled` indica que terminó (con foto o, si falló, con pared gris). */
const useWallTexture = (wall: Wall) => {
  const [state, setState] = useState<{ src: string; texture: THREE.Texture; aspect: number } | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load(
      wall.src,
      (texture) => {
        if (!alive) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
        texture.anisotropy = 4;
        const img = texture.image as { width: number; height: number };
        setState({ src: wall.src, texture, aspect: img.height / img.width });
      },
      undefined,
      () => {
        if (!alive) return;
        setState(null);
        setFailedSrc(wall.src);
      },
    );
    return () => {
      alive = false;
    };
  }, [wall.src]);
  useEffect(() => () => state?.texture.dispose(), [state]);
  const tex = state && state.src === wall.src ? state : null;
  return { tex, settled: !!tex || failedSrc === wall.src };
};

const WallPlane: React.FC<{ wall: Wall; size: number; mode: NeonMode; onReady: (ready: boolean) => void }> = ({ wall, size, mode, onReady }) => {
  const { tex, settled } = useWallTexture(wall);
  useEffect(() => {
    onReady(settled);
  }, [settled, onReady]);
  const map = useMemo(() => {
    if (!tex) return null;
    const t = tex.texture.clone();
    t.needsUpdate = true;
    const tileW = wall.widthCm / 100;
    t.repeat.set(size / tileW, size / (tileW * tex.aspect));
    // Centra el patrón en el cartel.
    t.offset.set(0.5 - (size / tileW) / 2, 0.5 - (size / (tileW * tex.aspect)) / 2);
    return t;
  }, [tex, size, wall.widthCm]);
  useEffect(() => () => map?.dispose(), [map]);
  return (
    <mesh receiveShadow position={[0, 0, 0]}>
      <planeGeometry args={[size, size]} />
      {/* Material nuevo cuando llega la foto: three.js arma el programa del material la primera vez que lo dibuja
          y, si fue sin foto, no siempre lo rehace al asignarla (la pared quedaba lisa tras cambiar de calidad). */}
      <meshStandardMaterial
        key={map?.uuid ?? 'sin-foto'}
        map={map}
        color={map ? '#ffffff' : '#8a8a8a'}
        roughness={1 - wall.gloss * 0.55}
        metalness={0}
      />
    </mesh>
  );
};

// ── Resplandor sobre la pared (textura radial aditiva) ──────────────────────

const glowTexture = (() => {
  let tex: THREE.Texture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    tex = new THREE.CanvasTexture(c);
    return tex;
  };
})();

// ── Cartel ───────────────────────────────────────────────────────────────────

const TUBE_HDR_GAIN = 1.8;
const coreColor = (hex: string, quality: NeonQuality) => {
  const c = new THREE.Color(mixWhite(hex, 0.1));
  return quality === 'alta' ? c.multiplyScalar(TUBE_HDR_GAIN) : c;
};

const Tube: React.FC<{ spec: TubeSpec; mode: NeonMode; quality: NeonQuality }> = ({ spec, mode, quality }) => {
  const geometries = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(spec.points3.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const make = (r: number) => new THREE.TubeGeometry(curve, spec.segments, r, 8, false);
    return { core: make(TUBE_RADIUS_M) };
  }, [spec]);
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  const hex = colorHex(spec.color);

  if (mode === 'dia') {
    // De día el neón flex encendido se ve del color pleno (no pastel): silicona de color que brilla por
    // dentro, con un borde de luz suave alrededor aunque haya luz en el local.
    return (
      <group>
        {/* Sin sumar la luz de la escena: el color de la luz más la del día lo lavaba a un tono pastel. El brillo
            alrededor lo pone NeonGlow, de una sola pasada, para que no se acumule en los dobleces. */}
        <mesh geometry={geometries.core} castShadow>
          <meshBasicMaterial color={hex} toneMapped={false} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      <mesh geometry={geometries.core}>
        {/* En alta el tubo brilla por encima del blanco: solo él supera el umbral del bloom, no la pared. */}
        <meshBasicMaterial color={coreColor(hex, quality)} toneMapped={false} />
      </mesh>
      {/* En calidad ligera el halo lo pone NeonGlow (sin bloom); en alta lo hace el bloom. */}
    </group>
  );
};

/**
 * Brillo del neón encendido de día, pintado en una lámina detrás del tubo. Cada color se traza de una
 * vez (todos sus caminos juntos): donde el tubo dobla cerrado o se cruza, el brillo no se suma dos veces.
 */
type GlowLayer = readonly [widthCm: number, alpha: number, blurCm: number];
const DAY_GLOW: readonly GlowLayer[] = [[2.6, 0.16, 0.6], [1.7, 0.4, 0.25]];
/** De noche en calidad ligera (sin bloom): el halo que antes eran tubos más gruesos, sumado una sola vez. */
const NIGHT_GLOW: readonly GlowLayer[] = [[2.8, 0.1, 0.7], [1.6, 0.3, 0.3]];

const NeonGlow: React.FC<{ design: NeonDesign; layers: readonly GlowLayer[]; additive?: boolean }> = ({ design, layers, additive }) => {
  const data = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const paths = designPaths(design);
    if (!paths.length) return null;
    const pad = 3;
    const ppc = Math.min(12, 2048 / (Math.max(design.widthCm, design.heightCm) + pad * 2));
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((design.widthCm + pad * 2) * ppc);
    canvas.height = Math.ceil((design.heightCm + pad * 2) * ppc);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(ppc, 0, 0, ppc, pad * ppc, pad * ppc);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const colors = [...new Set(paths.map((p) => p.color))];
    const blur = 'filter' in ctx;
    for (const [width, alpha, soft] of layers) {
      if (blur) ctx.filter = `blur(${Math.max(1, soft * ppc)}px)`;
      for (const color of colors) {
        ctx.beginPath();
        for (const p of paths) if (p.color === color) p.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.strokeStyle = colorHex(color);
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, w: (design.widthCm + pad * 2) / 100, h: (design.heightCm + pad * 2) / 100 };
  }, [design, layers]);
  useEffect(() => () => data?.tex.dispose(), [data]);
  if (!data) return null;
  return (
    <mesh position={[0, 0, TUBE_Z_M - TUBE_RADIUS_M * 0.6]}>
      <planeGeometry args={[data.w, data.h]} />
      <meshBasicMaterial
        map={data.tex}
        transparent
        depthWrite={false}
        toneMapped={false}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </mesh>
  );
};

// Luz a 50 cm de la pared: reparte la luz sin un punto quemado frente al cartel. La ganancia compensa la
// distancia mayor (la luz cae con el cuadrado de la distancia).
const NIGHT_LIGHT_Z_M = 0.35;
const NIGHT_LIGHT_GAIN = 0.25;

/** Luz de cada color sobre la pared: luces puntuales y un resplandor aditivo detrás del cartel. */
const NightLight: React.FC<{ design: NeonDesign; specs: TubeSpec[]; wall: Wall }> = ({ design, specs, wall }) => {
  const lights = useMemo(() => {
    // Los 4 colores con más metros; la luz total tiene tope (ver nightLightLevels) para no quemar la pared.
    const top = metersByColor(design)
      .slice()
      .sort((a, b) => b.meters - a.meters)
      .slice(0, 4);
    return nightLightLevels(top, wall.reflect).map((l) => {
      const pts = specs.filter((s) => s.color === l.color).flatMap((s) => s.points3);
      const cx = pts.reduce((s, p) => s + p[0], 0) / Math.max(1, pts.length);
      const cy = pts.reduce((s, p) => s + p[1], 0) / Math.max(1, pts.length);
      return { ...l, cx, cy };
    });
  }, [design, specs, wall.reflect]);
  const { w, h } = acrylicSize(design);
  const glow = glowTexture();
  return (
    <group>
      {lights.map((l) => (
        <pointLight
          key={l.color}
          color={colorHex(l.color as NeonColorId)}
          position={[l.cx, l.cy, NIGHT_LIGHT_Z_M]}
          intensity={l.intensity * NIGHT_LIGHT_GAIN}
          distance={0}
          decay={2}
        />
      ))}
      {lights.map((l) => (
        <mesh key={`glow-${l.color}`} position={[l.cx * 0.6, l.cy * 0.6, 0.002]}>
          <planeGeometry args={[Math.max(w, h) * 1.6, Math.max(w, h) * 1.6]} />
          <meshBasicMaterial
            map={glow}
            color={colorHex(l.color as NeonColorId)}
            transparent
            opacity={l.glow}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
};

/** Lámina de acrílico transparente donde va montado el neón, separada de la pared por 4 separadores metálicos. */
/** Centro de un rectángulo del tablero (cm, y hacia abajo) en metros de la escena. */
const rectCenterM = (design: NeonDesign, r: CmRect): [number, number] => [
  (r.x + r.w / 2 - design.widthCm / 2) / 100,
  -(r.y + r.h / 2 - design.heightCm / 2) / 100,
];

const isClosed = (pts: [number, number][]) =>
  pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.6;

/** Dibuja en blanco la forma de la lámina (en cm del diseño) para recortar con ella la foto del cliente. */
const drawSheetShape = (ctx: CanvasRenderingContext2D, design: NeonDesign) => {
  const shape = acrylicShape(design);
  const r = acrylicRect(design);
  ctx.fillStyle = ctx.strokeStyle = '#ffffff';
  if (shape !== 'silueta') {
    ctx.fillRect(r.x, r.y, r.w, r.h);
    return;
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = silhouetteWidthCm(design);
  for (const p of designPaths(design)) {
    ctx.beginPath();
    p.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    if (isClosed(p.points)) ctx.fill();
  }
};

/** La foto del cliente recortada con la forma de la lámina a la medida (sin recorte con el tablero completo). */
const clippedPhoto = (image: CanvasImageSource & { width: number; height: number }, design: NeonDesign): THREE.CanvasTexture | null => {
  if (typeof document === 'undefined' || acrylicShape(design) === 'tablero' || !designPaths(design).length) return null;
  const ppc = Math.min(12, 2048 / Math.max(design.widthCm, design.heightCm));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.ceil(design.widthCm * ppc));
  canvas.height = Math.max(2, Math.ceil(design.heightCm * ppc));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const mctx = mask.getContext('2d');
  if (!mctx) return null;
  mctx.setTransform(ppc, 0, 0, ppc, 0, 0);
  drawSheetShape(mctx, design);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(mask, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

/** Lámina cortada con la silueta del neón: textura con el relleno casi transparente y el canto más claro. */
const silhouetteTexture = (design: NeonDesign, r: CmRect): THREE.CanvasTexture | null => {
  if (typeof document === 'undefined') return null;
  const ppc = Math.min(10, 2048 / Math.max(r.w, r.h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.ceil(r.w * ppc));
  canvas.height = Math.max(2, Math.ceil(r.h * ppc));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const width = silhouetteWidthCm(design);
  const rimCm = Math.max(0.3, 2.5 / ppc);
  const paths = designPaths(design);
  ctx.setTransform(ppc, 0, 0, ppc, -r.x * ppc, -r.y * ppc);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokeAll = (style: string, lw: number) => {
    ctx.strokeStyle = style;
    ctx.fillStyle = style;
    ctx.lineWidth = lw;
    for (const p of paths) {
      ctx.beginPath();
      p.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      // Un neón cerrado (como el que rodea un escudo) lleva la lámina llena por dentro.
      if (isClosed(p.points)) ctx.fill();
    }
  };
  // Rojo: hasta el canto. Verde: el interior. Luego se pasa a blanco con transparencia según cada canal.
  strokeAll('#ff0000', width);
  strokeAll('#00ff00', Math.max(0.1, width - rimCm * 2));
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    const alpha = a * ((d[i] / 255) * 0.6 + (d[i + 1] / 255) * 0.12) / Math.max(1e-6, (d[i] + d[i + 1]) / 255);
    d[i] = d[i + 1] = d[i + 2] = 255;
    d[i + 3] = Math.round(Math.min(1, alpha) * 255);
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

const Standoffs: React.FC<{ points: [number, number][] }> = ({ points }) => (
  <>
    {points.map(([x, y], i) => (
      <mesh key={i} position={[x, y, ACRYLIC_GAP_M / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.006, 0.006, ACRYLIC_GAP_M, 12]} />
        <meshStandardMaterial color="#b5b5b5" metalness={0.8} roughness={0.3} />
      </mesh>
    ))}
  </>
);

const SheetZ = ACRYLIC_GAP_M + ACRYLIC_THICKNESS_M / 2;

const RectAcrylic: React.FC<{ design: NeonDesign; mode: NeonMode; rect: CmRect }> = ({ design, mode, rect }) => {
  const w = rect.w / 100;
  const h = rect.h / 100;
  const [cx, cy] = rectCenterM(design, rect);
  const inset = Math.min(0.04, Math.min(w, h) * 0.15);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, ACRYLIC_THICKNESS_M)), [w, h]);
  useEffect(() => () => edges.dispose(), [edges]);
  const corners: [number, number][] = [
    [cx - w / 2 + inset, cy + h / 2 - inset],
    [cx + w / 2 - inset, cy + h / 2 - inset],
    [cx - w / 2 + inset, cy - h / 2 + inset],
    [cx + w / 2 - inset, cy - h / 2 + inset],
  ];
  return (
    <group>
      <mesh position={[cx, cy, SheetZ]} castShadow>
        <boxGeometry args={[w, h, ACRYLIC_THICKNESS_M]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={mode === 'dia' ? 0.12 : 0.06} roughness={0.4} metalness={0} depthWrite={false} />
      </mesh>
      {/* Canto pulido: hace visible la lámina en la vista y en el PDF. */}
      <lineSegments position={[cx, cy, SheetZ]} geometry={edges}>
        <lineBasicMaterial color="#ffffff" transparent opacity={mode === 'dia' ? 0.6 : 0.3} depthWrite={false} />
      </lineSegments>
      <Standoffs points={corners} />
    </group>
  );
};

const SilhouetteAcrylic: React.FC<{ design: NeonDesign; mode: NeonMode; rect: CmRect }> = ({ design, mode, rect }) => {
  const texture = useMemo(() => silhouetteTexture(design, rect), [design, rect]);
  useEffect(() => () => texture?.dispose(), [texture]);
  // Separadores en los puntos del neón más cercanos a cada esquina: siempre caen dentro de la lámina.
  const standoffs = useMemo(() => {
    const pts = designPaths(design).flatMap((p) => p.points);
    const corners: [number, number][] = [
      [rect.x, rect.y],
      [rect.x + rect.w, rect.y],
      [rect.x, rect.y + rect.h],
      [rect.x + rect.w, rect.y + rect.h],
    ];
    const chosen = corners.map(([qx, qy]) =>
      pts.reduce((best, p) => (Math.hypot(p[0] - qx, p[1] - qy) < Math.hypot(best[0] - qx, best[1] - qy) ? p : best), pts[0]),
    );
    return chosen
      .filter((p, i) => chosen.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i)
      .map(([x, y]) => [(x - design.widthCm / 2) / 100, -(y - design.heightCm / 2) / 100] as [number, number]);
  }, [design, rect]);
  if (!texture) return null;
  const [cx, cy] = rectCenterM(design, rect);
  return (
    <group>
      <mesh position={[cx, cy, ACRYLIC_GAP_M + ACRYLIC_THICKNESS_M]}>
        <planeGeometry args={[rect.w / 100, rect.h / 100]} />
        {/* Sin luz propia (como el canto del rectángulo): de noche la pared casi no tiene luz y la lámina desaparecería. */}
        <meshBasicMaterial map={texture} transparent opacity={mode === 'dia' ? 1 : 0.55} depthWrite={false} />
      </mesh>
      <Standoffs points={standoffs} />
    </group>
  );
};

/**
 * Foto del cartel de acrílico del cliente, impresa en la cara de la lámina: de día se ve con la luz de
 * la escena y de noche apenas, iluminada por el propio neón.
 */
const BasePhoto: React.FC<{ design: NeonDesign; mode: NeonMode; onAcrylic: boolean }> = ({ design, mode, onAcrylic }) => {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!design.basePhoto) return;
    let alive = true;
    let loaded: THREE.Texture | null = null;
    new THREE.TextureLoader().load(design.basePhoto, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      loaded = t;
      if (alive) setTex(t);
      else t.dispose();
    });
    return () => {
      alive = false;
      loaded?.dispose();
      setTex(null);
    };
  }, [design.basePhoto]);
  const clipped = useMemo(
    () => (tex && onAcrylic ? clippedPhoto(tex.image as HTMLImageElement, design) : null),
    [tex, design, onAcrylic],
  );
  useEffect(() => () => clipped?.dispose(), [clipped]);
  if (!tex) return null;
  const shown = clipped ?? tex;
  const z = onAcrylic ? ACRYLIC_GAP_M + ACRYLIC_THICKNESS_M + 0.0004 : 0.002;
  const night = mode === 'noche';
  return (
    <mesh position={[0, 0, z]} receiveShadow>
      <planeGeometry args={[design.widthCm / 100, design.heightCm / 100]} />
      <meshStandardMaterial
        key={shown.uuid}
        map={shown}
        emissiveMap={shown}
        emissive="#ffffff"
        emissiveIntensity={night ? 0.1 : 0}
        // Los logos sin fondo (PNG transparente) se recortan: solo se ve lo impreso sobre el acrílico.
        alphaTest={0.5}
        roughness={0.35}
        metalness={0}
      />
    </mesh>
  );
};

const Acrylic: React.FC<{ design: NeonDesign; mode: NeonMode }> = ({ design, mode }) => {
  const rect = useMemo(() => acrylicRect(design), [design]);
  const shape = acrylicShape(design);
  if (shape === 'silueta' && designPaths(design).length) return <SilhouetteAcrylic design={design} mode={mode} rect={rect} />;
  return <RectAcrylic design={design} mode={mode} rect={rect} />;
};

// ── Bloom (solo calidad alta) ───────────────────────────────────────────────

const Bloom: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.5, 0.3, 1.2));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);
  useEffect(() => () => composer.dispose(), [composer]);
  // Con prioridad 1, R3F deja de dibujar solo: aquí se dibuja con o sin bloom.
  useFrame(() => (enabled ? composer.render() : gl.render(scene, camera)), 1);
  return null;
};

// ── Cámara y captura ─────────────────────────────────────────────────────────

const CameraRig: React.FC<{
  distance: number;
  /** Medida del cartel (con su lámina) en las unidades de la escena, para encuadrar las fotos del PDF. */
  signW: number;
  signH: number;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  captureRef?: React.MutableRefObject<NeonCapture | null>;
  readyRef: React.MutableRefObject<boolean>;
}> = ({ distance, signW, signH, controlsRef, captureRef, readyRef }) => {
  const { camera, gl } = useThree();
  useEffect(() => {
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    controlsRef.current?.target.set(0, 0, 0);
    controlsRef.current?.update();
    controlsRef.current?.saveState();
  }, [camera, distance, controlsRef]);

  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = async (view) => {
      // Espera a que cargue la foto de la pared (máximo 8 s) para no capturar una pared gris.
      for (let i = 0; i < 80 && !readyRef.current; i++) await new Promise((r) => setTimeout(r, 100));
      const prev = camera.position.clone();
      const { azimuth, elevation } = view === 'angulo' ? ANGLE_VIEW : { azimuth: 0, elevation: 0 };
      // El cartel llena casi toda la foto (de frente el 82 %, en ángulo algo menos para que no se corte).
      const canvas = gl.domElement;
      const crop = shotCrop(canvas.width, canvas.height);
      const fill = view === 'angulo' ? 0.7 : 0.82;
      // En una vista vertical, el recorte es solo una franja del alto: el cartel debe caber en ella.
      const d = Math.max(captureDistance(signW, signH, crop.fitAspect, fill, FOV), captureDistance(0, signH / crop.fitHeight, 1, fill, FOV));
      camera.position.set(
        d * Math.sin(azimuth) * Math.cos(elevation),
        d * Math.sin(elevation),
        d * Math.cos(azimuth) * Math.cos(elevation),
      );
      camera.lookAt(0, 0, 0);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const out = document.createElement('canvas');
      out.width = crop.w;
      out.height = crop.h;
      out.getContext('2d')?.drawImage(canvas, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
      const bytes = atob(out.toDataURL('image/jpeg', 0.88).split(',')[1]);
      const shot = { bytes, width: crop.w, height: crop.h };
      camera.position.copy(prev);
      camera.lookAt(0, 0, 0);
      return shot;
    };
    return () => {
      captureRef.current = null;
    };
  }, [camera, gl, signW, signH, captureRef, readyRef]);
  return null;
};

// ── Escena ───────────────────────────────────────────────────────────────────

export type NeonScene3DProps = {
  design: NeonDesign;
  mode: NeonMode;
  quality: NeonQuality;
  onQualityDrop?: () => void;
  captureRef?: React.MutableRefObject<NeonCapture | null>;
  resetRef?: React.MutableRefObject<(() => void) | null>;
  /** Mostrar la lámina de acrílico de fondo (por defecto sí). */
  acrylic?: boolean;
};

export const NeonScene3D: React.FC<NeonScene3DProps> = ({ design, mode, quality, onQualityDrop, captureRef, resetRef, acrylic = true }) => {
  const wall = designWall(design);
  const specs = useMemo(() => buildTubeSpecs(design), [design]);
  const { w, h } = acrylicSize(design);
  const distance = frameDistance(w, h);
  // Pared amplia: al girar hasta el límite nunca se ve su borde.
  const wallSize = Math.max(40, Math.max(w, h) * 16);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const readyRef = useRef(false);
  const night = mode === 'noche';
  const alta = quality === 'alta';

  useEffect(() => {
    if (!resetRef) return;
    resetRef.current = () => controlsRef.current?.reset();
    return () => {
      resetRef.current = null;
    };
  }, [resetRef]);

  return (
    <Canvas
      key={quality}
      flat
      shadows={alta}
      dpr={alta ? [1, 2] : [1, 1.25]}
      gl={{ preserveDrawingBuffer: true, antialias: alta, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.01, far: 100, position: [0, 0, distance] }}
      style={{ background: '#0a0a0a' }}
    >
      <PerformanceMonitor bounds={() => [30, 60]} onDecline={() => alta && onQualityDrop?.()} />
      <ambientLight intensity={night ? 0.035 : 1.25} />
      {!night && (
        <directionalLight
          position={[0.6, 1.4, 1.6]}
          intensity={1.6}
          castShadow={alta}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
          shadow-camera-left={-w}
          shadow-camera-right={w}
          shadow-camera-top={h * 1.5}
          shadow-camera-bottom={-h * 1.5}
        />
      )}
      <WallPlane wall={wall} size={wallSize} mode={mode} onReady={(r) => {
          readyRef.current = r;
        }} />
      {night && <NightLight design={design} specs={specs} wall={wall} />}
      {acrylic && <Acrylic design={design} mode={mode} />}
      {design.basePhoto && <BasePhoto design={design} mode={mode} onAcrylic={acrylic} />}
      {!night && <NeonGlow design={design} layers={DAY_GLOW} />}
      {night && !alta && <NeonGlow design={design} layers={NIGHT_GLOW} additive />}
      {specs.map((spec, i) => (
        <Tube key={i} spec={spec} mode={mode} quality={quality} />
      ))}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minAzimuthAngle={-AZIMUTH_LIMIT}
        maxAzimuthAngle={AZIMUTH_LIMIT}
        minPolarAngle={Math.PI / 2 - ELEVATION_LIMIT}
        maxPolarAngle={Math.PI / 2 + ELEVATION_LIMIT}
        minDistance={distance * 0.45}
        maxDistance={distance * 1.6}
      />
      <CameraRig distance={distance} signW={w} signH={h} controlsRef={controlsRef} captureRef={captureRef} readyRef={readyRef} />
      {alta && <Bloom enabled={night} />}
    </Canvas>
  );
};

export default NeonScene3D;
