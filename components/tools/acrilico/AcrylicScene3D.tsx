/**
 * Vista 3D de Acrílico Studio 3D: la pared real de Neón Studio 3D, la placa extruida con su canto,
 * las letras en relieve (acrílico de color o espejo), los herrajes de cada montaje (separadores,
 * bandera con brazo, guayas al techo), la doble cara y la luz (halo LED o caja de luz) de día y de noche.
 */
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { PdfImage } from '../../../utils/requestPdf';
import { captureDistance, shotCrop } from '../../../utils/neon/shot';
import { designWall } from '../../../utils/neon/walls';
import { canBeDoubleSided, hardwareHex, materialHex, materialInfo } from '../../../utils/acrilico/catalog';
import { groupShapes, polysBox } from '../../../utils/acrilico/glyphs';
import { boxSize, logoMode, logoOutline, logoShape, normalizeRotation, placedText, plateDepthCm, plateOutlines, signBox, type Fonts } from '../../../utils/acrilico/plate';
import type { AcrylicSign, MaterialId, Point } from '../../../utils/acrilico/types';
import WallPlane from '../neon/WallPlane';

export type AcrylicMode = 'dia' | 'noche';
export type AcrylicView = 'frente' | 'angulo';
export type AcrylicCapture = (view: AcrylicView) => Promise<PdfImage>;

const DEG = Math.PI / 180;
const FOV = 40;
/** Separación de la pared con separadores (dilatadores). */
const STANDOFF_GAP_M = 0.025;
/** Las letras retroiluminadas van separadas de su fondo para que la luz salga por detrás. */
const HALO_GAP_M = 0.015;
const ARM_LENGTH_M = 0.18;
const CABLE_M = 0.45;
const CEILING_WALL_GAP_M = 1.2;

const toScene = ([x, y]: Point): THREE.Vector2 => new THREE.Vector2(x / 100, -y / 100);

/** Formas de three.js (con huecos) a partir de contornos en cm. */
const toShapes = (polys: readonly Point[][]): THREE.Shape[] =>
  groupShapes(polys).map((s) => {
    const shape = new THREE.Shape(s.outer.map(toScene));
    shape.holes = s.holes.map((h) => new THREE.Path(h.map(toScene)));
    return shape;
  });

const useDispose = <T extends { dispose: () => void } | null | undefined>(v: T) => useEffect(() => () => v?.dispose(), [v]);

/** Material del acrílico según el acabado. `emissive` para la caja de luz encendida. */
const faceMaterial = (id: MaterialId, color: string | undefined, opts: { emissive?: string; emissiveIntensity?: number; doubleSide?: boolean } = {}) => {
  const info = materialInfo(id);
  const hex = materialHex(id, color);
  if (info.metal)
    return new THREE.MeshStandardMaterial({ color: hex, metalness: 1, roughness: 0.18, envMapIntensity: 2.6 });
  if (id === 'transparente')
    return new THREE.MeshStandardMaterial({
      color: hex,
      transparent: true,
      opacity: info.opacity,
      roughness: 0.05,
      metalness: 0,
      depthWrite: false,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.32,
    metalness: 0,
    envMapIntensity: 0.5,
    ...(opts.emissive ? { emissive: new THREE.Color(opts.emissive), emissiveIntensity: opts.emissiveIntensity ?? 0 } : {}),
  });
};

/** Canto del acrílico: en el transparente se ve más claro (verdoso) que la cara, como el real. */
const edgeMaterial = (id: MaterialId, color: string | undefined) =>
  id === 'transparente'
    ? new THREE.MeshStandardMaterial({ color: '#d6efe9', transparent: true, opacity: 0.75, roughness: 0.1, depthWrite: false })
    : faceMaterial(id, color);

const metalMaterial = (hex: string) => new THREE.MeshStandardMaterial({ color: hex, metalness: 0.9, roughness: 0.28 });

// ── Ambiente para los reflejos del espejo (sin descargar nada) ──────────────

const Reflections: React.FC<{ night: boolean }> = ({ night }) => {
  const { gl, scene } = useThree();
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return tex;
  }, [gl]);
  useEffect(() => {
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [scene, env]);
  useEffect(() => {
    scene.environmentIntensity = night ? 0.1 : 0.35;
  }, [scene, night]);
  return null;
};

// ── Placa ────────────────────────────────────────────────────────────────────

