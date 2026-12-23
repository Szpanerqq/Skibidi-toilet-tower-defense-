export type CatalogArmorTier = 'none' | 'light' | 'heavy';

export interface SkibidiVariantDef {
  id: string;
  name: string;
  minWave: number;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  armorTier: CatalogArmorTier;
  armorMult: number;
  scale: number;
  porcelainColor: number;
  headColor: number;
  eyeColor: number;
  accentColor: number;
  hasSunglasses: boolean;
  hasHeadphones: boolean;
  hasJetpack: boolean;
  hasLasers: boolean;
  hasSaw: boolean;
  hasCrown: boolean;
  hasCape: boolean;
  hasCore: boolean;
  hasShield: boolean;
  hasWings: boolean;
  hasMultiHead: boolean;
  hasSpiderLegs: boolean;
  hasRockets: boolean;
  hasTurret: boolean;
  hasAntenna: boolean;
  hasHalo: boolean;
}

// 67 Skibidi prefixes × 9 toilet chassis = 603 unique Skibidi Toilet types (active from wave 1!)
const SKIBIDI_PREFIXES: Array<{
  label: string;
  minWave: number;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  armorTier: CatalogArmorTier;
  armorMult: number;
  scale: number;
  porcelain: number;
  head: number;
  eye: number;
  accent: number;
  hasSunglasses?: boolean;
  hasHeadphones?: boolean;
  hasJetpack?: boolean;
  hasLasers?: boolean;
  hasSaw?: boolean;
  hasCrown?: boolean;
  hasCape?: boolean;
  hasCore?: boolean;
  hasShield?: boolean;
  hasWings?: boolean;
  hasMultiHead?: boolean;
  hasSpiderLegs?: boolean;
  hasRockets?: boolean;
  hasTurret?: boolean;
  hasAntenna?: boolean;
  hasHalo?: boolean;
}> = [
  // Tier 1: Weak & goofy Skibidi Toilets RIGHT FROM WAVE 1!
  { label: 'Mini', minWave: 1, tier: 1, hpMult: 0.42, speedMult: 1.25, dmgMult: 0.5, armorTier: 'none', armorMult: 0, scale: 0.72, porcelain: 0xf8fafc, head: 0xf1c27d, eye: 0x0f172a, accent: 0x94a3b8 },
  { label: 'Klasyczny', minWave: 1, tier: 1, hpMult: 0.72, speedMult: 1.05, dmgMult: 0.75, armorTier: 'none', armorMult: 0, scale: 0.9, porcelain: 0xf1f5f9, head: 0xe0ac69, eye: 0x111827, accent: 0x64748b },
  { label: 'Śpiący', minWave: 1, tier: 1, hpMult: 0.6, speedMult: 0.88, dmgMult: 0.6, armorTier: 'none', armorMult: 0, scale: 0.86, porcelain: 0xe2e8f0, head: 0xf3d5b5, eye: 0x334155, accent: 0x38bdf8 },
  { label: 'Wściekły', minWave: 1, tier: 1, hpMult: 0.88, speedMult: 1.18, dmgMult: 0.88, armorTier: 'none', armorMult: 0, scale: 0.94, porcelain: 0xfef2f2, head: 0xfca5a5, eye: 0xef4444, accent: 0xef4444 },
  { label: 'Gangster', minWave: 1, tier: 1, hpMult: 0.92, speedMult: 1.1, dmgMult: 0.85, armorTier: 'none', armorMult: 0, scale: 0.92, porcelain: 0x334155, head: 0xd4a373, eye: 0x0f172a, accent: 0xf59e0b, hasSunglasses: true },
  { label: 'Kucharz', minWave: 2, tier: 1, hpMult: 0.84, speedMult: 1.02, dmgMult: 0.78, armorTier: 'none', armorMult: 0, scale: 0.9, porcelain: 0xffffff, head: 0xf1c27d, eye: 0x1e293b, accent: 0xef4444 },
  { label: 'Szkolny', minWave: 2, tier: 1, hpMult: 0.8, speedMult: 1.12, dmgMult: 0.82, armorTier: 'none', armorMult: 0, scale: 0.88, porcelain: 0xfef9c3, head: 0xf1c27d, eye: 0x1e293b, accent: 0xfacc15, hasHeadphones: true },
  { label: 'Brudny', minWave: 3, tier: 1, hpMult: 0.95, speedMult: 0.96, dmgMult: 0.9, armorTier: 'none', armorMult: 0, scale: 0.96, porcelain: 0xd6d3d1, head: 0xa8a29e, eye: 0x78350f, accent: 0x78350f },
  { label: 'Pielęgniarz', minWave: 3, tier: 1, hpMult: 1.02, speedMult: 1.0, dmgMult: 0.8, armorTier: 'none', armorMult: 0, scale: 0.92, porcelain: 0xf0fdf4, head: 0xf3d5b5, eye: 0x16a34a, accent: 0x22c55e, hasAntenna: true },
  { label: 'Klaun', minWave: 4, tier: 1, hpMult: 0.9, speedMult: 1.28, dmgMult: 0.95, armorTier: 'none', armorMult: 0, scale: 0.94, porcelain: 0xfdf2f8, head: 0xffffff, eye: 0xef4444, accent: 0xec4899, hasHeadphones: true },
  { label: 'Szybki', minWave: 4, tier: 1, hpMult: 0.68, speedMult: 1.55, dmgMult: 0.72, armorTier: 'none', armorMult: 0, scale: 0.84, porcelain: 0xecfeff, head: 0xf1c27d, eye: 0x06b6d4, accent: 0x22d3ee, hasSunglasses: true },

  // Tier 2: Street & Gang Skibidi Toilets (waves 5–30)
  { label: 'Kiblowy', minWave: 5, tier: 2, hpMult: 1.15, speedMult: 1.04, dmgMult: 1.0, armorTier: 'none', armorMult: 0, scale: 1.0, porcelain: 0xe0e7ff, head: 0xd4a373, eye: 0x1e1b4b, accent: 0x6366f1 },
  { label: 'Nindża', minWave: 6, tier: 2, hpMult: 1.12, speedMult: 1.48, dmgMult: 1.15, armorTier: 'none', armorMult: 0, scale: 0.94, porcelain: 0x09090b, head: 0x18181b, eye: 0xef4444, accent: 0xdc2626, hasSunglasses: true },
  { label: 'Szpieg', minWave: 7, tier: 2, hpMult: 1.18, speedMult: 1.32, dmgMult: 1.05, armorTier: 'none', armorMult: 0, scale: 0.96, porcelain: 0x1e293b, head: 0xe0ac69, eye: 0x22d3ee, accent: 0x38bdf8, hasSunglasses: true },
  { label: 'Muzyczny', minWave: 9, tier: 2, hpMult: 1.25, speedMult: 1.12, dmgMult: 1.08, armorTier: 'none', armorMult: 0, scale: 1.02, porcelain: 0xf5d0fe, head: 0xf1c27d, eye: 0xc026d3, accent: 0xd946ef, hasHeadphones: true },
  { label: 'Dron', minWave: 11, tier: 2, hpMult: 1.32, speedMult: 1.42, dmgMult: 1.12, armorTier: 'light', armorMult: 0.45, scale: 0.96, porcelain: 0x94a3b8, head: 0xe2e8f0, eye: 0x00e5ff, accent: 0x06b6d4, hasJetpack: true, hasAntenna: true },
  { label: 'Policjant', minWave: 12, tier: 2, hpMult: 1.48, speedMult: 1.02, dmgMult: 1.18, armorTier: 'light', armorMult: 0.65, scale: 1.04, porcelain: 0xbfdbfe, head: 0xe0ac69, eye: 0x1d4ed8, accent: 0x3b82f6, hasSunglasses: true },
  { label: 'Rzemieślnik', minWave: 15, tier: 2, hpMult: 1.55, speedMult: 0.98, dmgMult: 1.25, armorTier: 'light', armorMult: 0.55, scale: 1.06, porcelain: 0xfde68a, head: 0xc68642, eye: 0xb45309, accent: 0xf59e0b, hasSaw: true },
  { label: 'Kamikaze', minWave: 18, tier: 2, hpMult: 1.12, speedMult: 1.65, dmgMult: 2.0, armorTier: 'none', armorMult: 0, scale: 0.94, porcelain: 0xfecaca, head: 0xef4444, eye: 0xfef08a, accent: 0xf97316, hasCore: true },
  { label: 'Komandos', minWave: 20, tier: 2, hpMult: 1.72, speedMult: 1.16, dmgMult: 1.42, armorTier: 'light', armorMult: 0.75, scale: 1.06, porcelain: 0x3f6212, head: 0xd4a373, eye: 0xfacc15, accent: 0x84cc16, hasRockets: true, hasSunglasses: true },
  { label: 'Pancerz', minWave: 22, tier: 2, hpMult: 1.9, speedMult: 0.88, dmgMult: 1.35, armorTier: 'light', armorMult: 0.95, scale: 1.1, porcelain: 0xcbd5e1, head: 0x94a3b8, eye: 0x38bdf8, accent: 0x475569, hasShield: true },
  { label: 'Lotnik', minWave: 26, tier: 2, hpMult: 1.65, speedMult: 1.38, dmgMult: 1.28, armorTier: 'none', armorMult: 0, scale: 1.0, porcelain: 0xe0f2fe, head: 0xf1c27d, eye: 0x0284c7, accent: 0x38bdf8, hasJetpack: true, hasSunglasses: true },
  { label: 'Rakieta', minWave: 28, tier: 2, hpMult: 1.82, speedMult: 1.24, dmgMult: 1.52, armorTier: 'light', armorMult: 0.68, scale: 1.08, porcelain: 0x7f1d1d, head: 0xe0ac69, eye: 0xfef08a, accent: 0xf97316, hasRockets: true, hasJetpack: true },

  // Tier 3: Combat & Tech Skibidi Toilets (waves 32–140)
  { label: 'Piłowy', minWave: 32, tier: 3, hpMult: 2.25, speedMult: 1.14, dmgMult: 1.6, armorTier: 'light', armorMult: 0.85, scale: 1.14, porcelain: 0xd1d5db, head: 0xc68642, eye: 0xff1e42, accent: 0xef4444, hasSaw: true, hasSunglasses: true },
  { label: 'Kwasowy', minWave: 35, tier: 3, hpMult: 2.38, speedMult: 1.12, dmgMult: 1.68, armorTier: 'light', armorMult: 0.82, scale: 1.14, porcelain: 0x4d7c0f, head: 0xbef264, eye: 0xfef08a, accent: 0x84cc16, hasCore: true, hasTurret: true },
  { label: 'Laserowy', minWave: 40, tier: 3, hpMult: 2.45, speedMult: 1.08, dmgMult: 1.72, armorTier: 'light', armorMult: 0.95, scale: 1.16, porcelain: 0x334155, head: 0xe0ac69, eye: 0xff0044, accent: 0xff1e42, hasLasers: true, hasSunglasses: true },
  { label: 'Naukowy', minWave: 50, tier: 3, hpMult: 2.75, speedMult: 0.96, dmgMult: 1.65, armorTier: 'light', armorMult: 1.15, scale: 1.18, porcelain: 0xecfdf5, head: 0xe2e8f0, eye: 0x10b981, accent: 0x06b6d4, hasLasers: true, hasCore: true, hasAntenna: true },
  { label: 'Płaszczowy', minWave: 62, tier: 3, hpMult: 2.9, speedMult: 1.15, dmgMult: 1.8, armorTier: 'none', armorMult: 0, scale: 1.16, porcelain: 0x1f2937, head: 0x9ca3af, eye: 0xa855f7, accent: 0x7e22ce, hasCape: true, hasSunglasses: true },
  { label: 'Mutant', minWave: 70, tier: 3, hpMult: 3.15, speedMult: 1.08, dmgMult: 2.02, armorTier: 'light', armorMult: 0.9, scale: 1.22, porcelain: 0x3f6212, head: 0x84cc16, eye: 0xff1e42, accent: 0xa3e635, hasSaw: true, hasMultiHead: true },
  { label: 'Wampirzy', minWave: 75, tier: 3, hpMult: 3.1, speedMult: 1.24, dmgMult: 1.95, armorTier: 'none', armorMult: 0, scale: 1.16, porcelain: 0x450a0a, head: 0xfecaca, eye: 0xff0033, accent: 0xe11d48, hasCape: true, hasWings: true },
  { label: 'Toksyczny', minWave: 90, tier: 3, hpMult: 3.25, speedMult: 1.06, dmgMult: 1.9, armorTier: 'light', armorMult: 1.05, scale: 1.18, porcelain: 0x365314, head: 0x84cc16, eye: 0xfef08a, accent: 0xa3e635, hasCore: true, hasLasers: true },
  { label: 'Plazmowy', minWave: 100, tier: 3, hpMult: 3.45, speedMult: 1.2, dmgMult: 2.05, armorTier: 'light', armorMult: 1.1, scale: 1.18, porcelain: 0x4c1d95, head: 0xd8b4fe, eye: 0xf0abfc, accent: 0xc026d3, hasLasers: true, hasCore: true },
  { label: 'Odrzutowy', minWave: 110, tier: 3, hpMult: 3.4, speedMult: 1.48, dmgMult: 2.0, armorTier: 'light', armorMult: 0.9, scale: 1.16, porcelain: 0x0f172a, head: 0xe0ac69, eye: 0xf97316, accent: 0xf97316, hasJetpack: true, hasLasers: true, hasSunglasses: true },
  { label: 'Gromowładny', minWave: 125, tier: 3, hpMult: 3.65, speedMult: 1.26, dmgMult: 2.18, armorTier: 'heavy', armorMult: 1.15, scale: 1.2, porcelain: 0x1e3a8a, head: 0x93c5fd, eye: 0xffffff, accent: 0x38bdf8, hasAntenna: true, hasLasers: true, hasCore: true },
  { label: 'Dwugłowy', minWave: 135, tier: 3, hpMult: 3.8, speedMult: 1.02, dmgMult: 2.15, armorTier: 'heavy', armorMult: 1.2, scale: 1.24, porcelain: 0xf1f5f9, head: 0xe0ac69, eye: 0xff3b5c, accent: 0xf59e0b, hasMultiHead: true, hasSunglasses: true },

  // Tier 4: Heavy Armored & G-Man Style Toilets (waves 170–680)
  { label: 'G-Man', minWave: 170, tier: 4, hpMult: 4.8, speedMult: 1.1, dmgMult: 2.5, armorTier: 'heavy', armorMult: 1.5, scale: 1.32, porcelain: 0x1e293b, head: 0xd9a066, eye: 0xfef08a, accent: 0xfbbf24, hasSunglasses: true, hasLasers: true, hasJetpack: true },
  { label: 'Strider', minWave: 190, tier: 4, hpMult: 5.1, speedMult: 1.16, dmgMult: 2.58, armorTier: 'heavy', armorMult: 1.65, scale: 1.34, porcelain: 0x1e293b, head: 0xe0ac69, eye: 0xff1e42, accent: 0xf97316, hasSpiderLegs: true, hasLasers: true, hasTurret: true },
  { label: 'Ciężki', minWave: 210, tier: 4, hpMult: 5.4, speedMult: 0.88, dmgMult: 2.65, armorTier: 'heavy', armorMult: 1.9, scale: 1.36, porcelain: 0x475569, head: 0x94a3b8, eye: 0x38bdf8, accent: 0x0284c7, hasShield: true, hasLasers: true, hasTurret: true },
  { label: 'Ognisty', minWave: 260, tier: 4, hpMult: 5.8, speedMult: 1.14, dmgMult: 2.8, armorTier: 'heavy', armorMult: 1.4, scale: 1.3, porcelain: 0x7c2d12, head: 0xfb923c, eye: 0xfef08a, accent: 0xff5722, hasCore: true, hasJetpack: true, hasRockets: true },
  { label: 'Parasolowy', minWave: 295, tier: 4, hpMult: 6.0, speedMult: 1.18, dmgMult: 2.85, armorTier: 'heavy', armorMult: 1.6, scale: 1.32, porcelain: 0x4c1d95, head: 0xc4b5fd, eye: 0x00e5ff, accent: 0xec4899, hasWings: true, hasShield: true, hasHalo: true },
  { label: 'Elektryczny', minWave: 320, tier: 4, hpMult: 6.2, speedMult: 1.25, dmgMult: 2.95, armorTier: 'heavy', armorMult: 1.55, scale: 1.3, porcelain: 0x1e3a8a, head: 0x7dd3fc, eye: 0xffffff, accent: 0x38bdf8, hasLasers: true, hasCore: true, hasAntenna: true },
  { label: 'Kriogeniczny', minWave: 390, tier: 4, hpMult: 6.8, speedMult: 1.0, dmgMult: 3.0, armorTier: 'heavy', armorMult: 1.8, scale: 1.32, porcelain: 0xbae6fd, head: 0x7dd3fc, eye: 0xffffff, accent: 0x0ea5e9, hasShield: true, hasWings: true },
  { label: 'Samuraj', minWave: 430, tier: 4, hpMult: 7.2, speedMult: 1.34, dmgMult: 3.2, armorTier: 'heavy', armorMult: 1.85, scale: 1.36, porcelain: 0x7f1d1d, head: 0xf1c27d, eye: 0xfef08a, accent: 0xfacc15, hasSaw: true, hasCape: true, hasCrown: true },
  { label: 'Piłotytan', minWave: 470, tier: 4, hpMult: 7.5, speedMult: 1.06, dmgMult: 3.25, armorTier: 'heavy', armorMult: 1.95, scale: 1.38, porcelain: 0x27272a, head: 0xc68642, eye: 0xff1e42, accent: 0xe11d48, hasSaw: true, hasLasers: true, hasJetpack: true },
  { label: 'Hologram', minWave: 560, tier: 4, hpMult: 7.9, speedMult: 1.4, dmgMult: 3.35, armorTier: 'light', armorMult: 1.5, scale: 1.26, porcelain: 0x06b6d4, head: 0xa5f3fc, eye: 0xffffff, accent: 0x22d3ee, hasWings: true, hasCore: true, hasHalo: true },
  { label: 'Titanowy', minWave: 615, tier: 4, hpMult: 8.6, speedMult: 0.98, dmgMult: 3.55, armorTier: 'heavy', armorMult: 2.15, scale: 1.42, porcelain: 0x334155, head: 0xcbd5e1, eye: 0x38bdf8, accent: 0x0ea5e9, hasTurret: true, hasShield: true, hasCore: true },
  { label: 'Złoty', minWave: 670, tier: 4, hpMult: 9.0, speedMult: 1.15, dmgMult: 3.6, armorTier: 'heavy', armorMult: 2.2, scale: 1.36, porcelain: 0xfacc15, head: 0xfde047, eye: 0xffffff, accent: 0xf59e0b, hasCrown: true, hasSunglasses: true, hasLasers: true },

  // Tier 5: Astro, Titan & Mutant Skibidi Toilets (waves 820–3400)
  { label: 'Astro', minWave: 820, tier: 5, hpMult: 11.2, speedMult: 1.42, dmgMult: 4.1, armorTier: 'heavy', armorMult: 2.3, scale: 1.42, porcelain: 0x1e1b4b, head: 0xc4b5fd, eye: 0xff1e42, accent: 0xf97316, hasJetpack: true, hasLasers: true, hasCore: true, hasWings: true, hasHalo: true },
  { label: 'Astro Warp', minWave: 1050, tier: 5, hpMult: 12.8, speedMult: 1.68, dmgMult: 4.4, armorTier: 'heavy', armorMult: 2.2, scale: 1.38, porcelain: 0x312e81, head: 0xe0e7ff, eye: 0x38bdf8, accent: 0x00e5ff, hasJetpack: true, hasShield: true, hasCore: true, hasHalo: true },
  { label: 'Astro Destroyer', minWave: 1200, tier: 5, hpMult: 13.8, speedMult: 1.3, dmgMult: 4.8, armorTier: 'heavy', armorMult: 2.45, scale: 1.45, porcelain: 0x0f172a, head: 0xfecaca, eye: 0xff3b5c, accent: 0xf97316, hasRockets: true, hasTurret: true, hasLasers: true, hasHalo: true },
  { label: 'Astro Detonator', minWave: 1350, tier: 5, hpMult: 14.5, speedMult: 1.25, dmgMult: 5.0, armorTier: 'heavy', armorMult: 2.5, scale: 1.46, porcelain: 0x18181b, head: 0xfca5a5, eye: 0xff0033, accent: 0xff1e42, hasSaw: true, hasLasers: true, hasCore: true, hasMultiHead: true },
  { label: 'Glitch', minWave: 1700, tier: 5, hpMult: 15.8, speedMult: 1.85, dmgMult: 4.8, armorTier: 'heavy', armorMult: 2.0, scale: 1.34, porcelain: 0x701a75, head: 0xf0abfc, eye: 0x00ff99, accent: 0xd946ef, hasLasers: true, hasWings: true, hasAntenna: true },
  { label: 'G-Man 5.0', minWave: 1900, tier: 5, hpMult: 17.2, speedMult: 1.28, dmgMult: 5.1, armorTier: 'heavy', armorMult: 2.55, scale: 1.48, porcelain: 0x18181b, head: 0xd9a066, eye: 0xfef08a, accent: 0xfacc15, hasSunglasses: true, hasLasers: true, hasRockets: true, hasShield: true, hasCore: true },
  { label: 'Neonowy', minWave: 2100, tier: 5, hpMult: 18.0, speedMult: 1.35, dmgMult: 5.2, armorTier: 'heavy', armorMult: 2.6, scale: 1.44, porcelain: 0x0f172a, head: 0x67e8f9, eye: 0xf472b6, accent: 0xec4899, hasHeadphones: true, hasLasers: true, hasJetpack: true, hasCore: true },
  { label: 'Wulkaniczny', minWave: 2550, tier: 5, hpMult: 20.5, speedMult: 1.12, dmgMult: 5.5, armorTier: 'heavy', armorMult: 2.9, scale: 1.5, porcelain: 0x450a0a, head: 0xef4444, eye: 0xfef08a, accent: 0xf97316, hasSaw: true, hasCore: true, hasCape: true },
  { label: 'Astro Król', minWave: 2800, tier: 5, hpMult: 22.8, speedMult: 1.28, dmgMult: 5.8, armorTier: 'heavy', armorMult: 3.0, scale: 1.54, porcelain: 0x1e1b4b, head: 0xfef08a, eye: 0xff1e42, accent: 0xf59e0b, hasCrown: true, hasHalo: true, hasLasers: true, hasRockets: true, hasWings: true },
  { label: 'Mroczny Król', minWave: 3000, tier: 5, hpMult: 24.0, speedMult: 1.2, dmgMult: 6.0, armorTier: 'heavy', armorMult: 3.1, scale: 1.54, porcelain: 0x09090b, head: 0x6b21a8, eye: 0xe879f9, accent: 0xa855f7, hasCrown: true, hasCape: true, hasLasers: true, hasShield: true },

  // Tier 6: Cosmic / God-Tier Skibidi Toilets (waves 3600–9999)
  { label: 'Diamentowy', minWave: 3600, tier: 6, hpMult: 28.0, speedMult: 1.26, dmgMult: 6.5, armorTier: 'heavy', armorMult: 3.4, scale: 1.56, porcelain: 0x67e8f9, head: 0xe0f2fe, eye: 0xffffff, accent: 0x22d3ee, hasCrown: true, hasShield: true, hasWings: true },
  { label: 'Plazmowy Titan', minWave: 4300, tier: 6, hpMult: 33.0, speedMult: 1.18, dmgMult: 7.0, armorTier: 'heavy', armorMult: 3.5, scale: 1.62, porcelain: 0x4a044e, head: 0xe879f9, eye: 0xffffff, accent: 0xc026d3, hasLasers: true, hasCore: true, hasJetpack: true, hasMultiHead: true },
  { label: 'Hyper Astro', minWave: 4700, tier: 6, hpMult: 36.5, speedMult: 1.6, dmgMult: 7.4, armorTier: 'heavy', armorMult: 3.6, scale: 1.6, porcelain: 0x0f172a, head: 0x38bdf8, eye: 0xffffff, accent: 0x00e5ff, hasHalo: true, hasRockets: true, hasJetpack: true, hasLasers: true, hasWings: true },
  { label: 'Kwantowy', minWave: 5100, tier: 6, hpMult: 39.0, speedMult: 1.52, dmgMult: 7.5, armorTier: 'heavy', armorMult: 3.6, scale: 1.58, porcelain: 0x022c22, head: 0x6ee7b7, eye: 0xffffff, accent: 0x10b981, hasCore: true, hasShield: true, hasWings: true },
  { label: 'Solaris', minWave: 6000, tier: 6, hpMult: 46.0, speedMult: 1.32, dmgMult: 8.2, armorTier: 'heavy', armorMult: 3.8, scale: 1.66, porcelain: 0xfef08a, head: 0xfbbf24, eye: 0xffffff, accent: 0xf97316, hasCrown: true, hasWings: true, hasCape: true, hasCore: true, hasHalo: true },
  { label: 'Void Toilet', minWave: 6500, tier: 6, hpMult: 51.0, speedMult: 1.3, dmgMult: 8.6, armorTier: 'heavy', armorMult: 4.0, scale: 1.7, porcelain: 0x030712, head: 0x1e1b4b, eye: 0xa855f7, accent: 0x7e22ce, hasHalo: true, hasSpiderLegs: true, hasCape: true, hasCore: true },
  { label: 'Czarna Dziura', minWave: 7000, tier: 6, hpMult: 55.0, speedMult: 1.24, dmgMult: 9.0, armorTier: 'heavy', armorMult: 4.2, scale: 1.72, porcelain: 0x020617, head: 0x3b0764, eye: 0xe879f9, accent: 0x9333ea, hasCape: true, hasShield: true, hasCore: true, hasMultiHead: true },
  { label: 'Supernova', minWave: 7600, tier: 6, hpMult: 62.0, speedMult: 1.42, dmgMult: 9.6, armorTier: 'heavy', armorMult: 4.35, scale: 1.74, porcelain: 0xfef3c7, head: 0xf97316, eye: 0xffffff, accent: 0xef4444, hasHalo: true, hasRockets: true, hasWings: true, hasCore: true },
  { label: 'Infinity', minWave: 8100, tier: 6, hpMult: 68.0, speedMult: 1.38, dmgMult: 10.0, armorTier: 'heavy', armorMult: 4.5, scale: 1.76, porcelain: 0xf8fafc, head: 0xf472b6, eye: 0x00e5ff, accent: 0xec4899, hasCrown: true, hasWings: true, hasLasers: true, hasShield: true, hasCore: true, hasHalo: true },
  { label: 'Omega Bóg', minWave: 9200, tier: 6, hpMult: 85.0, speedMult: 1.45, dmgMult: 12.0, armorTier: 'heavy', armorMult: 5.0, scale: 1.84, porcelain: 0xfacc15, head: 0xffffff, eye: 0xff1e42, accent: 0xfbbf24, hasCrown: true, hasCape: true, hasWings: true, hasLasers: true, hasSaw: true, hasShield: true, hasCore: true, hasMultiHead: true, hasHalo: true, hasRockets: true, hasTurret: true },
];

