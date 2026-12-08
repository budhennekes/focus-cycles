import type { BackdropCategory, CustomBackdrop } from '../types/cycles';

export interface BackdropDefinition {
  id: string;
  name: string;
  category: BackdropCategory;
  imageUrl?: string;
  textureUrl?: string;
  position: string;
  isLight: boolean;
  baseColor: string;
  panelBg: string;
  panelBgElevated: string;
  textColor: string;
  mutedColor: string;
  lineColor: string;
  accentColor: string;
  accentInk: string;
  scrimBalanced: string;
  scrimDeep: string;
}

const DARK_PANEL = 'rgba(13, 27, 36, 0.80)';
const DARK_PANEL_ELEVATED = 'rgba(16, 33, 44, 0.90)';
const LIGHT_PANEL = 'rgba(250, 248, 243, 0.86)';
const LIGHT_PANEL_ELEVATED = 'rgba(253, 252, 249, 0.94)';

export const CURATED_BACKDROPS: BackdropDefinition[] = [
  // Photographs — Hermes & Editorial Nature
  {
    id: 'coast-dusk',
    name: 'Coast at Dusk',
    category: 'photo',
    imageUrl: './assets/backgrounds/coast-dusk.jpg',
    position: '50% 52%',
    isLight: false,
    baseColor: '#0e1d26',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#f4f3ee',
    mutedColor: '#b8c7ce',
    lineColor: 'rgba(244, 243, 238, 0.14)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(6, 20, 28, 0.48) 0%, rgba(6, 20, 28, 0.34) 42%, rgba(6, 20, 28, 0.82) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(6, 18, 26, 0.68) 0%, rgba(6, 18, 26, 0.54) 46%, rgba(6, 18, 26, 0.90) 100%)',
  },
  {
    id: 'horizon',
    name: 'Horizon',
    category: 'photo',
    imageUrl: './assets/backgrounds/horizon.webp',
    position: '50% 50%',
    isLight: false,
    baseColor: '#152431',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#f7f3e9',
    mutedColor: '#cdd9e0',
    lineColor: 'rgba(247, 243, 233, 0.16)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(6, 20, 34, 0.52) 0%, rgba(6, 20, 34, 0.36) 46%, rgba(6, 20, 34, 0.78) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(5, 16, 28, 0.72) 0%, rgba(5, 18, 30, 0.58) 50%, rgba(5, 16, 28, 0.88) 100%)',
  },
  {
    id: 'misty-forest',
    name: 'Misty Forest',
    category: 'photo',
    imageUrl: './assets/backgrounds/misty-forest.jpg',
    position: '50% 48%',
    isLight: false,
    baseColor: '#16242b',
    panelBg: 'rgba(16, 25, 31, 0.80)',
    panelBgElevated: 'rgba(19, 30, 37, 0.90)',
    textColor: '#f5f4ef',
    mutedColor: '#c2cfd4',
    lineColor: 'rgba(245, 244, 239, 0.14)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(10, 20, 26, 0.44) 0%, rgba(10, 20, 26, 0.28) 45%, rgba(10, 20, 26, 0.78) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(9, 17, 22, 0.66) 0%, rgba(9, 17, 22, 0.52) 50%, rgba(9, 17, 22, 0.88) 100%)',
  },
  {
    id: 'misty-yosemite',
    name: 'Misty Yosemite',
    category: 'photo',
    imageUrl: './assets/backgrounds/misty-yosemite.jpg',
    position: '50% 45%',
    isLight: false,
    baseColor: '#1b242e',
    panelBg: 'rgba(18, 24, 32, 0.80)',
    panelBgElevated: 'rgba(21, 29, 38, 0.90)',
    textColor: '#f4f4f0',
    mutedColor: '#c4cdd6',
    lineColor: 'rgba(244, 244, 240, 0.14)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(12, 18, 26, 0.48) 0%, rgba(12, 18, 26, 0.30) 46%, rgba(12, 18, 26, 0.78) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(10, 15, 22, 0.68) 0%, rgba(10, 15, 22, 0.54) 50%, rgba(10, 15, 22, 0.88) 100%)',
  },
  {
    id: 'pacific-coast',
    name: 'Pacific Coast',
    category: 'photo',
    imageUrl: './assets/backgrounds/pacific-coast.jpg',
    position: '50% 52%',
    isLight: false,
    baseColor: '#1a2730',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#f5f4ee',
    mutedColor: '#c3d0d8',
    lineColor: 'rgba(245, 244, 238, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(11, 22, 30, 0.46) 0%, rgba(11, 22, 30, 0.32) 48%, rgba(11, 22, 30, 0.80) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(9, 18, 26, 0.68) 0%, rgba(9, 18, 26, 0.54) 52%, rgba(9, 18, 26, 0.89) 100%)',
  },
  {
    id: 'dunes',
    name: 'Dunes',
    category: 'photo',
    imageUrl: './assets/backgrounds/dunes.webp',
    position: '50% 60%',
    isLight: false,
    baseColor: '#261c14',
    panelBg: 'rgba(30, 22, 16, 0.80)',
    panelBgElevated: 'rgba(36, 26, 19, 0.90)',
    textColor: '#fff8ea',
    mutedColor: '#dfd3bf',
    lineColor: 'rgba(255, 248, 234, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#1e150e',
    scrimBalanced:
      'linear-gradient(180deg, rgba(36, 24, 12, 0.52) 0%, rgba(36, 24, 12, 0.36) 46%, rgba(22, 16, 10, 0.78) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(30, 20, 10, 0.72) 0%, rgba(30, 20, 10, 0.58) 50%, rgba(18, 13, 8, 0.88) 100%)',
  },
  {
    id: 'highland',
    name: 'Highland',
    category: 'photo',
    imageUrl: './assets/backgrounds/highland.webp',
    position: '62% 50%',
    isLight: false,
    baseColor: '#14231e',
    panelBg: 'rgba(15, 29, 24, 0.80)',
    panelBgElevated: 'rgba(18, 35, 29, 0.90)',
    textColor: '#fff8ea',
    mutedColor: '#d0ddd4',
    lineColor: 'rgba(255, 248, 234, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#12201b',
    scrimBalanced:
      'linear-gradient(180deg, rgba(12, 26, 21, 0.50) 0%, rgba(12, 26, 21, 0.36) 46%, rgba(12, 26, 21, 0.80) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(10, 22, 18, 0.70) 0%, rgba(10, 22, 18, 0.58) 50%, rgba(10, 22, 18, 0.89) 100%)',
  },
  {
    id: 'beacon',
    name: 'Beacon',
    category: 'photo',
    imageUrl: './assets/backgrounds/beacon.webp',
    position: '50% 58%',
    isLight: false,
    baseColor: '#16212b',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#fff6e6',
    mutedColor: '#d3d9d4',
    lineColor: 'rgba(255, 246, 230, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(16, 25, 34, 0.46) 0%, rgba(16, 25, 34, 0.34) 46%, rgba(14, 22, 30, 0.78) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(12, 20, 28, 0.68) 0%, rgba(12, 20, 28, 0.54) 50%, rgba(12, 20, 28, 0.88) 100%)',
  },
  {
    id: 'pine-quiet',
    name: 'Pine Quiet',
    category: 'photo',
    imageUrl: './assets/backgrounds/pine-quiet.webp',
    position: '50% 45%',
    isLight: false,
    baseColor: '#16241d',
    panelBg: 'rgba(16, 29, 23, 0.80)',
    panelBgElevated: 'rgba(20, 35, 28, 0.90)',
    textColor: '#f5f4e8',
    mutedColor: '#ced9cc',
    lineColor: 'rgba(245, 244, 232, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#122019',
    scrimBalanced:
      'linear-gradient(180deg, rgba(16, 30, 23, 0.56) 0%, rgba(16, 30, 23, 0.42) 50%, rgba(16, 30, 23, 0.82) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(12, 24, 18, 0.74) 0%, rgba(12, 24, 18, 0.62) 55%, rgba(12, 24, 18, 0.90) 100%)',
  },
  {
    id: 'golden-valley',
    name: 'Golden Valley',
    category: 'photo',
    imageUrl: './assets/backgrounds/golden-valley.jpg',
    position: '50% 50%',
    isLight: false,
    baseColor: '#29241c',
    panelBg: 'rgba(28, 25, 20, 0.80)',
    panelBgElevated: 'rgba(34, 30, 24, 0.90)',
    textColor: '#faf6ec',
    mutedColor: '#dad3c4',
    lineColor: 'rgba(250, 246, 236, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#1c1812',
    scrimBalanced:
      'linear-gradient(180deg, rgba(24, 20, 14, 0.48) 0%, rgba(24, 20, 14, 0.34) 46%, rgba(20, 16, 12, 0.82) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(20, 16, 11, 0.68) 0%, rgba(20, 16, 11, 0.54) 50%, rgba(16, 13, 9, 0.90) 100%)',
  },
  {
    id: 'ripples',
    name: 'Ripples',
    category: 'photo',
    imageUrl: './assets/backgrounds/ripples.webp',
    position: '50% 50%',
    isLight: false,
    baseColor: '#162228',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#f7f3ea',
    mutedColor: '#cdd9de',
    lineColor: 'rgba(247, 243, 234, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(13, 23, 29, 0.50) 0%, rgba(13, 23, 29, 0.36) 48%, rgba(13, 23, 29, 0.80) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(10, 19, 24, 0.70) 0%, rgba(10, 19, 24, 0.56) 52%, rgba(10, 19, 24, 0.89) 100%)',
  },
  {
    id: 'waterfall',
    name: 'Waterfall',
    category: 'photo',
    imageUrl: './assets/backgrounds/waterfall.jpg',
    position: '50% 45%',
    isLight: false,
    baseColor: '#16261d',
    panelBg: 'rgba(16, 28, 22, 0.80)',
    panelBgElevated: 'rgba(19, 34, 27, 0.90)',
    textColor: '#f4f6f0',
    mutedColor: '#c7d5cb',
    lineColor: 'rgba(244, 246, 240, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#111f18',
    scrimBalanced:
      'linear-gradient(180deg, rgba(12, 24, 18, 0.46) 0%, rgba(12, 24, 18, 0.32) 48%, rgba(12, 24, 18, 0.80) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(10, 20, 15, 0.68) 0%, rgba(10, 20, 15, 0.54) 50%, rgba(10, 20, 15, 0.89) 100%)',
  },
  {
    id: 'blue-mesa',
    name: 'Blue Mesa',
    category: 'photo',
    imageUrl: './assets/backgrounds/blue-mesa.jpg',
    position: '50% 50%',
    isLight: false,
    baseColor: '#172534',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#f5f6f2',
    mutedColor: '#c5d3e0',
    lineColor: 'rgba(245, 246, 242, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(12, 22, 34, 0.48) 0%, rgba(12, 22, 34, 0.34) 48%, rgba(12, 22, 34, 0.80) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(10, 19, 30, 0.68) 0%, rgba(10, 19, 30, 0.56) 52%, rgba(10, 19, 30, 0.89) 100%)',
  },
  {
    id: 'pasture',
    name: 'Pasture',
    category: 'photo',
    imageUrl: './assets/backgrounds/pasture.webp',
    position: '55% 55%',
    isLight: false,
    baseColor: '#182b22',
    panelBg: 'rgba(18, 32, 25, 0.80)',
    panelBgElevated: 'rgba(22, 38, 30, 0.90)',
    textColor: '#fffced',
    mutedColor: '#d3dfc8',
    lineColor: 'rgba(255, 252, 237, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#13221a',
    scrimBalanced:
      'linear-gradient(180deg, rgba(15, 32, 24, 0.52) 0%, rgba(15, 32, 24, 0.38) 48%, rgba(15, 32, 24, 0.80) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(12, 26, 19, 0.72) 0%, rgba(12, 26, 19, 0.58) 52%, rgba(12, 26, 19, 0.89) 100%)',
  },

  // Daylight paintings (Hermes gouache / watercolor series)
  {
    id: 'coastal-terrace',
    name: 'Coastal Terrace',
    category: 'painting',
    imageUrl: './assets/backgrounds/coastal-terrace.webp',
    position: '50% 50%',
    isLight: true,
    baseColor: '#e8e9dc',
    panelBg: LIGHT_PANEL,
    panelBgElevated: LIGHT_PANEL_ELEVATED,
    textColor: '#162821',
    mutedColor: '#485d54',
    lineColor: 'rgba(22, 40, 33, 0.14)',
    accentColor: '#183028',
    accentInk: '#faf8f2',
    scrimBalanced:
      'linear-gradient(180deg, rgba(246, 243, 231, 0.42) 0%, rgba(246, 243, 231, 0.30) 60%, rgba(246, 243, 231, 0.48) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(246, 243, 231, 0.62) 0%, rgba(246, 243, 231, 0.54) 65%, rgba(246, 243, 231, 0.68) 100%)',
  },
  {
    id: 'quiet-lake',
    name: 'Quiet Lake',
    category: 'painting',
    imageUrl: './assets/backgrounds/quiet-lake.webp',
    position: '50% 50%',
    isLight: true,
    baseColor: '#dde8ee',
    panelBg: LIGHT_PANEL,
    panelBgElevated: LIGHT_PANEL_ELEVATED,
    textColor: '#132720',
    mutedColor: '#3f5751',
    lineColor: 'rgba(19, 39, 32, 0.14)',
    accentColor: '#163029',
    accentInk: '#f8faf8',
    scrimBalanced:
      'linear-gradient(180deg, rgba(246, 247, 243, 0.42) 0%, rgba(246, 247, 243, 0.30) 60%, rgba(246, 247, 243, 0.48) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(246, 247, 243, 0.64) 0%, rgba(246, 247, 243, 0.54) 65%, rgba(246, 247, 243, 0.68) 100%)',
  },
  {
    id: 'summer-meadow',
    name: 'Summer Meadow',
    category: 'painting',
    imageUrl: './assets/backgrounds/summer-meadow.webp',
    position: '50% 50%',
    isLight: true,
    baseColor: '#d6e8ae',
    panelBg: LIGHT_PANEL,
    panelBgElevated: LIGHT_PANEL_ELEVATED,
    textColor: '#192716',
    mutedColor: '#43553e',
    lineColor: 'rgba(25, 39, 22, 0.14)',
    accentColor: '#1d3119',
    accentInk: '#faf9f0',
    scrimBalanced:
      'linear-gradient(180deg, rgba(245, 247, 223, 0.40) 0%, rgba(245, 247, 223, 0.28) 60%, rgba(245, 247, 223, 0.46) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(245, 247, 223, 0.62) 0%, rgba(245, 247, 223, 0.54) 65%, rgba(245, 247, 223, 0.66) 100%)',
  },

  // Solids & tactile neutrals
  {
    id: 'graphite',
    name: 'Graphite',
    category: 'solid',
    textureUrl: './assets/textures/charcoal-grain.png',
    position: '0 0',
    isLight: false,
    baseColor: '#1c1d1c',
    panelBg: 'rgba(28, 29, 28, 0.86)',
    panelBgElevated: 'rgba(34, 35, 34, 0.94)',
    textColor: '#f5f0df',
    mutedColor: '#b5b4a8',
    lineColor: 'rgba(245, 240, 223, 0.14)',
    accentColor: '#f3ad65',
    accentInk: '#1b1915',
    scrimBalanced:
      'radial-gradient(ellipse 90% 65% at 88% 0%, rgba(62, 62, 56, 0.30) 0%, transparent 66%)',
    scrimDeep:
      'radial-gradient(ellipse 90% 65% at 88% 0%, rgba(44, 44, 40, 0.20) 0%, rgba(0, 0, 0, 0.22) 100%)',
  },
  {
    id: 'paper',
    name: 'Warm Paper',
    category: 'solid',
    textureUrl: './assets/textures/paper-grain.png',
    position: '0 0',
    isLight: true,
    baseColor: '#f5efe3',
    panelBg: 'rgba(250, 246, 238, 0.88)',
    panelBgElevated: 'rgba(253, 250, 244, 0.96)',
    textColor: '#26211b',
    mutedColor: '#695f50',
    lineColor: 'rgba(38, 33, 27, 0.14)',
    accentColor: '#26211b',
    accentInk: '#faf6ee',
    scrimBalanced:
      'radial-gradient(ellipse 95% 70% at 80% 0%, rgba(255, 251, 242, 0.55) 0%, transparent 68%)',
    scrimDeep:
      'radial-gradient(ellipse 95% 70% at 80% 0%, rgba(255, 251, 242, 0.35) 0%, rgba(228, 218, 200, 0.22) 100%)',
  },
  {
    id: 'sage',
    name: 'Sage',
    category: 'solid',
    position: '0 0',
    isLight: true,
    baseColor: '#d8e2d2',
    panelBg: 'rgba(235, 241, 231, 0.86)',
    panelBgElevated: 'rgba(244, 248, 241, 0.94)',
    textColor: '#213025',
    mutedColor: '#4c5f4c',
    lineColor: 'rgba(33, 48, 37, 0.15)',
    accentColor: '#213025',
    accentInk: '#f4f8f1',
    scrimBalanced: 'none',
    scrimDeep: 'linear-gradient(180deg, rgba(33, 48, 37, 0.04) 0%, rgba(33, 48, 37, 0.08) 100%)',
  },
  {
    id: 'sky',
    name: 'Sky',
    category: 'solid',
    position: '0 0',
    isLight: true,
    baseColor: '#d7e5ef',
    panelBg: 'rgba(234, 242, 248, 0.86)',
    panelBgElevated: 'rgba(244, 249, 253, 0.94)',
    textColor: '#1e3343',
    mutedColor: '#496173',
    lineColor: 'rgba(30, 51, 67, 0.15)',
    accentColor: '#1e3343',
    accentInk: '#f4f9fd',
    scrimBalanced: 'none',
    scrimDeep: 'linear-gradient(180deg, rgba(30, 51, 67, 0.04) 0%, rgba(30, 51, 67, 0.08) 100%)',
  },
];

