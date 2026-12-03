import React, { useRef } from 'react';
import ErrorBoundary from './ErrorBoundary';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Html, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { useMoleculeStore, AtomData, BondData, BondType, ModelType } from '../store/moleculeStore';
import { getElementColor, getElementRadius } from '../utils/elementDatabase';

// ── Constantes físicas ──────────────────────────────────────────────────────
const IDEAL_BOND_LENGTH = 2.0;
const SPRING_CONSTANT = 0.04;
const REPULSION_CONSTANT = 0.4;
const DAMPING = 0.85;

// ── Materiales para cada tipo de enlace ─────────────────────────────────────
const BOND_COLORS: Record<BondType, string> = {
  single:     '#64748b',
  double:     '#60a5fa',
  triple:     '#a78bfa',
  aromatic:   '#f59e0b',
  ionic:      '#f43f5e',
  coordinate: '#10b981',
};

// ── Motor de Física ──────────────────────────────────────────────────────────
const PhysicsEngine = () => {
  useFrame(() => {
    const { atoms, bonds, updateAtomsPhysics } = useMoleculeStore.getState();
    if (atoms.length === 0) return;

    const newAtoms = atoms.map(a => ({
      ...a,
      position: [...a.position] as [number, number, number],
      velocity: [...a.velocity] as [number, number, number],
    }));

    for (let i = 0; i < newAtoms.length; i++) {
      const atomA = newAtoms[i];
      if (atomA.fixed) continue;
      let fx = 0, fy = 0, fz = 0;

      for (let j = 0; j < newAtoms.length; j++) {
        if (i === j) continue;
        const atomB = newAtoms[j];
        const dx = atomA.position[0] - atomB.position[0];
        const dy = atomA.position[1] - atomB.position[1];
        const dz = atomA.position[2] - atomB.position[2];
        const distSq = dx * dx + dy * dy + dz * dz || 0.001;
        const dist = Math.sqrt(distSq);
        const dirX = dx / dist, dirY = dy / dist, dirZ = dz / dist;

        // Repulsión
        const repForce = REPULSION_CONSTANT / distSq;
        fx += dirX * repForce;
        fy += dirY * repForce;
        fz += dirZ * repForce;

        // Atracción (Hooke si enlace existe)
        const bond = bonds.find(b =>
          (b.source === atomA.id && b.target === atomB.id) ||
          (b.source === atomB.id && b.target === atomA.id)
        );
        if (bond) {
          const displacement = dist - IDEAL_BOND_LENGTH;
          const springForce = -SPRING_CONSTANT * displacement;
          fx += dirX * springForce;
          fy += dirY * springForce;
          fz += dirZ * springForce;
        }
      }

      // Gravedad al centro
      const dc = Math.sqrt(atomA.position[0] ** 2 + atomA.position[1] ** 2 + atomA.position[2] ** 2);
      if (dc > 0.1) {
        const g = 0.004 * dc;
        fx -= (atomA.position[0] / dc) * g;
        fy -= (atomA.position[1] / dc) * g;
        fz -= (atomA.position[2] / dc) * g;
      }

      atomA.velocity[0] = (atomA.velocity[0] + fx) * DAMPING;
      atomA.velocity[1] = (atomA.velocity[1] + fy) * DAMPING;
      atomA.velocity[2] = (atomA.velocity[2] + fz) * DAMPING;
      atomA.position[0] += atomA.velocity[0];
      atomA.position[1] += atomA.velocity[1];
      atomA.position[2] += atomA.velocity[2];
    }
    updateAtomsPhysics(newAtoms);
  });
  return null;
};

// ── Componente Átomo ─────────────────────────────────────────────────────────
const AtomNode: React.FC<{ atom: AtomData; onInteract: () => void }> = ({ atom, onInteract }) => {
  const { selectedAtomId, setSelectedAtomId, addBond, activeBondType, modelType, showLabels } = useMoleculeStore();
  const isSelected = selectedAtomId === atom.id;

  const color = getElementColor(atom.type);
  const baseRadius = getElementRadius(atom.type);
  const displayRadius = modelType === 'spaceFilling' ? baseRadius * 1.8 : baseRadius;

  const handleClick = (e: any) => {
    e.stopPropagation();
    onInteract();
    if (selectedAtomId === null) {
      setSelectedAtomId(atom.id);
    } else if (selectedAtomId === atom.id) {
      setSelectedAtomId(null);
    } else {
      addBond(selectedAtomId, atom.id, activeBondType);
      setSelectedAtomId(null);
    }
  };

  return (
    <Sphere args={[displayRadius, 32, 32]} position={atom.position} onClick={handleClick}>
      <meshPhysicalMaterial
        color={color === '#FFFFFF' ? '#cbd5e1' : color}
        roughness={modelType === 'wireframe' ? 1 : 0.15}
        metalness={0.1}
        clearcoat={modelType === 'wireframe' ? 0 : 1}
        clearcoatRoughness={0.1}
        wireframe={modelType === 'wireframe'}
        emissive={isSelected ? '#4f46e5' : '#000000'}
        emissiveIntensity={isSelected ? 0.6 : 0}
      />
      {showLabels && (
        <Html center distanceFactor={15} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`text-xs font-black drop-shadow pointer-events-none select-none ${
            color === '#FFFFFF' || color === '#FFFF30' ? 'text-gray-700' : 'text-white'
          }`}>
            {atom.type}
          </div>
        </Html>
      )}
    </Sphere>
  );
};