const SKIBIDI_CHASSIS: Array<{
  key: string;
  label: string;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  scaleMult: number;
  extraWave: number;
}> = [
  { key: 'std', label: 'Skibidi Toilet', hpMult: 1.0, speedMult: 1.0, dmgMult: 1.0, scaleMult: 1.0, extraWave: 0 },
  { key: 'mini', label: 'Mini Skibidi', hpMult: 0.58, speedMult: 1.34, dmgMult: 0.72, scaleMult: 0.8, extraWave: 0 },
  { key: 'pajak', label: 'Skibidi Pająk', hpMult: 1.28, speedMult: 1.24, dmgMult: 1.2, scaleMult: 1.06, extraWave: 1 },
  { key: 'jet', label: 'Skibidi Odrzutowiec', hpMult: 0.96, speedMult: 1.52, dmgMult: 1.15, scaleMult: 0.98, extraWave: 2 },
  { key: 'gunner', label: 'Skibidi Strzelec', hpMult: 1.42, speedMult: 0.98, dmgMult: 1.45, scaleMult: 1.1, extraWave: 2 },
  { key: 'saw', label: 'Skibidi Piła', hpMult: 1.65, speedMult: 1.1, dmgMult: 1.55, scaleMult: 1.12, extraWave: 3 },
  { key: 'czolg', label: 'Skibidi Czołg', hpMult: 2.4, speedMult: 0.72, dmgMult: 1.9, scaleMult: 1.24, extraWave: 4 },
  { key: 'titan', label: 'Skibidi Gigant', hpMult: 3.3, speedMult: 0.65, dmgMult: 2.4, scaleMult: 1.38, extraWave: 7 },
  { key: 'bossik', label: 'Skibidi Bossik', hpMult: 4.1, speedMult: 0.78, dmgMult: 2.8, scaleMult: 1.46, extraWave: 9 },
];