const Plate: React.FC<{ sign: AcrylicSign; outlines: Point[][]; backZ: number; depth: number; mode: AcrylicMode }> = ({ sign, outlines, backZ, depth, mode }) => {
  const geometry = useMemo(() => {
    if (!outlines.length) return null;
    return new THREE.ExtrudeGeometry(toShapes(outlines), { depth, bevelEnabled: false, curveSegments: 1 });
  }, [outlines, depth]);
  useDispose(geometry);
  const lightbox = sign.lighting === 'caja';
  const night = mode === 'noche';
  const materials = useMemo(() => {
    const p = sign.plate;
    const face = lightbox
      ? faceMaterial(p.material === 'transparente' ? 'blanco' : p.material, p.color, {
          emissive: sign.ledColor,
          emissiveIntensity: night ? 0.95 : 0.18,
        })
      : faceMaterial(p.material, p.color, { doubleSide: true });
    const side = p.rim !== 'ninguno' ? metalMaterial(hardwareHex(p.rim === 'dorado' ? 'dorado' : p.rim === 'negro' ? 'negro' : 'plata')) : lightbox ? faceMaterial('blanco', undefined) : edgeMaterial(p.material, p.color);
    return [face, side];
  }, [sign.plate, sign.ledColor, lightbox, night]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  if (!geometry) return null;
  return <mesh geometry={geometry} material={materials} position={[0, 0, backZ]} castShadow receiveShadow />;
};

// ── Letras ───────────────────────────────────────────────────────────────────

const Letters: React.FC<{ sign: AcrylicSign; fonts: Fonts; mode: AcrylicMode; vinyl: boolean }> = ({ sign, fonts, mode, vinyl }) => {
  const night = mode === 'noche';
  const items = useMemo(
    () =>
      sign.texts
        .map((t) => {
          const polys = placedText(t, fonts);
          if (!polys.length) return null;
          const depth = vinyl ? 0.0012 : Math.max(0.002, t.thicknessMm / 1000);
          return { t, geometry: new THREE.ExtrudeGeometry(toShapes(polys), { depth, bevelEnabled: false, curveSegments: 1 }) };
        })
        .filter((x): x is NonNullable<typeof x> => !!x),
    [sign.texts, fonts, vinyl],
  );
  useEffect(() => () => items.forEach((i) => i.geometry.dispose()), [items]);
  const halo = sign.lighting === 'halo';
  const materials = useMemo(
    () =>
      items.map(({ t }) => {
        const face = faceMaterial(t.material, t.color);
        // Retroiluminadas: el canto de la letra deja pasar la luz del LED (de noche se ve encendido).
        const side =
          halo && !materialInfo(t.material).metal
            ? new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color(sign.ledColor), emissiveIntensity: night ? 0.9 : 0.15, roughness: 0.3 })
            : edgeMaterial(t.material, t.color);
        return [face, side];
      }),
    [items, halo, night, sign.ledColor],
  );
  useEffect(() => () => materials.forEach((ms) => ms.forEach((m) => m.dispose())), [materials]);
  return (
    <>
      {items.map((it, i) => (
        <mesh key={it.t.id} geometry={it.geometry} material={materials[i]} castShadow />
      ))}
    </>
  );
};

/**
 * Textura de la imagen. `onWhite`: sobre fondo blanco (la pieza impresa y cortada es acrílico blanco).
 * `tint` la pinta de un solo color (conserva la transparencia) y `grayscale` la pasa a blanco y negro.
 */
const useImageTexture = (src: string | undefined, onWhite = false, tint?: string, grayscale = false) => {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!src) return setTexture(null);
    let alive = true;
    let made: THREE.Texture | null = null;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      let source: HTMLImageElement | HTMLCanvasElement = img;
      const w = img.naturalWidth || 1;
      const h = img.naturalHeight || 1;
      if (tint || grayscale) {
        const art = document.createElement('canvas');
        art.width = w;
        art.height = h;
        const ctx = art.getContext('2d', { willReadFrequently: grayscale });
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          if (tint) {
            ctx.globalCompositeOperation = 'source-in';
            ctx.fillStyle = tint;
            ctx.fillRect(0, 0, w, h);
          } else {
            const data = ctx.getImageData(0, 0, w, h);
            const d = data.data;
            for (let i = 0; i < d.length; i += 4) {
              const y = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
              d[i] = d[i + 1] = d[i + 2] = y;
            }
            ctx.putImageData(data, 0, 0);
          }
          source = art;
        }
      }
      if (onWhite) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(source, 0, 0);
          source = canvas;
        }
      }
      made = new THREE.Texture(source);
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = 4;
      made.needsUpdate = true;
      setTexture(made);
    };
    img.src = src;
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [src, onWhite, tint, grayscale]);
  return texture;
};