// ── Componente Enlace ─────────────────────────────────────────────────────────
const BondLink: React.FC<{ bond: BondData; source: AtomData; target: AtomData; modelType: ModelType }> = ({ bond, source, target, modelType }) => {
  if (modelType === 'spaceFilling') return null; // En modo space-filling no se muestran enlaces

  const p1 = new THREE.Vector3(...source.position);
  const p2 = new THREE.Vector3(...target.position);
  const distance = p1.distanceTo(p2);
  const center = p1.clone().add(p2).divideScalar(2);
  const axis = new THREE.Vector3().subVectors(p2, p1).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);

  const color = BOND_COLORS[bond.type];
  const isWire = modelType === 'wireframe';

  const Cylinder = ({ offset = 0 }: { offset?: number }) => {
    const perpendicular = new THREE.Vector3(axis.y, -axis.x, 0).normalize();
    const pos = center.clone().addScaledVector(perpendicular, offset);
    return (
      <mesh position={pos} quaternion={quaternion}>
        <cylinderGeometry args={[isWire ? 0.08 : 0.15, isWire ? 0.08 : 0.15, distance, 12]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.4}
          metalness={isWire ? 0 : 0.1}
          wireframe={isWire}
          transparent={bond.type === 'ionic'}
          opacity={bond.type === 'ionic' ? 0.6 : 1}
          emissive={bond.type === 'aromatic' ? color : '#000'}
          emissiveIntensity={bond.type === 'aromatic' ? 0.2 : 0}
        />
      </mesh>
    );
  };

  if (bond.type === 'single' || bond.type === 'ionic' || bond.type === 'coordinate') {
    return <Cylinder />;
  }
  if (bond.type === 'aromatic') {
    return <><Cylinder offset={0.12} /><Cylinder offset={-0.12} /></>;
  }
  if (bond.type === 'double') {
    return <><Cylinder offset={0.18} /><Cylinder offset={-0.18} /></>;
  }
  if (bond.type === 'triple') {
    return <><Cylinder /><Cylinder offset={0.28} /><Cylinder offset={-0.28} /></>;
  }
  return <Cylinder />;
};

// ── Escena Principal ──────────────────────────────────────────────────────────
export const MoleculeSandbox3D: React.FC<{ canAddAtoms?: boolean }> = ({ canAddAtoms = true }) => {
  const { atoms, bonds, modelType } = useMoleculeStore();
  const lastInteractRef = useRef(0);

  const handleAtomInteract = () => { lastInteractRef.current = Date.now(); };

  const handleCanvasMissed = () => {
    if (Date.now() - lastInteractRef.current < 150) return;
    const state = useMoleculeStore.getState();
    
    if (state.selectedAtomId !== null) {
      state.setSelectedAtomId(null);
      return;
    }

    if (!canAddAtoms) return;

    const pos: [number, number, number] = [
      (Math.random() - 0.5) * 3,
      (Math.random() - 0.5) * 3,
      (Math.random() - 0.5) * 3,
    ];
    state.addAtom(state.activeElement, pos);
  };

  return (
    <div className="w-full h-full rounded-xl overflow-hidden relative" style={{ background: '#ffffff' }}>
      <Canvas 
        camera={{ position: [0, 0, 14], fov: 45 }} 
        onPointerMissed={handleCanvasMissed} 
        dpr={[1, 1.5]} 
        performance={{ min: 0.5 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={['#ffffff']} />
        <React.Suspense fallback={<Html center><div className="text-slate-500 font-bold whitespace-nowrap bg-white/90 border border-slate-200 px-4 py-2 rounded-xl backdrop-blur-md">Cargando entorno 3D...</div></Html>}>
          {/* La iluminación HDR carga aparte: las moléculas se ven de inmediato, y si el HDR
              no descarga (sin internet), la escena sigue con sus luces propias. */}
          <ErrorBoundary fallback={null}>
            <React.Suspense fallback={null}>
              <Environment preset="city" />
            </React.Suspense>
          </ErrorBoundary>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 20, 10]} intensity={1.2} castShadow />
          <pointLight position={[-10, -10, -10]} intensity={0.6} color="#a78bfa" />
          <pointLight position={[10, -10, 10]} intensity={0.4} color="#60a5fa" />

          <PhysicsEngine />

          {bonds.map(bond => {
            const s = atoms.find(a => a.id === bond.source);
            const t = atoms.find(a => a.id === bond.target);
            if (s && t) return <BondLink key={bond.id} bond={bond} source={s} target={t} modelType={modelType} />;
            return null;
          })}

          {atoms.map(atom => (
            <AtomNode key={atom.id} atom={atom} onInteract={handleAtomInteract} />
          ))}
        </React.Suspense>
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>
    </div>
  );
};
