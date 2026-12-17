/**
 * Estilos de cartel listos para empezar: los más pedidos en acrílico (disco retroiluminado, bandera
 * redonda de doble cara, letras espejo, placa transparente con separadores, colgante del techo...).
 * Los textos son de ejemplo: el cliente pone su marca.
 */
import { defaultSign, newText } from './catalog';
import type { AcrylicSign } from './types';

export type SignTemplate = { id: string; label: string; hint: string; build: (wallId: string) => AcrylicSign };

const base = (wallId: string): AcrylicSign => ({ ...defaultSign(wallId), texts: [] });

export const SIGN_TEMPLATES: readonly SignTemplate[] = [
  {
    id: 'disco-halo',
    label: 'Disco con letras retroiluminadas',
    hint: 'Placa redonda de color, letras en relieve con LED detrás',
    build: (wallId) => ({
      ...base(wallId),
      plate: { shape: 'circulo', widthCm: 120, heightCm: 120, material: 'color', color: '#b46a4e', thicknessMm: 10, marginCm: 3, rim: 'ninguno' },
      texts: [
        newText({ text: 'Tu Marca', font: 'kaushan', heightCm: 25, y: -6, material: 'color', color: '#5a1a22', thicknessMm: 20 }),
        newText({ text: 'By Nombre Apellido', font: 'josefin', heightCm: 6, y: 18, material: 'color', color: '#5a1a22', thicknessMm: 10 }),
      ],
      mounting: 'separadores',
      lighting: 'halo',
      ledColor: '#ffffff',
    }),
  },
  {
    id: 'bandera-redonda',
    label: 'Bandera redonda de doble cara',
    hint: 'Caja de luz redonda que sale de la pared, se lee por los dos lados',
    build: (wallId) => ({
      ...base(wallId),
      plate: { shape: 'circulo', widthCm: 60, heightCm: 60, material: 'blanco', thicknessMm: 5, marginCm: 3, rim: 'plata' },
      texts: [
        newText({ text: 'TU MARCA', font: 'josefin', heightCm: 7, y: -2, material: 'negro', thicknessMm: 3 }),
        newText({ text: 'CENTRO DE BELLEZA', font: 'montserrat', heightCm: 2, y: 6, material: 'negro', thicknessMm: 3 }),
      ],
      mounting: 'bandera',
      doubleSided: true,
      lighting: 'caja',
      hardware: 'negro',
    }),
  },
  {
    id: 'letras-espejo',
    label: 'Letras sueltas en espejo dorado',
    hint: 'Sin placa: monograma y firma en acrílico espejo directo a la pared',
    build: (wallId) => ({
      ...base(wallId === 'blanca' ? 'negra' : wallId),
      plate: { shape: 'ninguna', widthCm: 120, heightCm: 80, material: 'transparente', thicknessMm: 5, marginCm: 3, rim: 'ninguno' },
      texts: [
        newText({ text: 'TM', font: 'playfair', heightCm: 50, y: -6, material: 'espejo-dorado', thicknessMm: 5 }),
        newText({ text: 'Tu Marca', font: 'allura', heightCm: 14, y: -6, material: 'espejo-dorado', thicknessMm: 3 }),
        newText({ text: 'MAKEUP ARTIST', font: 'cinzel', heightCm: 6, y: 27, material: 'espejo-dorado', thicknessMm: 5 }),
      ],
      mounting: 'pared',
    }),
  },
  {
    id: 'placa-transparente',
    label: 'Placa transparente con separadores',
    hint: 'Acrílico cristal a la medida, letras espejo dorado y dilatadores',
    build: (wallId) => ({
      ...base(wallId),
      plate: { shape: 'ajustado', widthCm: 90, heightCm: 45, material: 'transparente', thicknessMm: 8, marginCm: 5, rim: 'ninguno' },
      texts: [
        newText({ text: 'tm', font: 'great-vibes', heightCm: 12, y: -14, material: 'espejo-dorado', thicknessMm: 3 }),
        newText({ text: 'STUDIO', font: 'playfair', heightCm: 13, y: 2, material: 'espejo-dorado', thicknessMm: 3 }),
        newText({ text: 'ACADEMIA', font: 'josefin', heightCm: 4, y: 15, material: 'espejo-dorado', thicknessMm: 3 }),
      ],
      mounting: 'separadores',
      hardware: 'plata',
    }),
  },
  {
    id: 'placa-rectangular',
    label: 'Placa rectangular dorado y oro rosa',
    hint: 'Acrílico cristal rectangular con dos acabados de letra',
    build: (wallId) => ({
      ...base(wallId),
      plate: { shape: 'rectangulo', widthCm: 100, heightCm: 50, material: 'transparente', thicknessMm: 8, marginCm: 3, rim: 'ninguno' },
      texts: [
        newText({ text: 'TM', font: 'cinzel', heightCm: 30, y: -3, material: 'espejo-dorado', thicknessMm: 3 }),
        newText({ text: 'TU MARCA', font: 'cinzel', heightCm: 5, y: -4, material: 'oro-rosa', thicknessMm: 3 }),
        newText({ text: 'NAIL SALON', font: 'cinzel', heightCm: 5, y: 16, material: 'espejo-dorado', thicknessMm: 3 }),
      ],
      mounting: 'separadores',
      hardware: 'dorado',
    }),
  },
  {
    id: 'colgante-techo',
    label: 'Colgante del techo de doble cara',
    hint: 'Placa con esquinas suaves colgada de guayas, se lee por los dos lados',
    build: (wallId) => ({
      ...base(wallId),
      plate: { shape: 'redondeado', widthCm: 90, heightCm: 35, material: 'blanco', thicknessMm: 8, marginCm: 3, rim: 'ninguno' },
      texts: [newText({ text: 'Tu Marca', font: 'dancing', heightCm: 16, material: 'negro', thicknessMm: 5 })],
      mounting: 'techo',
      doubleSided: true,
    }),
  },
  {
    id: 'silueta',
    label: 'Acrílico cortado con la forma de las letras',
    hint: 'Acrílico a la medida: la placa sigue la silueta del texto',
    build: (wallId) => ({
      ...base(wallId),
      plate: { shape: 'silueta', widthCm: 100, heightCm: 40, material: 'negro', thicknessMm: 5, marginCm: 3, rim: 'ninguno' },
      texts: [newText({ text: 'Tu Marca', font: 'kaushan', heightCm: 24, material: 'blanco', thicknessMm: 5 })],
      mounting: 'separadores',
      lighting: 'halo',
    }),
  },
];
