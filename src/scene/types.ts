export type BlockMaterialId = 'oak' | 'stone' | 'terracotta' | 'toy';

export type CameraMode = 'third' | 'first';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type SurfaceType = BlockMaterialId | 'grass' | 'brass' | 'plinth';

export interface ColliderBox {
  kind: 'box';
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  surface: SurfaceType;
}

export interface ColliderRamp {
  kind: 'ramp';
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Height at the low end of the ramp */
  lowY: number;
  /** Height at the high end of the ramp */
  highY: number;
  /** Axis and direction along which height increases */
  riseDir: '+x' | '-x' | '+z' | '-z';
  surface: SurfaceType;
}

export type Collider = ColliderBox | ColliderRamp;

export interface HudSnapshot {
  x: number;
  y: number;
  z: number;
  surface: SurfaceType;
  onBlock: boolean;
  isGrounded: boolean;
  isMoving: boolean;
}

export const BLOCK_MATERIAL_LABELS: Record<BlockMaterialId, string> = {
  oak: 'Drewno',
  stone: 'Kamień',
  terracotta: 'Terakota',
  toy: 'Zabawkowy',
};

export const SURFACE_LABELS: Record<SurfaceType, string> = {
  oak: 'Drewniany klocek',
  stone: 'Kamienny klocek',
  terracotta: 'Klocek z terakoty',
  toy: 'Zabawkowy klocek',
  brass: 'Mosiężny rant',
  plinth: 'Blok boczny',
  grass: 'Dziedziniec',
};

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  day: 'Dzień',
  sunset: 'Zachód',
  night: 'Noc',
};

/** Dimensions of the main hero walkable square block (centered at X=0, Z=0) */
export const HERO_BLOCK = {
  width: 32.0,
  depth: 32.0,
  height: 1.45,
  halfW: 16.0,
  halfD: 16.0,
} as const;