/** Imagen impresa (UV) sobre la placa. */
const PrintedLogo: React.FC<{ sign: AcrylicSign; mode: AcrylicMode }> = ({ sign, mode }) => {
  const logo = sign.logo;
  const texture = useImageTexture(logo?.src, false, logo?.tint, !!logo?.grayscale);
  if (!logo || !texture) return null;
  return (
    // En 3D la y va hacia arriba: el giro horario del tablero es un giro negativo en z.
    <mesh position={[logo.x / 100, -logo.y / 100, 0.0006]} rotation={[0, 0, (-normalizeRotation(logo.rotation) * Math.PI) / 180]}>
      <planeGeometry args={[logo.widthCm / 100, (logo.widthCm * logo.aspect) / 100]} />
      <meshStandardMaterial map={texture} transparent alphaTest={0.05} roughness={0.4} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={mode === 'noche' ? 0.06 : 0} />
    </mesh>
  );
};

/**
 * La imagen hecha pieza de acrílico: impresa a color y cortada con su silueta, o cortada en el
 * material elegido con la forma del dibujo (como las letras).
 */
const LogoPiece: React.FC<{ sign: AcrylicSign; mode: AcrylicMode; kind: 'cortado' | 'relieve'; vinyl: boolean }> = ({ sign, mode, kind, vinyl }) => {
  const l = sign.logo;
  const night = mode === 'noche';
  const geometry = useMemo(() => {
    if (!l) return null;
    const polys = kind === 'relieve' ? logoShape(sign) : logoOutline(sign);
    if (!polys.length) return null;
    const depth = vinyl ? 0.0012 : Math.max(0.002, l.thicknessMm / 1000);
    const geo = new THREE.ExtrudeGeometry(toShapes(polys), { depth, bevelEnabled: false, curveSegments: 1 });
    if (kind === 'cortado') {
      // La imagen se pega a la pieza con UV propios: cada punto se lleva al rectángulo de la imagen sin
      // girar (así la impresión gira junto con el corte).
      const w = l.widthCm / 100;
      const h = (l.widthCm * l.aspect) / 100;
      const cx = l.x / 100;
      const cy = -l.y / 100;
      const a = (normalizeRotation(l.rotation) * Math.PI) / 180;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const pos = geo.getAttribute('position');
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.getX(i) - cx;
        const dy = pos.getY(i) - cy;
        uv[i * 2] = (dx * c - dy * sn) / w + 0.5;
        uv[i * 2 + 1] = (dx * sn + dy * c) / h + 0.5;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    return geo;
  }, [l?.x, l?.y, l?.widthCm, l?.aspect, l?.rotation, l?.shape, l?.outline, l?.thicknessMm, kind, vinyl]);
  useDispose(geometry);
  const texture = useImageTexture(kind === 'cortado' ? l?.src : undefined, true, l?.tint, !!l?.grayscale);
  const halo = sign.lighting === 'halo';
  const materials = useMemo(() => {
    if (!l) return null;
    if (kind === 'cortado') {
      const face = new THREE.MeshStandardMaterial({ color: '#ffffff', map: texture ?? undefined, roughness: 0.35 });
      return [face, edgeMaterial('blanco', undefined)];
    }
    const face = faceMaterial(l.material, l.color);
    const side =
      halo && !materialInfo(l.material).metal
        ? new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color(sign.ledColor), emissiveIntensity: night ? 0.9 : 0.15, roughness: 0.3 })
        : edgeMaterial(l.material, l.color);
    return [face, side];
  }, [l, kind, texture, halo, night, sign.ledColor]);
  useEffect(() => () => materials?.forEach((m) => m.dispose()), [materials]);
  if (!geometry || !materials) return null;
  return <mesh geometry={geometry} material={materials} castShadow />;
};

// ── Halo de luz detrás de las letras ────────────────────────────────────────

