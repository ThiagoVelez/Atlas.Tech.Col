import { create } from 'zustand';

export type ElementType = string; // Ahora soporta cualquier símbolo de elemento

export type BondType = 'single' | 'double' | 'triple' | 'aromatic' | 'ionic' | 'coordinate';
export type ModelType = 'ballAndStick' | 'spaceFilling' | 'wireframe';

export interface AtomData {
  id: string;
  type: ElementType;
  position: [number, number, number];
  velocity: [number, number, number];
  formalCharge?: number;
  fixed?: boolean; // Si true, la física no lo mueve (útil para presets)
}

export interface BondData {
  id: string;
  source: string;
  target: string;
  type: BondType;
}

interface MoleculeState {
  atoms: AtomData[];
  bonds: BondData[];
  activeElement: ElementType;
  activeBondType: BondType;
  modelType: ModelType;
  selectedAtomId: string | null;
  showLabels: boolean;
  geometryMode: 'vsepr' | 'free';

  setActiveElement: (el: ElementType) => void;
  setActiveBondType: (type: BondType) => void;
  setModelType: (type: ModelType) => void;
  setSelectedAtomId: (id: string | null) => void;
  setShowLabels: (v: boolean) => void;
  setGeometryMode: (mode: 'vsepr' | 'free') => void;

  addAtom: (type: ElementType, position: [number, number, number]) => string;
  removeAtom: (id: string) => void;

  addBond: (source: string, target: string, type: BondType) => void;
  removeBond: (id: string) => void;

  updateAtomsPhysics: (newAtoms: AtomData[]) => void;
  loadPreset: (atoms: AtomData[], bonds: BondData[]) => void;
  clearAll: () => void;

  // Historial
  history: { atoms: AtomData[]; bonds: BondData[] }[];
  pushHistory: () => void;
  undo: () => void;
}

export const useMoleculeStore = create<MoleculeState>((set, get) => ({
  atoms: [],
  bonds: [],
  activeElement: 'C',
  activeBondType: 'single',
  modelType: 'ballAndStick',
  selectedAtomId: null,
  showLabels: true,
  geometryMode: 'free',
  history: [],

  setActiveElement: (el) => set({ activeElement: el }),
  setActiveBondType: (type) => set({ activeBondType: type }),
  setModelType: (type) => set({ modelType: type }),
  setSelectedAtomId: (id) => set({ selectedAtomId: id }),
  setShowLabels: (v) => set({ showLabels: v }),
  setGeometryMode: (mode) => set({ geometryMode: mode }),

  pushHistory: () => {
    const { atoms, bonds, history } = get();
    set({ history: [...history.slice(-19), { atoms: JSON.parse(JSON.stringify(atoms)), bonds: JSON.parse(JSON.stringify(bonds)) }] });
  },

  addAtom: (type, position) => {
    get().pushHistory();
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({
      atoms: [...state.atoms, { id, type, position, velocity: [0, 0, 0] }]
    }));
    return id;
  },

  removeAtom: (id) => {
    get().pushHistory();
    set((state) => ({
      atoms: state.atoms.filter(a => a.id !== id),
      bonds: state.bonds.filter(b => b.source !== id && b.target !== id),
      selectedAtomId: state.selectedAtomId === id ? null : state.selectedAtomId
    }));
  },

  addBond: (source, target, type) => {
    get().pushHistory();
    set((state) => {
      if (source === target) return state;
      const exists = state.bonds.some(b =>
        (b.source === source && b.target === target) ||
        (b.source === target && b.target === source)
      );
      if (exists) return state;
      const id = Math.random().toString(36).substring(2, 9);
      return { bonds: [...state.bonds, { id, source, target, type }] };
    });
  },

  removeBond: (id) => set((state) => ({
    bonds: state.bonds.filter(b => b.id !== id)
  })),

  updateAtomsPhysics: (newAtoms) => set({ atoms: newAtoms }),

  loadPreset: (atoms, bonds) => {
    get().pushHistory();
    set({ atoms, bonds, selectedAtomId: null });
  },

  clearAll: () => {
    get().pushHistory();
    set({ atoms: [], bonds: [], selectedAtomId: null });
  },

  undo: () => {
    const { history } = get();
    if (history.length === 0) return;
    const last = history[history.length - 1];
    set({
      atoms: last.atoms,
      bonds: last.bonds,
      history: history.slice(0, -1),
      selectedAtomId: null,
    });
  },
}));