export function customToBackdrop(custom: CustomBackdrop): BackdropDefinition {
  return {
    id: custom.id,
    name: custom.name,
    category: 'custom',
    imageUrl: custom.imageUrl,
    position: '50% 50%',
    isLight: false,
    baseColor: '#0e1d26',
    panelBg: DARK_PANEL,
    panelBgElevated: DARK_PANEL_ELEVATED,
    textColor: '#f4f3ee',
    mutedColor: '#b8c7ce',
    lineColor: 'rgba(244, 243, 238, 0.15)',
    accentColor: '#f3ad65',
    accentInk: '#102029',
    scrimBalanced:
      'linear-gradient(180deg, rgba(6, 18, 26, 0.52) 0%, rgba(6, 18, 26, 0.36) 46%, rgba(6, 18, 26, 0.82) 100%)',
    scrimDeep:
      'linear-gradient(180deg, rgba(6, 16, 24, 0.72) 0%, rgba(6, 16, 24, 0.58) 50%, rgba(6, 16, 24, 0.90) 100%)',
  };
}

export function getAllBackdrops(customBackdrops: CustomBackdrop[] = []): BackdropDefinition[] {
  return [...CURATED_BACKDROPS, ...customBackdrops.map(customToBackdrop)];
}

export function getBackdropById(
  id: string | undefined,
  customBackdrops: CustomBackdrop[] = []
): BackdropDefinition {
  const all = getAllBackdrops(customBackdrops);
  return all.find((b) => b.id === id) ?? CURATED_BACKDROPS[0];
}