const Halo: React.FC<{ sign: AcrylicSign; fonts: Fonts; night: boolean }> = ({ sign, fonts, night }) => {
  // Solo depende de la forma de lo que brilla: cambiar el color del LED o de la placa no lo redibuja.
  const shapeKey = JSON.stringify([sign.texts.map((t) => [t.text, t.font, t.heightCm, t.x, t.y, t.rotation ?? 0]), sign.logo && [sign.logo.x, sign.logo.y, sign.logo.widthCm, sign.logo.rotation ?? 0, logoMode(sign)]]);
  const data = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const kind = logoMode(sign);
    const logo = kind === 'relieve' ? logoShape(sign) : kind === 'cortado' ? logoOutline(sign) : [];
    const polys = [...sign.texts.flatMap((t) => placedText(t, fonts)), ...logo];
    const b = polysBox(polys);
    if (!b) return null;
    const pad = 10;
    const w = b.maxX - b.minX + pad * 2;
    const h = b.maxY - b.minY + pad * 2;
    // Un resplandor difuso no necesita detalle: ~1000 px de lado bastan y el desenfoque cuesta mucho menos.
    const ppc = Math.min(5, 1000 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * ppc);
    canvas.height = Math.ceil(h * ppc);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(ppc, 0, 0, ppc, (pad - b.minX) * ppc, (pad - b.minY) * ppc);
    const draw = () => {
      ctx.beginPath();
      for (const p of polys) p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    };
    ctx.fillStyle = ctx.strokeStyle = '#ffffff';
    ctx.lineJoin = 'round';
    for (const [blur, width, alpha] of [
      [4, 3, 0.55],
      [1.6, 1.2, 0.8],
    ] as const) {
      if ('filter' in ctx) ctx.filter = `blur(${blur * ppc}px)`;
      ctx.globalAlpha = alpha;
      draw();
      ctx.fill('evenodd');
      ctx.lineWidth = width;
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, w: w / 100, h: h / 100, cx: (b.minX + b.maxX) / 200, cy: -(b.minY + b.maxY) / 200 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shapeKey, fonts]);
  useEffect(() => () => data?.tex.dispose(), [data]);
  if (!data) return null;
  return (
    <mesh position={[data.cx, data.cy, 0.001]}>
      <planeGeometry args={[data.w, data.h]} />
      <meshBasicMaterial map={data.tex} color={sign.ledColor} transparent opacity={night ? 1 : 0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Una cara del cartel: letras (con su halo) y logo, con el frente hacia +z desde z = 0. */
const Face: React.FC<{ sign: AcrylicSign; fonts: Fonts; mode: AcrylicMode; hasPlate: boolean }> = ({ sign, fonts, mode, hasPlate }) => {
  const halo = sign.lighting === 'halo';
  const vinyl = sign.lighting === 'caja';
  const kind = logoMode(sign);
  return (
    <group>
      {halo && <Halo sign={sign} fonts={fonts} night={mode === 'noche'} />}
      {hasPlate && kind === 'impreso' && <PrintedLogo sign={sign} mode={mode} />}
      <group position={[0, 0, halo ? HALO_GAP_M : 0.0003]}>
        <Letters sign={sign} fonts={fonts} mode={mode} vinyl={vinyl} />
        {(kind === 'cortado' || kind === 'relieve') && <LogoPiece sign={sign} mode={mode} kind={kind} vinyl={vinyl} />}
      </group>
    </group>
  );
};

// ── Herrajes ────────────────────────────────────────────────────────────────

const Rod: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; radius: number; color: string }> = ({ from, to, radius, color }) => {
  const { position, quaternion, length } = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(to, from);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { position: new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5), quaternion: q, length: dir.length() };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 16]} />
      <meshStandardMaterial color={color} metalness={0.9} roughness={0.28} />
    </mesh>
  );
};