export const SKIBIDI_VARIANTS: SkibidiVariantDef[] = [];
for (let p = 0; p < SKIBIDI_PREFIXES.length; p++) {
  const pref = SKIBIDI_PREFIXES[p];
  for (let c = 0; c < SKIBIDI_CHASSIS.length; c++) {
    const ch = SKIBIDI_CHASSIS[c];
    SKIBIDI_VARIANTS.push({
      id: `sk_${p}_${c}`,
      name: `${pref.label} ${ch.label}`,
      minWave: pref.minWave + (pref.minWave === 1 && c <= 1 ? 0 : ch.extraWave),
      tier: pref.tier,
      hpMult: +(pref.hpMult * ch.hpMult).toFixed(2),
      speedMult: +(pref.speedMult * ch.speedMult).toFixed(2),
      dmgMult: +(pref.dmgMult * ch.dmgMult).toFixed(2),
      armorTier: pref.armorTier,
      armorMult: pref.armorMult,
      scale: +(pref.scale * ch.scaleMult).toFixed(2),
      porcelainColor: pref.porcelain,
      headColor: pref.head,
      eyeColor: pref.eye,
      accentColor: pref.accent,
      hasSunglasses: Boolean(pref.hasSunglasses),
      hasHeadphones: Boolean(pref.hasHeadphones),
      hasJetpack: Boolean(pref.hasJetpack) || ch.key === 'jet',
      hasLasers: Boolean(pref.hasLasers) || ch.key === 'gunner',
      hasSaw: Boolean(pref.hasSaw) || ch.key === 'czolg' || ch.key === 'saw',
      hasCrown: Boolean(pref.hasCrown) || ch.key === 'bossik',
      hasCape: Boolean(pref.hasCape),
      hasCore: Boolean(pref.hasCore) || ch.key === 'titan' || ch.key === 'bossik',
      hasShield: Boolean(pref.hasShield) || ch.key === 'bossik',
      hasWings: Boolean(pref.hasWings),
      hasMultiHead: Boolean(pref.hasMultiHead),
      hasSpiderLegs: Boolean(pref.hasSpiderLegs) || ch.key === 'pajak',
      hasRockets: Boolean(pref.hasRockets) || ch.key === 'jet',
      hasTurret: Boolean(pref.hasTurret) || ch.key === 'czolg' || ch.key === 'gunner',
      hasAntenna: Boolean(pref.hasAntenna),
      hasHalo: Boolean(pref.hasHalo),
    });
  }
}

