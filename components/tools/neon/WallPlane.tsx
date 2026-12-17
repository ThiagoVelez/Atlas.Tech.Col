/**
 * Pared con foto real (Neón Studio 3D y Acrílico Studio 3D): la foto se repite a su escala real
 * (widthCm) y queda centrada detrás del cartel.
 */
import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { Wall } from '../../../utils/neon/walls';


/** Carga la foto de la pared. `settled` indica que terminó (con foto o, si falló, con pared gris). */
export const useWallTexture = (wall: Wall) => {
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

export const WallPlane: React.FC<{ wall: Wall; size: number; onReady: (ready: boolean) => void; mode?: string; position?: [number, number, number]; rotation?: [number, number, number] }> = ({
  wall,
  size,
  onReady,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}) => {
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
    <mesh receiveShadow position={position} rotation={rotation}>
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

export default WallPlane;