/** Puntos de los separadores: en las esquinas (o a 45° en la redonda), siempre dentro de la placa. */
const standoffPoints = (sign: AcrylicSign, outlines: Point[][]): Point[] => {
  const b = polysBox(outlines);
  if (!b) return [];
  const { w, h } = { w: b.maxX - b.minX, h: b.maxY - b.minY };
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const inset = Math.min(5, Math.min(w, h) * 0.12);
  if (sign.plate.shape === 'circulo' || sign.plate.shape === 'ovalo') {
    const k = Math.SQRT1_2;
    return [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [cx + sx * (w / 2 - inset) * k, cy + sy * (h / 2 - inset) * k] as Point));
  }
  const corners: Point[] = [
    [b.minX + inset, b.minY + inset],
    [b.maxX - inset, b.minY + inset],
    [b.minX + inset, b.maxY - inset],
    [b.maxX - inset, b.maxY - inset],
  ];
  if (sign.plate.shape !== 'silueta') return corners;
  // Silueta: el punto del contorno más cercano a cada esquina, corrido hacia adentro.
  const pts = outlines.flat();
  return corners.map(([qx, qy]) => {
    const p = pts.reduce((best, c) => (Math.hypot(c[0] - qx, c[1] - qy) < Math.hypot(best[0] - qx, best[1] - qy) ? c : best), pts[0]);
    const dx = cx - p[0];
    const dy = cy - p[1];
    const d = Math.hypot(dx, dy) || 1;
    const m = Math.min(sign.plate.marginCm * 0.6, 2);
    return [p[0] + (dx / d) * m, p[1] + (dy / d) * m] as Point;
  });
};

const Standoffs: React.FC<{ points: Point[]; frontZ: number; color: string }> = ({ points, frontZ, color }) => (
  <>
    {points.map(([x, y], i) => (
      <group key={i} position={[x / 100, -y / 100, 0]}>
        <mesh position={[0, 0, frontZ / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, frontZ, 16]} />
          <meshStandardMaterial color={color} metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, frontZ + 0.004]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.008, 20]} />
          <meshStandardMaterial color={color} metalness={0.95} roughness={0.18} />
        </mesh>
      </group>
    ))}
  </>
);

/** Lo más alto de la placa en la posición x (en metros de la escena). */
const topAt = (outlines: Point[][], xM: number, fallback: number) => {
  const pts = outlines.flat().map(([x, y]) => [x / 100, -y / 100]);
  const near = pts.filter(([x]) => Math.abs(x - xM) < 0.02);
  return near.length ? Math.max(...near.map(([, y]) => y)) : fallback;
};

const Ceiling: React.FC<{ y: number; night: boolean }> = ({ y, night }) => (
  <mesh position={[0, y, -CEILING_WALL_GAP_M / 2]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[30, 30]} />
    <meshStandardMaterial color={night ? '#2a2a2a' : '#f2f1ee'} roughness={0.95} side={THREE.DoubleSide} />
  </mesh>
);

// ── Cámara y captura (como en Neón Studio 3D) ───────────────────────────────

const CameraRig: React.FC<{
  distance: number;
  signW: number;
  signH: number;
  frontAzimuth: number;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  captureRef?: React.MutableRefObject<AcrylicCapture | null>;
  readyRef: React.MutableRefObject<boolean>;
}> = ({ distance, signW, signH, frontAzimuth, controlsRef, captureRef, readyRef }) => {
  const { camera, gl, invalidate } = useThree();
  useEffect(() => {
    camera.position.set(Math.sin(frontAzimuth) * distance, 0, Math.cos(frontAzimuth) * distance);
    camera.lookAt(0, 0, 0);
    controlsRef.current?.target.set(0, 0, 0);
    controlsRef.current?.update();
    controlsRef.current?.saveState();
  }, [camera, distance, frontAzimuth, controlsRef]);
  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = async (view) => {
      for (let i = 0; i < 80 && !readyRef.current; i++) await new Promise((r) => setTimeout(r, 100));
      const prev = camera.position.clone();
      const azimuth = view === 'angulo' ? 35 * DEG : frontAzimuth;
      const elevation = view === 'angulo' ? 8 * DEG : 0;
      const canvas = gl.domElement;
      const crop = shotCrop(canvas.width, canvas.height);
      const fill = view === 'angulo' ? 0.62 : 0.72;
      const d = Math.max(captureDistance(signW, signH, crop.fitAspect, fill, FOV), captureDistance(0, signH / crop.fitHeight, 1, fill, FOV));
      camera.position.set(d * Math.sin(azimuth) * Math.cos(elevation), d * Math.sin(elevation), d * Math.cos(azimuth) * Math.cos(elevation));
      camera.lookAt(0, 0, 0);
      // Con frameloop="demand" hay que pedir el cuadro antes de leer el lienzo.
      invalidate();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const out = document.createElement('canvas');
      out.width = crop.w;
      out.height = crop.h;
      out.getContext('2d')?.drawImage(canvas, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
      const bytes = atob(out.toDataURL('image/jpeg', 0.88).split(',')[1]);
      camera.position.copy(prev);
      camera.lookAt(0, 0, 0);
      invalidate();
      return { bytes, width: crop.w, height: crop.h };
    };
    return () => {
      captureRef.current = null;
    };
  }, [camera, gl, invalidate, signW, signH, frontAzimuth, captureRef, readyRef]);
  return null;
};