export interface InfectedUnitVariantDef {
  id: string;
  name: string;
  unitHead: 'camera' | 'speaker' | 'tv' | 'drill' | 'clock' | 'drone';
  minWave: number;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  armorTier: CatalogArmorTier;
  armorMult: number;
  scale: number;
  suitColor: number;
  accentColor: number;
  isTitan?: boolean;
  isUpgraded?: boolean;
}

// Infected electrocuted versions of EVERY unit in the game (weaker ones from wave 5, mega strong titans later!)
export const INFECTED_UNIT_VARIANTS: InfectedUnitVariantDef[] = [
  // Weak / early Infected (waves 5–18)
  { id: 'inf_poor_cam', name: 'Infected Poor Cameraman', unitHead: 'camera', minWave: 5, tier: 1, hpMult: 2.1, speedMult: 1.08, dmgMult: 1.6, armorTier: 'none', armorMult: 0, scale: 0.94, suitColor: 0x334155, accentColor: 0x38bdf8 },
  { id: 'inf_cam', name: 'Infected Cameraman', unitHead: 'camera', minWave: 5, tier: 1, hpMult: 2.5, speedMult: 1.15, dmgMult: 1.8, armorTier: 'none', armorMult: 0, scale: 0.98, suitColor: 0x1e293b, accentColor: 0x0ea5e9 },
  { id: 'inf_police_cam', name: 'Infected Police Cameraman', unitHead: 'camera', minWave: 6, tier: 1, hpMult: 3.1, speedMult: 1.12, dmgMult: 2.0, armorTier: 'light', armorMult: 0.55, scale: 1.02, suitColor: 0x1e3a8a, accentColor: 0x38bdf8 },
  { id: 'inf_drillman', name: 'Infected Drillman', unitHead: 'drill', minWave: 7, tier: 1, hpMult: 3.6, speedMult: 1.1, dmgMult: 2.2, armorTier: 'light', armorMult: 0.6, scale: 1.04, suitColor: 0x451a03, accentColor: 0x38bdf8 },
  { id: 'inf_arrow_drill', name: 'Infected Arrow Drillman', unitHead: 'drill', minWave: 8, tier: 2, hpMult: 3.8, speedMult: 1.2, dmgMult: 2.3, armorTier: 'light', armorMult: 0.5, scale: 1.02, suitColor: 0x78350f, accentColor: 0x7dd3fc },
  { id: 'inf_small_cam_base', name: 'Infected Small Camera Base', unitHead: 'drone', minWave: 9, tier: 2, hpMult: 4.1, speedMult: 1.28, dmgMult: 2.2, armorTier: 'light', armorMult: 0.65, scale: 1.05, suitColor: 0x0f172a, accentColor: 0x22d3ee },
  { id: 'inf_speakerman', name: 'Infected Speakerman', unitHead: 'speaker', minWave: 10, tier: 2, hpMult: 4.5, speedMult: 1.18, dmgMult: 2.5, armorTier: 'light', armorMult: 0.6, scale: 1.06, suitColor: 0x1f2937, accentColor: 0x38bdf8 },
  { id: 'inf_granader', name: 'Infected Speakerman Granader', unitHead: 'speaker', minWave: 12, tier: 2, hpMult: 4.9, speedMult: 1.08, dmgMult: 2.8, armorTier: 'light', armorMult: 0.7, scale: 1.08, suitColor: 0x374151, accentColor: 0x0ea5e9 },
  { id: 'inf_uzi', name: 'Infected Uzi Speakerman', unitHead: 'speaker', minWave: 14, tier: 2, hpMult: 4.7, speedMult: 1.32, dmgMult: 2.7, armorTier: 'light', armorMult: 0.55, scale: 1.04, suitColor: 0x111827, accentColor: 0x7dd3fc },

  // Mid Infected (waves 18–95)
  { id: 'inf_tv_man', name: 'Infected TV Man', unitHead: 'tv', minWave: 18, tier: 3, hpMult: 6.2, speedMult: 1.16, dmgMult: 3.1, armorTier: 'light', armorMult: 0.85, scale: 1.12, suitColor: 0x1e1b4b, accentColor: 0x38bdf8 },
  { id: 'inf_tv_sniper', name: 'Infected TV Sniper', unitHead: 'tv', minWave: 22, tier: 3, hpMult: 6.5, speedMult: 1.24, dmgMult: 3.6, armorTier: 'light', armorMult: 0.75, scale: 1.1, suitColor: 0x312e81, accentColor: 0x00e5ff },
  { id: 'inf_clockman', name: 'Infected Clockman', unitHead: 'clock', minWave: 28, tier: 3, hpMult: 7.4, speedMult: 1.22, dmgMult: 3.5, armorTier: 'heavy', armorMult: 0.95, scale: 1.14, suitColor: 0x422006, accentColor: 0x38bdf8 },
  { id: 'inf_scientist', name: 'Infected Scientist Cameraman', unitHead: 'camera', minWave: 35, tier: 3, hpMult: 8.2, speedMult: 1.1, dmgMult: 3.4, armorTier: 'heavy', armorMult: 1.15, scale: 1.16, suitColor: 0xe2e8f0, accentColor: 0x0ea5e9 },
  { id: 'inf_santa_tv', name: 'Infected Santa TV Man', unitHead: 'tv', minWave: 42, tier: 3, hpMult: 8.8, speedMult: 1.08, dmgMult: 3.3, armorTier: 'light', armorMult: 0.9, scale: 1.16, suitColor: 0x7f1d1d, accentColor: 0x38bdf8 },
  { id: 'inf_rpg', name: 'Infected RPG Speakerman', unitHead: 'speaker', minWave: 52, tier: 3, hpMult: 10.5, speedMult: 1.02, dmgMult: 4.4, armorTier: 'heavy', armorMult: 1.25, scale: 1.22, suitColor: 0x18181b, accentColor: 0x22d3ee },
  { id: 'inf_minigun_clock', name: 'Infected Minigun Clockman', unitHead: 'clock', minWave: 68, tier: 4, hpMult: 12.2, speedMult: 1.12, dmgMult: 4.8, armorTier: 'heavy', armorMult: 1.4, scale: 1.24, suitColor: 0x3b2f0b, accentColor: 0x38bdf8 },
  { id: 'inf_flame_speaker', name: 'Infected Flametrover Speakerman', unitHead: 'speaker', minWave: 85, tier: 4, hpMult: 13.8, speedMult: 1.18, dmgMult: 5.2, armorTier: 'heavy', armorMult: 1.35, scale: 1.26, suitColor: 0x450a0a, accentColor: 0x00e5ff },

  // Heavy Infected Titans (waves 130–900)
  { id: 'inf_titan_cam', name: 'Infected Titan Cameraman', unitHead: 'camera', minWave: 130, tier: 5, hpMult: 22.0, speedMult: 0.98, dmgMult: 7.0, armorTier: 'heavy', armorMult: 1.8, scale: 1.48, suitColor: 0x0f172a, accentColor: 0x38bdf8, isTitan: true },
  { id: 'inf_titan_speaker', name: 'Infected Titan Speakerman', unitHead: 'speaker', minWave: 180, tier: 5, hpMult: 26.0, speedMult: 1.1, dmgMult: 7.5, armorTier: 'heavy', armorMult: 1.7, scale: 1.5, suitColor: 0x27272a, accentColor: 0x0ea5e9, isTitan: true },
  { id: 'inf_titan_tv', name: 'Infected Titan TV Man', unitHead: 'tv', minWave: 260, tier: 5, hpMult: 32.0, speedMult: 1.0, dmgMult: 8.5, armorTier: 'heavy', armorMult: 2.0, scale: 1.56, suitColor: 0x1e1b4b, accentColor: 0x22d3ee, isTitan: true },
  { id: 'inf_upg_titan_cam', name: 'Infected Upgraded Titan Cameraman', unitHead: 'camera', minWave: 380, tier: 5, hpMult: 42.0, speedMult: 1.06, dmgMult: 10.0, armorTier: 'heavy', armorMult: 2.3, scale: 1.62, suitColor: 0x020617, accentColor: 0x38bdf8, isTitan: true, isUpgraded: true },
  { id: 'inf_upg_titan_speaker', name: 'Infected Upgraded Titan Speakerman', unitHead: 'speaker', minWave: 540, tier: 6, hpMult: 52.0, speedMult: 1.18, dmgMult: 11.5, armorTier: 'heavy', armorMult: 2.4, scale: 1.66, suitColor: 0x18181b, accentColor: 0x00e5ff, isTitan: true, isUpgraded: true },
  { id: 'inf_upg_titan_tv', name: 'Infected Upgraded Titan TV Man', unitHead: 'tv', minWave: 760, tier: 6, hpMult: 68.0, speedMult: 1.1, dmgMult: 13.5, armorTier: 'heavy', armorMult: 2.8, scale: 1.72, suitColor: 0x0f0720, accentColor: 0x38bdf8, isTitan: true, isUpgraded: true },
  { id: 'inf_titan_clock', name: 'Infected Titan Clockman', unitHead: 'clock', minWave: 1100, tier: 6, hpMult: 88.0, speedMult: 1.14, dmgMult: 16.0, armorTier: 'heavy', armorMult: 3.1, scale: 1.76, suitColor: 0x451a03, accentColor: 0x7dd3fc, isTitan: true, isUpgraded: true },
  { id: 'inf_titan_drill', name: 'Infected Titan DrillMan', unitHead: 'drill', minWave: 1600, tier: 6, hpMult: 120.0, speedMult: 1.08, dmgMult: 19.0, armorTier: 'heavy', armorMult: 3.5, scale: 1.82, suitColor: 0x431407, accentColor: 0x00e5ff, isTitan: true, isUpgraded: true },
  { id: 'inf_upg_titan_clock', name: 'Infected Upgraded Titan Clockman', unitHead: 'clock', minWave: 2400, tier: 6, hpMult: 185.0, speedMult: 1.2, dmgMult: 24.0, armorTier: 'heavy', armorMult: 4.0, scale: 1.9, suitColor: 0x1c1917, accentColor: 0x38bdf8, isTitan: true, isUpgraded: true },
];

export function getUnlockedSkibidis(wave: number): SkibidiVariantDef[] {
  const list = SKIBIDI_VARIANTS.filter((s) => s.minWave <= wave);
  return list.length > 0 ? list : [SKIBIDI_VARIANTS[0]];
}

export function getUnlockedInfected(wave: number): InfectedUnitVariantDef[] {
  return INFECTED_UNIT_VARIANTS.filter((inf) => inf.minWave <= wave);
}