// ── Escena ───────────────────────────────────────────────────────────────────

export type AcrylicScene3DProps = {
  sign: AcrylicSign;
  fonts: Fonts;
  mode: AcrylicMode;
  captureRef?: React.MutableRefObject<AcrylicCapture | null>;
  resetRef?: React.MutableRefObject<(() => void) | null>;
};

export const AcrylicScene3D: React.FC<AcrylicScene3DProps> = ({ sign: liveSign, fonts, mode, captureRef, resetRef }) => {
  // La escena se arma con prioridad baja: escribir o mover controles no espera a la vista 3D.
  const sign = useDeferredValue(liveSign);
  const night = mode === 'noche';
  const wall = designWall(sign);
  const outlines = useMemo(() => plateOutlines(sign, fonts), [sign, fonts]);
  const box = useMemo(() => signBox(sign, fonts, outlines), [sign, fonts, outlines]);
  const { w: wCm, h: hCm } = boxSize(box);
  const w = Math.max(0.1, wCm / 100);
  const h = Math.max(0.1, hCm / 100);
  // El cartel queda centrado en el origen de la escena.
  const cx = -(box.minX + box.maxX) / 200;
  const cy = (box.minY + box.maxY) / 200;
  const hasPlate = outlines.length > 0;
  const depth = hasPlate ? plateDepthCm(sign) / 100 : 0;
  const double = sign.doubleSided && canBeDoubleSided(sign.mounting);
  const hardware = hardwareHex(sign.hardware);
  const onWall = sign.mounting === 'pared' || sign.mounting === 'separadores';
  // Detrás de la placa (o de las letras sueltas): en la pared o, colgado, centrado en su espesor.
  const backZ = onWall ? (sign.mounting === 'separadores' ? STANDOFF_GAP_M : 0.002) : -depth / 2;
  const frontZ = backZ + depth;
  const top = h / 2;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const readyRef = useRef(false);
  useEffect(() => {
    if (!resetRef) return;
    resetRef.current = () => controlsRef.current?.reset();
    return () => {
      resetRef.current = null;
    };
  }, [resetRef]);

  const distance = (Math.max(w, h * 1.6) * 1.9) / (2 * Math.tan((FOV / 2) * DEG)) + (sign.mounting === 'techo' ? 0.4 : 0);
  const frontAzimuth = sign.mounting === 'bandera' ? 14 * DEG : 0;
  const wallSize = Math.max(24, Math.max(w, h) * 30);
  const standoffs = useMemo(() => (sign.mounting === 'separadores' && hasPlate ? standoffPoints(sign, outlines) : []), [sign, outlines, hasPlate]);
  const armY = top + 0.07;
  const wallX = -(w / 2 + ARM_LENGTH_M);
  const hang = [-0.32, 0.32].map((k) => k * w);
  const ceilingY = top + CABLE_M;

  return (
    <Canvas
      flat
      shadows
      // Solo dibuja cuando algo cambia (girar, acercar, editar): quieta no gasta la batería ni traba la página.
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ preserveDrawingBuffer: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.01, far: 100, position: [0, 0, distance] }}
      style={{ background: '#0a0a0a' }}
    >
      <Reflections night={night} />
      <color attach="background" args={[night ? '#0a0a0a' : '#d9d7d2']} />
      <ambientLight intensity={night ? (sign.lighting === 'ninguna' ? 0.18 : 0.05) : 0.45} />
      {!night && (
        <directionalLight
          position={[0.8, 1.6, 2]}
          intensity={1.05}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0004}
          shadow-camera-left={-w * 1.5}
          shadow-camera-right={w * 1.5}
          shadow-camera-top={h * 2}
          shadow-camera-bottom={-h * 2}
        />
      )}
      {night && sign.lighting === 'ninguna' && <spotLight position={[0, h * 2, 1.4]} angle={0.5} penumbra={0.8} intensity={6} distance={0} decay={1.2} />}
      {night && sign.lighting !== 'ninguna' && (
        <pointLight color={sign.ledColor} position={[0, 0, sign.lighting === 'caja' ? frontZ + 0.35 : (hasPlate ? frontZ : backZ) + HALO_GAP_M * 0.4]} intensity={(sign.lighting === 'caja' ? 1.6 : 0.5) * Math.max(0.4, w)} distance={0} decay={2} />
      )}
      {night && sign.lighting === 'caja' && double && <pointLight color={sign.ledColor} position={[0, 0, backZ - 0.35]} intensity={1.6 * Math.max(0.4, w)} distance={0} decay={2} />}

      {/* Entorno de cada montaje */}
      {onWall && <WallPlane wall={wall} size={wallSize} onReady={(r) => (readyRef.current = r)} />}
      {sign.mounting === 'techo' && (
        <>
          <WallPlane wall={wall} size={wallSize} position={[0, 0, -CEILING_WALL_GAP_M]} onReady={(r) => (readyRef.current = r)} />
          <Ceiling y={ceilingY} night={night} />
        </>
      )}
      {sign.mounting === 'bandera' && <WallPlane wall={wall} size={wallSize} position={[wallX, 0, 0]} rotation={[0, Math.PI / 2, 0]} onReady={(r) => (readyRef.current = r)} />}

      {/* Herrajes */}
      {sign.mounting === 'separadores' && <Standoffs points={standoffs.map(([x, y]) => [x + cx * 100, y - cy * 100] as Point)} frontZ={frontZ} color={hardware} />}
      {sign.mounting === 'bandera' && (
        <group>
          <mesh position={[wallX + 0.004, armY, 0]} castShadow>
            <boxGeometry args={[0.008, 0.08, 0.06]} />
            <meshStandardMaterial color={hardware} metalness={0.9} roughness={0.3} />
          </mesh>
          <Rod from={new THREE.Vector3(wallX, armY, 0)} to={new THREE.Vector3(w / 2 * 0.95, armY, 0)} radius={0.011} color={hardware} />
          {hang.map((x) => (
            <Rod key={x} from={new THREE.Vector3(x, armY, 0)} to={new THREE.Vector3(x, hasPlate ? topAt(outlines, x - cx, top - cy) + cy : top, 0)} radius={0.004} color={hardware} />
          ))}
        </group>
      )}
      {sign.mounting === 'techo' &&
        hang.map((x) => (
          <group key={x}>
            <Rod from={new THREE.Vector3(x, ceilingY, 0)} to={new THREE.Vector3(x, hasPlate ? topAt(outlines, x - cx, top - cy) + cy : top, 0)} radius={0.0012} color="#b9bcc0" />
            <mesh position={[x, ceilingY - 0.006, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.012, 20]} />
              <meshStandardMaterial color={hardware} metalness={0.9} roughness={0.3} />
            </mesh>
          </group>
        ))}

      {/* Cartel */}
      <group position={[cx, cy, 0]}>
        {hasPlate && <Plate sign={sign} outlines={outlines} backZ={backZ} depth={depth} mode={mode} />}
        <group position={[0, 0, hasPlate ? frontZ : backZ]}>
          <Face sign={sign} fonts={fonts} mode={mode} hasPlate={hasPlate} />
        </group>
        {double && (
          <group position={[0, 0, hasPlate ? backZ : backZ - 0.001]} rotation={[0, Math.PI, 0]}>
            <Face sign={sign} fonts={fonts} mode={mode} hasPlate={hasPlate} />
          </group>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minAzimuthAngle={onWall ? -60 * DEG : sign.mounting === 'bandera' ? -10 * DEG : -100 * DEG}
        maxAzimuthAngle={onWall ? 60 * DEG : sign.mounting === 'bandera' ? 170 * DEG : 100 * DEG}
        minPolarAngle={Math.PI / 2 - 25 * DEG}
        maxPolarAngle={Math.PI / 2 + 25 * DEG}
        minDistance={distance * 0.4}
        maxDistance={distance * 1.7}
      />
      <CameraRig distance={distance} signW={w} signH={h} frontAzimuth={frontAzimuth} controlsRef={controlsRef} captureRef={captureRef} readyRef={readyRef} />
    </Canvas>
  );
};

export default AcrylicScene3D;
