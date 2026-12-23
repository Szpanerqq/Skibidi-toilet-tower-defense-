import * as THREE from 'three';
import { HERO_BLOCK } from './types';
import { ZombieWaveManager } from './zombies';
import {
  getLevelDmgMult,
  getLevelFireRateMult,
  getLevelRangeMult,
  getMaxUnitLevel,
  getUpgradeCost,
} from '../game/meta';

export type UnitTypeId =
  | 'homeless'
  | 'policeman'
  | 'grenadier'
  | 'archer'
  | 'uzi'
  | 'sniper'
  | 'scientist'
  | 'rpg'
  | 'miniguner'
  | 'titan_speakerman'
  | 'flamethrower'
  | 'titan_cameraman'
  | 'tv_man'
  | 'upgraded_titan_cameraman'
  | 'santa_tv_man'
  | 'titan_tv_man'
  | 'cameraman'
  | 'upgraded_titan_speakerman'
  | 'upgraded_titan_tv_man'
  | 'small_camera_base'
  | 'titan_clockman'
  | 'titan_drillman'
  | 'drillman'
  | 'clockman'
  | 'speakerman'
  | 'upgraded_titan_clockman'
  | 'upgraded_titan_drillman'
  | 'large_speakerman';

export interface UnitDefinition {
  id: UnitTypeId;
  name: string;
  weapon: string;
  cost: number;
  limit?: number;
  damage: number;
  fireInterval: number; // seconds per attack
  range: number; // meters
  aoeRadius?: number; // meters (splash radius for AOE attacks)
  turretMaxHp?: number;
  turretRespawnSec?: number;
  burnDuration?: number;
  burnDamage?: number;
  burnInterval?: number;
  waveIncome?: number;
}

export interface SelectedUnitInfo {
  id: number;
  type: UnitTypeId;
  name: string;
  weapon: string;
  cost: number;
  sellRefund: number;
  damage: number;
  fireInterval: number;
  range: number;
  aoeRadius?: number;
  turretMaxHp?: number;
  turretRespawnSec?: number;
  burnDuration?: number;
  burnDamage?: number;
  burnInterval?: number;
  waveIncome?: number;
  trioBuffActive?: boolean;
  level: number;
  maxLevel: number;
  upgradeCost: number | null;
  dmgMult: number;
  rangeMult: number;
  fireRateMult: number;
}

/** Maps displayed range meters (full circle diameter) to Three.js world radius on the 32×32 map */
export const RANGE_TO_WORLD = 0.5;

export function getWorldRange(meters: number): number {
  return meters * RANGE_TO_WORLD;
}

export const UNIT_DEFINITIONS: Record<UnitTypeId, UnitDefinition> = {
  homeless: {
    id: 'homeless',
    name: 'Poor Cameraman',
    weapon: 'Szklanka po piwie',
    cost: 0,
    limit: 1,
    damage: 10,
    fireInterval: 0.8,
    range: 14,
  },
  policeman: {
    id: 'policeman',
    name: 'Police Cameraman',
    weapon: 'Glock 17',
    cost: 60,
    damage: 45,
    fireInterval: 0.62,
    range: 18,
  },
  grenadier: {
    id: 'grenadier',
    name: 'Speakerman Granader',
    weapon: 'Granaty AOE',
    cost: 130,
    damage: 115,
    fireInterval: 1.25,
    range: 22,
    aoeRadius: 7.5,
  },
  archer: {
    id: 'archer',
    name: 'Arrow Drillman',
    weapon: 'Łuk',
    cost: 150,
    damage: 25,
    fireInterval: 0.7,
    range: 20,
  },
  uzi: {
    id: 'uzi',
    name: 'Uzi Speakerman',
    weapon: 'PM Uzi',
    cost: 220,
    damage: 12,
    fireInterval: 0.3,
    range: 18,
  },
  sniper: {
    id: 'sniper',
    name: 'TV Sniper',
    weapon: 'Karabin snajperski',
    cost: 280,
    damage: 50,
    fireInterval: 3.0,
    range: 50,
  },
  scientist: {
    id: 'scientist',
    name: 'Scientist Cameraman',
    weapon: 'Wieża bojowa · +100 / fala',
    cost: 500,
    limit: 2,
    damage: 10,
    fireInterval: 0.4,
    range: 18,
    turretMaxHp: 3000,
    turretRespawnSec: 30,
    waveIncome: 100,
  },
  rpg: {
    id: 'rpg',
    name: 'RPG Speakerman',
    weapon: 'Wyrzutnia rakiet',
    cost: 850,
    damage: 250,
    fireInterval: 2.0,
    range: 26,
    aoeRadius: 7.5,
  },
  miniguner: {
    id: 'miniguner',
    name: 'Minigun Clockman',
    weapon: 'Minigun',
    cost: 1000,
    damage: 50,
    fireInterval: 0.1,
    range: 22,
  },
  titan_speakerman: {
    id: 'titan_speakerman',
    name: 'Titan Speakerman',
    weapon: 'Rdzeń · Głośniki · Szpon · Jedzenie',
    cost: 1600,
    limit: 1,
    damage: 100,
    fireInterval: 0.4,
    range: 50,
  },
  flamethrower: {
    id: 'flamethrower',
    name: 'Flametrover Speakerman',
    weapon: 'Miotacz ognia',
    cost: 1300,
    limit: 2,
    damage: 1000,
    fireInterval: 0.1,
    range: 18,
    aoeRadius: 6.5,
    burnDuration: 10,
    burnDamage: 500,
    burnInterval: 2,
  },
  titan_cameraman: {
    id: 'titan_cameraman',
    name: 'Titan Cameraman',
    weapon: 'Rdzeń · Młot · Helikopter · Oddział',
    cost: 900,
    limit: 1,
    damage: 100,
    fireInterval: 0.1,
    range: 50,
  },
  tv_man: {
    id: 'tv_man',
    name: 'TV Man',
    weapon: 'Ekran oślepiający (AOE)',
    cost: 360,
    limit: 3,
    damage: 1,
    fireInterval: 0.001,
    range: 15,
  },
  upgraded_titan_cameraman: {
    id: 'upgraded_titan_cameraman',
    name: 'Upgraded Titan Cameraman',
    weapon: 'Rdzeń · Młot · 2 Lasery · 2 TV',
    cost: 2600,
    limit: 1,
    damage: 2500,
    fireInterval: 0.2,
    range: 45,
  },
  santa_tv_man: {
    id: 'santa_tv_man',
    name: 'Santa TV Man',
    weapon: 'Dochód co falę (+350)',
    cost: 700,
    limit: 5,
    damage: 0,
    fireInterval: 0,
    range: 10,
    waveIncome: 350,
  },
  titan_tv_man: {
    id: 'titan_tv_man',
    name: 'Titan TV Man',
    weapon: 'Ogromny TV AOE · Szpon',
    cost: 2000,
    limit: 1,
    damage: 200,
    fireInterval: 0.07,
    range: 45,
  },
  cameraman: {
    id: 'cameraman',
    name: 'Cameraman',
    weapon: 'Pistolet',
    cost: 30,
    damage: 20,
    fireInterval: 0.5,
    range: 16,
  },
  upgraded_titan_speakerman: {
    id: 'upgraded_titan_speakerman',
    name: 'Upgraded Titan Speakerman',
    weapon: 'Głośniki AOE · Czerwony Rdzeń · 2 Działa',
    cost: 3000,
    limit: 1,
    damage: 10000,
    fireInterval: 0.1,
    range: 45,
    aoeRadius: 6.5,
  },
  upgraded_titan_tv_man: {
    id: 'upgraded_titan_tv_man',
    name: 'Upgraded Titan TV Man',
    weapon: 'Ekrany AOE · Laser · Szpony · Kula 500k',
    cost: 3500,
    limit: 1,
    damage: 5000,
    fireInterval: 0.1,
    range: 55,
    aoeRadius: 9.0,
  },
  small_camera_base: {
    id: 'small_camera_base',
    name: 'Small Camera Base',
    weapon: 'Latająca baza: Cameraman · Speakerman · TV Man',
    cost: 520,
    limit: 2,
    damage: 100,
    fireInterval: 1.0,
    range: 14,
  },
  titan_clockman: {
    id: 'titan_clockman',
    name: 'Titan Clockman',
    weapon: 'Aureola czasu · Miecz · Pistolet · Rdzeń ognia',
    cost: 4000,
    limit: 1,
    damage: 50000,
    fireInterval: 0.1,
    range: 55,
    aoeRadius: 15,
  },
  titan_drillman: {
    id: 'titan_drillman',
    name: 'Titan DrillMan',
    weapon: 'Wiertła · Wiercenie AOE · Rdzeń Laser · Ściana',
    cost: 4500,
    limit: 1,
    damage: 125000,
    fireInterval: 0.1,
    range: 50,
    aoeRadius: 15,
  },
  drillman: {
    id: 'drillman',
    name: 'Drillman',
    weapon: 'Wiertła · Wstrząs AOE + Slow 20%',
    cost: 200,
    limit: 6,
    damage: 120,
    fireInterval: 0.25,
    range: 16,
    aoeRadius: 12,
  },
  speakerman: {
    id: 'speakerman',
    name: 'Speakerman',
    weapon: 'Uderzenie ręką · Fala dźwiękowa AOE + Slow 25%',
    cost: 320,
    limit: 6,
    damage: 90,
    fireInterval: 0.2,
    range: 28,
    aoeRadius: 22,
  },
  clockman: {
    id: 'clockman',
    name: 'Clockman',
    weapon: 'Pistolet czasu Splash · Puls AOE + Slow 30%',
    cost: 550,
    limit: 5,
    damage: 320,
    fireInterval: 0.4,
    range: 30,
    aoeRadius: 20,
  },
  upgraded_titan_clockman: {
    id: 'upgraded_titan_clockman',
    name: 'Upgraded Titan Clockman',
    weapon: 'Pistolet · Aureola · Rdzeń · Szpon · Laser · Ściana',
    cost: 5000,
    limit: 1,
    damage: 25000000,
    fireInterval: 0.2,
    range: 55,
    aoeRadius: 45,
  },
  large_speakerman: {
    id: 'large_speakerman',
    name: 'Large Speakerman',
    weapon: 'Ciężkie ciosy AOE + Fala dźwiękowa (Slow 30%)',
    cost: 480,
    limit: 4,
    damage: 450,
    fireInterval: 0.9,
    range: 24,
    aoeRadius: 6,
  },
  upgraded_titan_drillman: {
    id: 'upgraded_titan_drillman',
    name: 'Upgraded Titan Drillman',
    weapon: 'Paszcza (Pożeranie) · Wiertło · Szpon · Rdzeń · Kolce · Skrzydła · Ogon',
    cost: 4800,
    limit: 1,
    damage: 12000000,
    fireInterval: 0.2,
    range: 54,
    aoeRadius: 34,
  },
};

/** Compute total estimated single-target DPS across all weapons of a unit */
export function getUnitDps(type: UnitTypeId): number {
  switch (type) {
    case 'upgraded_titan_clockman':
      return (
        2250000 / 1.0 +
        4500000 / 0.5 +
        25000000 / 0.2 +
        50000000 / 5.0 +
        12000000 / 0.5
      );
    case 'upgraded_titan_drillman':
      return (
        42000000 / 2.4 +
        3000000 / 0.12 +
        18000000 / 2.2 +
        12000000 / 0.2 +
        12000000 / 0.8 +
        5500000 / 0.6 +
        3500000 / 0.5
      );
    case 'titan_drillman':
      return 125000 / 0.1 + 2500000 / 0.4 + 125000 / 0.1;
    case 'titan_clockman':
      return 50000 / 0.1 + 125000 / 1.0 + 75000 / 1.0 + 225 / 0.5;
    case 'clockman':
      return 320 / 0.4 + 150 / 0.8;
    case 'large_speakerman':
      return 450 / 0.9 + 160 / 0.25;
    case 'speakerman':
      return 90 / 0.2 + 280 / 1.0;
    case 'drillman':
      return 120 / 0.25 + 180 / 1.5;
    case 'upgraded_titan_tv_man':
      return 7500 / 0.1 + 5000 / 0.1 + 250000 / 3 + 500000 / 10;
    case 'upgraded_titan_speakerman':
      return 5000 / 0.1 + 10000 / 0.1 + 2 * (4500 / 0.2);
    case 'upgraded_titan_cameraman':
      return 2500 / 0.2 + 50000 / 3 + 2 * (500 / 0.1);
    case 'titan_tv_man':
      return 200 / 0.07 + 5000 / 2;
    case 'titan_speakerman':
      return 100 / 0.4 + 250 / 0.3 + 2500 / 2 + 3000 / 1.5;
    case 'titan_cameraman':
      return 100 / 0.1 + 10000 / 1 + 150 / 0.4 + 5 * (250 / 1.2);
    case 'small_camera_base':
      return 3 * (100 / 1) + 2 * (200 / 0.5) + 3 * (12 / 0.1 + 250 / 0.5);
    case 'flamethrower':
      return 1000 / 0.1 + 500 / 2;
    case 'santa_tv_man':
      return 0;
    default: {
      const def = UNIT_DEFINITIONS[type];
      if (!def || def.fireInterval <= 0) return 0;
      return def.damage / def.fireInterval;
    }
  }
}

export function formatDps(dps: number): string {
  if (dps <= 0) return '0';
  if (dps >= 1_000_000) return `${(dps / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (dps >= 10_000) return `${Math.round(dps / 1000)}k`;
  if (dps >= 100) return String(Math.round(dps));
  return dps.toFixed(1).replace(/\.0$/, '');
}

interface TitanState {
  speakerCooldown: number;
  clawCooldown: number;
  clawSwing: number;
  eatCooldown: number;
  eatActiveTimer: number;
  eatTickTimer: number;
  eatTargetId: number | null;
  jawPhase: number;
  eatJawGroup: THREE.Group;
  upperJaw: THREE.Mesh;
  lowerJaw: THREE.Mesh;
}

interface TitanCameramanState {
  hammerCooldown: number;
  hammerSwing: number;
  dropCooldown: number;
  pendingDropCount: number;
  dropStaggerTimer: number;
  dropT: number;
  heliRoot: THREE.Group;
  heliPivot: THREE.Group;
  mainRotor: THREE.Object3D;
  tailRotor: THREE.Object3D;
  heliMuzzle: THREE.Object3D;
  heliFlash: THREE.Mesh;
  heliCooldown: number;
  heliFlashTimer: number;
  heliYaw: number;
  heliX: number;
  heliY: number;
  heliZ: number;
  heliPhase: number;
  disposeHeli: () => void;
}

interface TvManState {
  soundCooldown: number;
  ringCooldown: number;
  screenBeam: THREE.Mesh;
}

interface UpgradedTitanCameramanState {
  hammerCooldown: number;
  hammerSwing: number;
  leftLaserCooldown: number;
  rightLaserCooldown: number;
  tvRingCooldown: number;
  leftMuzzle: THREE.Object3D;
  rightMuzzle: THREE.Object3D;
  tvBeamLeft: THREE.Mesh;
  tvBeamRight: THREE.Mesh;
}

interface TitanTvManState {
  tvCooldown: number;
  tvRingCooldown: number;
  tvSoundCooldown: number;
  clawCooldown: number;
  clawSwing: number;
  screenBeam: THREE.Mesh;
}

interface UpgradedTitanSpeakermanState {
  speakerCooldown: number;
  speakerRingCooldown: number;
  coreCooldown: number;
  coreSoundCooldown: number;
  leftCannonCooldown: number;
  rightCannonCooldown: number;
  leftMuzzle: THREE.Object3D;
  rightMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
}

interface UpgradedTitanTvManState {
  screenCooldown: number;
  screenRingCooldown: number;
  screenSoundCooldown: number;
  coreCooldown: number;
  clawCooldown: number;
  clawSwing: number;
  orbCharge: number;
  orbMuzzle: THREE.Object3D;
  orbMesh: THREE.Mesh;
  coreBeamMesh: THREE.Mesh;
  coreMuzzle: THREE.Object3D;
  screenBeam: THREE.Mesh;
  jetFlameLeft: THREE.Mesh;
  jetFlameRight: THREE.Mesh;
}

type AllyKind =
  | 'titan_cam'
  | 'base_cam'
  | 'base_large_speaker'
  | 'base_tv';

interface SmallCameraBaseState {
  dropT: number;
  camTimer: number;
  speakerTimer: number;
  tvTimer: number;
  pendingQueue: Array<'base_cam' | 'base_large_speaker' | 'base_tv'>;
  staggerTimer: number;
  hoverPhase: number;
  hoverBody: THREE.Group;
  rotorL: THREE.Object3D;
  rotorR: THREE.Object3D;
  beaconMat: THREE.MeshBasicMaterial;
}

interface AllyCameraman {
  ownerId: number;
  allyKind?: AllyKind;
  hp: number;
  maxHp: number;
  t: number;
  speed: number;
  rangeWorld?: number;
  fireCooldown: number;
  tvCooldown?: number;
  punchSwing?: number;
  walkPhase: number;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  rightArm?: THREE.Object3D;
  screenBeam?: THREE.Mesh;
  muzzlePoint: THREE.Object3D;
  hpCanvas: HTMLCanvasElement;
  hpTex: THREE.CanvasTexture;
  hpSprite: THREE.Sprite;
  dispose: () => void;
}

interface TitanClockmanState {
  haloCooldown: number;
  haloRingCooldown: number;
  swordCooldown: number;
  swordSwing: number;
  pistolCooldown: number;
  coreCooldown: number;
  coreSoundCooldown: number;
  haloGroup: THREE.Object3D;
  clockHandMin: THREE.Object3D;
  clockHandHr: THREE.Object3D;
  swordArm: THREE.Group;
  pistolMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
}

interface DrillWall {
  ownerId: number;
  wallKind: 'drill' | 'clock';
  slotIndex: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  group: THREE.Group;
  drills: THREE.Object3D[];
  hpCanvas: HTMLCanvasElement;
  hpTex: THREE.CanvasTexture;
  hpSprite: THREE.Sprite;
  dispose: () => void;
}

interface TitanDrillmanState {
  drillCooldown: number;
  quakeCooldown: number;
  quakeRingCooldown: number;
  coreCooldown: number;
  wallTimer: number;
  dropT: number;
  drillL: THREE.Object3D;
  drillR: THREE.Object3D;
  drillMuzzleL: THREE.Object3D;
  drillMuzzleR: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
}

interface SmallUnitSpecialState {
  secondaryCooldown: number;
  ringCooldown: number;
  leftSpinner?: THREE.Object3D;
  rightSpinner?: THREE.Object3D;
}

interface UpgradedTitanClockmanState {
  pistolCooldown: number;
  haloCooldown: number;
  haloRingCooldown: number;
  coreCooldown: number;
  coreSoundCooldown: number;
  clawCooldown: number;
  clawSwing: number;
  laserCooldown: number;
  wallTimer: number;
  dropT: number;
  haloGroup: THREE.Object3D;
  haloGroupOuter: THREE.Object3D;
  clockHandMin: THREE.Object3D;
  clockHandHr: THREE.Object3D;
  clawArm: THREE.Group;
  pistolMuzzle: THREE.Object3D;
  laserMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
}

interface UpgradedTitanDrillmanState {
  biteCooldown: number;
  jawAnim: number;
  drillCooldown: number;
  drillThrust: number;
  clawCooldown: number;
  clawSwing: number;
  coreCooldown: number;
  corePulseCooldown: number;
  spikeCooldown: number;
  wingCooldown: number;
  wingFlap: number;
  wingRingCooldown: number;
  tailCooldown: number;
  tailWhip: number;
  jawGroup: THREE.Group;
  jawMuzzle: THREE.Object3D;
  drillArmGroup: THREE.Group;
  drillSpinGroup: THREE.Object3D;
  drillMuzzle: THREE.Object3D;
  clawArmGroup: THREE.Group;
  clawMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
  shoulderMuzzleL: THREE.Object3D;
  shoulderMuzzleR: THREE.Object3D;
  wingL: THREE.Group;
  wingR: THREE.Group;
  tailGroup: THREE.Group;
  tailTipMuzzle: THREE.Object3D;
}

export interface PlacedUnit {
  id: number;
  type: UnitTypeId;
  x: number;
  z: number;
  yaw: number;
  cooldown: number;
  recoil: number;
  flashTimer: number;
  group: THREE.Group;
  aimPivot: THREE.Group;
  gunArm: THREE.Group;
  muzzleFlash: THREE.Mesh;
  muzzlePoint: THREE.Object3D;
  rangeGroup: THREE.Group;
  rangeRingMat: THREE.MeshBasicMaterial;
  rangeFillMat: THREE.MeshBasicMaterial;
  clickHit: THREE.Mesh;
  turret?: SpawnedTurret;
  spinner?: THREE.Object3D;
  titan?: TitanState;
  titanCam?: TitanCameramanState;
  tvMan?: TvManState;
  upgradedCam?: UpgradedTitanCameramanState;
  titanTv?: TitanTvManState;
  upgradedSpeaker?: UpgradedTitanSpeakermanState;
  upgradedTv?: UpgradedTitanTvManState;
  camBase?: SmallCameraBaseState;
  titanClock?: TitanClockmanState;
  titanDrill?: TitanDrillmanState;
  smallSpecial?: SmallUnitSpecialState;
  upgradedClock?: UpgradedTitanClockmanState;
  upgradedDrill?: UpgradedTitanDrillmanState;
  synergyActive: boolean;
  synergyRing?: THREE.Mesh;
  synergyRingMat?: THREE.MeshBasicMaterial;
  level: number;
  totalSpent: number;
}

interface SpawnedTurret {
  x: number;
  z: number;
  baseYaw: number;
  aimYaw: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  respawnDuration: number;
  alive: boolean;
  lastShownSec: number;
  root: THREE.Group;
  solidGroup: THREE.Group;
  holoPad: THREE.Mesh;
  cannonPivot: THREE.Group;
  muzzleFlash: THREE.Mesh;
  muzzlePoint: THREE.Object3D;
  hpCanvas: HTMLCanvasElement;
  hpTex: THREE.CanvasTexture;
  hpSprite: THREE.Sprite;
  dispose: () => void;
}

interface TracerBeam {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface BombProjectile {
  mesh: THREE.Group;
  start: THREE.Vector3;
  target: THREE.Vector3;
  elapsed: number;
  duration: number;
  damage: number;
  aoeRadius: number;
}

interface ExplosionEffect {
  sphere: THREE.Mesh;
  ring: THREE.Mesh;
  life: number;
  maxLife: number;
  radius: number;
}

interface ArrowProjectile {
  mesh: THREE.Group;
  start: THREE.Vector3;
  target: THREE.Vector3;
  targetId: number;
  elapsed: number;
  duration: number;
  damage: number;
}

export interface UnitMeshBundle {
  group: THREE.Group;
  aimPivot: THREE.Group;
  gunArm: THREE.Group;
  muzzleFlash: THREE.Mesh;
  muzzlePoint: THREE.Object3D;
  spinner?: THREE.Object3D;
  dispose: () => void;
}

/** Build the stylized multi-part Policjant holding a Glock 17 (pivoted at y=0) */
export function buildPolicemanMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const uniformMat = new THREE.MeshStandardMaterial({
    color: 0x1d2d4a,
    roughness: 0.78,
    metalness: 0.04,
    transparent,
    opacity,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x2b426b,
    roughness: 0.74,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf0cbb0,
    roughness: 0.62,
    transparent,
    opacity,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.45,
    metalness: 0.12,
    transparent,
    opacity,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd9e0e8,
    metalness: 0.88,
    roughness: 0.22,
    transparent,
    opacity,
  });
  const gunFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.68,
    metalness: 0.1,
    transparent,
    opacity,
  });
  const gunSlideMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.34,
    metalness: 0.78,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.92,
  });

  disposables.push(
    uniformMat,
    shirtMat,
    skinMat,
    bootMat,
    silverMat,
    gunFrameMat,
    gunSlideMat,
    flashMat,
  );

  const legGeo = new THREE.BoxGeometry(0.18, 0.56, 0.18);
  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.28);
  for (const sx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(legGeo, uniformMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(sx, 0.07, 0.04);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  const beltGeo = new THREE.BoxGeometry(0.48, 0.1, 0.3);
  const belt = new THREE.Mesh(beltGeo, bootMat);
  belt.position.y = 0.68;
  aimPivot.add(belt);

  const buckleGeo = new THREE.BoxGeometry(0.1, 0.07, 0.32);
  const buckle = new THREE.Mesh(buckleGeo, silverMat);
  buckle.position.y = 0.68;
  aimPivot.add(buckle);

  const torsoGeo = new THREE.BoxGeometry(0.46, 0.54, 0.26);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.98;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const badgeGeo = new THREE.BoxGeometry(0.08, 0.09, 0.04);
  const badge = new THREE.Mesh(badgeGeo, silverMat);
  badge.position.set(0.11, 1.07, 0.135);
  aimPivot.add(badge);

  const armGeo = new THREE.BoxGeometry(0.14, 0.42, 0.14);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.29, 0.98, 0.04);
  leftArm.rotation.x = -0.35;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  const gunArm = new THREE.Group();
  gunArm.position.set(0.28, 1.12, 0.02);

  const rArmGeo = new THREE.BoxGeometry(0.14, 0.14, 0.44);
  const rArm = new THREE.Mesh(rArmGeo, shirtMat);
  rArm.position.set(0, 0, 0.2);
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, 0, 0.44);
  gunArm.add(hand);

  // Glock 17
  const gripGeo = new THREE.BoxGeometry(0.055, 0.15, 0.08);
  const grip = new THREE.Mesh(gripGeo, gunFrameMat);
  grip.position.set(0, -0.05, 0.48);
  grip.rotation.x = -0.18;
  gunArm.add(grip);

  const slideGeo = new THREE.BoxGeometry(0.06, 0.072, 0.28);
  const slide = new THREE.Mesh(slideGeo, gunSlideMat);
  slide.position.set(0, 0.035, 0.56);
  slide.castShadow = !isGhost;
  gunArm.add(slide);

  const barrelGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.08, 8);
  const barrel = new THREE.Mesh(barrelGeo, bootMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.038, 0.72);
  gunArm.add(barrel);

  const flashGeo = new THREE.OctahedronGeometry(0.11, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.04, 0.78);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.04, 0.76);
  gunArm.add(muzzlePoint);

  aimPivot.add(gunArm);

  // Police Cameraman cream hooded CCTV head + dark glass housing + hanging IR ring under police cap
  const cctvMat = new THREE.MeshStandardMaterial({
    color: 0xd4d0c7,
    roughness: 0.46,
    metalness: 0.14,
    transparent,
    opacity,
  });
  const headGeo = new THREE.BoxGeometry(0.36, 0.27, 0.44);
  const head = new THREE.Mesh(headGeo, cctvMat);
  head.position.set(0, 1.44, 0.04);
  head.castShadow = !isGhost;
  aimPivot.add(head);

  const facePlateGeo = new THREE.BoxGeometry(0.3, 0.2, 0.06);
  const facePlate = new THREE.Mesh(facePlateGeo, gunFrameMat);
  facePlate.position.set(0, 1.44, 0.25);
  aimPivot.add(facePlate);

  const camLensMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent,
    opacity,
  });
  const eyeGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.07, 14);
  eyeGeo.rotateX(Math.PI / 2);
  const eyeL = new THREE.Mesh(eyeGeo, camLensMat);
  eyeL.position.set(0, 1.44, 0.28);
  const eyeR = new THREE.Mesh(eyeGeo, gunFrameMat);
  eyeR.scale.setScalar(1.25);
  eyeR.position.set(0, 1.44, 0.255);
  const irTex = makeCameraIrRingTexture();
  const irFaceMat = new THREE.MeshBasicMaterial({ map: irTex, transparent, opacity });
  const irDiscGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.06, 16);
  irDiscGeo.rotateX(Math.PI / 2);
  const irDisc = new THREE.Mesh(irDiscGeo, cctvMat);
  irDisc.position.set(0, 1.28, 0.2);
  const irFaceGeo = new THREE.CircleGeometry(0.09, 16);
  const irFace = new THREE.Mesh(irFaceGeo, irFaceMat);
  irFace.position.set(0, 1.28, 0.232);
  const sideBoxGeo = new THREE.BoxGeometry(0.07, 0.2, 0.22);
  const sideBox = new THREE.Mesh(sideBoxGeo, gunSlideMat);
  sideBox.position.set(-0.2, 1.41, 0.06);
  aimPivot.add(eyeR, eyeL, irDisc, irFace, sideBox);
  disposables.push(cctvMat, camLensMat, irTex, irFaceMat, facePlateGeo, irDiscGeo, irFaceGeo, sideBoxGeo);

  const capCrownGeo = new THREE.BoxGeometry(0.37, 0.14, 0.37);
  const capCrown = new THREE.Mesh(capCrownGeo, uniformMat);
  capCrown.position.y = 1.63;
  capCrown.castShadow = !isGhost;
  aimPivot.add(capCrown);

  const capVisorGeo = new THREE.BoxGeometry(0.34, 0.035, 0.18);
  const capVisor = new THREE.Mesh(capVisorGeo, bootMat);
  capVisor.position.set(0, 1.57, 0.22);
  aimPivot.add(capVisor);

  const capBadgeGeo = new THREE.BoxGeometry(0.08, 0.07, 0.03);
  const capBadge = new THREE.Mesh(capBadgeGeo, silverMat);
  capBadge.position.set(0, 1.64, 0.19);
  aimPivot.add(capBadge);

  const baseDiscGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, uniformMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    beltGeo,
    buckleGeo,
    torsoGeo,
    badgeGeo,
    armGeo,
    rArmGeo,
    handGeo,
    gripGeo,
    slideGeo,
    barrelGeo,
    flashGeo,
    headGeo,
    eyeGeo,
    capCrownGeo,
    capVisorGeo,
    capBadgeGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the stylized tactical Granader throwing AOE bombs (pivoted at y=0) */
export function buildGrenadierMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x4b5b34,
    roughness: 0.82,
    transparent,
    opacity,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0x334022,
    roughness: 0.68,
    metalness: 0.15,
    transparent,
    opacity,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x5c4732,
    roughness: 0.85,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xedc6ab,
    roughness: 0.64,
    transparent,
    opacity,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    roughness: 0.5,
    metalness: 0.35,
    transparent,
    opacity,
  });
  const redBandMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.45,
    roughness: 0.45,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.9,
  });

  disposables.push(
    oliveMat,
    helmetMat,
    vestMat,
    skinMat,
    darkMat,
    redBandMat,
    flashMat,
  );

  const legGeo = new THREE.BoxGeometry(0.19, 0.56, 0.19);
  const bootGeo = new THREE.BoxGeometry(0.22, 0.15, 0.3);
  for (const sx of [-0.125, 0.125]) {
    const leg = new THREE.Mesh(legGeo, oliveMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, darkMat);
    boot.position.set(sx, 0.075, 0.04);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  const torsoGeo = new THREE.BoxGeometry(0.5, 0.56, 0.28);
  const torso = new THREE.Mesh(torsoGeo, oliveMat);
  torso.position.y = 0.98;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  // Heavy tactical vest + grenade bandolier pouches
  const vestGeo = new THREE.BoxGeometry(0.54, 0.44, 0.33);
  const vest = new THREE.Mesh(vestGeo, vestMat);
  vest.position.y = 0.98;
  aimPivot.add(vest);

  const chestBombGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.13, 8);
  for (const sx of [-0.13, 0, 0.13]) {
    const cb = new THREE.Mesh(chestBombGeo, darkMat);
    cb.position.set(sx, 1.0, 0.19);
    aimPivot.add(cb);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.032, 8),
      redBandMat,
    );
    band.position.set(sx, 1.03, 0.19);
    disposables.push(band.geometry);
    aimPivot.add(band);
  }

  // Tactical backpack holding spare bombs
  const packGeo = new THREE.BoxGeometry(0.4, 0.42, 0.22);
  const pack = new THREE.Mesh(packGeo, vestMat);
  pack.position.set(0, 1.02, -0.24);
  pack.castShadow = !isGhost;
  aimPivot.add(pack);

  // Left arm bracing
  const armGeo = new THREE.BoxGeometry(0.15, 0.42, 0.15);
  const leftArm = new THREE.Mesh(armGeo, oliveMat);
  leftArm.position.set(-0.33, 0.98, 0.04);
  leftArm.rotation.x = -0.3;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right throwing arm holding a round red-ringed grenade
  const gunArm = new THREE.Group();
  gunArm.position.set(0.32, 1.14, 0.02);

  const rArmGeo = new THREE.BoxGeometry(0.15, 0.15, 0.4);
  const rArm = new THREE.Mesh(rArmGeo, oliveMat);
  rArm.position.set(0, 0, 0.18);
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, 0, 0.41);
  gunArm.add(hand);

  const heldBombGeo = new THREE.SphereGeometry(0.1, 10, 10);
  const heldBomb = new THREE.Mesh(heldBombGeo, darkMat);
  heldBomb.position.set(0, 0.06, 0.46);
  gunArm.add(heldBomb);

  const heldBandGeo = new THREE.TorusGeometry(0.085, 0.02, 6, 14);
  const heldBand = new THREE.Mesh(heldBandGeo, redBandMat);
  heldBand.position.set(0, 0.08, 0.46);
  heldBand.rotation.x = Math.PI / 2;
  gunArm.add(heldBand);

  const flashGeo = new THREE.OctahedronGeometry(0.1, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.08, 0.56);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.14, 0.48);
  gunArm.add(muzzlePoint);

  aimPivot.add(gunArm);

  // Speakerman Granader wide dark-grey speaker cabinet head with white-ringed subwoofer face
  const headGeo = new THREE.BoxGeometry(0.58, 0.38, 0.32);
  const head = new THREE.Mesh(headGeo, darkMat);
  head.position.y = 1.44;
  head.castShadow = !isGhost;
  const spFaceTex = makeSpeakermanFaceTexture();
  const spFaceMat = new THREE.MeshStandardMaterial({
    map: spFaceTex,
    roughness: 0.42,
    metalness: 0.22,
    transparent,
    opacity,
  });
  const spFaceGeo = new THREE.PlaneGeometry(0.54, 0.34);
  const spFace = new THREE.Mesh(spFaceGeo, spFaceMat);
  spFace.position.set(0, 1.44, 0.163);
  const eyeGeo = new THREE.TorusGeometry(0.115, 0.012, 8, 22);
  const eyeL = new THREE.Mesh(eyeGeo, redBandMat);
  eyeL.position.set(0, 1.44, 0.168);
  aimPivot.add(head, spFace, eyeL);
  disposables.push(spFaceTex, spFaceMat, spFaceGeo);

  const helmGeo = new THREE.BoxGeometry(0.42, 0.2, 0.42);
  const helm = new THREE.Mesh(helmGeo, helmetMat);
  helm.position.y = 1.62;
  helm.castShadow = !isGhost;
  aimPivot.add(helm);

  const goggleGeo = new THREE.BoxGeometry(0.34, 0.09, 0.08);
  const goggles = new THREE.Mesh(goggleGeo, redBandMat);
  goggles.position.set(0, 1.6, 0.2);
  aimPivot.add(goggles);

  const baseDiscGeo = new THREE.CylinderGeometry(0.5, 0.54, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, helmetMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    vestGeo,
    chestBombGeo,
    packGeo,
    armGeo,
    rArmGeo,
    handGeo,
    heldBombGeo,
    heldBandGeo,
    flashGeo,
    headGeo,
    eyeGeo,
    helmGeo,
    goggleGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the sleek urban rapid-fire Uzi unit holding a compact SMG (pivoted at y=0) */
export function buildUziMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.72,
    metalness: 0.12,
    transparent,
    opacity,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x181a1f,
    roughness: 0.8,
    transparent,
    opacity,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xebc2a5,
    roughness: 0.62,
    transparent,
    opacity,
  });
  const gunMat = new THREE.MeshStandardMaterial({
    color: 0x353b45,
    metalness: 0.84,
    roughness: 0.28,
    transparent,
    opacity,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x15181d,
    metalness: 0.65,
    roughness: 0.4,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.92,
  });

  disposables.push(
    jacketMat,
    pantsMat,
    accentMat,
    skinMat,
    gunMat,
    darkMetalMat,
    flashMat,
  );

  const legGeo = new THREE.BoxGeometry(0.17, 0.56, 0.17);
  const bootGeo = new THREE.BoxGeometry(0.19, 0.14, 0.28);
  for (const sx of [-0.115, 0.115]) {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, darkMetalMat);
    boot.position.set(sx, 0.07, 0.04);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  const torsoGeo = new THREE.BoxGeometry(0.45, 0.54, 0.25);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.y = 0.98;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const stripeGeo = new THREE.BoxGeometry(0.48, 0.09, 0.28);
  const stripe = new THREE.Mesh(stripeGeo, accentMat);
  stripe.position.y = 0.98;
  aimPivot.add(stripe);

  const beltGeo = new THREE.BoxGeometry(0.47, 0.09, 0.28);
  const belt = new THREE.Mesh(beltGeo, darkMetalMat);
  belt.position.y = 0.68;
  aimPivot.add(belt);

  // Left support arm angled forward
  const armGeo = new THREE.BoxGeometry(0.13, 0.4, 0.13);
  const leftArm = new THREE.Mesh(armGeo, jacketMat);
  leftArm.position.set(-0.28, 0.99, 0.08);
  leftArm.rotation.x = -0.58;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right aiming arm + compact boxy Uzi SMG (pointing along +Z)
  const gunArm = new THREE.Group();
  gunArm.position.set(0.27, 1.12, 0.02);

  const rArmGeo = new THREE.BoxGeometry(0.13, 0.13, 0.42);
  const rArm = new THREE.Mesh(rArmGeo, jacketMat);
  rArm.position.set(0, 0, 0.19);
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, 0, 0.41);
  gunArm.add(hand);

  // Boxy Uzi receiver + top cocking knob + extended stick mag + short barrel
  const receiverGeo = new THREE.BoxGeometry(0.085, 0.105, 0.34);
  const receiver = new THREE.Mesh(receiverGeo, gunMat);
  receiver.position.set(0, 0.04, 0.54);
  receiver.castShadow = !isGhost;
  gunArm.add(receiver);

  const shroudGeo = new THREE.BoxGeometry(0.072, 0.08, 0.14);
  const shroud = new THREE.Mesh(shroudGeo, darkMetalMat);
  shroud.position.set(0, 0.032, 0.72);
  gunArm.add(shroud);

  const barrelGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8);
  const barrel = new THREE.Mesh(barrelGeo, darkMetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.042, 0.83);
  gunArm.add(barrel);

  const magGeo = new THREE.BoxGeometry(0.042, 0.24, 0.068);
  const mag = new THREE.Mesh(magGeo, darkMetalMat);
  mag.position.set(0, -0.09, 0.5);
  gunArm.add(mag);

  const stockGeo = new THREE.BoxGeometry(0.055, 0.028, 0.14);
  const stock = new THREE.Mesh(stockGeo, gunMat);
  stock.position.set(0, 0.095, 0.46);
  gunArm.add(stock);

  const flashGeo = new THREE.OctahedronGeometry(0.105, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.042, 0.92);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.042, 0.9);
  gunArm.add(muzzlePoint);

  aimPivot.add(gunArm);

  // Uzi Speakerman wide dark-grey speaker cabinet head matching reference
  const headGeo = new THREE.BoxGeometry(0.56, 0.36, 0.3);
  const head = new THREE.Mesh(headGeo, darkMetalMat);
  head.position.y = 1.43;
  head.castShadow = !isGhost;
  const spFaceTex = makeSpeakermanFaceTexture();
  const spFaceMat = new THREE.MeshStandardMaterial({
    map: spFaceTex,
    roughness: 0.42,
    metalness: 0.22,
    transparent,
    opacity,
  });
  const spFaceGeo = new THREE.PlaneGeometry(0.52, 0.32);
  const spFace = new THREE.Mesh(spFaceGeo, spFaceMat);
  spFace.position.set(0, 1.43, 0.153);
  const speakerMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent,
    opacity,
  });
  const shadesGeo = new THREE.TorusGeometry(0.11, 0.012, 8, 20);
  const shades = new THREE.Mesh(shadesGeo, speakerMat);
  shades.position.set(0, 1.43, 0.158);
  aimPivot.add(head, spFace, shades);
  disposables.push(spFaceTex, spFaceMat, spFaceGeo, speakerMat);

  const bandGeo = new THREE.BoxGeometry(0.35, 0.075, 0.35);
  const headband = new THREE.Mesh(bandGeo, accentMat);
  headband.position.y = 1.54;
  aimPivot.add(headband);

  const hairGeo = new THREE.BoxGeometry(0.33, 0.1, 0.33);
  const hair = new THREE.Mesh(hairGeo, pantsMat);
  hair.position.y = 1.61;
  hair.castShadow = !isGhost;
  aimPivot.add(hair);

  const baseDiscGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, jacketMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    stripeGeo,
    beltGeo,
    armGeo,
    rArmGeo,
    handGeo,
    receiverGeo,
    shroudGeo,
    barrelGeo,
    magGeo,
    stockGeo,
    flashGeo,
    headGeo,
    shadesGeo,
    bandGeo,
    hairGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the forest ranger Łucznik with curved recurve bow & quiver (pivoted at y=0) */
export function buildArcherMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x2c5c36,
    roughness: 0.86,
    transparent,
    opacity,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0x1e4226,
    roughness: 0.88,
    transparent,
    opacity,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    roughness: 0.72,
    transparent,
    opacity,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x9c6533,
    roughness: 0.65,
    transparent,
    opacity,
  });
  const stringMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent,
    opacity: isGhost ? 0.45 : 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf0cbb0,
    roughness: 0.62,
    transparent,
    opacity,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.85,
    roughness: 0.25,
    transparent,
    opacity,
  });
  const featherMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.6,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.8,
  });

  disposables.push(
    cloakMat,
    hoodMat,
    leatherMat,
    woodMat,
    stringMat,
    skinMat,
    steelMat,
    featherMat,
    flashMat,
  );

  const legGeo = new THREE.BoxGeometry(0.17, 0.56, 0.17);
  const bootGeo = new THREE.BoxGeometry(0.2, 0.15, 0.28);
  for (const sx of [-0.115, 0.115]) {
    const leg = new THREE.Mesh(legGeo, cloakMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, leatherMat);
    boot.position.set(sx, 0.075, 0.04);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  const torsoGeo = new THREE.BoxGeometry(0.44, 0.54, 0.25);
  const torso = new THREE.Mesh(torsoGeo, cloakMat);
  torso.position.y = 0.98;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const beltGeo = new THREE.BoxGeometry(0.47, 0.09, 0.28);
  const belt = new THREE.Mesh(beltGeo, leatherMat);
  belt.position.y = 0.72;
  aimPivot.add(belt);

  // Quiver strapped across back with golden-fletched arrows sticking out
  const quiverGeo = new THREE.CylinderGeometry(0.085, 0.07, 0.48, 8);
  const quiver = new THREE.Mesh(quiverGeo, leatherMat);
  quiver.position.set(0.08, 1.08, -0.2);
  quiver.rotation.z = -0.35;
  quiver.castShadow = !isGhost;
  aimPivot.add(quiver);

  const fletchGeo = new THREE.BoxGeometry(0.045, 0.12, 0.045);
  for (let i = -1; i <= 1; i++) {
    const arr = new THREE.Mesh(fletchGeo, featherMat);
    arr.position.set(0.16 + i * 0.035, 1.32, -0.2 + i * 0.02);
    arr.rotation.z = -0.35;
    aimPivot.add(arr);
  }

  // Left arm drawing bowstring
  const drawArmGeo = new THREE.BoxGeometry(0.13, 0.13, 0.42);
  const leftArm = new THREE.Mesh(drawArmGeo, cloakMat);
  leftArm.position.set(-0.24, 1.12, 0.16);
  leftArm.rotation.y = 0.35;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right bow arm holding curved recurve bow forward along +Z
  const gunArm = new THREE.Group();
  gunArm.position.set(0.24, 1.12, 0.02);

  const rArm = new THREE.Mesh(drawArmGeo, cloakMat);
  rArm.position.set(0, 0, 0.22);
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, 0, 0.44);
  gunArm.add(hand);

  // Curved wooden bow arc oriented vertically in front of the archer
  const bowArcGeo = new THREE.TorusGeometry(0.46, 0.032, 6, 20, Math.PI * 0.92);
  const bowArc = new THREE.Mesh(bowArcGeo, woodMat);
  bowArc.position.set(0, 0.02, 0.32);
  bowArc.rotation.y = -Math.PI / 2;
  bowArc.rotation.z = -Math.PI * 0.46;
  bowArc.castShadow = !isGhost;
  gunArm.add(bowArc);

  const bowStrGeo = new THREE.BoxGeometry(0.012, 0.88, 0.012);
  const bowStr = new THREE.Mesh(bowStrGeo, stringMat);
  bowStr.position.set(0, 0.02, 0.38);
  gunArm.add(bowStr);

  const arrowShaftGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.56, 6);
  const nockedArrow = new THREE.Mesh(arrowShaftGeo, woodMat);
  nockedArrow.rotation.x = Math.PI / 2;
  nockedArrow.position.set(0, 0.02, 0.62);
  gunArm.add(nockedArrow);

  const arrowTipGeo = new THREE.ConeGeometry(0.032, 0.09, 6);
  const arrowTip = new THREE.Mesh(arrowTipGeo, steelMat);
  arrowTip.rotation.x = Math.PI / 2;
  arrowTip.position.set(0, 0.02, 0.92);
  gunArm.add(arrowTip);

  const flashGeo = new THREE.OctahedronGeometry(0.08, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.02, 0.92);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.02, 0.86);
  gunArm.add(muzzlePoint);

  aimPivot.add(gunArm);

  // Arrow Drillman golden armored head with front drill cone
  const drillGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.72,
    roughness: 0.28,
    transparent,
    opacity,
  });
  const headGeo = new THREE.BoxGeometry(0.34, 0.32, 0.34);
  const head = new THREE.Mesh(headGeo, drillGoldMat);
  head.position.y = 1.43;
  head.castShadow = !isGhost;
  aimPivot.add(head);

  const drillConeGeo = new THREE.ConeGeometry(0.14, 0.36, 10);
  drillConeGeo.rotateX(Math.PI / 2);
  const drillCone = new THREE.Mesh(drillConeGeo, drillGoldMat);
  drillCone.position.set(0, 1.43, 0.32);
  aimPivot.add(drillCone);

  const eyeGeo = new THREE.BoxGeometry(0.05, 0.05, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, leatherMat);
  eyeL.position.set(-0.085, 1.5, 0.17);
  const eyeR = new THREE.Mesh(eyeGeo, leatherMat);
  eyeR.position.set(0.085, 1.5, 0.17);
  aimPivot.add(eyeL, eyeR);
  disposables.push(drillGoldMat, drillConeGeo);

  const hoodCrownGeo = new THREE.BoxGeometry(0.38, 0.18, 0.4);
  const hood = new THREE.Mesh(hoodCrownGeo, hoodMat);
  hood.position.set(0, 1.6, -0.02);
  hood.castShadow = !isGhost;
  aimPivot.add(hood);

  const hoodPeakGeo = new THREE.ConeGeometry(0.18, 0.24, 4);
  const peak = new THREE.Mesh(hoodPeakGeo, hoodMat);
  peak.position.set(0, 1.64, -0.22);
  peak.rotation.x = -0.9;
  aimPivot.add(peak);

  const baseDiscGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, hoodMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    beltGeo,
    quiverGeo,
    fletchGeo,
    drawArmGeo,
    handGeo,
    bowArcGeo,
    bowStrGeo,
    arrowShaftGeo,
    arrowTipGeo,
    flashGeo,
    headGeo,
    eyeGeo,
    hoodCrownGeo,
    hoodPeakGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the scruffy Bezdomny swinging a beer glass/bottle (pivoted at y=0) */
export function buildHomelessMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x6b5b49,
    roughness: 0.94,
    transparent,
    opacity,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x8b8f94,
    roughness: 0.92,
    transparent,
    opacity,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x3f434a,
    roughness: 0.94,
    transparent,
    opacity,
  });
  const beanieMat = new THREE.MeshStandardMaterial({
    color: 0x583c5f,
    roughness: 0.92,
    transparent,
    opacity,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x453528,
    roughness: 0.95,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6bfa2,
    roughness: 0.68,
    transparent,
    opacity,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x26201c,
    roughness: 0.85,
    transparent,
    opacity,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: isGhost ? 0.35 : 0.72,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xd9f99d,
    transparent: true,
    opacity: 0.85,
  });

  disposables.push(
    coatMat,
    shirtMat,
    pantsMat,
    beanieMat,
    beardMat,
    skinMat,
    shoeMat,
    glassMat,
    flashMat,
  );

  const legGeo = new THREE.BoxGeometry(0.18, 0.56, 0.18);
  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.28);
  for (const sx of [-0.115, 0.115]) {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, shoeMat);
    boot.position.set(sx, 0.07, 0.04);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  // Worn oversized coat over faded undershirt
  const torsoGeo = new THREE.BoxGeometry(0.46, 0.56, 0.27);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 0.96;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const innerGeo = new THREE.BoxGeometry(0.2, 0.44, 0.29);
  const inner = new THREE.Mesh(innerGeo, shirtMat);
  inner.position.set(0, 0.98, 0.01);
  aimPivot.add(inner);

  const patchGeo = new THREE.BoxGeometry(0.13, 0.13, 0.04);
  const patch = new THREE.Mesh(patchGeo, beanieMat);
  patch.position.set(0.13, 0.84, 0.14);
  aimPivot.add(patch);

  // Left arm hanging slightly forward
  const armGeo = new THREE.BoxGeometry(0.14, 0.42, 0.14);
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(-0.3, 0.96, 0.05);
  leftArm.rotation.x = -0.3;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right arm holding an empty glass beer mug/bottle
  const gunArm = new THREE.Group();
  gunArm.position.set(0.29, 1.08, 0.02);

  const rArmGeo = new THREE.BoxGeometry(0.14, 0.14, 0.4);
  const rArm = new THREE.Mesh(rArmGeo, coatMat);
  rArm.position.set(0, 0, 0.18);
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, 0, 0.4);
  gunArm.add(hand);

  // Glossy green-glass beer bottle / glass swung forward
  const mugGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.26, 10);
  const mug = new THREE.Mesh(mugGeo, glassMat);
  mug.position.set(0, 0.1, 0.46);
  mug.rotation.x = 0.28;
  gunArm.add(mug);

  const neckGeo = new THREE.CylinderGeometry(0.04, 0.075, 0.12, 10);
  const neck = new THREE.Mesh(neckGeo, glassMat);
  neck.position.set(0, 0.27, 0.51);
  neck.rotation.x = 0.28;
  gunArm.add(neck);

  const rimGeo = new THREE.TorusGeometry(0.042, 0.014, 6, 12);
  const rim = new THREE.Mesh(rimGeo, glassMat);
  rim.position.set(0, 0.33, 0.53);
  rim.rotation.x = Math.PI / 2 + 0.28;
  gunArm.add(rim);

  const flashGeo = new THREE.OctahedronGeometry(0.11, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.26, 0.56);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.24, 0.54);
  gunArm.add(muzzlePoint);

  aimPivot.add(gunArm);

  // Poor Cameraman battered cream CCTV camera head + IR ring under knit beanie
  const camBodyMat = new THREE.MeshStandardMaterial({
    color: 0x9b958b,
    roughness: 0.72,
    metalness: 0.2,
    transparent,
    opacity,
  });
  const camLensMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent,
    opacity,
  });
  const headGeo = new THREE.BoxGeometry(0.36, 0.26, 0.42);
  const head = new THREE.Mesh(headGeo, camBodyMat);
  head.position.set(0, 1.4, 0.04);
  head.castShadow = !isGhost;
  aimPivot.add(head);

  const beardGeo = new THREE.BoxGeometry(0.3, 0.2, 0.06);
  const beard = new THREE.Mesh(beardGeo, shoeMat);
  beard.position.set(0, 1.4, 0.24);
  aimPivot.add(beard);

  const eyeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12);
  eyeGeo.rotateX(Math.PI / 2);
  const eyeL = new THREE.Mesh(eyeGeo, camLensMat);
  eyeL.position.set(0, 1.4, 0.265);
  const irTex = makeCameraIrRingTexture();
  const irFaceMat = new THREE.MeshBasicMaterial({ map: irTex, transparent, opacity });
  const eyeR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.055, 14).rotateX(Math.PI / 2), camBodyMat);
  eyeR.position.set(0, 1.24, 0.19);
  const irFaceGeo = new THREE.CircleGeometry(0.085, 14);
  const irFace = new THREE.Mesh(irFaceGeo, irFaceMat);
  irFace.position.set(0, 1.24, 0.22);
  aimPivot.add(eyeL, eyeR, irFace);
  disposables.push(camBodyMat, camLensMat, irTex, irFaceMat, irFaceGeo, eyeR.geometry);

  const beanieGeo = new THREE.BoxGeometry(0.36, 0.18, 0.36);
  const beanie = new THREE.Mesh(beanieGeo, beanieMat);
  beanie.position.y = 1.59;
  beanie.castShadow = !isGhost;
  aimPivot.add(beanie);

  const cuffGeo = new THREE.BoxGeometry(0.38, 0.07, 0.38);
  const cuff = new THREE.Mesh(cuffGeo, coatMat);
  cuff.position.y = 1.53;
  aimPivot.add(cuff);

  const baseDiscGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, beanieMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    innerGeo,
    patchGeo,
    armGeo,
    rArmGeo,
    handGeo,
    mugGeo,
    neckGeo,
    rimGeo,
    flashGeo,
    headGeo,
    beardGeo,
    eyeGeo,
    beanieGeo,
    cuffGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the long-range tactical Snajper with ghillie cape, scope, and long rifle (pivoted at y=0) */
export function buildSniperMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x3f4738,
    roughness: 0.9,
    transparent,
    opacity,
  });
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x1f242c,
    roughness: 0.8,
    transparent,
    opacity,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    transparent,
    opacity,
  });
  const gunMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    metalness: 0.72,
    roughness: 0.32,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6bc98,
    roughness: 0.76,
    transparent,
    opacity,
  });
  const lensMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(
    cloakMat,
    suitMat,
    accentMat,
    gunMat,
    skinMat,
    lensMat,
    flashMat,
  );

  // Legs & boots
  const legGeo = new THREE.BoxGeometry(0.18, 0.52, 0.2);
  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.27);
  for (const sx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(legGeo, suitMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, gunMat);
    boot.position.set(sx, 0.07, 0.03);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  // Torso, tactical cloak & shoulder pads
  const torsoGeo = new THREE.BoxGeometry(0.46, 0.62, 0.28);
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = 0.92;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const capeGeo = new THREE.BoxGeometry(0.54, 0.58, 0.14);
  const cape = new THREE.Mesh(capeGeo, cloakMat);
  cape.position.set(0, 0.88, -0.18);
  cape.rotation.x = 0.14;
  cape.castShadow = !isGhost;
  aimPivot.add(cape);

  const scarfGeo = new THREE.BoxGeometry(0.48, 0.14, 0.34);
  const scarf = new THREE.Mesh(scarfGeo, cloakMat);
  scarf.position.set(0, 1.2, 0);
  scarf.castShadow = !isGhost;
  aimPivot.add(scarf);

  // Support left arm
  const armGeo = new THREE.BoxGeometry(0.14, 0.42, 0.16);
  const leftArm = new THREE.Mesh(armGeo, suitMat);
  leftArm.position.set(-0.26, 1.08, 0.22);
  leftArm.rotation.x = -1.25;
  leftArm.rotation.z = 0.18;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Aiming rifle arm + long bolt-action sniper rifle
  const gunArm = new THREE.Group();
  gunArm.position.set(0.24, 1.12, 0.02);
  aimPivot.add(gunArm);

  const rArmGeo = new THREE.BoxGeometry(0.14, 0.42, 0.16);
  const rArm = new THREE.Mesh(rArmGeo, suitMat);
  rArm.position.set(0, -0.02, 0.18);
  rArm.rotation.x = Math.PI / 2;
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, -0.02, 0.39);
  gunArm.add(hand);

  const bodyGeo = new THREE.BoxGeometry(0.085, 0.11, 0.56);
  const body = new THREE.Mesh(bodyGeo, cloakMat);
  body.position.set(-0.08, 0.0, 0.44);
  body.castShadow = !isGhost;
  gunArm.add(body);

  const stockGeo = new THREE.BoxGeometry(0.075, 0.13, 0.28);
  const stock = new THREE.Mesh(stockGeo, cloakMat);
  stock.position.set(-0.08, -0.02, 0.1);
  gunArm.add(stock);

  const barrelGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.88, 8);
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, gunMat);
  barrel.position.set(-0.08, 0.025, 1.02);
  barrel.castShadow = !isGhost;
  gunArm.add(barrel);

  const brakeGeo = new THREE.BoxGeometry(0.055, 0.045, 0.09);
  const brake = new THREE.Mesh(brakeGeo, gunMat);
  brake.position.set(-0.08, 0.025, 1.46);
  gunArm.add(brake);

  // Magnified scope + cyan objective lens
  const scopeGeo = new THREE.CylinderGeometry(0.036, 0.032, 0.32, 8);
  scopeGeo.rotateX(Math.PI / 2);
  const scope = new THREE.Mesh(scopeGeo, gunMat);
  scope.position.set(-0.08, 0.11, 0.48);
  gunArm.add(scope);

  const lensGeo = new THREE.CircleGeometry(0.028, 8);
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.set(-0.08, 0.11, 0.642);
  gunArm.add(lens);

  // Subtle folded bipod under front barrel
  const bipodGeo = new THREE.BoxGeometry(0.14, 0.03, 0.18);
  const bipod = new THREE.Mesh(bipodGeo, gunMat);
  bipod.position.set(-0.08, -0.04, 0.86);
  gunArm.add(bipod);

  const flashGeo = new THREE.OctahedronGeometry(0.18, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(-0.08, 0.025, 1.56);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(-0.08, 0.025, 1.52);
  gunArm.add(muzzlePoint);

  // TV Sniper classic CRT TV head with static-noise screen + chin bezel under sniper hood
  const headGeo = new THREE.BoxGeometry(0.54, 0.4, 0.34);
  const head = new THREE.Mesh(headGeo, gunMat);
  head.position.y = 1.45;
  head.castShadow = !isGhost;
  aimPivot.add(head);

  const tvTex = makeTvStaticTexture();
  const tvScreenMat = new THREE.MeshBasicMaterial({
    map: tvTex,
    color: 0xe9d5ff,
    transparent,
    opacity,
  });
  const maskGeo = new THREE.PlaneGeometry(0.44, 0.28);
  const mask = new THREE.Mesh(maskGeo, tvScreenMat);
  mask.position.set(0, 1.47, 0.175);
  aimPivot.add(mask);

  const visorGeo = new THREE.BoxGeometry(0.52, 0.075, 0.36);
  const visor = new THREE.Mesh(visorGeo, gunMat);
  visor.position.set(0, 1.27, 0.02);
  aimPivot.add(visor);

  const eyeDotGeo = new THREE.BoxGeometry(0.09, 0.06, 0.03);
  const eyeDot = new THREE.Mesh(eyeDotGeo, accentMat);
  eyeDot.position.set(-0.09, 1.47, 0.185);
  aimPivot.add(eyeDot);
  disposables.push(tvTex, tvScreenMat);

  const hoodGeo = new THREE.BoxGeometry(0.4, 0.18, 0.42);
  const hood = new THREE.Mesh(hoodGeo, cloakMat);
  hood.position.set(0, 1.6, -0.02);
  hood.castShadow = !isGhost;
  aimPivot.add(hood);

  const baseDiscGeo = new THREE.CylinderGeometry(0.48, 0.52, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, cloakMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    capeGeo,
    scarfGeo,
    armGeo,
    rArmGeo,
    handGeo,
    bodyGeo,
    stockGeo,
    barrelGeo,
    brakeGeo,
    scopeGeo,
    lensGeo,
    bipodGeo,
    flashGeo,
    headGeo,
    maskGeo,
    visorGeo,
    eyeDotGeo,
    hoodGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

function drawTurretBar(
  canvas: HTMLCanvasElement,
  hp: number,
  maxHp: number,
  respawnSec: number | null,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bx = 12;
  const bw = w - 24;
  const bh = 32;
  const by = Math.round((h - bh) / 2);

  ctx.fillStyle = 'rgba(10, 16, 26, 0.9)';
  ctx.beginPath();
  ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 9);
  ctx.fill();

  ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 6);
  ctx.fill();

  if (respawnSec !== null) {
    const ratio = Math.max(0, Math.min(1, 1 - respawnSec / 30));
    ctx.fillStyle = '#0891b2';
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, Math.max(4, (bw - 4) * ratio), bh - 4, 4);
    ctx.fill();

    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    const label = `Respawn: ${Math.ceil(respawnSec)} s`;
    ctx.strokeText(label, w / 2, h / 2 + 1);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(label, w / 2, h / 2 + 1);
    return;
  }

  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.fillStyle =
    ratio > 0.55 ? '#06b6d4' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.beginPath();
  ctx.roundRect(bx + 2, by + 2, Math.max(4, (bw - 4) * ratio), bh - 4, 4);
  ctx.fill();

  ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  const label = `${Math.ceil(hp)} / ${maxHp}`;
  ctx.strokeText(label, w / 2, h / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, w / 2, h / 2 + 1);
}

/** Build the lab-coat Scientist with glowing cyan energy backpack & turret beacon (pivoted at y=0) */
export function buildScientistMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xeff4f8,
    roughness: 0.72,
    transparent,
    opacity,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    transparent,
    opacity,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    transparent,
    opacity,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.68,
    roughness: 0.35,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c7a3,
    roughness: 0.76,
    transparent,
    opacity,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x0891b2,
    roughness: 0.55,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(
    coatMat,
    pantsMat,
    cyanMat,
    metalMat,
    skinMat,
    gloveMat,
    flashMat,
  );

  // Legs & boots
  const legGeo = new THREE.BoxGeometry(0.17, 0.52, 0.19);
  const bootGeo = new THREE.BoxGeometry(0.19, 0.14, 0.26);
  for (const sx of [-0.115, 0.115]) {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, metalMat);
    boot.position.set(sx, 0.07, 0.03);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  // White lab coat torso & lower coat tails
  const torsoGeo = new THREE.BoxGeometry(0.46, 0.66, 0.28);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 0.92;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const skirtGeo = new THREE.BoxGeometry(0.48, 0.26, 0.3);
  const skirt = new THREE.Mesh(skirtGeo, coatMat);
  skirt.position.y = 0.56;
  skirt.castShadow = !isGhost;
  aimPivot.add(skirt);

  const tieGeo = new THREE.BoxGeometry(0.08, 0.36, 0.04);
  const tie = new THREE.Mesh(tieGeo, cyanMat);
  tie.position.set(0, 0.96, 0.15);
  aimPivot.add(tie);

  // Glowing cyan energy tank backpack
  const packGeo = new THREE.BoxGeometry(0.3, 0.44, 0.18);
  const pack = new THREE.Mesh(packGeo, metalMat);
  pack.position.set(0, 0.98, -0.2);
  pack.castShadow = !isGhost;
  aimPivot.add(pack);

  const tubeGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.34, 10);
  const tube = new THREE.Mesh(tubeGeo, cyanMat);
  tube.position.set(0, 0.99, -0.26);
  aimPivot.add(tube);

  // Left arm
  const armGeo = new THREE.BoxGeometry(0.14, 0.44, 0.15);
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(-0.3, 1.0, 0.04);
  leftArm.rotation.z = 0.12;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right arm holding turret controller tablet
  const gunArm = new THREE.Group();
  gunArm.position.set(0.28, 1.08, 0.02);
  aimPivot.add(gunArm);

  const rArmGeo = new THREE.BoxGeometry(0.14, 0.38, 0.15);
  const rArm = new THREE.Mesh(rArmGeo, coatMat);
  rArm.position.set(0, -0.02, 0.16);
  rArm.rotation.x = Math.PI / 2;
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const hand = new THREE.Mesh(handGeo, gloveMat);
  hand.position.set(0, -0.02, 0.34);
  gunArm.add(hand);

  const padGeo = new THREE.BoxGeometry(0.24, 0.04, 0.18);
  const pad = new THREE.Mesh(padGeo, metalMat);
  pad.position.set(-0.04, 0.05, 0.42);
  pad.rotation.x = -0.45;
  gunArm.add(pad);

  const screenGeo = new THREE.BoxGeometry(0.19, 0.02, 0.13);
  const screen = new THREE.Mesh(screenGeo, cyanMat);
  screen.position.set(-0.04, 0.072, 0.415);
  screen.rotation.x = -0.45;
  gunArm.add(screen);

  const flashGeo = new THREE.OctahedronGeometry(0.11, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(-0.04, 0.14, 0.44);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(-0.04, 0.12, 0.44);
  gunArm.add(muzzlePoint);

  // Scientist Cameraman cream hooded CCTV camera head + dark glass + hanging IR ring
  const headGeo = new THREE.BoxGeometry(0.38, 0.28, 0.46);
  const head = new THREE.Mesh(headGeo, coatMat);
  head.position.set(0, 1.44, 0.04);
  head.castShadow = !isGhost;
  aimPivot.add(head);

  const hairGeo = new THREE.BoxGeometry(0.42, 0.07, 0.5);
  const hair = new THREE.Mesh(hairGeo, metalMat);
  hair.position.set(0, 1.6, 0.06);
  hair.castShadow = !isGhost;
  aimPivot.add(hair);

  const faceGeo = new THREE.BoxGeometry(0.31, 0.21, 0.06);
  const faceMesh = new THREE.Mesh(faceGeo, metalMat);
  faceMesh.position.set(0, 1.44, 0.26);
  aimPivot.add(faceMesh);

  const goggleFrameGeo = new THREE.CylinderGeometry(0.105, 0.11, 0.07, 16);
  goggleFrameGeo.rotateX(Math.PI / 2);
  const goggleFrame = new THREE.Mesh(goggleFrameGeo, metalMat);
  goggleFrame.position.set(0, 1.44, 0.27);
  aimPivot.add(goggleFrame);

  const lensGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 14);
  lensGeo.rotateX(Math.PI / 2);
  const lens = new THREE.Mesh(lensGeo, cyanMat);
  lens.position.set(0, 1.44, 0.295);
  const irTex = makeCameraIrRingTexture();
  const irFaceMat = new THREE.MeshBasicMaterial({ map: irTex, transparent, opacity });
  const irDiscGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16).rotateX(Math.PI / 2);
  const irDisc = new THREE.Mesh(irDiscGeo, coatMat);
  irDisc.position.set(0, 1.27, 0.21);
  const irFaceGeo = new THREE.CircleGeometry(0.095, 16);
  const irFace = new THREE.Mesh(irFaceGeo, irFaceMat);
  irFace.position.set(0, 1.27, 0.242);
  aimPivot.add(lens, irDisc, irFace);
  disposables.push(faceGeo, irTex, irFaceMat, irDiscGeo, irFaceGeo);

  const baseDiscGeo = new THREE.CylinderGeometry(0.48, 0.52, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, cyanMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    skirtGeo,
    tieGeo,
    packGeo,
    tubeGeo,
    armGeo,
    rArmGeo,
    handGeo,
    padGeo,
    screenGeo,
    flashGeo,
    headGeo,
    hairGeo,
    goggleFrameGeo,
    lensGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the armored 3000 HP road turret/base spawned on the path by Scientist */
function buildRoadTurret(
  x: number,
  z: number,
  baseYaw: number,
  maxHp: number,
  respawnDuration: number,
): SpawnedTurret {
  const root = new THREE.Group();
  root.position.set(x, HERO_BLOCK.height, z);

  const disposables: Array<{ dispose: () => void }> = [];

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.34,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.5,
    roughness: 0.55,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });
  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.95,
  });
  disposables.push(steelMat, darkMat, cyanMat, holoMat, flashMat);

  // Always-visible holographic ground pad shown when turret is rebuilding
  const holoGeo = new THREE.RingGeometry(0.42, 0.72, 24);
  holoGeo.rotateX(-Math.PI / 2);
  const holoPad = new THREE.Mesh(holoGeo, holoMat);
  holoPad.position.y = 0.04;
  holoPad.visible = false;
  root.add(holoPad);

  const solidGroup = new THREE.Group();
  solidGroup.rotation.y = baseYaw;
  root.add(solidGroup);

  // Road barricade armor plate spanning path width
  const plateGeo = new THREE.BoxGeometry(1.36, 0.22, 0.96);
  const plate = new THREE.Mesh(plateGeo, darkMat);
  plate.position.y = 0.11;
  plate.castShadow = true;
  plate.receiveShadow = true;
  solidGroup.add(plate);

  const wallGeo = new THREE.BoxGeometry(1.28, 0.62, 0.64);
  const wall = new THREE.Mesh(wallGeo, steelMat);
  wall.position.y = 0.44;
  wall.castShadow = true;
  solidGroup.add(wall);

  const trimGeo = new THREE.BoxGeometry(1.34, 0.09, 0.7);
  const trim = new THREE.Mesh(trimGeo, cyanMat);
  trim.position.y = 0.73;
  solidGroup.add(trim);

  // Rotating twin-rail plasma cannon turret on top
  const cannonPivot = new THREE.Group();
  cannonPivot.position.set(0, 0.98, 0);
  solidGroup.add(cannonPivot);

  const headGeo = new THREE.BoxGeometry(0.56, 0.34, 0.56);
  const head = new THREE.Mesh(headGeo, darkMat);
  head.castShadow = true;
  cannonPivot.add(head);

  const capGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.12, 10);
  const cap = new THREE.Mesh(capGeo, cyanMat);
  cap.position.y = 0.21;
  cannonPivot.add(cap);

  const railGeo = new THREE.CylinderGeometry(0.042, 0.052, 0.78, 8);
  railGeo.rotateX(Math.PI / 2);
  for (const bx of [-0.13, 0.13]) {
    const barrel = new THREE.Mesh(railGeo, steelMat);
    barrel.position.set(bx, 0.02, 0.54);
    barrel.castShadow = true;
    cannonPivot.add(barrel);
  }

  const flashGeo = new THREE.OctahedronGeometry(0.16, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.02, 0.98);
  muzzleFlash.visible = false;
  cannonPivot.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.02, 0.94);
  cannonPivot.add(muzzlePoint);

  // Crisp floating HP / Respawn sprite
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 256;
  hpCanvas.height = 64;
  drawTurretBar(hpCanvas, maxHp, maxHp, null);
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  hpTex.colorSpace = THREE.SRGBColorSpace;
  const hpMat = new THREE.SpriteMaterial({
    map: hpTex,
    depthTest: false,
    depthWrite: false,
  });
  const hpSprite = new THREE.Sprite(hpMat);
  hpSprite.position.set(0, 1.85, 0);
  hpSprite.scale.set(2.2, 0.55, 1);
  hpSprite.renderOrder = 10;
  root.add(hpSprite);

  disposables.push(
    holoGeo,
    plateGeo,
    wallGeo,
    trimGeo,
    headGeo,
    capGeo,
    railGeo,
    flashGeo,
    hpTex,
    hpMat,
  );

  return {
    x,
    z,
    baseYaw,
    aimYaw: 0,
    hp: maxHp,
    maxHp,
    respawnTimer: 0,
    respawnDuration,
    alive: true,
    lastShownSec: -1,
    root,
    solidGroup,
    holoPad,
    cannonPivot,
    muzzleFlash,
    muzzlePoint,
    hpCanvas,
    hpTex,
    hpSprite,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the heavy RPG soldier carrying a shoulder-mounted rocket launcher with visible warhead (pivoted at y=0) */
export function buildRpgMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x3b4230,
    roughness: 0.78,
    metalness: 0.18,
    transparent,
    opacity,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.25,
    roughness: 0.45,
    transparent,
    opacity,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1f242c,
    metalness: 0.74,
    roughness: 0.34,
    transparent,
    opacity,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a21,
    roughness: 0.8,
    transparent,
    opacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe8bd98,
    roughness: 0.76,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.94,
  });
  disposables.push(armorMat, redMat, metalMat, woodMat, skinMat, flashMat);

  // Legs & boots
  const legGeo = new THREE.BoxGeometry(0.19, 0.52, 0.22);
  const bootGeo = new THREE.BoxGeometry(0.21, 0.15, 0.28);
  for (const sx of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(legGeo, armorMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, metalMat);
    boot.position.set(sx, 0.075, 0.03);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  // Heavy torso + ammo rocket backpack
  const torsoGeo = new THREE.BoxGeometry(0.5, 0.64, 0.3);
  const torso = new THREE.Mesh(torsoGeo, armorMat);
  torso.position.y = 0.93;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const vestGeo = new THREE.BoxGeometry(0.54, 0.44, 0.34);
  const vest = new THREE.Mesh(vestGeo, metalMat);
  vest.position.y = 0.94;
  vest.castShadow = !isGhost;
  aimPivot.add(vest);

  const packGeo = new THREE.BoxGeometry(0.38, 0.46, 0.22);
  const pack = new THREE.Mesh(packGeo, armorMat);
  pack.position.set(0, 0.98, -0.22);
  pack.castShadow = !isGhost;
  aimPivot.add(pack);

  const spareGeo = new THREE.ConeGeometry(0.065, 0.24, 8);
  for (const sx of [-0.09, 0.09]) {
    const sp = new THREE.Mesh(spareGeo, redMat);
    sp.position.set(sx, 1.32, -0.22);
    aimPivot.add(sp);
  }

  // Left arm
  const armGeo = new THREE.BoxGeometry(0.15, 0.44, 0.16);
  const leftArm = new THREE.Mesh(armGeo, armorMat);
  leftArm.position.set(-0.32, 1.0, 0.08);
  leftArm.rotation.x = -0.35;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right shoulder-mounted RPG-7 launcher
  const gunArm = new THREE.Group();
  gunArm.position.set(0.3, 1.24, 0.02);
  aimPivot.add(gunArm);

  const rArmGeo = new THREE.BoxGeometry(0.15, 0.36, 0.16);
  const rArm = new THREE.Mesh(rArmGeo, armorMat);
  rArm.position.set(0, -0.14, 0.18);
  rArm.rotation.x = 1.2;
  rArm.castShadow = !isGhost;
  gunArm.add(rArm);

  const handGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const hand = new THREE.Mesh(handGeo, skinMat);
  hand.position.set(0, -0.08, 0.36);
  gunArm.add(hand);

  const tubeGeo = new THREE.CylinderGeometry(0.068, 0.068, 1.18, 10);
  tubeGeo.rotateX(Math.PI / 2);
  const tube = new THREE.Mesh(tubeGeo, metalMat);
  tube.position.set(-0.02, 0.02, 0.16);
  tube.castShadow = !isGhost;
  gunArm.add(tube);

  const wrapGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.42, 10);
  wrapGeo.rotateX(Math.PI / 2);
  const wrap = new THREE.Mesh(wrapGeo, woodMat);
  wrap.position.set(-0.02, 0.02, 0.12);
  gunArm.add(wrap);

  const ventGeo = new THREE.CylinderGeometry(0.11, 0.072, 0.18, 10);
  ventGeo.rotateX(Math.PI / 2);
  const vent = new THREE.Mesh(ventGeo, metalMat);
  vent.position.set(-0.02, 0.02, -0.46);
  gunArm.add(vent);

  // Visible red-tipped RPG warhead protruding from muzzle
  const warheadGeo = new THREE.ConeGeometry(0.11, 0.34, 10);
  warheadGeo.rotateX(Math.PI / 2);
  const warhead = new THREE.Mesh(warheadGeo, redMat);
  warhead.position.set(-0.02, 0.02, 0.88);
  warhead.castShadow = !isGhost;
  gunArm.add(warhead);

  const flashGeo = new THREE.OctahedronGeometry(0.24, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(-0.02, 0.02, 1.08);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(-0.02, 0.02, 1.02);
  gunArm.add(muzzlePoint);

  // RPG Speakerman wide dark-grey speaker head with white-ringed subwoofer face + crimson trim
  const headGeo = new THREE.BoxGeometry(0.6, 0.38, 0.32);
  const head = new THREE.Mesh(headGeo, armorMat);
  head.position.y = 1.44;
  head.castShadow = !isGhost;
  const spFaceTex = makeSpeakermanFaceTexture();
  const spFaceMat = new THREE.MeshStandardMaterial({
    map: spFaceTex,
    roughness: 0.42,
    metalness: 0.25,
    transparent,
    opacity,
  });
  const spFaceGeo = new THREE.PlaneGeometry(0.56, 0.34);
  const spFace = new THREE.Mesh(spFaceGeo, spFaceMat);
  spFace.position.set(0, 1.44, 0.163);
  const eyeGeo = new THREE.TorusGeometry(0.115, 0.013, 8, 22);
  const eyeL = new THREE.Mesh(eyeGeo, redMat);
  eyeL.position.set(0, 1.44, 0.168);
  aimPivot.add(head, spFace, eyeL);
  disposables.push(spFaceTex, spFaceMat, spFaceGeo);

  const helmGeo = new THREE.BoxGeometry(0.42, 0.2, 0.42);
  const helm = new THREE.Mesh(helmGeo, armorMat);
  helm.position.y = 1.62;
  helm.castShadow = !isGhost;
  aimPivot.add(helm);

  const bandGeo = new THREE.BoxGeometry(0.43, 0.06, 0.43);
  const band = new THREE.Mesh(bandGeo, redMat);
  band.position.y = 1.62;
  aimPivot.add(band);

  const baseDiscGeo = new THREE.CylinderGeometry(0.5, 0.54, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, redMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    vestGeo,
    packGeo,
    spareGeo,
    armGeo,
    rArmGeo,
    handGeo,
    tubeGeo,
    wrapGeo,
    ventGeo,
    warheadGeo,
    flashGeo,
    headGeo,
    eyeGeo,
    helmGeo,
    bandGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the hulking armored Miniguner with ammo backpack & spinning 6-barrel Gatling gun (pivoted at y=0) */
export function buildMinigunerMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a313c,
    metalness: 0.72,
    roughness: 0.36,
    transparent,
    opacity,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.55,
    roughness: 0.5,
    transparent,
    opacity,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0xca8a04,
    emissiveIntensity: 0.3,
    metalness: 0.78,
    roughness: 0.28,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.96,
  });
  disposables.push(steelMat, darkMat, goldMat, flashMat);

  // Heavy armored legs
  const legGeo = new THREE.BoxGeometry(0.24, 0.56, 0.26);
  const bootGeo = new THREE.BoxGeometry(0.26, 0.16, 0.32);
  for (const sx of [-0.16, 0.16]) {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(sx, 0.4, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, darkMat);
    boot.position.set(sx, 0.08, 0.03);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  // Broad juggernaut torso + shoulder pauldrons + ammo backpack
  const torsoGeo = new THREE.BoxGeometry(0.64, 0.7, 0.4);
  const torso = new THREE.Mesh(torsoGeo, steelMat);
  torso.position.y = 0.96;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const stripeGeo = new THREE.BoxGeometry(0.66, 0.11, 0.42);
  const stripe = new THREE.Mesh(stripeGeo, goldMat);
  stripe.position.y = 0.98;
  aimPivot.add(stripe);

  const pauldronGeo = new THREE.BoxGeometry(0.24, 0.26, 0.36);
  for (const sx of [-0.4, 0.4]) {
    const p = new THREE.Mesh(pauldronGeo, darkMat);
    p.position.set(sx, 1.22, 0);
    p.castShadow = !isGhost;
    aimPivot.add(p);
  }

  const ammoPackGeo = new THREE.BoxGeometry(0.46, 0.54, 0.28);
  const ammoPack = new THREE.Mesh(ammoPackGeo, darkMat);
  ammoPack.position.set(0, 0.98, -0.32);
  ammoPack.castShadow = !isGhost;
  aimPivot.add(ammoPack);

  const beltGeo = new THREE.BoxGeometry(0.12, 0.1, 0.56);
  const belt = new THREE.Mesh(beltGeo, goldMat);
  belt.position.set(0.32, 0.88, 0.06);
  belt.rotation.y = 0.2;
  aimPivot.add(belt);

  // Left bracing arm
  const lArmGeo = new THREE.BoxGeometry(0.18, 0.44, 0.18);
  const leftArm = new THREE.Mesh(lArmGeo, steelMat);
  leftArm.position.set(-0.34, 0.98, 0.28);
  leftArm.rotation.x = -1.2;
  leftArm.rotation.z = 0.28;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right arm holding massive spinning 6-barrel Gatling minigun
  const gunArm = new THREE.Group();
  gunArm.position.set(0.32, 0.9, 0.02);
  aimPivot.add(gunArm);

  const housingGeo = new THREE.BoxGeometry(0.28, 0.28, 0.42);
  const housing = new THREE.Mesh(housingGeo, darkMat);
  housing.position.set(-0.08, 0, 0.36);
  housing.castShadow = !isGhost;
  gunArm.add(housing);

  const handleGeo = new THREE.BoxGeometry(0.28, 0.06, 0.08);
  const handle = new THREE.Mesh(handleGeo, goldMat);
  handle.position.set(-0.08, 0.17, 0.32);
  gunArm.add(handle);

  // Spinning barrel cluster
  const spinner = new THREE.Group();
  spinner.position.set(-0.08, 0, 0.92);
  gunArm.add(spinner);

  const barrelGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.86, 6);
  barrelGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(barrelGeo, steelMat);
    b.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0);
    b.castShadow = !isGhost;
    spinner.add(b);
  }

  const clampGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.07, 12);
  clampGeo.rotateX(Math.PI / 2);
  for (const cz of [-0.24, 0.26]) {
    const cl = new THREE.Mesh(clampGeo, goldMat);
    cl.position.z = cz;
    spinner.add(cl);
  }

  const flashGeo = new THREE.OctahedronGeometry(0.22, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(-0.08, 0, 1.44);
  muzzleFlash.visible = false;
  gunArm.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(-0.08, 0, 1.38);
  gunArm.add(muzzlePoint);

  // Minigun Clockman ornate golden clock head with glowing dial and hands
  const headGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.2, 20);
  headGeo.rotateX(Math.PI / 2);
  const head = new THREE.Mesh(headGeo, goldMat);
  head.position.set(0, 1.54, 0);
  head.castShadow = !isGhost;
  aimPivot.add(head);

  const dialMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent,
    opacity,
  });
  const dialGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.22, 18);
  dialGeo.rotateX(Math.PI / 2);
  const dial = new THREE.Mesh(dialGeo, dialMat);
  dial.position.set(0, 1.54, 0.01);
  aimPivot.add(dial);

  const visorGeo = new THREE.BoxGeometry(0.035, 0.14, 0.04);
  const visor = new THREE.Mesh(visorGeo, darkMat);
  visor.position.set(0, 1.59, 0.125);
  aimPivot.add(visor);

  const crestGeo = new THREE.BoxGeometry(0.12, 0.035, 0.04);
  const crest = new THREE.Mesh(crestGeo, darkMat);
  crest.position.set(0.045, 1.54, 0.125);
  aimPivot.add(crest);
  disposables.push(dialMat, dialGeo);

  const baseDiscGeo = new THREE.CylinderGeometry(0.56, 0.6, 0.06, 20);
  const baseDisc = new THREE.Mesh(baseDiscGeo, goldMat);
  baseDisc.position.y = 0.03;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    bootGeo,
    torsoGeo,
    stripeGeo,
    pauldronGeo,
    ammoPackGeo,
    beltGeo,
    lArmGeo,
    housingGeo,
    handleGeo,
    barrelGeo,
    clampGeo,
    flashGeo,
    headGeo,
    visorGeo,
    crestGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    spinner,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build the towering crimson-black Titan Speakerman with glowing heart core, triple speakers & spinning crusher arm (pivoted at y=0) */
export function buildTitanSpeakermanMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.52 : 1.0;
  const transparent = isGhost;

  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    metalness: 0.78,
    roughness: 0.28,
    transparent,
    opacity,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xbe123c,
    metalness: 0.58,
    roughness: 0.34,
    transparent,
    opacity,
  });
  const coreGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff2a5f,
    emissive: 0xe11d48,
    emissiveIntensity: 1.9,
    roughness: 0.15,
    transparent,
    opacity: isGhost ? 0.65 : 1.0,
  });
  const speakerConeMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    metalness: 0.45,
    roughness: 0.55,
    transparent,
    opacity,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.22,
    transparent,
    opacity,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xff3b5c,
    transparent: true,
    opacity: 0.95,
  });
  disposables.push(
    darkArmorMat,
    crimsonMat,
    coreGlowMat,
    speakerConeMat,
    steelMat,
    flashMat,
  );

  // Massive reinforced legs & boots (~3.2× unit height)
  const legGeo = new THREE.BoxGeometry(0.42, 1.55, 0.46);
  const kneeGeo = new THREE.BoxGeometry(0.48, 0.32, 0.52);
  const bootGeo = new THREE.BoxGeometry(0.5, 0.34, 0.72);
  for (const sx of [-0.36, 0.36]) {
    const leg = new THREE.Mesh(legGeo, darkArmorMat);
    leg.position.set(sx, 1.05, 0);
    leg.castShadow = !isGhost;
    aimPivot.add(leg);

    const knee = new THREE.Mesh(kneeGeo, crimsonMat);
    knee.position.set(sx, 1.12, 0.04);
    aimPivot.add(knee);

    const boot = new THREE.Mesh(bootGeo, darkArmorMat);
    boot.position.set(sx, 0.17, 0.09);
    boot.castShadow = !isGhost;
    aimPivot.add(boot);
  }

  // Broad armored waist & crimson chestplate
  const pelvisGeo = new THREE.BoxGeometry(1.18, 0.42, 0.68);
  const pelvis = new THREE.Mesh(pelvisGeo, crimsonMat);
  pelvis.position.set(0, 1.92, 0);
  pelvis.castShadow = !isGhost;
  aimPivot.add(pelvis);

  const torsoGeo = new THREE.BoxGeometry(1.48, 1.55, 0.88);
  const torso = new THREE.Mesh(torsoGeo, darkArmorMat);
  torso.position.set(0, 2.86, 0);
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const chestCoatGeo = new THREE.BoxGeometry(1.58, 1.12, 0.72);
  const chestCoat = new THREE.Mesh(chestCoatGeo, crimsonMat);
  chestCoat.position.set(0, 2.98, -0.08);
  chestCoat.castShadow = !isGhost;
  aimPivot.add(chestCoat);

  // Glowing crimson HEART CORE ("rdzeń / serce") recessed in the center of the chest
  const coreRingGeo = new THREE.TorusGeometry(0.36, 0.07, 10, 24);
  const coreRing = new THREE.Mesh(coreRingGeo, steelMat);
  coreRing.position.set(0, 2.95, 0.47);
  aimPivot.add(coreRing);

  const heartLobeGeo = new THREE.SphereGeometry(0.18, 12, 12);
  const lobeL = new THREE.Mesh(heartLobeGeo, coreGlowMat);
  lobeL.position.set(-0.11, 3.04, 0.48);
  const lobeR = new THREE.Mesh(heartLobeGeo, coreGlowMat);
  lobeR.position.set(0.11, 3.04, 0.48);
  aimPivot.add(lobeL, lobeR);

  const heartTipGeo = new THREE.ConeGeometry(0.24, 0.36, 10);
  const heartTip = new THREE.Mesh(heartTipGeo, coreGlowMat);
  heartTip.rotation.x = Math.PI;
  heartTip.position.set(0, 2.83, 0.48);
  aimPivot.add(heartTip);

  // Twin huge shoulder subwoofer speaker cannons
  const shBoxGeo = new THREE.BoxGeometry(0.68, 0.76, 0.62);
  const coneGeo = new THREE.CylinderGeometry(0.24, 0.14, 0.16, 14);
  coneGeo.rotateX(Math.PI / 2);
  const bassRingGeo = new THREE.TorusGeometry(0.25, 0.036, 8, 18);
  for (const sx of [-1.06, 1.06]) {
    const sh = new THREE.Mesh(shBoxGeo, darkArmorMat);
    sh.position.set(sx, 3.55, 0.02);
    sh.castShadow = !isGhost;
    aimPivot.add(sh);

    const cone = new THREE.Mesh(coneGeo, speakerConeMat);
    cone.position.set(sx, 3.55, 0.33);
    aimPivot.add(cone);

    const ring = new THREE.Mesh(bassRingGeo, coreGlowMat);
    ring.position.set(sx, 3.55, 0.36);
    aimPivot.add(ring);
  }

  // Triple Speaker Head (center giant subwoofer + twin angled side speakers)
  const headMainGeo = new THREE.BoxGeometry(0.86, 0.96, 0.66);
  const headMain = new THREE.Mesh(headMainGeo, darkArmorMat);
  headMain.position.set(0, 4.16, 0.06);
  headMain.castShadow = !isGhost;
  aimPivot.add(headMain);

  const headTrimGeo = new THREE.BoxGeometry(0.92, 0.14, 0.7);
  const headTrim = new THREE.Mesh(headTrimGeo, crimsonMat);
  headTrim.position.set(0, 4.65, 0.06);
  aimPivot.add(headTrim);

  const bigCone = new THREE.Mesh(coneGeo, speakerConeMat);
  bigCone.scale.set(1.25, 1.25, 1.2);
  bigCone.position.set(0, 4.2, 0.4);
  aimPivot.add(bigCone);

  const bigRing = new THREE.Mesh(bassRingGeo, coreGlowMat);
  bigRing.scale.set(1.25, 1.25, 1.2);
  bigRing.position.set(0, 4.2, 0.43);
  aimPivot.add(bigRing);

  const sideHeadGeo = new THREE.BoxGeometry(0.36, 0.56, 0.42);
  for (const sx of [-0.62, 0.62]) {
    const sh = new THREE.Mesh(sideHeadGeo, crimsonMat);
    sh.position.set(sx, 4.14, 0.04);
    sh.rotation.y = sx < 0 ? 0.32 : -0.32;
    sh.castShadow = !isGhost;
    aimPivot.add(sh);
  }

  // Reference details: waist belt + twin tall angled back speakers w/ grey/white woofer cones
  const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 0.72), darkArmorMat);
  beltMesh.position.set(0, 2.08, 0);
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), steelMat);
  beltBuckle.position.set(0, 2.08, 0.37);
  aimPivot.add(beltMesh, beltBuckle);
  const whiteWooferMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.48, metalness: 0.25, transparent, opacity });
  disposables.push(whiteWooferMat);
  const backTowerGeo = new THREE.BoxGeometry(0.74, 2.35, 0.62);
  const backConeGeo = new THREE.CylinderGeometry(0.22, 0.14, 0.1, 14);
  backConeGeo.rotateX(Math.PI / 2);
  disposables.push(backTowerGeo, backConeGeo);
  for (const sx of [-1, 1]) {
    const tower = new THREE.Mesh(backTowerGeo, darkArmorMat);
    tower.position.set(sx * 1.48, 4.25, -0.58);
    tower.rotation.z = -sx * 0.26;
    tower.castShadow = !isGhost;
    aimPivot.add(tower);
    for (const wy of [-0.65, 0, 0.65]) {
      const wc = new THREE.Mesh(backConeGeo, whiteWooferMat);
      wc.position.set(sx * 1.48 - sx * wy * 0.25, 4.25 + wy, -0.25);
      aimPivot.add(wc);
    }
  }

  // Left heavy armored forearm + crimson blaster knuckle
  const armGeo = new THREE.BoxGeometry(0.36, 1.24, 0.38);
  const leftArm = new THREE.Mesh(armGeo, darkArmorMat);
  leftArm.position.set(-0.98, 2.52, 0.14);
  leftArm.rotation.x = -0.38;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  const leftCuffGeo = new THREE.BoxGeometry(0.46, 0.42, 0.54);
  const leftCuff = new THREE.Mesh(leftCuffGeo, crimsonMat);
  leftCuff.position.set(-0.98, 2.02, 0.42);
  aimPivot.add(leftCuff);

  // Right arm with giant menacing crimson-steel 3-blade Claw ("Szpon")
  const gunArm = new THREE.Group();
  gunArm.position.set(0.98, 2.75, 0.05);
  aimPivot.add(gunArm);

  const rightArm = new THREE.Mesh(armGeo, darkArmorMat);
  rightArm.position.set(0, -0.22, 0.28);
  rightArm.rotation.x = -1.05;
  rightArm.castShadow = !isGhost;
  gunArm.add(rightArm);

  const wristGeo = new THREE.BoxGeometry(0.5, 0.34, 0.56);
  const wrist = new THREE.Mesh(wristGeo, crimsonMat);
  wrist.position.set(0, -0.52, 0.85);
  gunArm.add(wrist);

  const clawGeo = new THREE.ConeGeometry(0.085, 0.82, 6);
  clawGeo.rotateX(Math.PI / 2);
  for (const cx of [-0.18, 0, 0.18]) {
    const blade = new THREE.Mesh(clawGeo, cx === 0 ? coreGlowMat : steelMat);
    blade.position.set(cx, -0.56, 1.38);
    blade.rotation.x = 0.18;
    blade.castShadow = !isGhost;
    gunArm.add(blade);
  }

  const spinner = new THREE.Group();
  spinner.visible = false;
  gunArm.add(spinner);

  // Heart Core muzzle flash & laser origin point (straight from chest heart!)
  const flashGeo = new THREE.OctahedronGeometry(0.36, 0);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 2.95, 0.68);
  muzzleFlash.visible = false;
  aimPivot.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 2.95, 0.62);
  aimPivot.add(muzzlePoint);

  // Massive crimson base platform disc
  const baseDiscGeo = new THREE.CylinderGeometry(1.12, 1.24, 0.1, 28);
  const baseDisc = new THREE.Mesh(baseDiscGeo, crimsonMat);
  baseDisc.position.y = 0.05;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  disposables.push(
    legGeo,
    kneeGeo,
    bootGeo,
    pelvisGeo,
    torsoGeo,
    chestCoatGeo,
    coreRingGeo,
    heartLobeGeo,
    heartTipGeo,
    shBoxGeo,
    coneGeo,
    bassRingGeo,
    headMainGeo,
    headTrimGeo,
    sideHeadGeo,
    armGeo,
    leftCuffGeo,
    wristGeo,
    clawGeo,
    flashGeo,
    baseDiscGeo,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    spinner,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Build glowing crimson chomping jaw arcs in front of Titan's mouth when eating a zombie */
function buildEatJawVfx(): {
  group: THREE.Group;
  upperJaw: THREE.Mesh;
  lowerJaw: THREE.Mesh;
} {
  const g = new THREE.Group();
  const jawGeo = new THREE.TorusGeometry(0.82, 0.09, 8, 20, Math.PI);
  const jawMat = new THREE.MeshBasicMaterial({
    color: 0xff1f57,
    transparent: true,
    opacity: 0.9,
  });
  const toothGeo = new THREE.ConeGeometry(0.08, 0.24, 5);
  const toothMat = new THREE.MeshBasicMaterial({ color: 0xfff1f2 });

  const upperJaw = new THREE.Mesh(jawGeo, jawMat);
  upperJaw.position.set(0, 0.42, 0);
  for (let i = -2; i <= 2; i++) {
    const t = new THREE.Mesh(toothGeo, toothMat);
    t.rotation.x = Math.PI;
    t.position.set(i * 0.28, 0.05, 0.05);
    upperJaw.add(t);
  }

  const lowerJaw = new THREE.Mesh(jawGeo, jawMat);
  lowerJaw.rotation.z = Math.PI;
  lowerJaw.position.set(0, -0.42, 0);
  for (let i = -2; i <= 2; i++) {
    const t = new THREE.Mesh(toothGeo, toothMat);
    t.position.set(i * 0.28, -0.05, 0.05);
    lowerJaw.add(t);
  }

  g.add(upperJaw, lowerJaw);
  g.userData = {
    dispose: () => {
      jawGeo.dispose();
      jawMat.dispose();
      toothGeo.dispose();
      toothMat.dispose();
    },
  };
  g.visible = false;
  return { group: g, upperJaw, lowerJaw };
}

/** Build stylized Flamethrower trooper with twin fuel tanks, armored visor, and flame nozzle */
function buildFlamethrowerMesh(isGhost = false): UnitMeshBundle {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.62, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const suitMat = mkMat({ color: 0x2b2d34, roughness: 0.78, metalness: 0.12 });
  const orangeMat = mkMat({ color: 0xea580c, roughness: 0.48, metalness: 0.25 });
  const tankMat = mkMat({ color: 0xc2410c, roughness: 0.34, metalness: 0.68 });
  const steelMat = mkMat({ color: 0x475569, roughness: 0.32, metalness: 0.85 });
  const brassMat = mkMat({ color: 0xd97706, roughness: 0.3, metalness: 0.85 });
  const visorMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  disposables.push(visorMat);

  const root = new THREE.Group();
  const baseGeo = mkGeo(new THREE.CylinderGeometry(0.46, 0.5, 0.08, 20));
  const base = new THREE.Mesh(baseGeo, orangeMat);
  base.position.y = 0.04;
  base.receiveShadow = !isGhost;
  root.add(base);

  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const legGeo = mkGeo(new THREE.BoxGeometry(0.18, 0.54, 0.2));
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.2, 0.14, 0.26));
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, suitMat);
    leg.position.set(side * 0.14, 0.36, 0);
    leg.castShadow = !isGhost;
    const boot = new THREE.Mesh(bootGeo, steelMat);
    boot.position.set(side * 0.14, 0.12, 0.03);
    boot.castShadow = !isGhost;
    aimPivot.add(leg, boot);
  }

  const torsoGeo = mkGeo(new THREE.BoxGeometry(0.5, 0.58, 0.32));
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = 0.9;
  torso.castShadow = !isGhost;
  aimPivot.add(torso);

  const chestGeo = mkGeo(new THREE.BoxGeometry(0.42, 0.26, 0.36));
  const chest = new THREE.Mesh(chestGeo, orangeMat);
  chest.position.set(0, 0.96, 0.01);
  aimPivot.add(chest);

  const padGeo = mkGeo(new THREE.BoxGeometry(0.18, 0.16, 0.32));
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(padGeo, orangeMat);
    pad.position.set(side * 0.31, 1.14, 0);
    pad.castShadow = !isGhost;
    aimPivot.add(pad);
  }

  // Twin pressurized fuel cylinders on back
  const tankGeo = mkGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.58, 12));
  const capGeo = mkGeo(new THREE.SphereGeometry(0.11, 10, 8));
  const valveGeo = mkGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 8));
  for (const side of [-1, 1]) {
    const tank = new THREE.Mesh(tankGeo, tankMat);
    tank.position.set(side * 0.13, 0.98, -0.25);
    tank.castShadow = !isGhost;
    const topCap = new THREE.Mesh(capGeo, brassMat);
    topCap.scale.set(1, 0.65, 1);
    topCap.position.set(side * 0.13, 1.27, -0.25);
    const valve = new THREE.Mesh(valveGeo, steelMat);
    valve.position.set(side * 0.13, 1.35, -0.25);
    aimPivot.add(tank, topCap, valve);
  }

  // Flametrover Speakerman wide dark speaker cabinet head with fiery woofer ring
  const headGeo = mkGeo(new THREE.BoxGeometry(0.62, 0.4, 0.34));
  const head = new THREE.Mesh(headGeo, steelMat);
  head.position.set(0, 1.38, 0);
  head.castShadow = !isGhost;
  const spFaceTex = makeSpeakermanFaceTexture();
  const spFaceMat = mkMat({ map: spFaceTex, roughness: 0.4, metalness: 0.28 });
  const spFace = new THREE.Mesh(mkGeo(new THREE.PlaneGeometry(0.58, 0.36)), spFaceMat);
  spFace.position.set(0, 1.38, 0.173);
  const wooferMat = new THREE.MeshBasicMaterial({
    color: 0xff3b30,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  disposables.push(spFaceTex, wooferMat);
  const wooferRing = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.12, 0.015, 8, 22)), wooferMat);
  wooferRing.position.set(0, 1.38, 0.178);
  const helmetStripeGeo = mkGeo(new THREE.BoxGeometry(0.14, 0.06, 0.36));
  const stripe = new THREE.Mesh(helmetStripeGeo, orangeMat);
  stripe.position.set(0, 1.6, 0);
  aimPivot.add(head, spFace, wooferRing, stripe);

  // Heavy flamethrower weapon arm
  const gunArm = new THREE.Group();
  gunArm.position.set(0.22, 0.92, 0.02);
  const bodyGeo = mkGeo(new THREE.BoxGeometry(0.16, 0.18, 0.56));
  const gunBody = new THREE.Mesh(bodyGeo, steelMat);
  gunBody.position.set(0, 0, 0.28);
  gunBody.castShadow = !isGhost;

  const canisterGeo = mkGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10));
  const canister = new THREE.Mesh(canisterGeo, tankMat);
  canister.position.set(0, -0.14, 0.22);

  const shroudGeo = mkGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10));
  shroudGeo.rotateX(Math.PI / 2);
  const shroud = new THREE.Mesh(shroudGeo, orangeMat);
  shroud.position.set(0, 0.02, 0.68);

  const nozzleGeo = mkGeo(new THREE.ConeGeometry(0.075, 0.18, 10));
  nozzleGeo.rotateX(-Math.PI / 2);
  const nozzle = new THREE.Mesh(nozzleGeo, brassMat);
  nozzle.position.set(0, 0.02, 0.92);

  const pilotGeo = mkGeo(new THREE.SphereGeometry(0.055, 8, 8));
  const pilotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  disposables.push(pilotMat);
  const pilot = new THREE.Mesh(pilotGeo, pilotMat);
  pilot.position.set(0, 0.02, 1.02);

  const flashGeo = mkGeo(new THREE.ConeGeometry(0.26, 0.72, 8));
  flashGeo.rotateX(Math.PI / 2);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(flashMat);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.02, 1.38);
  muzzleFlash.visible = false;

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.02, 1.05);

  gunArm.add(gunBody, canister, shroud, nozzle, pilot, muzzleFlash, muzzlePoint);
  aimPivot.add(gunArm);

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Titan Cameraman (~4.5m tall mech with glowing blue core reactor, camera head, and giant warhammer) */
function buildTitanCameramanMesh(isGhost = false): UnitMeshBundle {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.56, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const coatMat = mkMat({ color: 0x161b26, roughness: 0.72, metalness: 0.22 });
  const armorMat = mkMat({ color: 0x2c3648, roughness: 0.34, metalness: 0.78 });
  const steelMat = mkMat({ color: 0x64748b, roughness: 0.28, metalness: 0.88 });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const lensCoreMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    ...(isGhost ? { transparent: true, opacity: 0.65 } : {}),
  });
  disposables.push(coreMat, lensCoreMat);

  const root = new THREE.Group();
  const baseGeo = mkGeo(new THREE.CylinderGeometry(1.1, 1.24, 0.16, 24));
  const base = new THREE.Mesh(baseGeo, armorMat);
  base.position.y = 0.08;
  base.receiveShadow = !isGhost;
  const baseRingGeo = mkGeo(new THREE.RingGeometry(0.95, 1.08, 28));
  baseRingGeo.rotateX(-Math.PI / 2);
  const baseRing = new THREE.Mesh(baseRingGeo, coreMat);
  baseRing.position.y = 0.17;
  root.add(base, baseRing);

  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  // Heavy armored legs
  const legGeo = mkGeo(new THREE.BoxGeometry(0.46, 1.45, 0.5));
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.54, 0.34, 0.68));
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(side * 0.42, 0.92, 0);
    leg.castShadow = !isGhost;
    const boot = new THREE.Mesh(bootGeo, armorMat);
    boot.position.set(side * 0.42, 0.32, 0.06);
    boot.castShadow = !isGhost;
    aimPivot.add(leg, boot);
  }

  // Broad armored torso + trench coat
  const torsoGeo = mkGeo(new THREE.BoxGeometry(1.42, 1.56, 0.88));
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 2.42;
  torso.castShadow = !isGhost;
  const chestPlateGeo = mkGeo(new THREE.BoxGeometry(1.26, 1.04, 0.98));
  const chest = new THREE.Mesh(chestPlateGeo, armorMat);
  chest.position.set(0, 2.6, 0.03);
  aimPivot.add(torso, chest);

  // Glowing cyan heart core reactor on chest (fires 100 HP / 0.1 s laser @ 50 m)
  const coreRingGeo = mkGeo(new THREE.CylinderGeometry(0.38, 0.42, 0.16, 18));
  coreRingGeo.rotateX(Math.PI / 2);
  const coreRing = new THREE.Mesh(coreRingGeo, steelMat);
  coreRing.position.set(0, 2.64, 0.52);
  const coreOrbGeo = mkGeo(new THREE.SphereGeometry(0.28, 16, 14));
  const coreOrb = new THREE.Mesh(coreOrbGeo, coreMat);
  coreOrb.position.set(0, 2.64, 0.58);
  const coreHot = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.16, 12, 12)),
    lensCoreMat,
  );
  coreHot.position.set(0, 2.64, 0.68);
  aimPivot.add(coreRing, coreOrb, coreHot);

  // Massive shoulder pads + twin shoulder spotlight cameras
  const padGeo = mkGeo(new THREE.BoxGeometry(0.68, 0.56, 0.94));
  const podCamGeo = mkGeo(new THREE.BoxGeometry(0.34, 0.34, 0.5));
  const podLensGeo = mkGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12));
  podLensGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(padGeo, armorMat);
    pad.position.set(side * 1.02, 3.05, 0);
    pad.castShadow = !isGhost;
    const pod = new THREE.Mesh(podCamGeo, coatMat);
    pod.position.set(side * 0.95, 3.55, 0.05);
    const lens = new THREE.Mesh(podLensGeo, coreMat);
    lens.position.set(side * 0.95, 3.55, 0.32);
    aimPivot.add(pad, pod, lens);
  }

  // Left arm (armored fist)
  const leftArmGeo = mkGeo(new THREE.BoxGeometry(0.42, 1.38, 0.44));
  const leftArm = new THREE.Mesh(leftArmGeo, armorMat);
  leftArm.position.set(-1.04, 2.25, 0.16);
  leftArm.rotation.x = -0.25;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Iconic giant Camera head with glowing blue main lens
  const headGeo = mkGeo(new THREE.BoxGeometry(0.96, 0.66, 1.1));
  const head = new THREE.Mesh(headGeo, coatMat);
  head.position.set(0, 3.74, 0.06);
  head.castShadow = !isGhost;
  const lensHousingGeo = mkGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.34, 18));
  lensHousingGeo.rotateX(Math.PI / 2);
  const lensHousing = new THREE.Mesh(lensHousingGeo, steelMat);
  lensHousing.position.set(0, 3.72, 0.68);
  const mainLensGeo = mkGeo(new THREE.SphereGeometry(0.21, 14, 12));
  const mainLens = new THREE.Mesh(mainLensGeo, coreMat);
  mainLens.position.set(0, 3.72, 0.8);
  aimPivot.add(head, lensHousing, mainLens);

  // Reference details: brown waist belt w/ silver buckle + twin glowing white LED floodlight panels + antennae
  const brownBelt = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.48, 0.16, 0.94)), mkMat({ color: 0x78350f, roughness: 0.72, metalness: 0.08 }));
  brownBelt.position.set(0, 1.72, 0);
  const bBuckle = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.28, 0.18, 0.08)), steelMat);
  bBuckle.position.set(0, 1.72, 0.48);
  const ledTex = makeLedFloodlightTexture();
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, ...(isGhost ? { transparent: true, opacity: 0.65 } : {}) });
  disposables.push(ledTex, ledMat);
  for (const sx of [-1, 1]) {
    const floodBox = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.46, 0.46, 0.22)), armorMat);
    floodBox.position.set(sx * 0.78, 3.92, 0.22);
    floodBox.rotation.y = -sx * 0.22;
    const floodFace = new THREE.Mesh(mkGeo(new THREE.PlaneGeometry(0.38, 0.38)), ledMat);
    floodFace.position.set(sx * 0.78, 3.92, 0.34);
    floodFace.rotation.y = -sx * 0.22;
    const ant = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 8)), steelMat);
    ant.position.set(sx * 0.56, 4.48, -0.05);
    ant.rotation.z = -sx * 0.28;
    const shoulderCam = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.48, 1.05, 0.48)), coatMat);
    shoulderCam.position.set(sx * 1.44, 3.72, -0.08);
    shoulderCam.rotation.z = -sx * 0.32;
    shoulderCam.castShadow = !isGhost;
    aimPivot.add(floodBox, floodFace, ant, shoulderCam);
  }
  aimPivot.add(brownBelt, bBuckle);

  // Right arm holding colossal glowing blue Warhammer (10 000 HP / 1 s @ 12 m)
  const gunArm = new THREE.Group();
  gunArm.position.set(1.06, 2.86, 0.08);
  const rArmMesh = new THREE.Mesh(leftArmGeo, armorMat);
  rArmMesh.position.set(0, -0.58, 0.16);
  rArmMesh.rotation.x = -0.55;
  rArmMesh.castShadow = !isGhost;

  const shaftGeo = mkGeo(new THREE.CylinderGeometry(0.08, 0.09, 3.1, 10));
  const shaft = new THREE.Mesh(shaftGeo, steelMat);
  shaft.position.set(0, 0.35, 1.1);
  shaft.rotation.x = Math.PI / 2.2;
  const hHeadGeo = mkGeo(new THREE.BoxGeometry(0.76, 0.84, 1.48));
  const hHead = new THREE.Mesh(hHeadGeo, armorMat);
  hHead.position.set(0, 0.56, 2.48);
  hHead.castShadow = !isGhost;
  const hGlowGeo = mkGeo(new THREE.BoxGeometry(0.82, 0.34, 1.54));
  const hGlow = new THREE.Mesh(hGlowGeo, coreMat);
  hGlow.position.set(0, 0.56, 2.48);

  gunArm.add(rArmMesh, shaft, hHead, hGlow);
  aimPivot.add(gunArm);

  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.32, 10, 10)),
    lensCoreMat,
  );
  muzzleFlash.position.set(0, 2.64, 0.78);
  muzzleFlash.visible = false;
  aimPivot.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 2.64, 0.76);
  aimPivot.add(muzzlePoint);

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build companion armored helicopter hovering beside Titan Cameraman */
function buildCompanionHeli(): {
  root: THREE.Group;
  pivot: THREE.Group;
  mainRotor: THREE.Object3D;
  tailRotor: THREE.Object3D;
  muzzlePoint: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  dispose: () => void;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const hullMat = mkMat({ color: 0x1e293b, roughness: 0.38, metalness: 0.72 });
  const trimMat = mkMat({ color: 0x475569, roughness: 0.32, metalness: 0.8 });
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
  });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  disposables.push(glassMat, flashMat);

  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const body = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.15, 0.78, 2.35)), hullMat);
  body.castShadow = true;
  const canopy = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.95, 0.44, 0.72)), glassMat);
  canopy.position.set(0, 0.08, 1.02);
  const tailBoom = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.28, 0.28, 1.95)), hullMat);
  tailBoom.position.set(0, 0.14, -2.05);
  const tailFin = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.12, 0.76, 0.42)), trimMat);
  tailFin.position.set(0, 0.46, -2.92);
  const wing = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(2.35, 0.12, 0.62)), trimMat);
  wing.position.set(0, -0.05, 0.1);
  pivot.add(body, canopy, tailBoom, tailFin, wing);

  // Skids
  const skidGeo = mkGeo(new THREE.BoxGeometry(0.1, 0.08, 2.0));
  for (const s of [-1, 1]) {
    const skid = new THREE.Mesh(skidGeo, trimMat);
    skid.position.set(s * 0.56, -0.62, 0.15);
    pivot.add(skid);
  }

  // Spinning main rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 0.58, 0.0);
  const mast = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 8)), trimMat);
  const bladeGeo = mkGeo(new THREE.BoxGeometry(4.4, 0.04, 0.2));
  const b1 = new THREE.Mesh(bladeGeo, hullMat);
  const b2 = new THREE.Mesh(bladeGeo, hullMat);
  b2.rotation.y = Math.PI / 2;
  mainRotor.add(mast, b1, b2);
  pivot.add(mainRotor);

  // Spinning tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.16, 0.6, -2.92);
  const tbGeo = mkGeo(new THREE.BoxGeometry(0.04, 0.95, 0.12));
  const tb1 = new THREE.Mesh(tbGeo, trimMat);
  const tb2 = new THREE.Mesh(tbGeo, trimMat);
  tb2.rotation.x = Math.PI / 2;
  tailRotor.add(tb1, tb2);
  pivot.add(tailRotor);

  // Nose autocannon muzzle
  const gun = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.55, 8)),
    trimMat,
  );
  gun.rotation.x = Math.PI / 2;
  gun.position.set(0, -0.34, 1.28);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, -0.34, 1.56);
  const muzzleFlash = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.22, 8, 8)), flashMat);
  muzzleFlash.position.copy(muzzlePoint.position);
  muzzleFlash.visible = false;
  pivot.add(gun, muzzlePoint, muzzleFlash);

  return {
    root,
    pivot,
    mainRotor,
    tailRotor,
    muzzlePoint,
    muzzleFlash,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function drawAllyHpBar(canvas: HTMLCanvasElement, hp: number, maxHp: number): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, h - 4, 6);
  ctx.fill();
  const r = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (r > 0) {
    ctx.fillStyle = r > 0.4 ? '#38bdf8' : '#fb923c';
    ctx.beginPath();
    ctx.roundRect(4, 4, (w - 8) * r, h - 8, 4);
    ctx.fill();
  }
}

/** Build allied Cameraman soldier deployed by the helicopter (500 HP, pistol 250 / 1.2 s) */
function buildAllyCameraman(ownerId: number, startT: number): AllyCameraman {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.5 });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  disposables.push(suitMat, skinMat, lensMat);

  const g = new THREE.Group();
  const legGeo = mkGeo(new THREE.BoxGeometry(0.14, 0.44, 0.16));
  const leftLeg = new THREE.Mesh(legGeo, suitMat);
  leftLeg.position.set(-0.1, 0.22, 0);
  const rightLeg = new THREE.Mesh(legGeo, suitMat);
  rightLeg.position.set(0.1, 0.22, 0);
  const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.38, 0.48, 0.24)), suitMat);
  torso.position.y = 0.68;
  const head = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.3, 0.24, 0.36)), skinMat);
  head.position.set(0, 1.06, 0.02);
  const lens = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.09, 8, 8)), lensMat);
  lens.position.set(0, 1.06, 0.21);
  const pistol = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.08, 0.1, 0.34)), skinMat);
  pistol.position.set(0.24, 0.74, 0.26);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0.24, 0.76, 0.44);
  g.add(leftLeg, rightLeg, torso, head, lens, pistol, muzzlePoint);

  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 96;
  hpCanvas.height = 20;
  drawAllyHpBar(hpCanvas, 500, 500);
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  const hpMat = new THREE.SpriteMaterial({ map: hpTex, transparent: true, depthTest: false });
  const hpSprite = new THREE.Sprite(hpMat);
  hpSprite.scale.set(0.95, 0.2, 1);
  hpSprite.position.set(0, 1.48, 0);
  hpSprite.renderOrder = 14;
  g.add(hpSprite);

  return {
    ownerId,
    allyKind: 'titan_cam',
    hp: 500,
    maxHp: 500,
    t: startT,
    speed: 2.35,
    rangeWorld: 7.0,
    fireCooldown: 0.4 + Math.random() * 0.4,
    walkPhase: Math.random() * Math.PI * 2,
    group: g,
    leftLeg,
    rightLeg,
    muzzlePoint,
    hpCanvas,
    hpTex,
    hpSprite,
    dispose: () => {
      hpTex.dispose();
      hpMat.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build allied units spawned by Small Camera Base */
function buildBaseAllyUnit(
  ownerId: number,
  kind: 'base_cam' | 'base_large_speaker' | 'base_tv',
  startT: number,
): AllyCameraman {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const g = new THREE.Group();
  let maxHp = 150;
  let speed = 2.4;
  let rangeWorld = 7.0;
  let hpY = 1.48;
  let leftLeg: THREE.Mesh;
  let rightLeg: THREE.Mesh;
  let rightArm: THREE.Object3D | undefined;
  let screenBeam: THREE.Mesh | undefined;
  const muzzlePoint = new THREE.Object3D();

  if (kind === 'base_large_speaker') {
    maxHp = 1000;
    speed = 2.05;
    rangeWorld = 2.25; // melee punch 4.5 m
    hpY = 2.45;
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.35 });
    const speakerMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.4, metalness: 0.5 });
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    disposables.push(suitMat, darkMat, speakerMat, coneMat);

    const legGeo = mkGeo(new THREE.BoxGeometry(0.24, 0.72, 0.26));
    leftLeg = new THREE.Mesh(legGeo, darkMat);
    leftLeg.position.set(-0.18, 0.36, 0);
    rightLeg = new THREE.Mesh(legGeo, darkMat);
    rightLeg.position.set(0.18, 0.36, 0);

    const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.72, 0.82, 0.44)), suitMat);
    torso.position.y = 1.12;
    const leftArm = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.22, 0.68, 0.22)), suitMat);
    leftArm.position.set(-0.48, 1.12, 0);
    const armPivot = new THREE.Group();
    armPivot.position.set(0.48, 1.38, 0);
    const rArm = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.24, 0.68, 0.24)), suitMat);
    rArm.position.set(0, -0.32, 0.08);
    const fist = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.28, 0.24, 0.28)), darkMat);
    fist.position.set(0, -0.68, 0.14);
    armPivot.add(rArm, fist);
    rightArm = armPivot;

    const head = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.62, 0.46, 0.4)), speakerMat);
    head.position.set(0, 1.82, 0.02);
    const wooferL = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10)), coneMat);
    wooferL.rotation.x = Math.PI / 2;
    wooferL.position.set(-0.15, 1.82, 0.22);
    const wooferR = wooferL.clone();
    wooferR.position.x = 0.15;
    muzzlePoint.position.set(0.48, 1.15, 0.45);
    g.add(leftLeg, rightLeg, torso, leftArm, armPivot, head, wooferL, wooferR, muzzlePoint);
  } else if (kind === 'base_tv') {
    maxHp = 400;
    speed = 2.25;
    rangeWorld = 7.0; // 14 m
    hpY = 1.65;
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.7 });
    const casingMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.5, metalness: 0.45 });
    const screenMat = new THREE.MeshBasicMaterial({ color: 0xc026d3 });
    const pistolMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.6 });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xd946ef,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(suitMat, casingMat, screenMat, pistolMat, beamMat);

    const legGeo = mkGeo(new THREE.BoxGeometry(0.15, 0.46, 0.16));
    leftLeg = new THREE.Mesh(legGeo, suitMat);
    leftLeg.position.set(-0.11, 0.23, 0);
    rightLeg = new THREE.Mesh(legGeo, suitMat);
    rightLeg.position.set(0.11, 0.23, 0);
    const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.42, 0.52, 0.26)), suitMat);
    torso.position.y = 0.72;
    const tvHead = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.46, 0.34, 0.28)), casingMat);
    tvHead.position.set(0, 1.18, 0.02);
    const tvScreen = new THREE.Mesh(mkGeo(new THREE.PlaneGeometry(0.38, 0.26)), screenMat);
    tvScreen.position.set(0, 1.18, 0.165);
    const pistol = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.08, 0.1, 0.34)), pistolMat);
    pistol.position.set(0.27, 0.78, 0.26);
    muzzlePoint.position.set(0.27, 0.8, 0.44);

    const beamGeo = mkGeo(new THREE.ConeGeometry(1.5, 4.6, 12, 1, true));
    beamGeo.translate(0, -2.3, 0);
    beamGeo.rotateX(-Math.PI / 2);
    screenBeam = new THREE.Mesh(beamGeo, beamMat);
    screenBeam.position.set(0, 1.18, 0.17);
    screenBeam.visible = false;
    g.add(leftLeg, rightLeg, torso, tvHead, tvScreen, pistol, muzzlePoint, screenBeam);
  } else {
    // base_cam: 150 HP, pistol 100 / 1.0 s
    maxHp = 150;
    speed = 2.45;
    rangeWorld = 7.0;
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    const camMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.55 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    disposables.push(suitMat, camMat, lensMat);

    const legGeo = mkGeo(new THREE.BoxGeometry(0.14, 0.44, 0.16));
    leftLeg = new THREE.Mesh(legGeo, suitMat);
    leftLeg.position.set(-0.1, 0.22, 0);
    rightLeg = new THREE.Mesh(legGeo, suitMat);
    rightLeg.position.set(0.1, 0.22, 0);
    const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.38, 0.48, 0.24)), suitMat);
    torso.position.y = 0.68;
    const head = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.28, 0.22, 0.34)), camMat);
    head.position.set(0, 1.05, 0.02);
    const lens = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.085, 8, 8)), lensMat);
    lens.position.set(0, 1.05, 0.2);
    const pistol = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.08, 0.1, 0.34)), camMat);
    pistol.position.set(0.24, 0.74, 0.26);
    muzzlePoint.position.set(0.24, 0.76, 0.44);
    g.add(leftLeg, rightLeg, torso, head, lens, pistol, muzzlePoint);
  }

  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 96;
  hpCanvas.height = 20;
  drawAllyHpBar(hpCanvas, maxHp, maxHp);
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  const hpMat = new THREE.SpriteMaterial({ map: hpTex, transparent: true, depthTest: false });
  const hpSprite = new THREE.Sprite(hpMat);
  hpSprite.scale.set(kind === 'base_large_speaker' ? 1.25 : 0.95, 0.2, 1);
  hpSprite.position.set(0, hpY, 0);
  hpSprite.renderOrder = 14;
  g.add(hpSprite);

  return {
    ownerId,
    allyKind: kind,
    hp: maxHp,
    maxHp,
    t: startT,
    speed,
    rangeWorld,
    fireCooldown: 0.25 + Math.random() * 0.2,
    tvCooldown: 0.05,
    punchSwing: 0,
    walkPhase: Math.random() * Math.PI * 2,
    group: g,
    leftLeg,
    rightLeg,
    rightArm,
    screenBeam,
    muzzlePoint,
    hpCanvas,
    hpTex,
    hpSprite,
    dispose: () => {
      hpTex.dispose();
      hpMat.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Small Camera Base — flying CCTV camera drone hub (cost 600, limit 2) */
function buildSmallCameraBaseMesh(isGhost = false): UnitMeshBundle & {
  hoverBody: THREE.Group;
  rotorL: THREE.Object3D;
  rotorR: THREE.Object3D;
  beaconMat: THREE.MeshBasicMaterial;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  const bodyMat = mkMat({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 });
  const trimMat = mkMat({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
  const rotorMat = mkMat({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
  const lensMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const padMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: isGhost ? 0.25 : 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(lensMat, beaconMat, padMat);

  // Subtle landing marker on the ground
  const pad = new THREE.Mesh(mkGeo(new THREE.RingGeometry(0.42, 0.56, 24)), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;
  group.add(pad);

  // Floating camera drone body
  const hoverBody = new THREE.Group();
  hoverBody.position.y = 2.05;

  const hull = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.68, 0.48, 0.88)), bodyMat);
  const topCap = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.76, 0.1, 0.94)), trimMat);
  topCap.position.y = 0.24;
  const sideBar = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.48, 0.08, 0.12)), trimMat);
  sideBar.position.y = 0.12;

  const lensRing = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 14)),
    trimMat,
  );
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.set(0, -0.02, 0.48);
  const lensGlass = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.13, 12, 12)), lensMat);
  lensGlass.position.set(0, -0.02, 0.54);

  // Twin side mini-rotors
  const rotorL = new THREE.Group();
  rotorL.position.set(-0.74, 0.22, 0);
  const bladeGeo = mkGeo(new THREE.BoxGeometry(0.62, 0.025, 0.08));
  const hubGeo = mkGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8));
  const b1 = new THREE.Mesh(bladeGeo, rotorMat);
  const b2 = new THREE.Mesh(bladeGeo, rotorMat);
  b2.rotation.y = Math.PI / 2;
  rotorL.add(new THREE.Mesh(hubGeo, trimMat), b1, b2);

  const rotorR = new THREE.Group();
  rotorR.position.set(0.74, 0.22, 0);
  const b3 = new THREE.Mesh(bladeGeo, rotorMat);
  const b4 = new THREE.Mesh(bladeGeo, rotorMat);
  b4.rotation.y = Math.PI / 2;
  rotorR.add(new THREE.Mesh(hubGeo, trimMat), b3, b4);

  // Antenna beacon
  const antenna = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.34, 6)), trimMat);
  antenna.position.set(0.18, 0.42, -0.18);
  const beacon = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.06, 8, 8)), beaconMat);
  beacon.position.set(0.18, 0.6, -0.18);

  hoverBody.add(hull, topCap, sideBar, lensRing, lensGlass, rotorL, rotorR, antenna, beacon);
  aimPivot.add(hoverBody);
  group.add(aimPivot, gunArm);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 2.0, 0.55);
  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.05, 6, 6)),
    lensMat,
  );
  muzzleFlash.visible = false;
  aimPivot.add(muzzlePoint, muzzleFlash);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    hoverBody,
    rotorL,
    rotorR,
    beaconMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** CanvasTexture: bright icy-white CRT static noise screen (matches TV Man reference) */
function makeTvStaticTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(c.width, c.height);
  const d = img.data;
  const cx = c.width * 0.5;
  const cy = c.height * 0.5;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const dx = (x - cx) / cx;
      const dy = (y - cy) / cy;
      const dist = Math.min(1, Math.hypot(dx * 0.92, dy * 0.96));
      const glow = Math.pow(1 - dist * 0.72, 1.35);
      const grain = (Math.random() - 0.5) * 42 * (0.4 + dist * 0.8);
      const scan = y % 3 === 0 ? -10 : 0;
      const r = Math.max(0, Math.min(255, 195 * glow + 58 + grain + scan));
      const g = Math.max(0, Math.min(255, 224 * glow + 66 + grain + scan));
      const b = Math.max(0, Math.min(255, 250 * glow + 82 + grain + scan));
      const idx = (y * c.width + x) * 4;
      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Subtle rounded inner CRT shadow vignette
  const vg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 152);
  vg.addColorStop(0, 'rgba(255,255,255,0.22)');
  vg.addColorStop(0.72, 'rgba(180,210,245,0.0)');
  vg.addColorStop(1, 'rgba(24,20,42,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: black necktie with crisp white polka dots (matches Speakerman reference) */
function makePolkaDotTieTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d0e12';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#f1f5f9';
  for (let row = 0; row < 12; row++) {
    const y = 10 + row * 16;
    const offset = row % 2 === 0 ? 12 : 24;
    for (let x = offset; x < c.width; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: wide dark-grey speaker cabinet front with large centered woofer (matches Speakerman reference) */
function makeSpeakermanFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#52565c';
  ctx.fillRect(0, 0, 256, 160);
  // Subtle rounded bevel shading
  const bg = ctx.createRadialGradient(128, 80, 20, 128, 80, 150);
  bg.addColorStop(0, '#62676f');
  bg.addColorStop(1, '#3b3f45');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 160);
  // 4 corner screw dots
  ctx.fillStyle = '#1f2328';
  for (const [sx, sy] of [[24, 24], [232, 24], [24, 136], [232, 136]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Outer crisp white/silver trim ring
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 80, 62, 0, Math.PI * 2);
  ctx.stroke();
  // Deep black surround
  ctx.fillStyle = '#090a0d';
  ctx.beginPath();
  ctx.arc(128, 80, 59, 0, Math.PI * 2);
  ctx.fill();
  // Subwoofer cone gradient
  const cg = ctx.createRadialGradient(128, 80, 8, 128, 80, 54);
  cg.addColorStop(0, '#090a0c');
  cg.addColorStop(0.32, '#1f2126');
  cg.addColorStop(0.75, '#121316');
  cg.addColorStop(1, '#08090b');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(128, 80, 52, 0, Math.PI * 2);
  ctx.fill();
  // Center dust cap
  ctx.strokeStyle = '#2d3138';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 80, 20, 0, Math.PI * 2);
  ctx.stroke();
  // Tiny subtle side logo bar
  ctx.fillStyle = 'rgba(229,231,235,0.45)';
  ctx.fillRect(210, 77, 18, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: tall black speaker tower face with 3 stacked drivers + 4 small port rings (matches Large Speakerman reference) */
function makeLargeSpeakermanFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 288;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15171b';
  ctx.fillRect(0, 0, 192, 288);
  const drawDriver = (cx: number, cy: number, r: number, dustR: number) => {
    ctx.fillStyle = '#090a0d';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r - 2);
    g.addColorStop(0, '#101216');
    g.addColorStop(0.45, '#262930');
    g.addColorStop(1, '#0b0c10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0e1014';
    ctx.beginPath();
    ctx.arc(cx, cy, dustR, 0, Math.PI * 2);
    ctx.fill();
  };
  // Bottom large subwoofer (centered)
  drawDriver(96, 206, 62, 20);
  // Middle driver (upper-left)
  drawDriver(64, 102, 28, 10);
  // Top small tweeter (top-left)
  drawDriver(54, 42, 18, 6);
  // 4 small vertical circular ports/tweeters on the right side
  for (let i = 0; i < 4; i++) {
    const py = 40 + i * 32;
    ctx.fillStyle = '#0a0b0e';
    ctx.beginPath();
    ctx.arc(154, py, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(154, py, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: circular metallic IR LED ring hanging under Cameraman's CCTV head */
function makeCameraIrRingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b9b6ae';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#25282c';
  ctx.beginPath();
  ctx.arc(64, 64, 24, 0, Math.PI * 2);
  ctx.fill();
  // Ring of tiny dark IR diode dots
  ctx.fillStyle = '#1b1d21';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: vintage cream clock dial with Roman numerals XII–XI & ornate golden bezel */
function makeClockDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 122);
  grad.addColorStop(0, '#fffbeb');
  grad.addColorStop(0.75, '#efe2bd');
  grad.addColorStop(1, '#c9ab67');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  // Outer minute ring & golden bezel edge
  ctx.strokeStyle = '#3b2c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 62, 0, Math.PI * 2);
  ctx.stroke();

  // 60 minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    ctx.strokeStyle = isHour ? '#231807' : '#57421e';
    ctx.lineWidth = isHour ? 4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * (isHour ? 96 : 104), 128 + Math.sin(a) * (isHour ? 96 : 104));
    ctx.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114);
    ctx.stroke();
  }

  // Roman numerals XII .. XI
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#1f1608';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(romans[i], 0, 0);
    ctx.restore();
  }

  // Painted hands (for background/shoulder dials)
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - 28, 128 - 44);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + 52, 128 - 32);
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(128, 128, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: hypnotic radiant golden-white spiral clock face for Titan Clockman & Upgraded Titan Clockman */
function makeSpiralClockTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, '#fef08a');
  grad.addColorStop(0.75, '#f59e0b');
  grad.addColorStop(1, '#78350f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  // Concentric Roman numerals along outer rim
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(romans[i], 0, 0);
    ctx.restore();
  }

  // Radiant golden spiral arms
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t < Math.PI * 5.2; t += 0.08) {
    const r = 4 + t * 5.2;
    const x = 128 + Math.cos(t) * r;
    const y = 128 + Math.sin(t) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let t = 0; t < Math.PI * 5.2; t += 0.08) {
    const r = 4 + t * 5.2;
    const x = 128 + Math.cos(t + Math.PI) * r;
    const y = 128 + Math.sin(t + Math.PI) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: crisp white LED dot-grid array for Titan Cameraman's twin head floodlights */
function makeLedFloodlightTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 122, 122);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const cx = 18 + col * 23;
      const cy = 18 + row * 23;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#e0f2fe');
      g.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: bright white static noise CRT TV screen (Titan TV Man & Upgraded Titan TV Man) */
function makeWhiteTvStaticTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const px = (i / 4) % c.width;
    const py = Math.floor(i / 4 / c.width);
    const dx = (px / c.width - 0.5) * 2;
    const dy = (py / c.height - 0.5) * 2;
    const vig = Math.max(0.76, 1 - (dx * dx + dy * dy) * 0.2);
    const grain = 220 + Math.floor(Math.random() * 35);
    const scan = py % 3 === 0 ? 0.94 : 1.0;
    const v = Math.min(255, Math.floor(grain * vig * scan));
    img.data[i] = v;
    img.data[i + 1] = Math.min(255, Math.floor(v * 0.99));
    img.data[i + 2] = 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Build TV Man (cost 150) — matches reference: black CRT static TV head + double-breasted charcoal trench coat with silver buttons & subtle violet rim sheen */
function buildTvManMesh(isGhost = false): UnitMeshBundle & { screenBeam: THREE.Mesh } {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.62, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const coatMat = mkMat({
    color: 0x1a1722,
    emissive: 0x241038,
    emissiveIntensity: 0.25,
    roughness: 0.78,
    metalness: 0.08,
  });
  const trouserMat = mkMat({ color: 0x272730, roughness: 0.82, metalness: 0.06 });
  const shirtMat = mkMat({ color: 0x1d1c26, roughness: 0.72 });
  const tieMat = mkMat({ color: 0x2c2b44, roughness: 0.55 });
  const buttonMat = mkMat({ color: 0x9ca3af, roughness: 0.3, metalness: 0.75 });
  const gloveMat = mkMat({ color: 0x0e0e12, roughness: 0.45, metalness: 0.2 });
  const shoeMat = mkMat({ color: 0x0f0f15, roughness: 0.28, metalness: 0.35 });
  const tvCasingMat = mkMat({ color: 0x16161b, roughness: 0.42, metalness: 0.45 });
  const tvBezelMat = mkMat({ color: 0x262630, roughness: 0.38, metalness: 0.35 });

  const staticTex = makeTvStaticTexture();
  disposables.push(staticTex);
  const screenMat = new THREE.MeshBasicMaterial({
    map: staticTex,
    ...(isGhost ? { transparent: true, opacity: 0.7 } : {}),
  });
  const purpleMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    ...(isGhost ? { transparent: true, opacity: 0.55 } : {}),
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(screenMat, purpleMat, beamMat);

  const root = new THREE.Group();
  const base = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.46, 0.5, 0.07, 20)), tvCasingMat);
  base.position.y = 0.035;
  base.receiveShadow = !isGhost;
  const ring = new THREE.Mesh(
    mkGeo(new THREE.RingGeometry(0.37, 0.44, 24)).rotateX(-Math.PI / 2),
    purpleMat,
  );
  ring.position.y = 0.075;
  root.add(base, ring);

  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  // Fitted dark charcoal trousers + glossy black dress shoes
  const legGeo = mkGeo(new THREE.BoxGeometry(0.15, 0.66, 0.17));
  const shoeGeo = mkGeo(new THREE.BoxGeometry(0.16, 0.09, 0.26));
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, trouserMat);
    leg.position.set(s * 0.13, 0.4, 0);
    leg.castShadow = !isGhost;
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(s * 0.13, 0.09, 0.045);
    aimPivot.add(leg, shoe);
  }

  // Flared double-breasted wool trench coat skirt (covers thighs down to knees)
  const coatSkirt = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.27, 0.36, 0.54, 10)),
    coatMat,
  );
  coatSkirt.position.set(0, 0.64, -0.01);
  coatSkirt.scale.set(1.06, 1, 0.72);
  coatSkirt.castShadow = !isGhost;

  // Double-breasted trench coat torso
  const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.5, 0.58, 0.28)), coatMat);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = !isGhost;

  // Inner dark shirt V & dark indigo tie
  const shirtV = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.16, 0.18, 0.05)), shirtMat);
  shirtV.position.set(0, 1.32, 0.13);
  const tie = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.055, 0.22, 0.055)), tieMat);
  tie.position.set(0, 1.29, 0.145);

  // Wide notched lapels on both sides
  const lapelGeo = mkGeo(new THREE.BoxGeometry(0.15, 0.28, 0.05));
  for (const s of [-1, 1]) {
    const lapel = new THREE.Mesh(lapelGeo, tvBezelMat);
    lapel.position.set(s * 0.14, 1.3, 0.145);
    lapel.rotation.z = s * 0.38;
    aimPivot.add(lapel);
  }

  // 2 columns × 3 metallic grey/silver double-breasted coat buttons
  const btnGeo = mkGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10)).rotateX(Math.PI / 2);
  for (const bx of [-0.085, 0.07]) {
    for (const by of [0.95, 1.07, 1.18]) {
      const btn = new THREE.Mesh(btnGeo, buttonMat);
      btn.position.set(bx, by, 0.15);
      aimPivot.add(btn);
    }
  }

  // Trench coat arms with black gloved hands
  const armGeo = mkGeo(new THREE.BoxGeometry(0.14, 0.52, 0.16));
  const handGeo = mkGeo(new THREE.BoxGeometry(0.11, 0.13, 0.12));
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(-0.33, 1.12, 0.02);
  leftArm.rotation.z = 0.14;
  leftArm.castShadow = !isGhost;
  const leftHand = new THREE.Mesh(handGeo, gloveMat);
  leftHand.position.set(-0.38, 0.82, 0.03);

  const gunArm = new THREE.Group();
  gunArm.position.set(0.33, 1.32, 0.02);
  const rightArm = new THREE.Mesh(armGeo, coatMat);
  rightArm.position.set(0.02, -0.22, 0);
  rightArm.rotation.z = -0.14;
  rightArm.castShadow = !isGhost;
  const rightHand = new THREE.Mesh(handGeo, gloveMat);
  rightHand.position.set(0.05, -0.5, 0.02);
  gunArm.add(rightArm, rightHand);

  // Classic boxy dark CRT television head (no antennas!) with thick lower bezel & glowing icy-white static screen
  const tvNeck = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 10)), tvCasingMat);
  tvNeck.position.set(0, 1.44, 0);
  const tvBox = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.66, 0.54, 0.44)), tvCasingMat);
  tvBox.position.set(0, 1.72, 0.02);
  tvBox.castShadow = !isGhost;
  const tvChin = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.62, 0.1, 0.46)), tvBezelMat);
  tvChin.position.set(0, 1.48, 0.04);
  const tvFrame = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.6, 0.42, 0.05)), tvBezelMat);
  tvFrame.position.set(0, 1.76, 0.23);
  const screen = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.52, 0.35, 0.04)), screenMat);
  screen.position.set(0, 1.76, 0.245);

  aimPivot.add(coatSkirt, torso, shirtV, tie, leftArm, leftHand, gunArm, tvNeck, tvBox, tvChin, tvFrame, screen);

  // Translucent blinding cone projected in front of the glowing static TV screen
  const beamGeo = mkGeo(new THREE.ConeGeometry(2.6, 5.2, 16, 1, true));
  beamGeo.rotateX(-Math.PI / 2);
  const screenBeam = new THREE.Mesh(beamGeo, beamMat);
  screenBeam.position.set(0, 1.62, 2.85);
  screenBeam.visible = false;
  aimPivot.add(screenBeam);

  const muzzleFlash = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.08, 6, 6)), purpleMat);
  muzzleFlash.visible = false;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 1.76, 0.32);
  aimPivot.add(muzzleFlash, muzzlePoint);

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    screenBeam,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Upgraded Titan Cameraman (~5.3m tall armored titan with triple-ring cyan core, dual hand laser cannons, twin shoulder TVs, jetpack wings, and colossal warhammer) */
function buildUpgradedTitanCameramanMesh(
  isGhost = false,
): UnitMeshBundle & {
  leftMuzzle: THREE.Object3D;
  rightMuzzle: THREE.Object3D;
  tvBeamLeft: THREE.Mesh;
  tvBeamRight: THREE.Mesh;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.56, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const coatMat = mkMat({ color: 0x0f172a, roughness: 0.65, metalness: 0.3 });
  const armorMat = mkMat({ color: 0x1e293b, roughness: 0.28, metalness: 0.85 });
  const steelMat = mkMat({ color: 0x64748b, roughness: 0.22, metalness: 0.92 });
  const cyanMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    ...(isGhost ? { transparent: true, opacity: 0.62 } : {}),
  });
  const whiteHotMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    ...(isGhost ? { transparent: true, opacity: 0.65 } : {}),
  });
  const tvScreenMat = new THREE.MeshBasicMaterial({
    color: 0xd946ef,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const tvBeamMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(cyanMat, whiteHotMat, tvScreenMat, tvBeamMat);

  const root = new THREE.Group();
  const base = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(1.32, 1.48, 0.2, 28)),
    armorMat,
  );
  base.position.y = 0.1;
  base.receiveShadow = !isGhost;
  const baseRingGeo = mkGeo(new THREE.RingGeometry(1.12, 1.29, 32));
  baseRingGeo.rotateX(-Math.PI / 2);
  const baseRing = new THREE.Mesh(baseRingGeo, cyanMat);
  baseRing.position.y = 0.21;
  root.add(base, baseRing);

  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  // Heavy armored legs + glowing shin accents
  const legGeo = mkGeo(new THREE.BoxGeometry(0.56, 1.68, 0.58));
  const shinGlowGeo = mkGeo(new THREE.BoxGeometry(0.24, 0.96, 0.08));
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.68, 0.4, 0.84));
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(side * 0.52, 1.08, 0);
    leg.castShadow = !isGhost;
    const shin = new THREE.Mesh(shinGlowGeo, cyanMat);
    shin.position.set(side * 0.52, 1.05, 0.31);
    const boot = new THREE.Mesh(bootGeo, armorMat);
    boot.position.set(side * 0.52, 0.38, 0.08);
    boot.castShadow = !isGhost;
    aimPivot.add(leg, shin, boot);
  }

  // Broad reinforced torso + armored breastplate
  const torso = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.76, 1.84, 1.08)),
    coatMat,
  );
  torso.position.y = 2.8;
  torso.castShadow = !isGhost;
  const chest = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.56, 1.28, 1.22)),
    armorMat,
  );
  chest.position.set(0, 3.02, 0.04);
  aimPivot.add(torso, chest);

  // Back jetpack + angled reactor wings
  const jetpack = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.36, 1.48, 0.46)),
    armorMat,
  );
  jetpack.position.set(0, 3.12, -0.78);
  const wingGeo = mkGeo(new THREE.BoxGeometry(1.45, 0.22, 0.62));
  const nozzleGeo = mkGeo(new THREE.CylinderGeometry(0.18, 0.26, 0.42, 12));
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, steelMat);
    wing.position.set(side * 1.26, 3.56, -0.82);
    wing.rotation.z = side * 0.38;
    const nozzle = new THREE.Mesh(nozzleGeo, cyanMat);
    nozzle.position.set(side * 0.44, 2.26, -0.84);
    aimPivot.add(wing, nozzle);
  }
  aimPivot.add(jetpack);

  // Triple-ring upgraded chest heart core (2500 HP / 0.2 s @ 45 m)
  const coreRingOuterGeo = mkGeo(new THREE.CylinderGeometry(0.48, 0.54, 0.18, 22));
  coreRingOuterGeo.rotateX(Math.PI / 2);
  const coreRingOuter = new THREE.Mesh(coreRingOuterGeo, steelMat);
  coreRingOuter.position.set(0, 3.06, 0.66);
  const coreHaloGeo = mkGeo(new THREE.TorusGeometry(0.39, 0.055, 10, 24));
  const coreHalo = new THREE.Mesh(coreHaloGeo, cyanMat);
  coreHalo.position.set(0, 3.06, 0.78);
  const coreOrb = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.32, 18, 16)),
    cyanMat,
  );
  coreOrb.position.set(0, 3.06, 0.72);
  const coreHot = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.18, 12, 12)),
    whiteHotMat,
  );
  coreHot.position.set(0, 3.06, 0.86);
  aimPivot.add(coreRingOuter, coreHalo, coreOrb, coreHot);

  // Massive shoulder pads + TWO shoulder-mounted CRT TV pods (AOE Slow 25% @ 45 m)
  const padGeo = mkGeo(new THREE.BoxGeometry(0.82, 0.66, 1.12));
  const tvBodyGeo = mkGeo(new THREE.BoxGeometry(0.96, 0.68, 0.48));
  const tvScreenGeo = mkGeo(new THREE.PlaneGeometry(0.78, 0.5));
  const beamGeo = mkGeo(new THREE.ConeGeometry(1.9, 6.2, 16, 1, true));
  beamGeo.rotateX(-Math.PI / 2);
  const tvBeams: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(padGeo, armorMat);
    pad.position.set(side * 1.24, 3.56, 0);
    pad.castShadow = !isGhost;

    const tvBody = new THREE.Mesh(tvBodyGeo, coatMat);
    tvBody.position.set(side * 1.32, 4.3, 0.1);
    tvBody.castShadow = !isGhost;

    const tvScreen = new THREE.Mesh(tvScreenGeo, tvScreenMat);
    tvScreen.position.set(side * 1.32, 4.3, 0.35);

    const tvTrim = new THREE.Mesh(
      mkGeo(new THREE.BoxGeometry(1.02, 0.74, 0.06)),
      steelMat,
    );
    tvTrim.position.set(side * 1.32, 4.3, 0.31);

    const tvBeam = new THREE.Mesh(beamGeo, tvBeamMat);
    tvBeam.position.set(side * 1.32, 4.22, 3.45);
    tvBeam.visible = false;
    tvBeams.push(tvBeam);

    aimPivot.add(pad, tvBody, tvTrim, tvScreen, tvBeam);
  }

  // Upgraded giant Camera head with glowing cyan lens & armor crest
  const head = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.16, 0.78, 1.28)),
    coatMat,
  );
  head.position.set(0, 4.38, 0.08);
  head.castShadow = !isGhost;
  const visor = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.24, 0.14, 1.34)),
    cyanMat,
  );
  visor.position.set(0, 4.82, 0.1);
  const lensHousingGeo = mkGeo(new THREE.CylinderGeometry(0.34, 0.39, 0.42, 20));
  lensHousingGeo.rotateX(Math.PI / 2);
  const lensHousing = new THREE.Mesh(lensHousingGeo, steelMat);
  lensHousing.position.set(0, 4.34, 0.8);
  const mainLens = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.26, 16, 14)),
    cyanMat,
  );
  mainLens.position.set(0, 4.34, 0.94);
  aimPivot.add(head, visor, lensHousing, mainLens);

  // Reference details: red targeting laser emitter atop head + twin black wing-fins + shoulder rail cannons
  const redLaserMat = new THREE.MeshBasicMaterial({ color: 0xef4444, ...(isGhost ? { transparent: true, opacity: 0.6 } : {}) });
  disposables.push(redLaserMat);
  const topLaserPost = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.18, 0.62, 0.22)), steelMat);
  topLaserPost.position.set(0, 5.12, 0.14);
  const topLaserDot = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.12, 10, 10)), redLaserMat);
  topLaserDot.position.set(0, 5.38, 0.24);
  aimPivot.add(topLaserPost, topLaserDot);
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.12, 0.95, 0.55)), coatMat);
    fin.position.set(sx * 0.68, 4.78, -0.15);
    fin.rotation.z = -sx * 0.3;
    const gunPod = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.16, 0.2, 1.85, 10)), steelMat);
    gunPod.position.set(sx * 1.65, 4.55, -0.45);
    gunPod.rotation.x = 0.22;
    gunPod.rotation.z = -sx * 0.18;
    const gunTip = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 8)), armorMat);
    gunTip.position.set(sx * 1.82, 5.45, -0.25);
    gunTip.rotation.x = 0.22;
    gunTip.rotation.z = -sx * 0.18;
    aimPivot.add(fin, gunPod, gunTip);
  }
  const shieldFrame = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.68, 0.06, 8, 6)), steelMat);
  shieldFrame.position.set(0, 3.06, 0.84);
  aimPivot.add(shieldFrame);

  // Left arm with hand/wrist laser blaster cannon (500 HP / 0.1 s @ 45 m)
  const armGeo = mkGeo(new THREE.BoxGeometry(0.48, 1.62, 0.52));
  const cannonGeo = mkGeo(new THREE.CylinderGeometry(0.14, 0.19, 1.25, 12));
  cannonGeo.rotateX(Math.PI / 2);
  const leftArm = new THREE.Mesh(armGeo, armorMat);
  leftArm.position.set(-1.3, 2.7, 0.24);
  leftArm.rotation.x = -0.58;
  leftArm.castShadow = !isGhost;
  const leftCannon = new THREE.Mesh(cannonGeo, steelMat);
  leftCannon.position.set(-1.3, 2.28, 1.18);
  const leftTip = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.17, 10, 10)),
    cyanMat,
  );
  leftTip.position.set(-1.3, 2.28, 1.82);
  const leftMuzzle = new THREE.Object3D();
  leftMuzzle.position.set(-1.3, 2.28, 1.88);
  aimPivot.add(leftArm, leftCannon, leftTip, leftMuzzle);

  // Right arm with SECOND hand/wrist laser blaster cannon (500 HP / 0.1 s @ 45 m) + colossal Warhammer (50 000 HP / 3 s @ 20 m)
  const gunArm = new THREE.Group();
  gunArm.position.set(1.32, 3.34, 0.1);
  const rArmMesh = new THREE.Mesh(armGeo, armorMat);
  rArmMesh.position.set(0, -0.66, 0.18);
  rArmMesh.rotation.x = -0.58;
  rArmMesh.castShadow = !isGhost;

  const rightCannon = new THREE.Mesh(cannonGeo, steelMat);
  rightCannon.position.set(0, -1.04, 1.08);
  const rightTip = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.17, 10, 10)),
    cyanMat,
  );
  rightTip.position.set(0, -1.04, 1.72);
  const rightMuzzle = new THREE.Object3D();
  rightMuzzle.position.set(0, -1.04, 1.78);

  const shaft = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.11, 0.12, 3.85, 12)),
    steelMat,
  );
  shaft.position.set(0.28, 0.48, 1.32);
  shaft.rotation.x = Math.PI / 2.2;
  const hHead = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.06, 1.12, 1.85)),
    armorMat,
  );
  hHead.position.set(0.28, 0.72, 3.05);
  hHead.castShadow = !isGhost;
  const hGlow = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.14, 0.42, 1.92)),
    cyanMat,
  );
  hGlow.position.set(0.28, 0.72, 3.05);

  gunArm.add(rArmMesh, rightCannon, rightTip, rightMuzzle, shaft, hHead, hGlow);
  aimPivot.add(gunArm);

  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.42, 12, 12)),
    whiteHotMat,
  );
  muzzleFlash.position.set(0, 3.06, 0.94);
  muzzleFlash.visible = false;
  aimPivot.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 3.06, 0.92);
  aimPivot.add(muzzlePoint);

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    leftMuzzle,
    rightMuzzle,
    tvBeamLeft: tvBeams[0],
    tvBeamRight: tvBeams[1],
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Santa TV Man (festive income unit: red Santa coat, white fur trim, Santa hat with pom-pom, glowing gift CRT TV head) */
function buildSantaTvManMesh(isGhost = false): UnitMeshBundle {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.56, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const redMat = mkMat({ color: 0xb91c1c, roughness: 0.65, metalness: 0.1 });
  const furMat = mkMat({ color: 0xf8fafc, roughness: 0.9, metalness: 0.0 });
  const beltMat = mkMat({ color: 0x1e293b, roughness: 0.5, metalness: 0.35 });
  const goldMat = mkMat({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });
  const caseMat = mkMat({ color: 0x1f2937, roughness: 0.5, metalness: 0.55 });
  const screenMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    ...(isGhost ? { transparent: true, opacity: 0.62 } : {}),
  });
  const giftMat = mkMat({ color: 0x16a34a, roughness: 0.5, metalness: 0.15 });
  const ribbonMat = mkMat({ color: 0xfacc15, roughness: 0.35, metalness: 0.5 });
  disposables.push(screenMat);

  const root = new THREE.Group();
  const base = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.58, 0.66, 0.12, 20)),
    goldMat,
  );
  base.position.y = 0.06;
  base.receiveShadow = !isGhost;
  root.add(base);

  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  // Boots + legs
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.24, 0.24, 0.3));
  const legGeo = mkGeo(new THREE.BoxGeometry(0.2, 0.44, 0.22));
  for (const s of [-1, 1]) {
    const boot = new THREE.Mesh(bootGeo, beltMat);
    boot.position.set(s * 0.16, 0.22, 0.03);
    const leg = new THREE.Mesh(legGeo, redMat);
    leg.position.set(s * 0.16, 0.5, 0);
    aimPivot.add(boot, leg);
  }

  // Santa coat torso + white fur hem + black belt + gold buckle
  const torso = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.62, 0.68, 0.42)),
    redMat,
  );
  torso.position.y = 0.98;
  torso.castShadow = !isGhost;
  const furHem = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.66, 0.1, 0.46)),
    furMat,
  );
  furHem.position.y = 0.68;
  const furStripe = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.12, 0.62, 0.44)),
    furMat,
  );
  furStripe.position.set(0, 0.98, 0.01);
  const belt = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.65, 0.1, 0.45)),
    beltMat,
  );
  belt.position.y = 0.92;
  const buckle = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.16, 0.14, 0.06)),
    goldMat,
  );
  buckle.position.set(0, 0.92, 0.24);
  aimPivot.add(torso, furHem, furStripe, belt, buckle);

  // Gift box held on left side
  const gunArm = new THREE.Group();
  gunArm.position.set(0.36, 1.05, 0.02);
  const leftArm = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.18, 0.46, 0.18)),
    redMat,
  );
  leftArm.position.set(-0.74, -0.06, 0.12);
  leftArm.rotation.x = -0.5;
  const gift = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.34, 0.3, 0.34)),
    giftMat,
  );
  gift.position.set(-0.56, -0.18, 0.32);
  const ribbonA = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.36, 0.32, 0.07)),
    ribbonMat,
  );
  ribbonA.position.copy(gift.position);
  const ribbonB = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.07, 0.32, 0.36)),
    ribbonMat,
  );
  ribbonB.position.copy(gift.position);
  const rightArm = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.18, 0.46, 0.18)),
    redMat,
  );
  rightArm.position.set(0.05, -0.06, 0.08);
  gunArm.add(rightArm, leftArm, gift, ribbonA, ribbonB);
  aimPivot.add(gunArm);

  // Glowing golden festive CRT TV head with static screen & thick lower chin bezel
  const santaStaticTex = makeTvStaticTexture();
  const santaStaticMat = new THREE.MeshBasicMaterial({
    map: santaStaticTex,
    color: 0xfef3c7,
    ...(isGhost ? { transparent: true, opacity: 0.68 } : {}),
  });
  disposables.push(santaStaticTex, santaStaticMat);
  const tvCase = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.74, 0.56, 0.46)),
    caseMat,
  );
  tvCase.position.set(0, 1.62, 0.02);
  tvCase.castShadow = !isGhost;
  const tvChin = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.72, 0.1, 0.48)),
    beltMat,
  );
  tvChin.position.set(0, 1.38, 0.04);
  const tvScreen = new THREE.Mesh(
    mkGeo(new THREE.PlaneGeometry(0.58, 0.38)),
    santaStaticMat,
  );
  tvScreen.position.set(0, 1.65, 0.256);
  const coinDot = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16)),
    goldMat,
  );
  coinDot.rotation.x = Math.PI / 2;
  coinDot.position.set(0, 1.65, 0.27);
  aimPivot.add(tvCase, tvChin, tvScreen, coinDot);

  // Santa hat + white fur brim + pom-pom
  const hatBrim = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.38, 0.4, 0.11, 18)),
    furMat,
  );
  hatBrim.position.set(0, 1.94, 0.02);
  const hatCone = new THREE.Mesh(
    mkGeo(new THREE.ConeGeometry(0.32, 0.52, 16)),
    redMat,
  );
  hatCone.position.set(0.06, 2.22, -0.04);
  hatCone.rotation.z = -0.22;
  const pom = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.095, 10, 10)),
    furMat,
  );
  pom.position.set(0.15, 2.48, -0.08);
  aimPivot.add(hatBrim, hatCone, pom);

  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.05, 6, 6)),
    screenMat,
  );
  muzzleFlash.visible = false;
  aimPivot.add(muzzleFlash);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 1.62, 0.28);
  aimPivot.add(muzzlePoint);

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Titan TV Man (~5.4m tall armored titan with gigantic glowing purple CRT TV head, twin side speaker-screens, purple chest core, and giant energy claw) */
function buildTitanTvManMesh(
  isGhost = false,
): UnitMeshBundle & { screenBeam: THREE.Mesh } {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.56, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const coatMat = mkMat({ color: 0x11101d, roughness: 0.68, metalness: 0.28 });
  const armorMat = mkMat({ color: 0x272038, roughness: 0.3, metalness: 0.82 });
  const steelMat = mkMat({ color: 0x64748b, roughness: 0.24, metalness: 0.9 });
  const purpleMat = new THREE.MeshBasicMaterial({
    color: 0xd946ef,
    ...(isGhost ? { transparent: true, opacity: 0.62 } : {}),
  });
  const hotPurpleMat = new THREE.MeshBasicMaterial({
    color: 0xf5d0fe,
    ...(isGhost ? { transparent: true, opacity: 0.68 } : {}),
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(purpleMat, hotPurpleMat, beamMat);

  const root = new THREE.Group();
  const base = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(1.32, 1.48, 0.2, 28)),
    armorMat,
  );
  base.position.y = 0.1;
  base.receiveShadow = !isGhost;
  const baseRingGeo = mkGeo(new THREE.RingGeometry(1.12, 1.29, 32));
  baseRingGeo.rotateX(-Math.PI / 2);
  const baseRing = new THREE.Mesh(baseRingGeo, purpleMat);
  baseRing.position.y = 0.21;
  root.add(base, baseRing);

  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  // Heavy armored legs + purple accents
  const legGeo = mkGeo(new THREE.BoxGeometry(0.56, 1.65, 0.58));
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.68, 0.4, 0.84));
  const legTrimGeo = mkGeo(new THREE.BoxGeometry(0.18, 1.0, 0.08));
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(s * 0.52, 1.05, 0);
    leg.castShadow = !isGhost;
    const trim = new THREE.Mesh(legTrimGeo, purpleMat);
    trim.position.set(s * 0.52, 1.05, 0.31);
    const boot = new THREE.Mesh(bootGeo, armorMat);
    boot.position.set(s * 0.52, 0.36, 0.08);
    boot.castShadow = !isGhost;
    aimPivot.add(leg, trim, boot);
  }

  // Broad dark armored trench torso
  const torso = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.72, 1.86, 1.06)),
    coatMat,
  );
  torso.position.y = 2.8;
  torso.castShadow = !isGhost;
  const chest = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.52, 1.26, 1.2)),
    armorMat,
  );
  chest.position.set(0, 3.0, 0.04);
  aimPivot.add(torso, chest);

  // Glowing purple chest core
  const coreRingGeo = mkGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 20));
  coreRingGeo.rotateX(Math.PI / 2);
  const coreRing = new THREE.Mesh(coreRingGeo, steelMat);
  coreRing.position.set(0, 3.04, 0.65);
  const coreOrb = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.3, 16, 14)),
    purpleMat,
  );
  coreOrb.position.set(0, 3.04, 0.72);
  const coreHot = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.16, 12, 12)),
    hotPurpleMat,
  );
  coreHot.position.set(0, 3.04, 0.85);
  aimPivot.add(coreRing, coreOrb, coreHot);

  // Massive shoulders + side CRT TV wing pods
  const padGeo = mkGeo(new THREE.BoxGeometry(0.76, 0.62, 1.06));
  const podBodyGeo = mkGeo(new THREE.BoxGeometry(0.86, 0.64, 0.42));
  const podScreenGeo = mkGeo(new THREE.PlaneGeometry(0.7, 0.48));
  for (const s of [-1, 1]) {
    const pad = new THREE.Mesh(padGeo, armorMat);
    pad.position.set(s * 1.2, 3.55, 0);
    pad.castShadow = !isGhost;
    const pod = new THREE.Mesh(podBodyGeo, coatMat);
    pod.position.set(s * 1.48, 4.18, 0.06);
    const scr = new THREE.Mesh(podScreenGeo, purpleMat);
    scr.position.set(s * 1.48, 4.18, 0.28);
    aimPivot.add(pad, pod, scr);
  }

  // GIANT central glowing purple CRT TV head (AOE 45 m, 25% slow, 200 HP / 0.07 s)
  const mainTvBody = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(2.15, 1.38, 0.96)),
    coatMat,
  );
  mainTvBody.position.set(0, 4.5, 0.08);
  mainTvBody.castShadow = !isGhost;
  const mainTvFrame = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(2.24, 1.48, 0.14)),
    steelMat,
  );
  mainTvFrame.position.set(0, 4.5, 0.54);
  const whiteStaticTex = makeWhiteTvStaticTexture();
  const whiteStaticMat = new THREE.MeshBasicMaterial({ map: whiteStaticTex, ...(isGhost ? { transparent: true, opacity: 0.72 } : {}) });
  disposables.push(whiteStaticTex, whiteStaticMat);
  const mainTvScreen = new THREE.Mesh(
    mkGeo(new THREE.PlaneGeometry(1.9, 1.14)),
    whiteStaticMat,
  );
  mainTvScreen.position.set(0, 4.5, 0.62);
  aimPivot.add(mainTvBody, mainTvFrame, mainTvScreen);
  // Reference details: sharp angled side TV spikes + 3 glowing purple spider claws on back
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const sp = new THREE.Mesh(mkGeo(new THREE.ConeGeometry(0.08, 0.85, 6)), coatMat);
      sp.position.set(sx * (1.28 + k * 0.12), 4.75 + k * 0.28, -0.05);
      sp.rotation.z = -sx * (0.78 - k * 0.18);
      aimPivot.add(sp);
    }
  }
  for (const ox of [-0.42, 0, 0.42]) {
    const claw = new THREE.Mesh(mkGeo(new THREE.ConeGeometry(0.11, 2.35, 7)), coatMat);
    claw.position.set(1.25 + ox, 4.65, -0.78);
    claw.rotation.z = -0.18 + ox * 0.25;
    const clawGlow = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.07, 1.85, 0.08)), purpleMat);
    clawGlow.position.set(1.25 + ox, 4.62, -0.72);
    clawGlow.rotation.z = -0.18 + ox * 0.25;
    aimPivot.add(claw, clawGlow);
  }

  // Giant translucent AOE TV glare beam
  const beamGeo = mkGeo(new THREE.ConeGeometry(4.2, 10.5, 22, 1, true));
  beamGeo.rotateX(-Math.PI / 2);
  const screenBeam = new THREE.Mesh(beamGeo, beamMat);
  screenBeam.position.set(0, 4.2, 5.9);
  screenBeam.visible = false;
  aimPivot.add(screenBeam);

  // Left arm (armored)
  const armGeo = mkGeo(new THREE.BoxGeometry(0.46, 1.56, 0.5));
  const leftArm = new THREE.Mesh(armGeo, armorMat);
  leftArm.position.set(-1.26, 2.7, 0.18);
  leftArm.rotation.x = -0.3;
  leftArm.castShadow = !isGhost;
  aimPivot.add(leftArm);

  // Right arm with HUGE extendable purple energy CLAW (5000 HP / 2 s @ 20 m)
  const gunArm = new THREE.Group();
  gunArm.position.set(1.26, 3.25, 0.1);
  const rArmMesh = new THREE.Mesh(armGeo, armorMat);
  rArmMesh.position.set(0, -0.62, 0.22);
  rArmMesh.rotation.x = -0.58;
  rArmMesh.castShadow = !isGhost;
  const clawGauntlet = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.58, 0.52, 0.72)),
    steelMat,
  );
  clawGauntlet.position.set(0, -0.95, 0.88);
  const talonGeo = mkGeo(new THREE.ConeGeometry(0.11, 1.25, 8));
  talonGeo.rotateX(Math.PI / 2);
  for (const offset of [-0.22, 0, 0.22]) {
    const talon = new THREE.Mesh(talonGeo, purpleMat);
    talon.position.set(offset, -0.95, 1.72);
    gunArm.add(talon);
  }
  gunArm.add(rArmMesh, clawGauntlet);
  aimPivot.add(gunArm);

  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.32, 10, 10)),
    hotPurpleMat,
  );
  muzzleFlash.position.set(0, 4.5, 0.74);
  muzzleFlash.visible = false;
  aimPivot.add(muzzleFlash);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 4.5, 0.7);
  aimPivot.add(muzzlePoint);

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    screenBeam,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** CanvasTexture: rounded black TELA camera head front face with recessed silver lens bezel, screws, and crisp white TELA logo */
function makeTelaCameraFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 352;
  const ctx = c.getContext('2d')!;

  // Soft matte charcoal-black camera body gradient
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, 352);
  bodyGrad.addColorStop(0, '#3a4252');
  bodyGrad.addColorStop(0.2, '#222834');
  bodyGrad.addColorStop(0.82, '#181d26');
  bodyGrad.addColorStop(1, '#10141b');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, 512, 352);

  // Subtle recessed panel bezel
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 332);

  // 4 dark metallic corner screws
  for (const [sx, sy] of [
    [62, 52],
    [450, 52],
    [62, 300],
    [450, 300],
  ]) {
    ctx.fillStyle = '#090c12';
    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 2, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central concentric silver lens housing
  const lx = 240;
  const ly = 176;
  const outerRing = ctx.createRadialGradient(lx, ly, 86, lx, ly, 128);
  outerRing.addColorStop(0, '#0f172a');
  outerRing.addColorStop(0.55, '#94a3b8');
  outerRing.addColorStop(0.75, '#475569');
  outerRing.addColorStop(1, '#090d14');
  ctx.fillStyle = outerRing;
  ctx.beginPath();
  ctx.arc(lx, ly, 128, 0, Math.PI * 2);
  ctx.fill();

  // Inner matte ribbed lens barrel
  ctx.fillStyle = '#11161f';
  ctx.beginPath();
  ctx.arc(lx, ly, 98, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(lx, ly, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Deep glossy optical lens glass
  const glass = ctx.createRadialGradient(lx - 14, ly - 16, 4, lx, ly, 52);
  glass.addColorStop(0, '#e0f2fe');
  glass.addColorStop(0.24, '#38bdf8');
  glass.addColorStop(0.58, '#0f172a');
  glass.addColorStop(1, '#020617');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(lx, ly, 52, 0, Math.PI * 2);
  ctx.fill();

  // Crisp lens glint reflection
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.ellipse(lx - 16, ly - 18, 13, 9, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(186,230,253,0.45)';
  ctx.beginPath();
  ctx.arc(lx + 16, ly + 15, 7, 0, Math.PI * 2);
  ctx.fill();

  // Sharp white "TELA" print on the right side
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 44px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TELA', 426, 176);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** CanvasTexture: starter Cameraman icy light-blue dress shirt with crisp collar, stitching, and bright red tie */
function makeTelaShirtTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#eef5ff');
  grad.addColorStop(0.5, '#dbeafe');
  grad.addColorStop(1, '#c3d9f5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric side shading & bottom seam
  ctx.fillStyle = 'rgba(100,116,139,0.14)';
  ctx.fillRect(0, 0, 18, 256);
  ctx.fillRect(238, 0, 18, 256);
  ctx.strokeStyle = 'rgba(100,116,139,0.38)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 226);
  ctx.lineTo(256, 226);
  ctx.stroke();

  // Crisp pointed shirt collar flaps
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 0);
  ctx.lineTo(128, 38);
  ctx.lineTo(100, 62);
  ctx.lineTo(64, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(180, 0);
  ctx.lineTo(128, 38);
  ctx.lineTo(156, 62);
  ctx.lineTo(192, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iconic bright crimson-red tie
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(116, 26);
  ctx.lineTo(140, 26);
  ctx.lineTo(146, 198);
  ctx.lineTo(128, 240);
  ctx.lineTo(110, 198);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tie knot highlight
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(108, 12);
  ctx.lineTo(148, 12);
  ctx.lineTo(140, 38);
  ctx.lineTo(116, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal stripe accent near tip
  ctx.strokeStyle = 'rgba(127,29,29,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(112, 188);
  ctx.lineTo(144, 188);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Build Starter TELA Cameraman — matches reference: rounded black TELA camera head, icy-blue dress shirt with red tie, black belt w/ silver buckle, dark pants, pale peach hands */
function buildCameramanMesh(isGhost = false): UnitMeshBundle {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.58 : 1.0;
  const transparent = isGhost;
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkMat = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ ...p, transparent, opacity });
    disposables.push(m);
    return m;
  };

  const shirtTex = makeTelaShirtTexture();
  const faceTex = makeTelaCameraFaceTexture();
  disposables.push(shirtTex, faceTex);

  const shirtFrontMat = mkMat({ map: shirtTex, roughness: 0.72, metalness: 0.04 });
  const shirtPlainMat = mkMat({ color: 0xdeecfc, roughness: 0.72, metalness: 0.04 });
  const cuffLineMat = mkMat({ color: 0xb7cce6, roughness: 0.76, metalness: 0.04 });
  const pantsMat = mkMat({ color: 0x15171c, roughness: 0.78, metalness: 0.08 });
  const shoeMat = mkMat({ color: 0x0b0d11, roughness: 0.24, metalness: 0.35 });
  const beltMat = mkMat({ color: 0x090a0d, roughness: 0.4, metalness: 0.25 });
  const silverMat = mkMat({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.92 });
  const skinMat = mkMat({ color: 0xf7d79d, roughness: 0.55, metalness: 0.02 });
  const camBodyMat = mkMat({ color: 0x202632, roughness: 0.34, metalness: 0.48 });
  const camFaceMat = mkMat({ map: faceTex, roughness: 0.28, metalness: 0.32 });
  const darkMetalMat = mkMat({ color: 0x0f172a, roughness: 0.28, metalness: 0.75 });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(flashMat);

  // Clean subtle grounded base plate shadow rim (matches unit footprint)
  const basePlate = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.04, 18)),
    darkMetalMat,
  );
  basePlate.position.y = 0.02;
  basePlate.receiveShadow = !isGhost;
  root.add(basePlate);

  // Blocky Roblox-style dark trousers + glossy dress shoes with silver toe glint
  const legGeo = mkGeo(new THREE.BoxGeometry(0.27, 0.68, 0.29));
  const shoeGeo = mkGeo(new THREE.BoxGeometry(0.28, 0.11, 0.35));
  const toeGlintGeo = mkGeo(new THREE.BoxGeometry(0.16, 0.025, 0.04));
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(s * 0.145, 0.42, 0);
    leg.castShadow = !isGhost;
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(s * 0.145, 0.08, 0.03);
    shoe.castShadow = !isGhost;
    const toeGlint = new THREE.Mesh(toeGlintGeo, silverMat);
    toeGlint.position.set(s * 0.145, 0.11, 0.195);
    aimPivot.add(leg, shoe, toeGlint);
  }

  // Black leather belt + crisp silver buckle
  const belt = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.6, 0.1, 0.32)), beltMat);
  belt.position.set(0, 0.78, 0);
  const buckle = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.11, 0.085, 0.035)), silverMat);
  buckle.position.set(0, 0.78, 0.165);
  const buckleInner = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.06, 0.045, 0.042)), beltMat);
  buckleInner.position.set(0, 0.78, 0.166);

  // Crisp blocky icy light-blue shirt torso (with CanvasTexture front showing collar + red tie)
  const torsoMats = [
    shirtPlainMat,
    shirtPlainMat,
    shirtPlainMat,
    shirtPlainMat,
    shirtFrontMat,
    shirtPlainMat,
  ];
  const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.58, 0.68, 0.3)), torsoMats);
  torso.position.set(0, 1.15, 0);
  torso.castShadow = !isGhost;

  // Raised subtle 3D red tie knot & tail so it reads cleanly even from sharp side angles
  const tieTail = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.075, 0.42, 0.025)),
    mkMat({ color: 0xdc2626, roughness: 0.45, metalness: 0.05 }),
  );
  tieTail.position.set(0, 1.12, 0.156);

  // Left arm: crisp blocky white-blue sleeve + cuff seam + pale peach/cream hand
  const leftArm = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.24, 0.56, 0.26)), shirtPlainMat);
  leftArm.position.set(-0.42, 1.19, 0.02);
  leftArm.rotation.z = 0.08;
  leftArm.castShadow = !isGhost;
  const leftCuff = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.25, 0.08, 0.27)), cuffLineMat);
  leftCuff.position.set(-0.44, 0.96, 0.02);
  leftCuff.rotation.z = 0.08;
  const leftHand = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.22, 0.16, 0.23)), skinMat);
  leftHand.position.set(-0.45, 0.85, 0.02);
  leftHand.rotation.z = 0.08;
  leftHand.castShadow = !isGhost;

  // Rounded blocky black TELA camera head (slightly wider rounded silhouette!)
  const camNeck = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 12)), darkMetalMat);
  camNeck.position.set(0, 1.5, 0);
  const camCore = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.68, 0.46, 0.36)), camBodyMat);
  camCore.position.set(0, 1.72, 0.02);
  camCore.castShadow = !isGhost;
  // Rounded side bolsters for that authentic TELA camera casing shape
  const bolsterGeo = mkGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 12));
  for (const s of [-1, 1]) {
    const topBar = new THREE.Mesh(
      mkGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 12)),
      camBodyMat,
    );
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 1.72 + s * 0.2, 0.02);
    const sideBar = new THREE.Mesh(bolsterGeo, camBodyMat);
    sideBar.position.set(s * 0.31, 1.72, 0.02);
    aimPivot.add(topBar, sideBar);
  }
  // Crisp textured front camera faceplate
  const camFace = new THREE.Mesh(mkGeo(new THREE.PlaneGeometry(0.66, 0.45)), camFaceMat);
  camFace.position.set(0, 1.72, 0.205);
  // Subtle protruding 3D lens ring around the printed lens
  const lensRim = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.125, 0.018, 10, 24)), silverMat);
  lensRim.position.set(-0.022, 1.72, 0.212);

  // Right shooting arm holding compact tactical blaster (matching combat muzzle positions)
  const gunArm = new THREE.Group();
  gunArm.position.set(0.42, 1.32, 0.02);
  const rArm = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.24, 0.24, 0.52)), shirtPlainMat);
  rArm.position.set(0, -0.02, 0.18);
  rArm.castShadow = !isGhost;
  const rCuff = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.25, 0.25, 0.06)), cuffLineMat);
  rCuff.position.set(0, -0.02, 0.42);
  const rHand = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.21, 0.2, 0.16)), skinMat);
  rHand.position.set(0, -0.02, 0.52);
  const pistol = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.09, 0.13, 0.34)), darkMetalMat);
  pistol.position.set(0, 0.05, 0.64);
  const barrel = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.05, 0.05, 0.18)), silverMat);
  barrel.position.set(0, 0.09, 0.8);

  const muzzleFlash = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.13, 8, 8)), flashMat);
  muzzleFlash.position.set(0, 0.09, 0.92);
  muzzleFlash.visible = false;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.09, 0.9);

  gunArm.add(rArm, rCuff, rHand, pistol, barrel, muzzleFlash, muzzlePoint);
  aimPivot.add(
    belt,
    buckle,
    buckleInner,
    torso,
    tieTail,
    leftArm,
    leftCuff,
    leftHand,
    camNeck,
    camCore,
    camFace,
    lensRim,
    gunArm,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Upgraded Titan Speakerman (cost 35000, limit 1): massive speaker array, red flamethrower core, twin shoulder cannons */
function buildUpgradedTitanSpeakermanMesh(isGhost = false): UnitMeshBundle & {
  leftMuzzle: THREE.Object3D;
  rightMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
} {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.56 : 1.0;
  const transparent = isGhost;
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkMat = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ ...p, transparent, opacity });
    disposables.push(m);
    return m;
  };

  const armorMat = mkMat({ color: 0x111827, roughness: 0.42, metalness: 0.72 });
  const redSuitMat = mkMat({ color: 0x991b1b, roughness: 0.55, metalness: 0.35 });
  const steelMat = mkMat({ color: 0x374151, roughness: 0.36, metalness: 0.82 });
  const speakerConeMat = mkMat({ color: 0x1f2937, roughness: 0.65, metalness: 0.3 });
  const glowRedMat = new THREE.MeshBasicMaterial({
    color: 0xff1e42,
    transparent,
    opacity,
  });
  const hotRedMat = new THREE.MeshBasicMaterial({
    color: 0xff6b6b,
    transparent,
    opacity,
  });
  const whiteCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe4e6,
    transparent,
    opacity,
  });
  disposables.push(glowRedMat, hotRedMat, whiteCoreMat);

  // Colossal armored legs
  const legGeo = mkGeo(new THREE.BoxGeometry(0.68, 2.05, 0.76));
  const leftLeg = new THREE.Mesh(legGeo, armorMat);
  leftLeg.position.set(-0.56, 1.02, 0);
  const rightLeg = new THREE.Mesh(legGeo, armorMat);
  rightLeg.position.set(0.56, 1.02, 0);
  leftLeg.castShadow = !isGhost;
  rightLeg.castShadow = !isGhost;

  const kneeGeo = mkGeo(new THREE.BoxGeometry(0.76, 0.36, 0.32));
  const lKnee = new THREE.Mesh(kneeGeo, redSuitMat);
  lKnee.position.set(-0.56, 1.1, 0.36);
  const rKnee = new THREE.Mesh(kneeGeo, redSuitMat);
  rKnee.position.set(0.56, 1.1, 0.36);

  // Torso with red suit vest
  const torso = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(2.05, 2.25, 1.24)),
    redSuitMat,
  );
  torso.position.set(0, 3.05, 0);
  torso.castShadow = !isGhost;

  const chestPlate = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.72, 1.48, 0.44)),
    armorMat,
  );
  chestPlate.position.set(0, 3.25, 0.56);

  // Blazing red Flamethrower Core on chest
  const coreHousing = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.56, 0.62, 0.36, 20)),
    steelMat,
  );
  coreHousing.rotation.x = Math.PI / 2;
  coreHousing.position.set(0, 3.22, 0.78);
  const coreGlow = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 20)),
    glowRedMat,
  );
  coreGlow.rotation.x = Math.PI / 2;
  coreGlow.position.set(0, 3.22, 0.8);
  const coreCenter = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.24, 12, 12)),
    whiteCoreMat,
  );
  coreCenter.position.set(0, 3.22, 0.96);

  const coreMuzzle = new THREE.Object3D();
  coreMuzzle.position.set(0, 3.22, 1.05);
  aimPivot.add(coreMuzzle);

  // Giant Speaker Head + Ringing Array of Extra Speakers everywhere!
  const addSpeakerBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    concentric = 1,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const cab = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(w, h, d)), armorMat);
    cab.castShadow = !isGhost;
    g.add(cab);
    const step = w / concentric;
    for (let k = 0; k < concentric; k++) {
      const ox = (k - (concentric - 1) / 2) * step;
      const r = Math.min(step, h) * 0.36;
      const cone = new THREE.Mesh(
        mkGeo(new THREE.CylinderGeometry(r, r * 0.75, 0.14, 16)),
        speakerConeMat,
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(ox, 0, d * 0.5 + 0.04);
      const ring = new THREE.Mesh(
        mkGeo(new THREE.TorusGeometry(r * 0.85, 0.045, 8, 18)),
        glowRedMat,
      );
      ring.position.set(ox, 0, d * 0.5 + 0.09);
      const dot = new THREE.Mesh(
        mkGeo(new THREE.SphereGeometry(r * 0.3, 10, 10)),
        hotRedMat,
      );
      dot.position.set(ox, 0, d * 0.5 + 0.1);
      g.add(cone, ring, dot);
    }
    aimPivot.add(g);
  };

  // Main head speaker stack
  addSpeakerBox(1.55, 1.35, 1.0, 0, 4.95, 0.04, 0, 1);
  // Twin side head wings
  addSpeakerBox(0.95, 1.05, 0.72, -1.35, 5.0, -0.05, 0.25, 1);
  addSpeakerBox(0.95, 1.05, 0.72, 1.35, 5.0, -0.05, -0.25, 1);
  // Heavy shoulder subwoofer towers
  addSpeakerBox(1.15, 1.45, 0.85, -1.78, 3.85, -0.1, 0.18, 1);
  addSpeakerBox(1.15, 1.45, 0.85, 1.78, 3.85, -0.1, -0.18, 1);
  // Upper halo twin speakers
  addSpeakerBox(1.0, 0.85, 0.65, -0.9, 5.88, -0.22, 0.12, 1);
  addSpeakerBox(1.0, 0.85, 0.65, 0.9, 5.88, -0.22, -0.12, 1);
  // Reference details: 4 giant angled back speaker stacks w/ glowing red woofers
  for (const sx of [-1, 1]) {
    addSpeakerBox(0.86, 2.7, 0.72, sx * 2.35, 4.95, -0.72, -sx * 0.28, 1);
    const redCoilRing = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.32, 0.06, 8, 18)), glowRedMat);
    redCoilRing.position.set(sx * 1.56, 2.78, 1.52);
    aimPivot.add(redCoilRing);
  }
  // Waist twin mini speakers
  addSpeakerBox(0.75, 0.58, 0.48, -0.82, 2.38, 0.45, 0.15, 1);
  addSpeakerBox(0.75, 0.58, 0.48, 0.82, 2.38, 0.45, -0.15, 1);

  // Back jetpack fins with glowing thrusters
  const backPack = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.65, 1.45, 0.58)),
    steelMat,
  );
  backPack.position.set(0, 3.45, -0.82);
  for (const sx of [-0.62, 0.62]) {
    const thr = new THREE.Mesh(
      mkGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.85, 12)),
      armorMat,
    );
    thr.position.set(sx, 2.6, -0.92);
    const thrFlame = new THREE.Mesh(
      mkGeo(new THREE.ConeGeometry(0.22, 0.72, 10)),
      glowRedMat,
    );
    thrFlame.rotation.x = Math.PI;
    thrFlame.position.set(sx, 1.88, -0.92);
    aimPivot.add(thr, thrFlame);
  }

  // Twin HEAVY Splash Plasma Cannons (left & right arms)
  const gunArm = new THREE.Group();
  gunArm.position.set(1.42, 3.6, 0.1);
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-1.42, 3.6, 0.1);

  const buildCannonArm = (side: -1 | 1, parent: THREE.Group) => {
    const upper = new THREE.Mesh(
      mkGeo(new THREE.BoxGeometry(0.56, 1.35, 0.56)),
      armorMat,
    );
    upper.position.set(side * 0.12, -0.42, 0.18);
    upper.rotation.x = -0.35;
    upper.castShadow = !isGhost;
    const housing = new THREE.Mesh(
      mkGeo(new THREE.BoxGeometry(0.68, 0.64, 1.95)),
      steelMat,
    );
    housing.position.set(side * 0.14, -0.82, 1.15);
    housing.castShadow = !isGhost;
    const barrel = new THREE.Mesh(
      mkGeo(new THREE.CylinderGeometry(0.24, 0.28, 1.1, 14)),
      armorMat,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(side * 0.14, -0.82, 2.25);
    const energyBand = new THREE.Mesh(
      mkGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.26, 14)),
      glowRedMat,
    );
    energyBand.rotation.x = Math.PI / 2;
    energyBand.position.set(side * 0.14, -0.82, 2.02);
    const tip = new THREE.Mesh(
      mkGeo(new THREE.SphereGeometry(0.18, 10, 10)),
      hotRedMat,
    );
    tip.position.set(side * 0.14, -0.82, 2.82);
    const muzzle = new THREE.Object3D();
    muzzle.position.set(side * 0.14, -0.82, 2.9);
    parent.add(upper, housing, barrel, energyBand, tip, muzzle);
    return muzzle;
  };

  const leftMuzzle = buildCannonArm(-1, leftArmGroup);
  const rightMuzzle = buildCannonArm(1, gunArm);

  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.36, 10, 10)),
    hotRedMat,
  );
  muzzleFlash.position.set(0, 3.22, 1.15);
  muzzleFlash.visible = false;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 3.22, 1.05);

  aimPivot.add(
    leftLeg,
    rightLeg,
    lKnee,
    rKnee,
    torso,
    chestPlate,
    coreHousing,
    coreGlow,
    coreCenter,
    backPack,
    leftArmGroup,
    gunArm,
    muzzleFlash,
    muzzlePoint,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    leftMuzzle,
    rightMuzzle,
    coreMuzzle,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Upgraded Titan TV Man (cost 150000, limit 1): massive TV screen fortress, jetpack, purple core laser, pink claws, charging 500k energy orb arm */
function buildUpgradedTitanTvManMesh(isGhost = false): UnitMeshBundle & {
  screenBeam: THREE.Mesh;
  coreBeamMesh: THREE.Mesh;
  coreMuzzle: THREE.Object3D;
  orbMuzzle: THREE.Object3D;
  orbMesh: THREE.Mesh;
  jetFlameLeft: THREE.Mesh;
  jetFlameRight: THREE.Mesh;
} {
  const root = new THREE.Group();
  const aimPivot = new THREE.Group();
  root.add(aimPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const opacity = isGhost ? 0.56 : 1.0;
  const transparent = isGhost;
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkMat = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ ...p, transparent, opacity });
    disposables.push(m);
    return m;
  };

  const coatMat = mkMat({ color: 0x0b0714, roughness: 0.58, metalness: 0.35 });
  const armorMat = mkMat({ color: 0x1e1b2e, roughness: 0.38, metalness: 0.78 });
  const steelMat = mkMat({ color: 0x3b3556, roughness: 0.32, metalness: 0.85 });
  const purpleMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent,
    opacity,
  });
  const neonPurpleMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3,
    transparent,
    opacity,
  });
  const pinkClawMat = new THREE.MeshBasicMaterial({
    color: 0xff47b5,
    transparent,
    opacity,
  });
  const hotWhiteMat = new THREE.MeshBasicMaterial({
    color: 0xfdf4ff,
    transparent,
    opacity,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xb938ff,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0xe879f9,
    transparent: true,
    opacity: 0.95,
  });
  disposables.push(
    purpleMat,
    neonPurpleMat,
    pinkClawMat,
    hotWhiteMat,
    beamMat,
    laserMat,
    orbMat,
  );

  // Colossal armored legs (~6.2 m total height)
  const legGeo = mkGeo(new THREE.BoxGeometry(0.76, 2.25, 0.84));
  const leftLeg = new THREE.Mesh(legGeo, coatMat);
  leftLeg.position.set(-0.62, 1.12, 0);
  const rightLeg = new THREE.Mesh(legGeo, coatMat);
  rightLeg.position.set(0.62, 1.12, 0);
  leftLeg.castShadow = !isGhost;
  rightLeg.castShadow = !isGhost;

  const shinGeo = mkGeo(new THREE.BoxGeometry(0.84, 1.0, 0.9));
  const lShin = new THREE.Mesh(shinGeo, armorMat);
  lShin.position.set(-0.62, 0.65, 0.04);
  const rShin = new THREE.Mesh(shinGeo, armorMat);
  rShin.position.set(0.62, 0.65, 0.04);

  // Armored trenchcoat torso
  const torso = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(2.35, 2.55, 1.38)),
    coatMat,
  );
  torso.position.set(0, 3.4, 0);
  torso.castShadow = !isGhost;

  const chestArmor = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(2.0, 1.55, 0.45)),
    armorMat,
  );
  chestArmor.position.set(0, 3.62, 0.62);

  // Glowing continuous Purple Laser Core
  const coreFrame = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(1.12, 1.12, 0.34)),
    steelMat,
  );
  coreFrame.position.set(0, 3.55, 0.84);
  const coreRing = new THREE.Mesh(
    mkGeo(new THREE.TorusGeometry(0.45, 0.09, 10, 24)),
    purpleMat,
  );
  coreRing.position.set(0, 3.55, 0.98);
  const coreEye = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.28, 12, 12)),
    hotWhiteMat,
  );
  coreEye.position.set(0, 3.55, 0.98);

  const coreMuzzle = new THREE.Object3D();
  coreMuzzle.position.set(0, 3.55, 1.08);
  aimPivot.add(coreMuzzle);

  // Persistent continuous purple laser beam mesh (scaled & oriented every frame in world space)
  const coreBeamGeo = mkGeo(new THREE.CylinderGeometry(0.22, 0.22, 1, 10));
  coreBeamGeo.rotateX(Math.PI / 2);
  const coreBeamMesh = new THREE.Mesh(coreBeamGeo, laserMat);
  coreBeamMesh.visible = false;

  // Massive CRT TV Fortress Head + MANY glowing screen pods
  const addTvPod = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    rotZ = 0,
    screenColorMat: THREE.MeshBasicMaterial = purpleMat,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(0, rotY, rotZ);
    const frame = new THREE.Mesh(
      mkGeo(new THREE.BoxGeometry(w, h, d)),
      armorMat,
    );
    frame.castShadow = !isGhost;
    const screen = new THREE.Mesh(
      mkGeo(new THREE.BoxGeometry(w * 0.84, h * 0.78, 0.08)),
      screenColorMat,
    );
    screen.position.set(0, 0, d * 0.5 + 0.02);
    const inner = new THREE.Mesh(
      mkGeo(new THREE.BoxGeometry(w * 0.62, h * 0.5, 0.09)),
      hotWhiteMat,
    );
    inner.position.set(0, 0, d * 0.5 + 0.025);
    g.add(frame, screen, inner);
    aimPivot.add(g);
  };

  // White static CRT screens + 6 giant sharp purple-lit back spikes (3 per side)
  const uttvStaticTex = makeWhiteTvStaticTexture();
  const uttvStaticMat = new THREE.MeshBasicMaterial({ map: uttvStaticTex, ...(isGhost ? { transparent: true, opacity: 0.72 } : {}) });
  disposables.push(uttvStaticTex, uttvStaticMat);
  // Colossal main screen (white CRT static!)
  addTvPod(2.65, 1.65, 1.05, 0, 5.55, 0.14, 0, 0, uttvStaticMat);
  // Twin giant angled head wings
  addTvPod(1.05, 1.38, 0.58, -1.92, 5.55, 0.02, 0.22, 0, uttvStaticMat);
  addTvPod(1.05, 1.38, 0.58, 1.92, 5.55, 0.02, -0.22, 0, uttvStaticMat);
  // Shoulder dual stacked screens
  addTvPod(1.18, 0.92, 0.58, -1.78, 4.35, 0.18, 0.25, 0, uttvStaticMat);
  addTvPod(1.18, 0.92, 0.58, 1.78, 4.35, 0.18, -0.25, 0, uttvStaticMat);
  // Crown / halo top screens
  addTvPod(1.1, 0.72, 0.48, -1.05, 6.68, -0.1, 0.18, 0.12, neonPurpleMat);
  addTvPod(1.1, 0.72, 0.48, 1.05, 6.68, -0.1, -0.18, -0.12, neonPurpleMat);
  // Waist center TV screen
  addTvPod(1.06, 0.64, 0.44, 0, 2.58, 0.62, 0, 0, uttvStaticMat);
  // 6 giant sharp purple-lit back spikes (3 per side)
  for (const sx of [-1, 1]) {
    for (let s = 0; s < 3; s++) {
      const spike = new THREE.Mesh(mkGeo(new THREE.ConeGeometry(0.14, 3.6 + s * 0.45, 6)), armorMat);
      spike.position.set(sx * (2.25 + s * 0.55), 5.65 + s * 0.22, -0.85);
      spike.rotation.z = -sx * (0.28 + s * 0.16);
      const glow = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.08, 2.8 + s * 0.35, 0.08)), purpleMat);
      glow.position.set(sx * (2.25 + s * 0.55), 5.55 + s * 0.22, -0.74);
      glow.rotation.z = -sx * (0.28 + s * 0.16);
      aimPivot.add(spike, glow);
    }
  }

  // Giant AOE hypnotic screen glare cone
  const coneGeo = mkGeo(new THREE.ConeGeometry(8.5, 13.5, 28, 1, true));
  coneGeo.rotateX(-Math.PI / 2);
  coneGeo.translate(0, 0, 7.0);
  const screenBeam = new THREE.Mesh(coneGeo, beamMat);
  screenBeam.position.set(0, 5.2, 0.7);
  screenBeam.visible = false;
  aimPivot.add(screenBeam);

  // Heavy Back Jetpack with glowing twin thrusters & armored wings
  const jetBody = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(2.1, 1.9, 0.76)),
    steelMat,
  );
  jetBody.position.set(0, 3.85, -0.98);
  const wingGeo = mkGeo(new THREE.BoxGeometry(2.8, 0.36, 0.9));
  const lWing = new THREE.Mesh(wingGeo, armorMat);
  lWing.position.set(-2.05, 4.4, -1.15);
  lWing.rotation.z = 0.36;
  const rWing = new THREE.Mesh(wingGeo, armorMat);
  rWing.position.set(2.05, 4.4, -1.15);
  rWing.rotation.z = -0.36;

  const nozGeo = mkGeo(new THREE.CylinderGeometry(0.32, 0.46, 1.15, 14));
  const lNoz = new THREE.Mesh(nozGeo, armorMat);
  lNoz.position.set(-0.78, 2.85, -1.1);
  const rNoz = new THREE.Mesh(nozGeo, armorMat);
  rNoz.position.set(0.78, 2.85, -1.1);

  const flameGeo = mkGeo(new THREE.ConeGeometry(0.32, 1.25, 12));
  flameGeo.rotateX(Math.PI);
  const jetFlameLeft = new THREE.Mesh(flameGeo, purpleMat);
  jetFlameLeft.position.set(-0.78, 1.85, -1.1);
  const jetFlameRight = new THREE.Mesh(flameGeo, purpleMat);
  jetFlameRight.position.set(0.78, 1.85, -1.1);

  // Left Arm: Energy Orb Charge Cannon (10 s charge -> 500 000 splash orb!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-1.58, 3.9, 0.12);
  const lUpper = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.62, 1.55, 0.62)),
    armorMat,
  );
  lUpper.position.set(0, -0.5, 0.25);
  lUpper.rotation.x = -0.42;
  const orbCradle = new THREE.Mesh(
    mkGeo(new THREE.TorusGeometry(0.62, 0.1, 10, 22)),
    steelMat,
  );
  orbCradle.position.set(0, -0.82, 1.38);
  const orbMesh = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.72, 18, 16)),
    orbMat,
  );
  orbMesh.position.set(0, -0.82, 1.62);
  orbMesh.scale.setScalar(0.08);
  const orbMuzzle = new THREE.Object3D();
  orbMuzzle.position.set(0, -0.82, 1.72);
  leftArm.add(lUpper, orbCradle, orbMesh, orbMuzzle);

  // Right Arm: Giant PINK Stun Claws (20 m, 250 000 dmg every 3 s, 5 s stun!)
  const gunArm = new THREE.Group();
  gunArm.position.set(1.58, 3.9, 0.12);
  const rUpper = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.62, 1.55, 0.62)),
    armorMat,
  );
  rUpper.position.set(0, -0.5, 0.28);
  rUpper.rotation.x = -0.55;
  const clawGauntlet = new THREE.Mesh(
    mkGeo(new THREE.BoxGeometry(0.72, 0.62, 0.9)),
    steelMat,
  );
  clawGauntlet.position.set(0, -0.95, 1.02);
  const talonGeo = mkGeo(new THREE.ConeGeometry(0.14, 1.65, 8));
  talonGeo.rotateX(Math.PI / 2);
  for (const offset of [-0.28, 0, 0.28]) {
    const talon = new THREE.Mesh(talonGeo, pinkClawMat);
    talon.position.set(offset, -0.95, 2.08);
    gunArm.add(talon);
  }
  gunArm.add(rUpper, clawGauntlet);

  // Back shoulder pink auxiliary claws
  for (const sx of [-1.45, 1.45]) {
    const aux = new THREE.Mesh(
      mkGeo(new THREE.ConeGeometry(0.13, 1.9, 8)),
      pinkClawMat,
    );
    aux.position.set(sx, 5.25, -0.68);
    aux.rotation.x = -0.85;
    aux.rotation.z = sx < 0 ? 0.35 : -0.35;
    aimPivot.add(aux);
  }

  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.4, 10, 10)),
    hotWhiteMat,
  );
  muzzleFlash.position.set(0, 3.55, 1.12);
  muzzleFlash.visible = false;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 3.55, 1.08);

  aimPivot.add(
    leftLeg,
    rightLeg,
    lShin,
    rShin,
    torso,
    chestArmor,
    coreFrame,
    coreRing,
    coreEye,
    jetBody,
    lWing,
    rWing,
    lNoz,
    rNoz,
    jetFlameLeft,
    jetFlameRight,
    leftArm,
    gunArm,
    muzzleFlash,
    muzzlePoint,
  );

  return {
    group: root,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    screenBeam,
    coreBeamMesh,
    coreMuzzle,
    orbMuzzle,
    orbMesh,
    jetFlameLeft,
    jetFlameRight,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Titan Clockman (cost 200000, limit 1) with Time Halo, Time Sword, Time Pistol, and Golden Flamethrower Core */
function buildTitanClockmanMesh(isGhost = false): UnitMeshBundle & {
  haloGroup: THREE.Object3D;
  clockHandMin: THREE.Object3D;
  clockHandHr: THREE.Object3D;
  swordArm: THREE.Group;
  pistolMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };

  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot, gunArm);

  const goldMat = mkMat({ color: 0xf59e0b, roughness: 0.25, metalness: 0.82 });
  const brightGoldMat = mkMat({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.85,
  });
  const darkMat = mkMat({ color: 0x18181b, roughness: 0.48, metalness: 0.55 });
  const dialMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const glowCyanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isGhost ? 0.35 : 0.85,
    depthWrite: false,
  });
  const bladeMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  disposables.push(dialMat, glowCyanMat, haloMat, bladeMat);

  // Heavy base plinth
  const baseDisc = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(1.15, 1.32, 0.12, 24)),
    darkMat,
  );
  baseDisc.position.y = 0.06;
  baseDisc.receiveShadow = true;
  group.add(baseDisc);

  // Armored Legs
  const legGeo = mkGeo(new THREE.BoxGeometry(0.46, 1.48, 0.48));
  const kneeGeo = mkGeo(new THREE.BoxGeometry(0.5, 0.24, 0.54));
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.56, 0.34, 0.78));
  for (const sx of [-0.4, 0.4]) {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(sx, 0.94, 0);
    leg.castShadow = !isGhost;
    const knee = new THREE.Mesh(kneeGeo, goldMat);
    knee.position.set(sx, 1.05, 0.02);
    const boot = new THREE.Mesh(bootGeo, goldMat);
    boot.position.set(sx, 0.18, 0.14);
    boot.castShadow = !isGhost;
    aimPivot.add(leg, knee, boot);
  }

  // Torso & Ornate Golden Chest Armor
  const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.38, 1.56, 0.82)), darkMat);
  torso.position.y = 2.46;
  torso.castShadow = !isGhost;
  const chestPlate = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.26, 1.12, 0.22)), goldMat);
  chestPlate.position.set(0, 2.52, 0.42);
  aimPivot.add(torso, chestPlate);

  // Pauldrons with golden gear accents
  const pauldronGeo = mkGeo(new THREE.BoxGeometry(0.68, 0.62, 0.92));
  const rimGearGeo = mkGeo(new THREE.TorusGeometry(0.32, 0.07, 8, 16));
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(pauldronGeo, goldMat);
    p.position.set(sx * 0.98, 3.05, 0);
    p.castShadow = !isGhost;
    const gRing = new THREE.Mesh(rimGearGeo, brightGoldMat);
    gRing.rotation.y = Math.PI / 2;
    gRing.position.set(sx * 1.32, 3.05, 0);
    aimPivot.add(p, gRing);
  }

  // Blazing Chest Clock Flamethrower Core
  const coreBezel = new THREE.Mesh(
    mkGeo(new THREE.TorusGeometry(0.32, 0.075, 10, 20)),
    brightGoldMat,
  );
  coreBezel.position.set(0, 2.52, 0.56);
  const coreGlow = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 18)),
    bladeMat,
  );
  coreGlow.rotation.x = Math.PI / 2;
  coreGlow.position.set(0, 2.52, 0.55);
  const coreMuzzle = new THREE.Object3D();
  coreMuzzle.position.set(0, 2.52, 0.72);
  aimPivot.add(coreBezel, coreGlow, coreMuzzle);

  // Giant Ornate Clock Face Head + Rotating Hands
  const headBezel = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.44, 24)),
    goldMat,
  );
  headBezel.rotation.x = Math.PI / 2;
  headBezel.position.set(0, 3.88, 0.02);
  headBezel.castShadow = !isGhost;
  const spiralTex = makeSpiralClockTexture();
  const romanTex = makeClockDialTexture();
  const spiralMat = new THREE.MeshBasicMaterial({ map: spiralTex, ...(isGhost ? { transparent: true, opacity: 0.7 } : {}) });
  const romanMat = new THREE.MeshBasicMaterial({ map: romanTex, ...(isGhost ? { transparent: true, opacity: 0.72 } : {}) });
  const bellGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
  disposables.push(spiralTex, romanTex, spiralMat, romanMat, bellGlassMat);
  const dial = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.47, 24)),
    spiralMat,
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 3.88, 0.03);
  // Reference details: towering Big Ben grandfather clock tower on back + 2 glass bell-jar shoulder clocks
  const bigBen = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.75, 3.15, 0.92)), goldMat);
  bigBen.position.set(0, 4.9, -0.78);
  const bigBenRoof = new THREE.Mesh(mkGeo(new THREE.ConeGeometry(1.22, 1.35, 4)), brightGoldMat);
  bigBenRoof.position.set(0, 7.12, -0.78);
  bigBenRoof.rotation.y = Math.PI / 4;
  const backDial = new THREE.Mesh(mkGeo(new THREE.CircleGeometry(0.68, 22)), romanMat);
  backDial.position.set(0, 5.25, -0.31);
  aimPivot.add(bigBen, bigBenRoof, backDial);
  for (const sx of [-1, 1]) {
    const boiler = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.46, 0.5, 1.95, 14)), goldMat);
    boiler.position.set(sx * 1.18, 4.25, -0.62);
    const bellJar = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.85, 14)), bellGlassMat);
    bellJar.position.set(sx * 1.02, 3.82, 0.12);
    const miniDial = new THREE.Mesh(mkGeo(new THREE.CircleGeometry(0.2, 14)), romanMat);
    miniDial.position.set(sx * 1.02, 3.86, 0.25);
    aimPivot.add(boiler, bellJar, miniDial);
  }
  const clockHandMin = new THREE.Group();
  clockHandMin.position.set(0, 3.88, 0.28);
  const minBar = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.06, 0.42, 0.05)), darkMat);
  minBar.position.y = 0.18;
  clockHandMin.add(minBar);

  const clockHandHr = new THREE.Group();
  clockHandHr.position.set(0, 3.88, 0.29);
  const hrBar = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.075, 0.28, 0.05)), darkMat);
  hrBar.position.y = 0.11;
  clockHandHr.add(hrBar);

  // Crown spikes atop clock head
  const crownGeo = mkGeo(new THREE.ConeGeometry(0.14, 0.36, 6));
  for (const angle of [-0.45, 0, 0.45]) {
    const sp = new THREE.Mesh(crownGeo, brightGoldMat);
    sp.position.set(Math.sin(angle) * 0.58, 3.88 + Math.cos(angle) * 0.78, 0.02);
    sp.rotation.z = -angle;
    aimPivot.add(sp);
  }
  aimPivot.add(headBezel, dial, clockHandMin, clockHandHr);

  // Spinning Golden Time Halo behind head & shoulders
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 3.65, -0.52);
  const outerHalo = new THREE.Mesh(
    mkGeo(new THREE.TorusGeometry(1.48, 0.085, 10, 36)),
    haloMat,
  );
  const innerHalo = new THREE.Mesh(
    mkGeo(new THREE.TorusGeometry(1.06, 0.05, 8, 28)),
    haloMat,
  );
  const tickGeo = mkGeo(new THREE.BoxGeometry(0.07, 0.28, 0.05));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, haloMat);
    tick.position.set(Math.cos(a) * 1.27, Math.sin(a) * 1.27, 0);
    tick.rotation.z = a + Math.PI / 2;
    haloGroup.add(tick);
  }
  haloGroup.add(outerHalo, innerHalo);
  aimPivot.add(haloGroup);

  // Right Arm wielding Giant Golden Time Sword
  const swordArm = new THREE.Group();
  swordArm.position.set(1.06, 2.86, 0.06);
  const rUpper = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.38, 1.18, 0.38)), darkMat);
  rUpper.position.set(0, -0.52, 0.14);
  rUpper.rotation.x = -0.35;
  const hilt = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.56, 0.14, 0.18)), goldMat);
  hilt.position.set(0, -0.96, 0.56);
  const blade = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.24, 0.08, 2.55)), bladeMat);
  blade.position.set(0, -0.96, 1.88);
  const bladeTip = new THREE.Mesh(mkGeo(new THREE.ConeGeometry(0.17, 0.52, 4)), bladeMat);
  bladeTip.rotation.x = Math.PI / 2;
  bladeTip.rotation.z = Math.PI / 4;
  bladeTip.position.set(0, -0.96, 3.36);
  swordArm.add(rUpper, hilt, blade, bladeTip);
  aimPivot.add(swordArm);

  // Left Arm wielding Golden-Cyan Time Pistol
  const lUpper = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.38, 1.12, 0.38)), darkMat);
  lUpper.position.set(-1.06, 2.48, 0.16);
  lUpper.rotation.x = -0.75;
  const pistolBody = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.26, 0.3, 0.92)), goldMat);
  pistolBody.position.set(-1.06, 2.38, 0.88);
  const pistolBarrel = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.55, 10)),
    glowCyanMat,
  );
  pistolBarrel.rotation.x = Math.PI / 2;
  pistolBarrel.position.set(-1.06, 2.42, 1.48);
  const pistolMuzzle = new THREE.Object3D();
  pistolMuzzle.position.set(-1.06, 2.42, 1.78);
  aimPivot.add(lUpper, pistolBody, pistolBarrel, pistolMuzzle);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 2.52, 0.72);
  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.08, 6, 6)),
    bladeMat,
  );
  muzzleFlash.visible = false;
  aimPivot.add(muzzlePoint, muzzleFlash);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    haloGroup,
    clockHandMin,
    clockHandHr,
    swordArm,
    pistolMuzzle,
    coreMuzzle,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build a reinforced Drill Wall barrier spawned by Titan DrillMan (15M HP, 50k dmg / 0.0001 s) */
function buildDrillWall(
  ownerId: number,
  slotIndex: number,
  x: number,
  z: number,
  yaw: number,
): DrillWall {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.42,
    metalness: 0.7,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  disposables.push(armorMat, goldMat, glowMat);

  const g = new THREE.Group();
  g.position.set(x, HERO_BLOCK.height, z);
  g.rotation.y = yaw;

  const slab = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(2.6, 1.85, 0.72)), armorMat);
  slab.position.y = 0.92;
  slab.castShadow = true;
  slab.receiveShadow = true;
  const trimTop = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(2.74, 0.18, 0.82)), goldMat);
  trimTop.position.y = 1.88;
  const trimMid = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(2.72, 0.14, 0.8)), glowMat);
  trimMid.position.y = 0.92;
  g.add(slab, trimTop, trimMid);

  const drills: THREE.Object3D[] = [];
  const coneGeo = mkGeo(new THREE.ConeGeometry(0.24, 0.62, 10));
  coneGeo.rotateX(Math.PI / 2);
  for (const dx of [-0.82, 0, 0.82]) {
    const dFront = new THREE.Mesh(coneGeo, goldMat);
    dFront.position.set(dx, 1.32, 0.56);
    const dLow = new THREE.Mesh(coneGeo, goldMat);
    dLow.position.set(dx, 0.52, 0.56);
    const dBack = new THREE.Mesh(coneGeo, goldMat);
    dBack.rotation.y = Math.PI;
    dBack.position.set(dx, 0.92, -0.56);
    g.add(dFront, dLow, dBack);
    drills.push(dFront, dLow, dBack);
  }

  const maxHp = 15_000_000;
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 128;
  hpCanvas.height = 22;
  drawAllyHpBar(hpCanvas, maxHp, maxHp);
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  const hpMat = new THREE.SpriteMaterial({
    map: hpTex,
    transparent: true,
    depthTest: false,
  });
  const hpSprite = new THREE.Sprite(hpMat);
  hpSprite.scale.set(2.15, 0.34, 1);
  hpSprite.position.set(0, 2.45, 0);
  hpSprite.renderOrder = 14;
  g.add(hpSprite);

  return {
    ownerId,
    wallKind: 'drill',
    slotIndex,
    x,
    z,
    hp: maxHp,
    maxHp,
    attackTimer: 0,
    group: g,
    drills,
    hpCanvas,
    hpTex,
    hpSprite,
    dispose: () => {
      hpTex.dispose();
      hpMat.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build a golden Time Wall barrier spawned by Upgraded Titan Clockman (150M HP, 10M dmg / 1 s, limit 2) */
function buildClockWall(
  ownerId: number,
  slotIndex: number,
  x: number,
  z: number,
  yaw: number,
): DrillWall {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.88,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.35,
    metalness: 0.72,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  disposables.push(goldMat, darkMat, glowMat, cyanMat);

  const g = new THREE.Group();
  g.position.set(x, HERO_BLOCK.height, z);
  g.rotation.y = yaw;

  const slab = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(2.9, 2.25, 0.82)), darkMat);
  slab.position.y = 1.12;
  slab.castShadow = true;
  slab.receiveShadow = true;
  const frameTop = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(3.05, 0.22, 0.92)), goldMat);
  frameTop.position.y = 2.26;
  const coreRing = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.75, 0.08, 8, 24)), glowMat);
  coreRing.position.set(0, 1.14, 0.44);
  const coreRingB = coreRing.clone();
  coreRingB.position.z = -0.44;
  const hand = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.08, 0.58, 0.06)), cyanMat);
  hand.position.set(0, 1.38, 0.48);
  const handB = hand.clone();
  handB.position.z = -0.48;
  g.add(slab, frameTop, coreRing, coreRingB, hand, handB);

  const maxHp = 150_000_000;
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 140;
  hpCanvas.height = 24;
  drawAllyHpBar(hpCanvas, maxHp, maxHp);
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  const hpMat = new THREE.SpriteMaterial({
    map: hpTex,
    transparent: true,
    depthTest: false,
  });
  const hpSprite = new THREE.Sprite(hpMat);
  hpSprite.scale.set(2.4, 0.38, 1);
  hpSprite.position.set(0, 2.82, 0);
  hpSprite.renderOrder = 14;
  g.add(hpSprite);

  return {
    ownerId,
    wallKind: 'clock',
    slotIndex,
    x,
    z,
    hp: maxHp,
    maxHp,
    attackTimer: 0.25,
    group: g,
    drills: [coreRing, coreRingB, hand, handB],
    hpCanvas,
    hpTex,
    hpSprite,
    dispose: () => {
      hpTex.dispose();
      hpMat.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Titan DrillMan (cost 500000, limit 1) with dual giant spinning arm drills, seismic drill head, and amber core laser */
function buildTitanDrillmanMesh(isGhost = false): UnitMeshBundle & {
  drillL: THREE.Object3D;
  drillR: THREE.Object3D;
  drillMuzzleL: THREE.Object3D;
  drillMuzzleR: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };

  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot, gunArm);

  const goldMat = mkMat({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
  const orangeMat = mkMat({ color: 0xea580c, roughness: 0.32, metalness: 0.72 });
  const steelMat = mkMat({ color: 0x27272a, roughness: 0.45, metalness: 0.68 });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  disposables.push(glowMat);

  const baseDisc = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(1.25, 1.44, 0.14, 24)),
    steelMat,
  );
  baseDisc.position.y = 0.07;
  baseDisc.receiveShadow = true;
  group.add(baseDisc);

  // Heavy industrial legs
  const legGeo = mkGeo(new THREE.BoxGeometry(0.54, 1.56, 0.56));
  const bootGeo = mkGeo(new THREE.BoxGeometry(0.64, 0.38, 0.88));
  for (const sx of [-0.46, 0.46]) {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(sx, 0.98, 0);
    leg.castShadow = !isGhost;
    const boot = new THREE.Mesh(bootGeo, orangeMat);
    boot.position.set(sx, 0.19, 0.14);
    boot.castShadow = !isGhost;
    aimPivot.add(leg, boot);
  }

  // Massive armored torso & dorsal drill vents
  const torso = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.56, 1.68, 0.98)), steelMat);
  torso.position.y = 2.58;
  torso.castShadow = !isGhost;
  const chestPlate = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(1.42, 1.24, 0.24)), orangeMat);
  chestPlate.position.set(0, 2.62, 0.48);
  const pauldronGeo = mkGeo(new THREE.BoxGeometry(0.76, 0.68, 1.06));
  const shoulderL = new THREE.Mesh(pauldronGeo, goldMat);
  shoulderL.position.set(-1.12, 3.16, 0);
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 1.12;
  aimPivot.add(torso, chestPlate, shoulderL, shoulderR);

  // Blazing Core Laser reactor on chest
  const coreRing = new THREE.Mesh(
    mkGeo(new THREE.TorusGeometry(0.36, 0.085, 10, 20)),
    goldMat,
  );
  coreRing.position.set(0, 2.64, 0.64);
  const coreGlow = new THREE.Mesh(
    mkGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 18)),
    glowMat,
  );
  coreGlow.rotation.x = Math.PI / 2;
  coreGlow.position.set(0, 2.64, 0.62);
  const coreMuzzle = new THREE.Object3D();
  coreMuzzle.position.set(0, 2.64, 0.78);
  aimPivot.add(coreRing, coreGlow, coreMuzzle);

  // Iconic massive conical Drill Head
  const headBase = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.92, 0.76, 0.76)), steelMat);
  headBase.position.set(0, 3.92, 0.02);
  headBase.castShadow = !isGhost;
  const headDrill = new THREE.Mesh(
    mkGeo(new THREE.ConeGeometry(0.46, 1.18, 14)),
    goldMat,
  );
  headDrill.rotation.x = Math.PI / 2;
  headDrill.position.set(0, 3.92, 0.88);
  headDrill.castShadow = !isGhost;
  const headVisor = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.68, 0.16, 0.08)), glowMat);
  headVisor.position.set(0, 4.18, 0.42);
  // Reference details: bright golden spiral rings along head drill + twin rear drill turbine pods
  for (let k = 0; k < 3; k++) {
    const fl = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.36 - k * 0.09, 0.045, 6, 14)), orangeMat);
    fl.position.set(0, 3.92, 0.56 + k * 0.28);
    aimPivot.add(fl);
  }
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.26, 0.36, 1.15, 12)), steelMat);
    pod.position.set(sx * 0.72, 3.85, -0.68);
    const tip = new THREE.Mesh(mkGeo(new THREE.ConeGeometry(0.26, 0.55, 10)), goldMat);
    tip.position.set(sx * 0.72, 4.68, -0.68);
    aimPivot.add(pod, tip);
  }
  aimPivot.add(headBase, headDrill, headVisor);

  // Dual Giant Spinning Arm Drills
  const makeArmDrill = (side: -1 | 1) => {
    const arm = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.48, 0.48, 1.05)), steelMat);
    arm.position.set(side * 1.24, 2.46, 0.42);
    const drillGroup = new THREE.Group();
    drillGroup.position.set(side * 1.24, 2.46, 1.48);
    const cone = new THREE.Mesh(
      mkGeo(new THREE.ConeGeometry(0.44, 1.85, 12)),
      goldMat,
    );
    cone.rotation.x = Math.PI / 2;
    const ridge1 = new THREE.Mesh(
      mkGeo(new THREE.TorusGeometry(0.32, 0.05, 6, 12)),
      orangeMat,
    );
    ridge1.position.z = -0.35;
    const ridge2 = new THREE.Mesh(
      mkGeo(new THREE.TorusGeometry(0.2, 0.045, 6, 12)),
      glowMat,
    );
    ridge2.position.z = 0.25;
    drillGroup.add(cone, ridge1, ridge2);
    const muzzle = new THREE.Object3D();
    muzzle.position.set(side * 1.24, 2.46, 2.45);
    aimPivot.add(arm, drillGroup, muzzle);
    return { drillGroup, muzzle };
  };
  const leftD = makeArmDrill(-1);
  const rightD = makeArmDrill(1);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 2.64, 0.78);
  const muzzleFlash = new THREE.Mesh(
    mkGeo(new THREE.SphereGeometry(0.08, 6, 6)),
    glowMat,
  );
  muzzleFlash.visible = false;
  aimPivot.add(muzzlePoint, muzzleFlash);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    drillL: leftD.drillGroup,
    drillR: rightD.drillGroup,
    drillMuzzleL: leftD.muzzle,
    drillMuzzleR: rightD.muzzle,
    coreMuzzle,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function buildUnitMesh(
  type: UnitTypeId,
  isGhost = false,
): UnitMeshBundle {
  if (type === 'homeless') return buildHomelessMesh(isGhost);
  if (type === 'grenadier') return buildGrenadierMesh(isGhost);
  if (type === 'archer') return buildArcherMesh(isGhost);
  if (type === 'uzi') return buildUziMesh(isGhost);
  if (type === 'sniper') return buildSniperMesh(isGhost);
  if (type === 'scientist') return buildScientistMesh(isGhost);
  if (type === 'rpg') return buildRpgMesh(isGhost);
  if (type === 'miniguner') return buildMinigunerMesh(isGhost);
  if (type === 'titan_speakerman') return buildTitanSpeakermanMesh(isGhost);
  if (type === 'flamethrower') return buildFlamethrowerMesh(isGhost);
  if (type === 'titan_cameraman') return buildTitanCameramanMesh(isGhost);
  if (type === 'tv_man') return buildTvManMesh(isGhost);
  if (type === 'upgraded_titan_cameraman')
    return buildUpgradedTitanCameramanMesh(isGhost);
  if (type === 'santa_tv_man') return buildSantaTvManMesh(isGhost);
  if (type === 'titan_tv_man') return buildTitanTvManMesh(isGhost);
  if (type === 'cameraman') return buildCameramanMesh(isGhost);
  if (type === 'upgraded_titan_speakerman')
    return buildUpgradedTitanSpeakermanMesh(isGhost);
  if (type === 'upgraded_titan_tv_man')
    return buildUpgradedTitanTvManMesh(isGhost);
  if (type === 'small_camera_base') return buildSmallCameraBaseMesh(isGhost);
  if (type === 'titan_clockman') return buildTitanClockmanMesh(isGhost);
  if (type === 'titan_drillman') return buildTitanDrillmanMesh(isGhost);
  if (type === 'drillman') return buildDrillmanMesh(isGhost);
  if (type === 'speakerman') return buildSpeakermanMesh(isGhost);
  if (type === 'large_speakerman') return buildLargeSpeakermanMesh(isGhost);
  if (type === 'clockman') return buildClockmanMesh(isGhost);
  if (type === 'upgraded_titan_clockman')
    return buildUpgradedTitanClockmanMesh(isGhost);
  if (type === 'upgraded_titan_drillman')
    return buildUpgradedTitanDrillmanMesh(isGhost);
  return buildPolicemanMesh(isGhost);
}

/**
 * Upgraded Titan Drillman (Dragon True Form) — faithful to reference art:
 * crimson heavy armor, blazing white-red circular core, dragon-jaw spiral drill head
 * with curved black horns & jagged fangs, giant right-arm spiral steel drill with pipes,
 * heavy left spiked claw gauntlet, dual black shoulder drill spikes, sweeping curved
 * steel scythe-wings, and long segmented black-red dragon tail with drill stinger.
 */
function buildUpgradedTitanDrillmanMesh(isGhost = false): UnitMeshBundle & {
  jawGroup: THREE.Group;
  jawMuzzle: THREE.Object3D;
  drillArmGroup: THREE.Group;
  drillSpinGroup: THREE.Object3D;
  drillMuzzle: THREE.Object3D;
  clawArmGroup: THREE.Group;
  clawMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
  shoulderMuzzleL: THREE.Object3D;
  shoulderMuzzleR: THREE.Object3D;
  wingL: THREE.Group;
  wingR: THREE.Group;
  tailGroup: THREE.Group;
  tailTipMuzzle: THREE.Object3D;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkM = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost
        ? { transparent: true, opacity: 0.52, depthWrite: false }
        : {}),
    });
    disposables.push(m);
    return m;
  };

  const crimsonMat = mkM({ color: 0xb91c1c, metalness: 0.62, roughness: 0.34 });
  const crimsonBrightMat = mkM({ color: 0xdc2626, metalness: 0.56, roughness: 0.32 });
  const darkSteelMat = mkM({ color: 0x1e222a, metalness: 0.85, roughness: 0.28 });
  const chromeSteelMat = mkM({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.16 });
  const bladeMat = mkM({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22 });
  const bronzeMat = mkM({ color: 0x92400e, metalness: 0.72, roughness: 0.36 });
  const coreGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfff1f2,
    ...(isGhost ? { transparent: true, opacity: 0.55 } : {}),
  });
  const redGlowMat = mkM({
    color: 0xff2e4c,
    emissive: 0xff1e42,
    emissiveIntensity: 2.3,
    roughness: 0.18,
  });
  const orangeGlowMat = mkM({
    color: 0xfb923c,
    emissive: 0xef4444,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  disposables.push(coreGlowMat);

  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  group.add(aimPivot);

  // Heavy crimson mecha legs & flared armored feet
  for (const side of [-1, 1]) {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.76, 0, 0);

    const foot = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.88, 0.36, 1.38)), darkSteelMat);
    foot.position.set(0, 0.18, 0.18);
    const footToe = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.32, 0.56, 4)), crimsonMat);
    footToe.rotation.x = Math.PI / 2;
    footToe.position.set(0, 0.18, 0.98);
    const shin = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.76, 1.35, 0.84)), crimsonMat);
    shin.position.set(0, 0.98, 0.05);
    const shinVent = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.46, 0.14, 0.1)), redGlowMat);
    shinVent.position.set(0, 0.95, 0.45);
    const shinVent2 = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.38, 0.11, 0.1)), redGlowMat);
    shinVent2.position.set(0, 0.72, 0.45);
    const knee = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.78, 0.44, 0.56)), darkSteelMat);
    knee.position.set(0, 1.66, 0.36);
    const kneeSpike = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.16, 0.48, 6)), chromeSteelMat);
    kneeSpike.rotation.x = Math.PI / 3;
    kneeSpike.position.set(0, 1.72, 0.68);
    const thigh = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.72, 1.15, 0.74)), crimsonBrightMat);
    thigh.position.set(0, 2.26, 0);
    const thighTrim = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.16, 0.95, 0.78)), bronzeMat);
    thighTrim.position.set(side * 0.34, 2.24, 0);
    legGroup.add(foot, footToe, shin, shinVent, shinVent2, knee, kneeSpike, thigh, thighTrim);
    aimPivot.add(legGroup);
  }

  // Pelvis & armored waist
  const pelvis = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.65, 0.62, 1.05)), crimsonMat);
  pelvis.position.set(0, 2.9, 0);
  const pelvisPlate = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.46, 0.78, 4)), darkSteelMat);
  pelvisPlate.rotation.x = Math.PI;
  pelvisPlate.rotation.y = Math.PI / 4;
  pelvisPlate.position.set(0, 2.75, 0.54);
  aimPivot.add(pelvis, pelvisPlate);

  // Segmented Dragon Tail with glowing red core & spiral drill tip
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 2.85, -0.58);
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(
      mkG(new THREE.BoxGeometry(0.44 - i * 0.04, 0.34 - i * 0.02, 0.52)),
      i % 2 === 0 ? darkSteelMat : crimsonMat,
    );
    seg.position.set(Math.sin(i * 0.35) * 0.14, -i * 0.22 + 0.18, -0.35 - i * 0.48);
    const nodeGlow = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.11, 8, 8)), redGlowMat);
    nodeGlow.position.set(seg.position.x, seg.position.y + 0.14, seg.position.z);
    tailGroup.add(seg, nodeGlow);
  }
  const tailTip = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.28, 1.15, 10)), chromeSteelMat);
  tailTip.rotation.x = -Math.PI * 0.62;
  tailTip.position.set(0.12, -0.95, -3.45);
  const tailTipRing = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.22, 0.06, 8, 14)), redGlowMat);
  tailTipRing.position.set(0.1, -0.82, -3.02);
  const tailTipMuzzle = new THREE.Object3D();
  tailTipMuzzle.position.set(0.14, -1.1, -3.95);
  tailGroup.add(tailTip, tailTipRing, tailTipMuzzle);
  aimPivot.add(tailGroup);

  // Muscular Armored Torso & blazing white-red chest core
  const torso = new THREE.Mesh(mkG(new THREE.BoxGeometry(2.35, 1.85, 1.38)), crimsonMat);
  torso.position.set(0, 4.08, 0.02);
  const chestUpper = new THREE.Mesh(mkG(new THREE.BoxGeometry(2.68, 0.92, 1.56)), crimsonBrightMat);
  chestUpper.position.set(0, 4.65, 0.08);
  const ribCage = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.55, 0.72, 1.44)), bronzeMat);
  ribCage.position.set(0, 3.65, 0.08);
  // Glowing red rib vents
  for (const side of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      const vent = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.42, 0.1, 0.12)), redGlowMat);
      vent.position.set(side * 0.78, 3.72 + r * 0.25, 0.76);
      vent.rotation.z = side * -0.18;
      aimPivot.add(vent);
    }
  }
  // Blazing white-red Core
  const coreHousing = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.56, 0.62, 0.28, 20)), darkSteelMat);
  coreHousing.rotation.x = Math.PI / 2;
  coreHousing.position.set(0, 4.35, 0.78);
  const coreRing = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.42, 0.09, 10, 20)), redGlowMat);
  coreRing.position.set(0, 4.35, 0.92);
  const coreCenter = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.28, 16, 16)), coreGlowMat);
  coreCenter.position.set(0, 4.35, 0.9);
  const coreMuzzle = new THREE.Object3D();
  coreMuzzle.position.set(0, 4.35, 1.25);
  aimPivot.add(torso, chestUpper, ribCage, coreHousing, coreRing, coreCenter, coreMuzzle);

  // Giant Crimson Shoulder Pauldrons + Dual Black Spiral Drill Spikes
  const shoulderMuzzleL = new THREE.Object3D();
  const shoulderMuzzleR = new THREE.Object3D();
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      mkG(new THREE.SphereGeometry(0.92, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      crimsonBrightMat,
    );
    pauldron.scale.set(1.08, 0.86, 1.15);
    pauldron.position.set(side * 1.72, 4.85, 0.02);
    aimPivot.add(pauldron);

    const trim = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.76, 0.09, 8, 18)), darkSteelMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(side * 1.72, 4.82, 0.02);
    aimPivot.add(trim);

    // Dual tall black spiral drill spikes jutting upward on each shoulder
    for (const offset of [-0.28, 0.28]) {
      const spikeBase = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.22, 1.48, 10)), darkSteelMat);
      spikeBase.position.set(side * (1.72 + offset * 0.6), 5.88, offset * 0.45);
      spikeBase.rotation.z = side * -0.18;
      aimPivot.add(spikeBase);
      for (let t = 0; t < 4; t++) {
        const ring = new THREE.Mesh(
          mkG(new THREE.TorusGeometry(0.2 - t * 0.04, 0.028, 6, 12)),
          chromeSteelMat,
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(
          spikeBase.position.x + side * t * 0.05,
          5.38 + t * 0.26,
          spikeBase.position.z,
        );
        aimPivot.add(ring);
      }
    }
    const sm = side < 0 ? shoulderMuzzleL : shoulderMuzzleR;
    sm.position.set(side * 1.78, 6.45, 0.22);
    aimPivot.add(sm);
  }

  // Sweeping Giant Curved Steel Scythe-Wings behind the back
  const buildWing = (side: number): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.68, 4.95, -0.68);
    // Primary giant curved crescent blade
    const mainBlade = new THREE.Mesh(
      mkG(new THREE.TorusGeometry(2.45, 0.24, 8, 24, Math.PI * 0.72)),
      bladeMat,
    );
    mainBlade.rotation.z = side < 0 ? 0.35 : Math.PI - 0.35 - Math.PI * 0.72;
    mainBlade.rotation.y = side * -0.28;
    mainBlade.position.set(side * 1.35, 0.65, -0.35);
    wg.add(mainBlade);
    // Secondary razor rib spikes radiating out
    for (let s = 0; s < 3; s++) {
      const rib = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.14, 2.15 - s * 0.35, 6)), chromeSteelMat);
      rib.position.set(side * (0.9 + s * 0.52), 1.55 - s * 0.32, -0.45);
      rib.rotation.z = side * -(0.45 + s * 0.35);
      wg.add(rib);
    }
    // Red glowing wing strut
    const strut = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.85, 0.2, 0.22)), redGlowMat);
    strut.position.set(side * 0.9, 0.45, -0.18);
    strut.rotation.z = side * 0.42;
    wg.add(strut);
    return wg;
  };
  const wingL = buildWing(-1);
  const wingR = buildWing(1);
  aimPivot.add(wingL, wingR);

  // DRAGON-JAW DRILL HEAD (with hinged lower jaw for EATING/CHOMPING + jagged fangs + curved black horns!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 5.42, 0.28);
  const skull = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.05, 0.85, 1.15)), darkSteelMat);
  skull.position.set(0, 0.25, -0.05);
  headGroup.add(skull);

  // Glowing crimson eyes under brow
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.22, 0.1, 0.14)), redGlowMat);
    eye.position.set(side * 0.34, 0.36, 0.52);
    eye.rotation.z = side * -0.22;
    headGroup.add(eye);
  }

  // Sweeping grooved dark-steel upper drill snout
  const upperDrill = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.56, 2.35, 12)), darkSteelMat);
  upperDrill.rotation.x = Math.PI / 2;
  upperDrill.position.set(0, 0.42, 1.38);
  headGroup.add(upperDrill);
  for (let r = 0; r < 6; r++) {
    const groove = new THREE.Mesh(
      mkG(new THREE.TorusGeometry(0.52 - r * 0.075, 0.042, 6, 14)),
      chromeSteelMat,
    );
    groove.position.set(0, 0.42, 0.48 + r * 0.32);
    headGroup.add(groove);
  }
  // Upper row of jagged metallic fangs
  for (const side of [-1, 1]) {
    for (let f = 0; f < 5; f++) {
      const fang = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.055, 0.32, 5)), chromeSteelMat);
      fang.rotation.x = Math.PI;
      fang.position.set(side * (0.36 - f * 0.06), 0.08, 0.58 + f * 0.24);
      headGroup.add(fang);
    }
  }

  // Two huge curved black ribbed horns flaring backward
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(
      mkG(new THREE.TorusGeometry(0.76, 0.16, 8, 18, Math.PI * 0.85)),
      darkSteelMat,
    );
    horn.position.set(side * 0.72, 0.78, -0.18);
    horn.rotation.y = side * Math.PI * 0.35;
    horn.rotation.x = -0.35;
    const hornTip = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.14, 0.78, 8)), chromeSteelMat);
    hornTip.position.set(side * 1.15, 0.95, 0.48);
    hornTip.rotation.x = Math.PI * 0.42;
    hornTip.rotation.z = side * -0.4;
    headGroup.add(horn, hornTip);
  }

  // Hinged Lower Jaw (swings open when eating/chomping!)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.04, 0.15);
  const lowerJaw = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.46, 1.78, 6)), darkSteelMat);
  lowerJaw.rotation.x = Math.PI / 2;
  lowerJaw.scale.set(1.0, 1.0, 0.55);
  lowerJaw.position.set(0, -0.14, 0.88);
  const throatGlow = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.24, 10, 10)), orangeGlowMat);
  throatGlow.position.set(0, 0.02, 0.36);
  jawGroup.add(lowerJaw, throatGlow);
  // Lower jagged fangs pointing up
  for (const side of [-1, 1]) {
    for (let f = 0; f < 5; f++) {
      const fang = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.052, 0.3, 5)), chromeSteelMat);
      fang.position.set(side * (0.31 - f * 0.052), 0.1, 0.48 + f * 0.22);
      jawGroup.add(fang);
    }
  }
  const jawMuzzle = new THREE.Object3D();
  jawMuzzle.position.set(0, 0.18, 1.95);
  jawGroup.add(jawMuzzle);
  headGroup.add(jawGroup);
  aimPivot.add(headGroup);

  // RIGHT ARM: Giant Crimson Hydraulic Housing + MASSIVE Spiral Silver-Steel Drill
  const drillArmGroup = new THREE.Group();
  drillArmGroup.position.set(1.88, 4.18, 0.1);
  const rForearm = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.18, 1.12, 1.48)), crimsonMat);
  rForearm.position.set(0.18, -0.45, 0.45);
  const rPipe = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.56, 0.08, 8, 16, Math.PI)), crimsonBrightMat);
  rPipe.rotation.y = Math.PI / 2;
  rPipe.position.set(0.75, -0.25, 0.55);
  drillArmGroup.add(rForearm, rPipe);

  const drillSpinGroup = new THREE.Group();
  drillSpinGroup.position.set(0.18, -0.45, 1.25);
  const mainDrillCone = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.95, 3.05, 18)), chromeSteelMat);
  mainDrillCone.rotation.x = Math.PI / 2;
  mainDrillCone.position.set(0, 0, 1.52);
  drillSpinGroup.add(mainDrillCone);
  // Heavy machined spiral bands along the massive steel drill
  for (let i = 0; i < 6; i++) {
    const band = new THREE.Mesh(
      mkG(new THREE.TorusGeometry(0.88 - i * 0.135, 0.07, 8, 18)),
      i % 2 === 0 ? darkSteelMat : chromeSteelMat,
    );
    band.position.set(0, 0, 0.28 + i * 0.46);
    drillSpinGroup.add(band);
  }
  const drillMuzzle = new THREE.Object3D();
  drillMuzzle.position.set(0, 0, 3.18);
  drillSpinGroup.add(drillMuzzle);
  drillArmGroup.add(drillSpinGroup);
  aimPivot.add(drillArmGroup);

  // LEFT ARM: Heavy Crimson Gauntlet + Spiked Articulated Pincer Claw
  const clawArmGroup = new THREE.Group();
  clawArmGroup.position.set(-1.82, 4.18, 0.12);
  const lUpper = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.92, 1.15, 0.96)), crimsonMat);
  lUpper.position.set(-0.08, -0.35, 0.28);
  const lGauntlet = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.56, 0.48, 1.38, 10)), crimsonBrightMat);
  lGauntlet.rotation.x = Math.PI / 2;
  lGauntlet.position.set(-0.1, -0.58, 1.08);
  const lGlow = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.42, 0.06, 8, 14)), redGlowMat);
  lGlow.position.set(-0.1, -0.58, 1.58);
  clawArmGroup.add(lUpper, lGauntlet, lGlow);

  // 3 articulated curved claw pincers + knuckle spikes
  for (let c = 0; c < 3; c++) {
    const ang = (c / 3) * Math.PI * 2 + 0.3;
    const finger = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.14, 0.85, 6)), crimsonMat);
    finger.position.set(
      -0.1 + Math.cos(ang) * 0.38,
      -0.58 + Math.sin(ang) * 0.38,
      1.95,
    );
    finger.rotation.x = Math.PI * 0.58;
    finger.rotation.z = -ang;
    const tip = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.08, 0.38, 5)), chromeSteelMat);
    tip.position.set(
      -0.1 + Math.cos(ang) * 0.26,
      -0.58 + Math.sin(ang) * 0.26,
      2.35,
    );
    tip.rotation.x = Math.PI * 0.4;
    clawArmGroup.add(finger, tip);
  }
  const clawMuzzle = new THREE.Object3D();
  clawMuzzle.position.set(-0.1, -0.58, 2.45);
  clawArmGroup.add(clawMuzzle);
  aimPivot.add(clawArmGroup);

  const gunArm = new THREE.Group();
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 4.35, 1.4);
  const muzzleFlash = new THREE.Mesh(
    mkG(new THREE.SphereGeometry(0.14, 8, 8)),
    redGlowMat,
  );
  muzzleFlash.visible = false;
  aimPivot.add(gunArm, muzzlePoint, muzzleFlash);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    jawGroup,
    jawMuzzle,
    drillArmGroup,
    drillSpinGroup,
    drillMuzzle,
    clawArmGroup,
    clawMuzzle,
    coreMuzzle,
    shoulderMuzzleL,
    shoulderMuzzleR,
    wingL,
    wingR,
    tailGroup,
    tailTipMuzzle,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Drillman (cost 400, limit 6): golden drill helmet + dual spinning wrist drills */
function buildDrillmanMesh(isGhost = false): UnitMeshBundle & {
  leftSpinner: THREE.Object3D;
  rightSpinner: THREE.Object3D;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkM = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot, gunArm);
  aimPivot.add(gunArm);

  const goldM = mkM({ color: 0xf59e0b, roughness: 0.28, metalness: 0.8 });
  const darkM = mkM({ color: 0x27272a, roughness: 0.45, metalness: 0.6 });
  const orangeM = mkM({ color: 0xea580c, roughness: 0.35, metalness: 0.55 });
  const glowM = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  disposables.push(glowM);

  const base = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.45, 0.52, 0.08, 16)), darkM);
  base.position.y = 0.04;
  group.add(base);

  // Reference match: sleek brown 3-piece suit w/ vest, mustard shirt & tie, golden cordless-drill head & long dark steel bit
  const brownSuitM = mkM({ color: 0x4a3425, roughness: 0.78, metalness: 0.05 });
  const vestM = mkM({ color: 0x624531, roughness: 0.76, metalness: 0.05 });
  const mustardM = mkM({ color: 0xd4a349, roughness: 0.62, metalness: 0.08 });
  const bitSteelM = mkM({ color: 0x334155, roughness: 0.25, metalness: 0.9 });
  const legG = mkG(new THREE.BoxGeometry(0.18, 0.56, 0.2));
  const legL = new THREE.Mesh(legG, brownSuitM);
  legL.position.set(-0.14, 0.32, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  const torso = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.54, 0.66, 0.32)), brownSuitM);
  torso.position.y = 0.92;
  torso.castShadow = !isGhost;
  const vest = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.28, 0.54, 0.04)), vestM);
  vest.position.set(0, 0.9, 0.16);
  const shirt = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.16, 0.22, 0.05)), mustardM);
  shirt.position.set(0, 1.15, 0.162);
  const tie = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.06, 0.32, 0.055)), vestM);
  tie.position.set(0, 1.04, 0.165);
  const headDome = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.28, 0.26, 0.42)), goldM);
  headDome.position.set(0, 1.44, -0.02);
  const chuck = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.085, 0.11, 0.18, 12)), darkM);
  chuck.rotation.x = Math.PI / 2;
  chuck.position.set(0, 1.44, 0.26);
  const headCone = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.045, 0.52, 8)), bitSteelM);
  headCone.rotation.x = Math.PI / 2;
  headCone.position.set(0, 1.44, 0.58);
  const visor = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.2, 0.05, 0.04)), glowM);
  visor.position.set(0, 1.44, 0.19);
  aimPivot.add(legL, legR, torso, vest, shirt, tie, headDome, chuck, headCone, visor);

  const armDrillG = mkG(new THREE.ConeGeometry(0.13, 0.52, 10));
  armDrillG.rotateX(Math.PI / 2);
  const leftSpinner = new THREE.Mesh(armDrillG, goldM);
  leftSpinner.position.set(-0.38, 1.0, 0.34);
  const rightSpinner = new THREE.Mesh(armDrillG, goldM);
  rightSpinner.position.set(0.38, 1.0, 0.34);
  gunArm.add(leftSpinner, rightSpinner);

  const muzzleFlash = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.12, 8, 8)), glowM);
  muzzleFlash.visible = false;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 1.0, 0.65);
  gunArm.add(muzzleFlash, muzzlePoint);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    leftSpinner,
    rightSpinner,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Speakerman — matches reference: wide dark-grey horizontal speaker head with white-ringed subwoofer, medium grey suit jacket, white shirt, black polka-dot tie, black gloved hands */
function buildSpeakermanMesh(isGhost = false): UnitMeshBundle {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkM = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot);
  aimPivot.add(gunArm);

  const jacketM = mkM({ color: 0x6c7076, roughness: 0.72, metalness: 0.06 });
  const pantsM = mkM({ color: 0x4f5359, roughness: 0.78 });
  const shirtM = mkM({ color: 0xf1f5f9, roughness: 0.62 });
  const btnM = mkM({ color: 0x1e2024, roughness: 0.45 });
  const beltM = mkM({ color: 0x111216, roughness: 0.48 });
  const buckleM = mkM({ color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });
  const gloveM = mkM({ color: 0x111216, roughness: 0.45, metalness: 0.15 });
  const speakerBodyM = mkM({ color: 0x494d53, roughness: 0.46, metalness: 0.28 });

  const tieTex = makePolkaDotTieTexture();
  const faceTex = makeSpeakermanFaceTexture();
  const tieM = new THREE.MeshStandardMaterial({
    map: tieTex,
    roughness: 0.55,
    ...(isGhost ? { transparent: true, opacity: 0.6 } : {}),
  });
  const faceM = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.42,
    metalness: 0.22,
    ...(isGhost ? { transparent: true, opacity: 0.65 } : {}),
  });
  const wooferGlowM = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  disposables.push(tieTex, faceTex, tieM, faceM, wooferGlowM);

  const base = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.45, 0.52, 0.07, 16)), beltM);
  base.position.y = 0.035;
  group.add(base);

  // Medium grey trousers + black shoes
  const legG = mkG(new THREE.BoxGeometry(0.16, 0.58, 0.18));
  const shoeG = mkG(new THREE.BoxGeometry(0.17, 0.08, 0.24));
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(legG, pantsM);
    leg.position.set(s * 0.13, 0.34, 0);
    leg.castShadow = !isGhost;
    const shoe = new THREE.Mesh(shoeG, gloveM);
    shoe.position.set(s * 0.13, 0.08, 0.03);
    aimPivot.add(leg, shoe);
  }

  // Waist belt + silver buckle
  const belt = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.46, 0.07, 0.28)), beltM);
  belt.position.set(0, 0.64, 0);
  const buckle = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.08, 0.06, 0.04)), buckleM);
  buckle.position.set(0, 0.64, 0.145);

  // Medium grey single-breasted suit jacket with white shirt, polka-dot tie & 2 dark buttons
  const torso = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.5, 0.62, 0.28)), jacketM);
  torso.position.y = 0.96;
  torso.castShadow = !isGhost;
  const shirt = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.2, 0.54, 0.04)), shirtM);
  shirt.position.set(0, 1.0, 0.135);
  const tie = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.075, 0.5, 0.05)), tieM);
  tie.position.set(0, 0.98, 0.148);
  const btnG = mkG(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 8)).rotateX(Math.PI / 2);
  for (const by of [0.85, 0.72]) {
    const btn = new THREE.Mesh(btnG, btnM);
    btn.position.set(-0.08, by, 0.146);
    aimPivot.add(btn);
  }
  const lapelG = mkG(new THREE.BoxGeometry(0.11, 0.34, 0.045));
  for (const s of [-1, 1]) {
    const lapel = new THREE.Mesh(lapelG, jacketM);
    lapel.position.set(s * 0.12, 1.08, 0.14);
    lapel.rotation.z = s * 0.22;
    aimPivot.add(lapel);
  }

  // Left arm in grey suit jacket with white cuff & black gloved hand
  const armL = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.15, 0.5, 0.16)), jacketM);
  armL.position.set(-0.33, 0.96, 0.02);
  armL.rotation.z = 0.1;
  const cuffL = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.12, 0.05, 0.13)), shirtM);
  cuffL.position.set(-0.36, 0.7, 0.03);
  const handL = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.11, 0.12, 0.11)), gloveM);
  handL.position.set(-0.37, 0.62, 0.04);

  // Wide horizontal rounded dark-grey speaker head with centered white-ringed subwoofer
  const neck = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 10)), beltM);
  neck.position.set(0, 1.3, 0);
  const headBox = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.68, 0.44, 0.34)), speakerBodyM);
  headBox.position.set(0, 1.52, 0.02);
  headBox.castShadow = !isGhost;
  const headFace = new THREE.Mesh(mkG(new THREE.PlaneGeometry(0.65, 0.41)), faceM);
  headFace.position.set(0, 1.52, 0.193);
  const wooferRing = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.14, 0.012, 8, 24)), shirtM);
  wooferRing.position.set(0, 1.52, 0.196);

  aimPivot.add(belt, buckle, torso, shirt, tie, armL, cuffL, handL, neck, headBox, headFace, wooferRing);

  // Right punching arm with chunky black-gloved fist (no gun — Speakerman punches!)
  const armR = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.16, 0.16, 0.46)), jacketM);
  armR.position.set(0.33, 1.06, 0.18);
  const cuffR = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.13, 0.13, 0.05)), shirtM);
  cuffR.position.set(0.33, 1.06, 0.4);
  const handR = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.18, 0.18, 0.2)), gloveM);
  handR.position.set(0.33, 1.06, 0.51);
  gunArm.add(armR, cuffR, handR);

  const muzzleFlash = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.14, 8, 8)), wooferGlowM);
  muzzleFlash.visible = false;
  muzzleFlash.position.set(0.33, 1.06, 0.64);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0.33, 1.06, 0.64);
  gunArm.add(muzzleFlash, muzzlePoint);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Large Speakerman — matches reference: tall vertical black speaker tower head (3 stacked drivers + 4 port rings), muscular white dress shirt (no jacket), burgundy tie, black trousers, belt with silver buckle, black gloved hands */
function buildLargeSpeakermanMesh(isGhost = false): UnitMeshBundle {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkM = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot);
  aimPivot.add(gunArm);

  const shirtM = mkM({ color: 0xeff2f6, roughness: 0.68, metalness: 0.04 });
  const trousersM = mkM({ color: 0x15171c, roughness: 0.78 });
  const beltM = mkM({ color: 0x0d0e12, roughness: 0.45 });
  const buckleM = mkM({ color: 0xd1d5db, roughness: 0.22, metalness: 0.85 });
  const burgundyTieM = mkM({ color: 0x6b1420, roughness: 0.52 });
  const gloveM = mkM({ color: 0x101115, roughness: 0.42, metalness: 0.18 });
  const towerM = mkM({ color: 0x16181d, roughness: 0.4, metalness: 0.35 });

  const faceTex = makeLargeSpeakermanFaceTexture();
  const faceM = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.36,
    metalness: 0.25,
    ...(isGhost ? { transparent: true, opacity: 0.68 } : {}),
  });
  const wooferGlowM = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  disposables.push(faceTex, faceM, wooferGlowM);

  const base = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.66, 0.76, 0.09, 20)), trousersM);
  base.position.y = 0.045;
  group.add(base);

  // Tall sturdy black trousers + black dress shoes
  const legG = mkG(new THREE.BoxGeometry(0.28, 1.04, 0.28));
  const shoeG = mkG(new THREE.BoxGeometry(0.28, 0.12, 0.4));
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(legG, trousersM);
    leg.position.set(s * 0.22, 0.56, 0);
    leg.castShadow = !isGhost;
    const shoe = new THREE.Mesh(shoeG, gloveM);
    shoe.position.set(s * 0.22, 0.1, 0.06);
    aimPivot.add(leg, shoe);
  }

  // Black waist belt with prominent silver buckle
  const belt = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.72, 0.1, 0.42)), beltM);
  belt.position.set(0, 1.08, 0);
  const buckle = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.14, 0.09, 0.06)), buckleM);
  buckle.position.set(0, 1.08, 0.22);

  // Broad muscular crisp WHITE button-up shirt (V-taper, NO jacket!) + deep burgundy tie
  const lowerTorso = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.68, 0.42, 0.38)), shirtM);
  lowerTorso.position.set(0, 1.32, 0);
  lowerTorso.castShadow = !isGhost;
  const upperTorso = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.0, 0.54, 0.44)), shirtM);
  upperTorso.position.set(0, 1.78, 0);
  upperTorso.castShadow = !isGhost;
  const tie = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.14, 0.66, 0.06)), burgundyTieM);
  tie.position.set(0, 1.66, 0.235);
  const tieTip = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.1, 0.14, 4)), burgundyTieM);
  tieTip.rotation.x = Math.PI;
  tieTip.rotation.y = Math.PI / 4;
  tieTip.position.set(0, 1.28, 0.235);

  // Tall vertical black speaker tower head (3 stacked drivers + 4 vertical port rings)
  const headBox = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.68, 1.02, 0.5)), towerM);
  headBox.position.set(0, 2.54, 0.02);
  headBox.castShadow = !isGhost;
  const headFace = new THREE.Mesh(mkG(new THREE.PlaneGeometry(0.64, 0.96)), faceM);
  headFace.position.set(0, 2.54, 0.273);
  // 3D subtle silver trim ring on the large bottom subwoofer for depth
  const mainRing = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.2, 0.015, 8, 24)), buckleM);
  mainRing.position.set(0, 2.34, 0.276);

  // Left long muscular arm in white shirt sleeve + white cuff + black gloved hand
  const armL = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.26, 0.96, 0.26)), shirtM);
  armL.position.set(-0.63, 1.54, 0.02);
  armL.rotation.z = 0.14;
  armL.castShadow = !isGhost;
  const cuffL = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.23, 0.09, 0.23)), shirtM);
  cuffL.position.set(-0.7, 1.04, 0.03);
  const fistL = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.22, 0.26, 0.22)), gloveM);
  fistL.position.set(-0.72, 0.88, 0.04);

  aimPivot.add(belt, buckle, lowerTorso, upperTorso, tie, tieTip, headBox, headFace, mainRing, armL, cuffL, fistL);

  // Right animated muscular arm in white shirt sleeve + black gloved fist (swings on heavy AOE slam!)
  const armR = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.26, 0.96, 0.26)), shirtM);
  armR.position.set(0.63, 1.54, 0.04);
  armR.rotation.z = -0.14;
  armR.castShadow = !isGhost;
  const cuffR = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.23, 0.09, 0.23)), shirtM);
  cuffR.position.set(0.7, 1.04, 0.06);
  const fistR = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.24, 0.28, 0.24)), gloveM);
  fistR.position.set(0.72, 0.88, 0.08);
  gunArm.add(armR, cuffR, fistR);

  const muzzleFlash = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.2, 8, 8)), wooferGlowM);
  muzzleFlash.visible = false;
  muzzleFlash.position.set(0.72, 0.96, 0.3);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 2.34, 0.34);
  gunArm.add(muzzleFlash, muzzlePoint);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Clockman (cost 1200, limit 5): golden clock head + time pistol + halo */
function buildClockmanMesh(isGhost = false): UnitMeshBundle & {
  spinner: THREE.Object3D;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkM = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot);
  aimPivot.add(gunArm);

  const goldM = mkM({ color: 0xfacc15, roughness: 0.22, metalness: 0.88 });
  const suitM = mkM({ color: 0x292524, roughness: 0.45, metalness: 0.45 });
  const faceM = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const cyanM = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  disposables.push(faceM, cyanM);

  const base = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.45, 0.52, 0.08, 16)), suitM);
  base.position.y = 0.04;
  group.add(base);

  // Reference match: charcoal trench suit, crisp white shirt & black tie, golden twin-bell Roman alarm clock head, compact jetpack w/ red gauge
  const clkDialTex = makeClockDialTexture();
  const clkDialMat = new THREE.MeshBasicMaterial({ map: clkDialTex });
  const shirtM = mkM({ color: 0xf8fafc, roughness: 0.65, metalness: 0.04 });
  const tieM = mkM({ color: 0x0f172a, roughness: 0.5, metalness: 0.1 });
  const jetGaugeM = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  disposables.push(clkDialTex, clkDialMat, jetGaugeM);
  const legG = mkG(new THREE.BoxGeometry(0.18, 0.58, 0.18));
  const legL = new THREE.Mesh(legG, suitM);
  legL.position.set(-0.14, 0.32, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  const torso = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.5, 0.64, 0.28)), suitM);
  torso.position.y = 0.92;
  torso.castShadow = !isGhost;
  const wShirt = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.2, 0.44, 0.04)), shirtM);
  wShirt.position.set(0, 0.98, 0.14);
  const bTie = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.06, 0.38, 0.05)), tieM);
  bTie.position.set(0, 0.95, 0.15);
  const headRim = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 22)), goldM);
  headRim.rotation.x = Math.PI / 2;
  headRim.position.set(0, 1.5, 0);
  const headFace = new THREE.Mesh(mkG(new THREE.CircleGeometry(0.25, 22)), clkDialMat);
  headFace.position.set(0, 1.5, 0.088);
  // Twin golden alarm bells + top handle arch
  for (const sx of [-1, 1]) {
    const bell = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), goldM);
    bell.position.set(sx * 0.22, 1.78, 0);
    bell.rotation.z = -sx * 0.45;
    aimPivot.add(bell);
  }
  const bellArch = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.22, 0.022, 6, 16, Math.PI)), goldM);
  bellArch.position.set(0, 1.76, 0);
  // Compact back jetpack w/ red pressure gauge
  const pack = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.42, 0.56, 0.18)), suitM);
  pack.position.set(0, 0.98, -0.22);
  const gauge = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.08, 0.18, 0.04)), jetGaugeM);
  gauge.position.set(-0.22, 0.98, -0.22);
  const spinner = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.38, 0.03, 6, 20)), goldM);
  spinner.position.set(0, 1.5, -0.14);
  aimPivot.add(legL, legR, torso, wShirt, bTie, headRim, headFace, bellArch, pack, gauge, spinner);

  const pistol = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.1, 0.14, 0.56)), cyanM);
  pistol.position.set(0.32, 0.98, 0.32);
  gunArm.add(pistol);

  const muzzleFlash = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.11, 8, 8)), cyanM);
  muzzleFlash.visible = false;
  muzzleFlash.position.set(0.32, 0.98, 0.62);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0.32, 0.98, 0.62);
  gunArm.add(muzzleFlash, muzzlePoint);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    spinner,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/** Build Upgraded Titan Clockman (cost 1.5M, limit 1): giant golden-white armored Titan with double spinning halo, stun claw, laser cannon, time pistol, and yellow flame core */
function buildUpgradedTitanClockmanMesh(isGhost = false): UnitMeshBundle & {
  haloGroup: THREE.Object3D;
  haloGroupOuter: THREE.Object3D;
  clockHandMin: THREE.Object3D;
  clockHandHr: THREE.Object3D;
  clawArm: THREE.Group;
  pistolMuzzle: THREE.Object3D;
  laserMuzzle: THREE.Object3D;
  coreMuzzle: THREE.Object3D;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const mkG = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const mkM = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      ...opts,
      ...(isGhost ? { transparent: true, opacity: 0.6, depthWrite: false } : {}),
    });
    disposables.push(m);
    return m;
  };
  const group = new THREE.Group();
  const aimPivot = new THREE.Group();
  const gunArm = new THREE.Group();
  group.add(aimPivot);
  aimPivot.add(gunArm);

  const goldM = mkM({ color: 0xfacc15, roughness: 0.18, metalness: 0.92 });
  const darkM = mkM({ color: 0x1c1917, roughness: 0.35, metalness: 0.72 });
  const whiteM = mkM({ color: 0xfefce8, roughness: 0.25, metalness: 0.45 });
  const glowGold = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const glowCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  disposables.push(glowGold, glowCyan);

  const base = new THREE.Mesh(mkG(new THREE.CylinderGeometry(1.55, 1.75, 0.16, 28)), darkM);
  base.position.y = 0.08;
  group.add(base);

  // Legs
  const legG = mkG(new THREE.BoxGeometry(0.62, 1.85, 0.62));
  const bootG = mkG(new THREE.BoxGeometry(0.74, 0.42, 0.98));
  for (const sx of [-0.56, 0.56]) {
    const leg = new THREE.Mesh(legG, darkM);
    leg.position.set(sx, 1.12, 0);
    leg.castShadow = !isGhost;
    const boot = new THREE.Mesh(bootG, goldM);
    boot.position.set(sx, 0.22, 0.16);
    aimPivot.add(leg, boot);
  }

  // Massive armored torso & yellow flame reactor core
  const torso = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.86, 1.98, 1.12)), darkM);
  torso.position.y = 2.95;
  torso.castShadow = !isGhost;
  const chestTrim = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.94, 1.56, 0.22)), goldM);
  chestTrim.position.set(0, 2.98, 0.54);
  const coreRing = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.46, 0.1, 10, 24)), goldM);
  coreRing.position.set(0, 2.98, 0.68);
  const coreOrb = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.38, 14, 14)), glowGold);
  coreOrb.position.set(0, 2.98, 0.68);
  const coreMuzzle = new THREE.Object3D();
  coreMuzzle.position.set(0, 2.98, 1.05);
  aimPivot.add(torso, chestTrim, coreRing, coreOrb, coreMuzzle);

  // Shoulder wing armor
  for (const sx of [-1.28, 1.28]) {
    const p = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.84, 0.78, 1.16)), goldM);
    p.position.set(sx, 3.68, 0);
    const wing = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.65, 0.28, 0.22)), whiteM);
    wing.position.set(sx * 1.48, 4.15, -0.45);
    wing.rotation.z = sx < 0 ? 0.42 : -0.42;
    aimPivot.add(p, wing);
  }

  // Grand Clock Head
  const headRim = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.76, 0.76, 0.42, 24)), goldM);
  headRim.rotation.x = Math.PI / 2;
  headRim.position.set(0, 4.72, 0.08);
  // Reference match: colossal radiant gold paladin armor, Gothic clock spire w/ dual dials, 6 golden energy wing-blades, hypnotic spiral head face
  const utcmSpiralTex = makeSpiralClockTexture();
  const utcmRomanTex = makeClockDialTexture();
  const utcmSpiralMat = new THREE.MeshBasicMaterial({ map: utcmSpiralTex, ...(isGhost ? { transparent: true, opacity: 0.7 } : {}) });
  const utcmRomanMat = new THREE.MeshBasicMaterial({ map: utcmRomanTex, ...(isGhost ? { transparent: true, opacity: 0.72 } : {}) });
  disposables.push(utcmSpiralTex, utcmRomanTex, utcmSpiralMat, utcmRomanMat);
  const headFace = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.62, 0.62, 0.44, 24)), utcmSpiralMat);
  headFace.rotation.x = Math.PI / 2;
  headFace.position.set(0, 4.72, 0.1);
  // Towering Gothic golden clock spire behind head w/ dual Roman dials
  const spireBase = new THREE.Mesh(mkG(new THREE.BoxGeometry(2.25, 3.85, 1.05)), goldM);
  spireBase.position.set(0, 5.8, -0.92);
  const spireRoof = new THREE.Mesh(mkG(new THREE.ConeGeometry(1.55, 1.85, 4)), goldM);
  spireRoof.position.set(0, 8.6, -0.92);
  spireRoof.rotation.y = Math.PI / 4;
  const mainSpireDial = new THREE.Mesh(mkG(new THREE.CircleGeometry(0.84, 24)), utcmRomanMat);
  mainSpireDial.position.set(0, 6.25, -0.38);
  const upperSpireDial = new THREE.Mesh(mkG(new THREE.CircleGeometry(0.45, 20)), utcmRomanMat);
  upperSpireDial.position.set(0, 7.65, -0.38);
  aimPivot.add(spireBase, spireRoof, mainSpireDial, upperSpireDial);
  // 6 radiant golden energy wing-blades (3 per side)
  for (const sx of [-1, 1]) {
    for (let w = 0; w < 3; w++) {
      const blade = new THREE.Mesh(mkG(new THREE.BoxGeometry(1.85, 0.46, 0.12)), glowGold);
      blade.position.set(sx * (2.15 + w * 0.45), 4.2 + w * 0.78, -0.78);
      blade.rotation.z = sx * (0.28 + w * 0.24);
      aimPivot.add(blade);
    }
  }
  const clockHandMin = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.06, 0.48, 0.06)), darkM);
  clockHandMin.position.set(0, 4.86, 0.34);
  const clockHandHr = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.08, 0.32, 0.06)), glowGold);
  clockHandHr.position.set(0, 4.78, 0.35);
  aimPivot.add(headRim, headFace, clockHandMin, clockHandHr);

  // Double spinning Time Halos behind head
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 4.72, -0.68);
  const innerHalo = new THREE.Mesh(mkG(new THREE.TorusGeometry(1.32, 0.1, 10, 32)), goldM);
  haloGroup.add(innerHalo);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.09, 0.28, 0.09)), glowGold);
    tick.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0);
    tick.rotation.z = a + Math.PI / 2;
    haloGroup.add(tick);
  }
  const haloGroupOuter = new THREE.Group();
  haloGroupOuter.position.set(0, 4.72, -0.82);
  const outerHalo = new THREE.Mesh(mkG(new THREE.TorusGeometry(1.98, 0.08, 10, 36)), glowCyan);
  haloGroupOuter.add(outerHalo);
  aimPivot.add(haloGroup, haloGroupOuter);

  // Left Arm: Heavy Stun Claw + Arm Laser Cannon
  const clawArm = new THREE.Group();
  clawArm.position.set(-1.38, 3.0, 0.18);
  const lUpper = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.56, 1.38, 0.56)), darkM);
  lUpper.position.set(0, -0.5, 0.2);
  const laserPod = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.24, 0.3, 1.38, 12)), goldM);
  laserPod.rotation.x = Math.PI / 2;
  laserPod.position.set(-0.18, -0.1, 0.95);
  const laserTip = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.2, 10, 10)), glowCyan);
  laserTip.position.set(-0.18, -0.1, 1.68);
  const clawGeo = mkG(new THREE.ConeGeometry(0.14, 0.85, 8));
  clawGeo.rotateX(Math.PI / 2);
  const c1 = new THREE.Mesh(clawGeo, glowGold);
  c1.position.set(-0.22, -0.78, 1.05);
  const c2 = new THREE.Mesh(clawGeo, glowGold);
  c2.position.set(0.22, -0.78, 1.05);
  const laserMuzzle = new THREE.Object3D();
  laserMuzzle.position.set(-0.18, -0.1, 1.72);
  clawArm.add(lUpper, laserPod, laserTip, c1, c2, laserMuzzle);
  aimPivot.add(clawArm);

  // Right Arm: Grand Time Pistol
  const rArm = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.56, 1.35, 0.56)), darkM);
  rArm.position.set(1.38, 2.75, 0.22);
  const pistol = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.36, 0.44, 1.68)), goldM);
  pistol.position.set(1.38, 2.86, 1.24);
  const barrel = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 12)), glowCyan);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(1.38, 2.86, 2.15);
  const pistolMuzzle = new THREE.Object3D();
  pistolMuzzle.position.set(1.38, 2.86, 2.5);
  gunArm.add(rArm, pistol, barrel, pistolMuzzle);

  const muzzleFlash = new THREE.Mesh(mkG(new THREE.SphereGeometry(0.24, 8, 8)), glowGold);
  muzzleFlash.visible = false;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(1.38, 2.86, 2.5);
  gunArm.add(muzzleFlash, muzzlePoint);

  return {
    group,
    aimPivot,
    gunArm,
    muzzleFlash,
    muzzlePoint,
    haloGroup,
    haloGroupOuter,
    clockHandMin,
    clockHandHr,
    clawArm,
    pistolMuzzle,
    laserMuzzle,
    coreMuzzle,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export class UnitManager {
  private scene: THREE.Scene;
  private pathCurve: THREE.CatmullRomCurve3;
  private pathSamples: THREE.Vector3[] = [];
  private exitPos = new THREE.Vector3(-13.2, 0, 12.8);
  private castlePos = new THREE.Vector3(13.0, 0, -12.8);
  private units: PlacedUnit[] = [];
  private clickHitMeshes: THREE.Mesh[] = [];
  private tracers: TracerBeam[] = [];
  private bombs: BombProjectile[] = [];
  private arrows: ArrowProjectile[] = [];
  private explosions: ExplosionEffect[] = [];
  private nextId = 1;
  private selectedUnitId: number | null = null;
  private onFireShot: () => void;
  private onUziShot: () => void;
  private onSniperShot: () => void;
  private onLaserShot: () => void;
  private onRocketLaunch: () => void;
  private onMinigunShot: () => void;
  private onCoreLaser: () => void;
  private onSpeakerPulse: () => void;
  private onEatBite: () => void;
  private onClawSlash: () => void;
  private onFlameShot: () => void;
  private onBlueCoreLaser: () => void;
  private onHammerSlam: () => void;
  private onHeliShot: () => void;
  private onTvStatic: () => void;
  private onArrowShot: () => void;
  private onGlassBonk: () => void;
  private onExplosion: (x: number, z: number) => void;

  private laserBeams: Array<{ mesh: THREE.Mesh; life: number; maxLife: number }> = [];
  private sonicRings: Array<{ mesh: THREE.Mesh; life: number; maxLife: number; radius: number }> = [];
  private clawSlashes: Array<{ group: THREE.Group; life: number; maxLife: number }> = [];
  private allies: AllyCameraman[] = [];
  private drillWalls: DrillWall[] = [];
  private flamePuffs: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    gravity: number;
    startScale: number;
    endScale: number;
    startColor: THREE.Color;
    endColor: THREE.Color;
    maxOpacity: number;
    life: number;
    maxLife: number;
    isDroplet: boolean;
  }> = [];
  private flamePools: Array<{
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    radius: number;
  }> = [];
  private flamePoolGeo = new THREE.CircleGeometry(1, 20);
  private flameColorCoreA = new THREE.Color(0xfef9c3);
  private flameColorCoreB = new THREE.Color(0xfb923c);
  private flameColorFireA = new THREE.Color(0xf97316);
  private flameColorFireB = new THREE.Color(0xb91c1c);
  private flameColorSmokeA = new THREE.Color(0x572011);
  private flameColorSmokeB = new THREE.Color(0x1f1b1a);
  private flameColorDropA = new THREE.Color(0xfef08a);
  private flameColorDropB = new THREE.Color(0xea580c);
  private redFlameCoreA = new THREE.Color(0xffe4e6);
  private redFlameCoreB = new THREE.Color(0xff1e42);
  private redFlameFireA = new THREE.Color(0xff0033);
  private redFlameFireB = new THREE.Color(0x7f1d1d);
  private redFlameSmokeA = new THREE.Color(0x4c0519);
  private redFlameSmokeB = new THREE.Color(0x1c060c);
  private redFlameDropA = new THREE.Color(0xff4d6d);
  private redFlameDropB = new THREE.Color(0xbe123c);

  private rangeRingGeoCache = new Map<number, THREE.RingGeometry>();
  private rangeFillGeoCache = new Map<number, THREE.CircleGeometry>();
  private clickHitGeo = new THREE.CylinderGeometry(0.58, 0.58, 1.9, 12);
  private titanClickHitGeo = new THREE.CylinderGeometry(1.25, 1.25, 4.9, 12);
  private invisibleMat = new THREE.MeshBasicMaterial({ visible: false });

  // Shared bomb, arrow & explosion geometries/materials
  private bombBodyGeo = new THREE.SphereGeometry(0.18, 12, 12);
  private bombFuseGeo = new THREE.SphereGeometry(0.08, 8, 8);
  private bombBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    metalness: 0.65,
    roughness: 0.35,
  });
  private bombFuseMat = new THREE.MeshBasicMaterial({ color: 0xff453a });
  private arrowShaftGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.82, 6);
  private arrowHeadGeo = new THREE.ConeGeometry(0.055, 0.16, 6);
  private arrowFletchGeo = new THREE.BoxGeometry(0.09, 0.16, 0.02);
  private arrowWoodMat = new THREE.MeshStandardMaterial({
    color: 0xb4783c,
    roughness: 0.6,
  });
  private arrowSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    metalness: 0.88,
    roughness: 0.22,
  });
  private arrowFletchMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  private expSphereGeo = new THREE.SphereGeometry(1, 16, 12);
  private expRingGeo = new THREE.RingGeometry(0.76, 1.0, 40);
  private coreBeamGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 8);
  private flamePuffGeo = new THREE.SphereGeometry(0.24, 8, 8);

  private _muzzleWorld = new THREE.Vector3();

  constructor(
    scene: THREE.Scene,
    pathCurve: THREE.CatmullRomCurve3,
    onFireShot: () => void,
    onUziShot: () => void,
    onSniperShot: () => void,
    onLaserShot: () => void,
    onRocketLaunch: () => void,
    onMinigunShot: () => void,
    onCoreLaser: () => void,
    onSpeakerPulse: () => void,
    onEatBite: () => void,
    onClawSlash: () => void,
    onFlameShot: () => void,
    onBlueCoreLaser: () => void,
    onHammerSlam: () => void,
    onHeliShot: () => void,
    onTvStatic: () => void,
    onArrowShot: () => void,
    onGlassBonk: () => void,
    onExplosion: (x: number, z: number) => void,
  ) {
    this.scene = scene;
    this.pathCurve = pathCurve;
    this.onFireShot = onFireShot;
    this.onUziShot = onUziShot;
    this.onSniperShot = onSniperShot;
    this.onLaserShot = onLaserShot;
    this.onRocketLaunch = onRocketLaunch;
    this.onMinigunShot = onMinigunShot;
    this.onCoreLaser = onCoreLaser;
    this.onSpeakerPulse = onSpeakerPulse;
    this.onEatBite = onEatBite;
    this.onClawSlash = onClawSlash;
    this.onFlameShot = onFlameShot;
    this.onBlueCoreLaser = onBlueCoreLaser;
    this.onHammerSlam = onHammerSlam;
    this.onHeliShot = onHeliShot;
    this.onTvStatic = onTvStatic;
    this.onArrowShot = onArrowShot;
    this.onGlassBonk = onGlassBonk;
    this.onExplosion = onExplosion;
    this.expRingGeo.rotateX(-Math.PI / 2);
    this.flamePoolGeo.rotateX(-Math.PI / 2);
    this.arrowShaftGeo.rotateX(Math.PI / 2);
    this.arrowHeadGeo.rotateX(Math.PI / 2);
    this.coreBeamGeo.rotateX(Math.PI / 2);

    this.setPathCurve(pathCurve);
  }

  public setPathCurve(
    curve: THREE.CatmullRomCurve3,
    exitPos?: THREE.Vector3,
    castlePos?: THREE.Vector3,
  ): void {
    this.pathCurve = curve;
    this.pathSamples = [];
    const samples = 180;
    for (let i = 0; i <= samples; i++) {
      this.pathSamples.push(this.pathCurve.getPointAt(i / samples));
    }
    if (exitPos) {
      this.exitPos.copy(exitPos);
    } else {
      this.exitPos.copy(this.pathCurve.getPointAt(0));
    }
    if (castlePos) {
      this.castlePos.copy(castlePos);
    } else {
      this.castlePos.copy(this.pathCurve.getPointAt(1));
    }
  }

  private getRangeRingGeo(rangeMeters: number): THREE.RingGeometry {
    let geo = this.rangeRingGeoCache.get(rangeMeters);
    if (!geo) {
      const r = getWorldRange(rangeMeters);
      geo = new THREE.RingGeometry(r - 0.14, r, 72);
      geo.rotateX(-Math.PI / 2);
      this.rangeRingGeoCache.set(rangeMeters, geo);
    }
    return geo;
  }

  private getRangeFillGeo(rangeMeters: number): THREE.CircleGeometry {
    let geo = this.rangeFillGeoCache.get(rangeMeters);
    if (!geo) {
      const r = getWorldRange(rangeMeters);
      geo = new THREE.CircleGeometry(r - 0.14, 72);
      geo.rotateX(-Math.PI / 2);
      this.rangeFillGeoCache.set(rangeMeters, geo);
    }
    return geo;
  }

  /** Validate whether a unit can stand at (x, z) on the square Klocek */
  public canPlaceAt(x: number, z: number): boolean {
    const margin = 0.72;
    if (
      Math.abs(x) > HERO_BLOCK.halfW - margin ||
      Math.abs(z) > HERO_BLOCK.halfD - margin
    ) {
      return false;
    }

    // Keep clear of the dynamic blocked Exit and Castle positions
    if (Math.hypot(x - this.exitPos.x, z - this.exitPos.z) < 1.6) return false;
    if (Math.hypot(x - this.castlePos.x, z - this.castlePos.z) < 1.8) return false;

    const pathClearance = 1.15;
    for (let i = 0; i < this.pathSamples.length; i++) {
      const p = this.pathSamples[i];
      if (Math.hypot(x - p.x, z - p.z) < pathClearance) {
        return false;
      }
    }

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (Math.hypot(x - u.x, z - u.z) < 1.05) {
        return false;
      }
    }

    return true;
  }

  public placeUnit(type: UnitTypeId, x: number, z: number): PlacedUnit {
    const def = UNIT_DEFINITIONS[type];
    const id = this.nextId++;
    const built = buildUnitMesh(type, false);

    built.group.position.set(x, HERO_BLOCK.height, z);
    this.scene.add(built.group);

    // Translucent filled range circle + crisp outer ring showing exact reach
    const accent =
      type === 'homeless'
        ? 0xa855f7
        : type === 'grenadier'
          ? 0xfb923c
          : type === 'archer'
            ? 0xf59e0b
            : type === 'uzi'
              ? 0x10b981
              : type === 'sniper'
                ? 0xf43f5e
                : type === 'scientist'
                  ? 0x06b6d4
                  : type === 'rpg'
                    ? 0xef4444
                    : type === 'miniguner'
                      ? 0xeab308
                      : type === 'titan_speakerman'
                        ? 0xe11d48
                        : type === 'flamethrower'
                          ? 0xf97316
                          : type === 'titan_cameraman'
                            ? 0x0ea5e9
                            : type === 'tv_man'
                              ? 0xc026d3
                              : type === 'upgraded_titan_cameraman'
                                ? 0x00e5ff
                                : type === 'santa_tv_man'
                                  ? 0xfbbf24
                                  : type === 'titan_tv_man'
                                    ? 0xd946ef
                                    : type === 'cameraman'
                                      ? 0x38bdf8
                                      : type === 'upgraded_titan_speakerman'
                                        ? 0xff1e42
                                        : type === 'upgraded_titan_tv_man'
                                          ? 0xe879f9
                                          : type === 'small_camera_base'
                                            ? 0x22d3ee
                                            : type === 'titan_clockman'
                                              ? 0xfacc15
                                              : type === 'titan_drillman'
                                                ? 0xf97316
                                                : type === 'drillman'
                                                  ? 0xf59e0b
                                                  : type === 'speakerman' || type === 'large_speakerman'
                                                    ? 0xef4444
                                                    : type === 'clockman'
                                                      ? 0xfacc15
                                                      : type === 'upgraded_titan_clockman'
                                                        ? 0xfef08a
                                                        : type === 'upgraded_titan_drillman'
                                                          ? 0xff1e42
                                                          : 0x38bdf8;
    const rangeGroup = new THREE.Group();
    rangeGroup.position.set(0, 0.03, 0);

    const rangeFillMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const rangeFill = new THREE.Mesh(this.getRangeFillGeo(def.range), rangeFillMat);
    rangeGroup.add(rangeFill);

    const rangeRingMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const rangeRing = new THREE.Mesh(this.getRangeRingGeo(def.range), rangeRingMat);
    rangeGroup.add(rangeRing);

    // Extra inner rings for Titan Speakerman showing eat (30 m), speakers (12 m), and claw (10 m)
    if (type === 'titan_speakerman') {
      const eatRing = new THREE.Mesh(this.getRangeRingGeo(30), rangeRingMat);
      eatRing.position.y = 0.01;
      const speakRing = new THREE.Mesh(this.getRangeRingGeo(12), rangeRingMat);
      speakRing.position.y = 0.015;
      const clawRing = new THREE.Mesh(this.getRangeRingGeo(10), rangeRingMat);
      clawRing.position.y = 0.02;
      rangeGroup.add(eatRing, speakRing, clawRing);
    }

    // Extra inner rings for Titan Cameraman showing helicopter (20 m) and hammer (12 m)
    if (type === 'titan_cameraman') {
      const heliRing = new THREE.Mesh(this.getRangeRingGeo(20), rangeRingMat);
      heliRing.position.y = 0.012;
      const hammerRing = new THREE.Mesh(this.getRangeRingGeo(12), rangeRingMat);
      hammerRing.position.y = 0.018;
      rangeGroup.add(heliRing, hammerRing);
    }

    // Extra inner ring for Upgraded Titan Cameraman showing hammer (20 m)
    if (type === 'upgraded_titan_cameraman') {
      const hammerRing = new THREE.Mesh(this.getRangeRingGeo(20), rangeRingMat);
      hammerRing.position.y = 0.015;
      rangeGroup.add(hammerRing);
    }

    // Extra inner ring for Titan TV Man showing claw (20 m)
    if (type === 'titan_tv_man') {
      const clawRing = new THREE.Mesh(this.getRangeRingGeo(20), rangeRingMat);
      clawRing.position.y = 0.015;
      rangeGroup.add(clawRing);
    }

    // Extra inner rings for Upgraded Titan Speakerman showing speakers (25 m) and red flame core (15 m)
    if (type === 'upgraded_titan_speakerman') {
      const speakRing = new THREE.Mesh(this.getRangeRingGeo(25), rangeRingMat);
      speakRing.position.y = 0.012;
      const coreRing = new THREE.Mesh(this.getRangeRingGeo(15), rangeRingMat);
      coreRing.position.y = 0.018;
      rangeGroup.add(speakRing, coreRing);
    }

    // Extra inner rings for Upgraded Titan TV Man showing screens (35 m) and pink claws (20 m)
    if (type === 'upgraded_titan_tv_man') {
      const scrRing = new THREE.Mesh(this.getRangeRingGeo(35), rangeRingMat);
      scrRing.position.y = 0.012;
      const clawRing = new THREE.Mesh(this.getRangeRingGeo(20), rangeRingMat);
      clawRing.position.y = 0.018;
      rangeGroup.add(scrRing, clawRing);
    }

    // Extra inner rings for Titan Clockman showing sword (45 m), halo (15 m), and fire core (12 m)
    if (type === 'titan_clockman') {
      const swordRing = new THREE.Mesh(this.getRangeRingGeo(45), rangeRingMat);
      swordRing.position.y = 0.01;
      const haloRing = new THREE.Mesh(this.getRangeRingGeo(15), rangeRingMat);
      haloRing.position.y = 0.015;
      const coreRing = new THREE.Mesh(this.getRangeRingGeo(12), rangeRingMat);
      coreRing.position.y = 0.02;
      rangeGroup.add(swordRing, haloRing, coreRing);
    }

    // Extra inner rings for Titan DrillMan showing drills (45 m) and seismic quake (15 m)
    if (type === 'titan_drillman') {
      const drillRing = new THREE.Mesh(this.getRangeRingGeo(45), rangeRingMat);
      drillRing.position.y = 0.01;
      const quakeRing = new THREE.Mesh(this.getRangeRingGeo(15), rangeRingMat);
      quakeRing.position.y = 0.016;
      rangeGroup.add(drillRing, quakeRing);
    }

    // Extra inner rings for Upgraded Titan Clockman (halo 45m, laser 30m, core 15m, claw 12m)
    if (type === 'upgraded_titan_clockman') {
      const hRing = new THREE.Mesh(this.getRangeRingGeo(45), rangeRingMat);
      hRing.position.y = 0.008;
      const lRing = new THREE.Mesh(this.getRangeRingGeo(30), rangeRingMat);
      lRing.position.y = 0.012;
      const fRing = new THREE.Mesh(this.getRangeRingGeo(15), rangeRingMat);
      fRing.position.y = 0.016;
      const cRing = new THREE.Mesh(this.getRangeRingGeo(12), rangeRingMat);
      cRing.position.y = 0.02;
      rangeGroup.add(hRing, lRing, fRing, cRing);
    }

    // Extra inner rings for Upgraded Titan Drillman (wings 34m, tail 26m, jaw eat 18m, claw 16m)
    if (type === 'upgraded_titan_drillman') {
      const wRing = new THREE.Mesh(this.getRangeRingGeo(34), rangeRingMat);
      wRing.position.y = 0.008;
      const tRing = new THREE.Mesh(this.getRangeRingGeo(26), rangeRingMat);
      tRing.position.y = 0.012;
      const jRing = new THREE.Mesh(this.getRangeRingGeo(18), rangeRingMat);
      jRing.position.y = 0.016;
      const cRing = new THREE.Mesh(this.getRangeRingGeo(16), rangeRingMat);
      cRing.position.y = 0.02;
      rangeGroup.add(wRing, tRing, jRing, cRing);
    }

    // Extra inner ring for Drillman / Speakerman / Clockman / Large Speakerman AOE slow pulse
    if (type === 'drillman' || type === 'speakerman' || type === 'clockman' || type === 'large_speakerman') {
      const innerR = type === 'drillman' ? 12 : type === 'speakerman' ? 22 : type === 'large_speakerman' ? 16 : 20;
      const iRing = new THREE.Mesh(this.getRangeRingGeo(innerR), rangeRingMat);
      iRing.position.y = 0.014;
      rangeGroup.add(iRing);
    }

    rangeGroup.scale.setScalar(getLevelRangeMult(type, 1));
    rangeGroup.visible = false;
    built.group.add(rangeGroup);

    const isTitan = type === 'titan_speakerman';
    const isGiant =
      isTitan ||
      type === 'titan_cameraman' ||
      type === 'upgraded_titan_cameraman' ||
      type === 'titan_tv_man' ||
      type === 'upgraded_titan_speakerman' ||
      type === 'upgraded_titan_tv_man' ||
      type === 'titan_clockman' ||
      type === 'titan_drillman' ||
      type === 'upgraded_titan_clockman' ||
      type === 'upgraded_titan_drillman';
    // Golden Trio Synergy aura ring under Titans when all 3 Titan families are within 20 m
    let synergyRing: THREE.Mesh | undefined;
    let synergyRingMat: THREE.MeshBasicMaterial | undefined;
    if (isGiant) {
      synergyRingMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      synergyRing = new THREE.Mesh(this.getRangeRingGeo(3.6), synergyRingMat);
      synergyRing.position.y = 0.055;
      synergyRing.visible = false;
      built.group.add(synergyRing);
    }

    const clickHit = new THREE.Mesh(
      isGiant ? this.titanClickHitGeo : this.clickHitGeo,
      this.invisibleMat,
    );
    clickHit.position.set(0, isGiant ? 2.4 : 0.9, 0);
    clickHit.userData = { unitId: id };
    built.group.add(clickHit);
    this.clickHitMeshes.push(clickHit);

    let turret: SpawnedTurret | undefined;
    if (type === 'scientist') {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.pathSamples.length; i++) {
        const p = this.pathSamples[i];
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const tp = this.pathSamples[bestIdx];
      const tan = this.pathCurve.getTangentAt(
        bestIdx / Math.max(1, this.pathSamples.length - 1),
      );
      const baseYaw = Math.atan2(-tan.x, -tan.z);
      turret = buildRoadTurret(
        tp.x,
        tp.z,
        baseYaw,
        def.turretMaxHp ?? 3000,
        def.turretRespawnSec ?? 30,
      );
      this.scene.add(turret.root);
    }

    let titan: TitanState | undefined;
    if (isTitan) {
      const jaws = buildEatJawVfx();
      this.scene.add(jaws.group);
      titan = {
        speakerCooldown: 0.25,
        clawCooldown: 0.4,
        clawSwing: 0,
        eatCooldown: 0.5,
        eatActiveTimer: 0,
        eatTickTimer: 0,
        eatTargetId: null,
        jawPhase: 0,
        eatJawGroup: jaws.group,
        upperJaw: jaws.upperJaw,
        lowerJaw: jaws.lowerJaw,
      };
    }

    let titanCam: TitanCameramanState | undefined;
    if (type === 'titan_cameraman') {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.pathSamples.length; i++) {
        const p = this.pathSamples[i];
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const dropT = Math.max(0.05, Math.min(0.95, bestIdx / Math.max(1, this.pathSamples.length - 1)));
      const heli = buildCompanionHeli();
      const heliX = THREE.MathUtils.clamp(x + 2.3, -13.4, 13.4);
      const heliZ = THREE.MathUtils.clamp(z - 0.8, -13.4, 13.4);
      const heliY = HERO_BLOCK.height + 4.4;
      heli.root.position.set(heliX, heliY, heliZ);
      this.scene.add(heli.root);
      titanCam = {
        hammerCooldown: 0.4,
        hammerSwing: 0,
        dropCooldown: 1.2, // first squad deploys right after arrival, then every 60 s
        pendingDropCount: 0,
        dropStaggerTimer: 0,
        dropT,
        heliRoot: heli.root,
        heliPivot: heli.pivot,
        mainRotor: heli.mainRotor,
        tailRotor: heli.tailRotor,
        heliMuzzle: heli.muzzlePoint,
        heliFlash: heli.muzzleFlash,
        heliCooldown: 0.25,
        heliFlashTimer: 0,
        heliYaw: 0,
        heliX,
        heliY,
        heliZ,
        heliPhase: Math.random() * Math.PI * 2,
        disposeHeli: heli.dispose,
      };
    }

    let tvMan: TvManState | undefined;
    if (type === 'tv_man' && 'screenBeam' in built) {
      tvMan = {
        soundCooldown: 0,
        ringCooldown: 0,
        screenBeam: (built as { screenBeam: THREE.Mesh }).screenBeam,
      };
    }

    let upgradedCam: UpgradedTitanCameramanState | undefined;
    if (type === 'upgraded_titan_cameraman' && 'leftMuzzle' in built) {
      const b = built as unknown as {
        leftMuzzle: THREE.Object3D;
        rightMuzzle: THREE.Object3D;
        tvBeamLeft: THREE.Mesh;
        tvBeamRight: THREE.Mesh;
      };
      upgradedCam = {
        hammerCooldown: 0.5,
        hammerSwing: 0,
        leftLaserCooldown: 0.05,
        rightLaserCooldown: 0.1,
        tvRingCooldown: 0.25,
        leftMuzzle: b.leftMuzzle,
        rightMuzzle: b.rightMuzzle,
        tvBeamLeft: b.tvBeamLeft,
        tvBeamRight: b.tvBeamRight,
      };
    }

    let titanTv: TitanTvManState | undefined;
    if (type === 'titan_tv_man' && 'screenBeam' in built) {
      titanTv = {
        tvCooldown: 0.07,
        tvRingCooldown: 0.35,
        tvSoundCooldown: 0,
        clawCooldown: 0.6,
        clawSwing: 0,
        screenBeam: (built as unknown as { screenBeam: THREE.Mesh }).screenBeam,
      };
    }

    let upgradedSpeaker: UpgradedTitanSpeakermanState | undefined;
    if (type === 'upgraded_titan_speakerman' && 'coreMuzzle' in built) {
      const b = built as unknown as {
        leftMuzzle: THREE.Object3D;
        rightMuzzle: THREE.Object3D;
        coreMuzzle: THREE.Object3D;
      };
      upgradedSpeaker = {
        speakerCooldown: 0.1,
        speakerRingCooldown: 0.25,
        coreCooldown: 0.1,
        coreSoundCooldown: 0,
        leftCannonCooldown: 0.08,
        rightCannonCooldown: 0.18,
        leftMuzzle: b.leftMuzzle,
        rightMuzzle: b.rightMuzzle,
        coreMuzzle: b.coreMuzzle,
      };
    }

    let upgradedTv: UpgradedTitanTvManState | undefined;
    if (type === 'upgraded_titan_tv_man' && 'coreBeamMesh' in built) {
      const b = built as unknown as {
        screenBeam: THREE.Mesh;
        coreBeamMesh: THREE.Mesh;
        coreMuzzle: THREE.Object3D;
        orbMuzzle: THREE.Object3D;
        orbMesh: THREE.Mesh;
        jetFlameLeft: THREE.Mesh;
        jetFlameRight: THREE.Mesh;
      };
      this.scene.add(b.coreBeamMesh);
      upgradedTv = {
        screenCooldown: 0.1,
        screenRingCooldown: 0.3,
        screenSoundCooldown: 0,
        coreCooldown: 0.1,
        clawCooldown: 0.5,
        clawSwing: 0,
        orbCharge: 0,
        orbMuzzle: b.orbMuzzle,
        orbMesh: b.orbMesh,
        coreBeamMesh: b.coreBeamMesh,
        coreMuzzle: b.coreMuzzle,
        screenBeam: b.screenBeam,
        jetFlameLeft: b.jetFlameLeft,
        jetFlameRight: b.jetFlameRight,
      };
    }

    let camBase: SmallCameraBaseState | undefined;
    if (type === 'small_camera_base' && 'hoverBody' in built) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.pathSamples.length; i++) {
        const p = this.pathSamples[i];
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const dropT = Math.max(
        0.05,
        Math.min(0.95, bestIdx / Math.max(1, this.pathSamples.length - 1)),
      );
      const b = built as unknown as {
        hoverBody: THREE.Group;
        rotorL: THREE.Object3D;
        rotorR: THREE.Object3D;
        beaconMat: THREE.MeshBasicMaterial;
      };
      camBase = {
        dropT,
        camTimer: 1.0, // first 3 Cameramen arrive quickly, then every 5 s
        speakerTimer: 30.0,
        tvTimer: 60.0,
        pendingQueue: [],
        staggerTimer: 0,
        hoverPhase: Math.random() * Math.PI * 2,
        hoverBody: b.hoverBody,
        rotorL: b.rotorL,
        rotorR: b.rotorR,
        beaconMat: b.beaconMat,
      };
    }

    let titanClock: TitanClockmanState | undefined;
    if (type === 'titan_clockman' && 'haloGroup' in built) {
      const b = built as unknown as {
        haloGroup: THREE.Object3D;
        clockHandMin: THREE.Object3D;
        clockHandHr: THREE.Object3D;
        swordArm: THREE.Group;
        pistolMuzzle: THREE.Object3D;
        coreMuzzle: THREE.Object3D;
      };
      titanClock = {
        haloCooldown: 0.1,
        haloRingCooldown: 0.3,
        swordCooldown: 0.4,
        swordSwing: 0,
        pistolCooldown: 0.25,
        coreCooldown: 0.25,
        coreSoundCooldown: 0,
        haloGroup: b.haloGroup,
        clockHandMin: b.clockHandMin,
        clockHandHr: b.clockHandHr,
        swordArm: b.swordArm,
        pistolMuzzle: b.pistolMuzzle,
        coreMuzzle: b.coreMuzzle,
      };
    }

    let titanDrill: TitanDrillmanState | undefined;
    if (type === 'titan_drillman' && 'drillL' in built) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.pathSamples.length; i++) {
        const p = this.pathSamples[i];
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const dropT = Math.max(
        0.08,
        Math.min(0.92, bestIdx / Math.max(1, this.pathSamples.length - 1)),
      );
      const b = built as unknown as {
        drillL: THREE.Object3D;
        drillR: THREE.Object3D;
        drillMuzzleL: THREE.Object3D;
        drillMuzzleR: THREE.Object3D;
        coreMuzzle: THREE.Object3D;
      };
      titanDrill = {
        drillCooldown: 0.1,
        quakeCooldown: 0.25,
        quakeRingCooldown: 0.35,
        coreCooldown: 0.1,
        wallTimer: 1.0, // first Drill Wall spawns right after arrival, then every 60 s up to 4 max
        dropT,
        drillL: b.drillL,
        drillR: b.drillR,
        drillMuzzleL: b.drillMuzzleL,
        drillMuzzleR: b.drillMuzzleR,
        coreMuzzle: b.coreMuzzle,
      };
    }

    let smallSpecial: SmallUnitSpecialState | undefined;
    if (type === 'drillman' || type === 'speakerman' || type === 'clockman' || type === 'large_speakerman') {
      const b = built as unknown as {
        leftSpinner?: THREE.Object3D;
        rightSpinner?: THREE.Object3D;
      };
      smallSpecial = {
        secondaryCooldown: 0.35,
        ringCooldown: 0.4,
        leftSpinner: b.leftSpinner,
        rightSpinner: b.rightSpinner,
      };
    }

    let upgradedDrill: UpgradedTitanDrillmanState | undefined;
    if (type === 'upgraded_titan_drillman' && 'jawGroup' in built) {
      const b = built as unknown as {
        jawGroup: THREE.Group;
        jawMuzzle: THREE.Object3D;
        drillArmGroup: THREE.Group;
        drillSpinGroup: THREE.Object3D;
        drillMuzzle: THREE.Object3D;
        clawArmGroup: THREE.Group;
        clawMuzzle: THREE.Object3D;
        coreMuzzle: THREE.Object3D;
        shoulderMuzzleL: THREE.Object3D;
        shoulderMuzzleR: THREE.Object3D;
        wingL: THREE.Group;
        wingR: THREE.Group;
        tailGroup: THREE.Group;
        tailTipMuzzle: THREE.Object3D;
      };
      upgradedDrill = {
        biteCooldown: 0.5,
        jawAnim: 0,
        drillCooldown: 0.1,
        drillThrust: 0,
        clawCooldown: 0.8,
        clawSwing: 0,
        coreCooldown: 0.15,
        corePulseCooldown: 0.4,
        spikeCooldown: 0.35,
        wingCooldown: 0.4,
        wingFlap: 0,
        wingRingCooldown: 0.45,
        tailCooldown: 0.3,
        tailWhip: 0,
        jawGroup: b.jawGroup,
        jawMuzzle: b.jawMuzzle,
        drillArmGroup: b.drillArmGroup,
        drillSpinGroup: b.drillSpinGroup,
        drillMuzzle: b.drillMuzzle,
        clawArmGroup: b.clawArmGroup,
        clawMuzzle: b.clawMuzzle,
        coreMuzzle: b.coreMuzzle,
        shoulderMuzzleL: b.shoulderMuzzleL,
        shoulderMuzzleR: b.shoulderMuzzleR,
        wingL: b.wingL,
        wingR: b.wingR,
        tailGroup: b.tailGroup,
        tailTipMuzzle: b.tailTipMuzzle,
      };
    }

    let upgradedClock: UpgradedTitanClockmanState | undefined;
    if (type === 'upgraded_titan_clockman' && 'haloGroupOuter' in built) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.pathSamples.length; i++) {
        const p = this.pathSamples[i];
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const dropT = Math.max(
        0.08,
        Math.min(0.92, bestIdx / Math.max(1, this.pathSamples.length - 1)),
      );
      const b = built as unknown as {
        haloGroup: THREE.Object3D;
        haloGroupOuter: THREE.Object3D;
        clockHandMin: THREE.Object3D;
        clockHandHr: THREE.Object3D;
        clawArm: THREE.Group;
        pistolMuzzle: THREE.Object3D;
        laserMuzzle: THREE.Object3D;
        coreMuzzle: THREE.Object3D;
      };
      upgradedClock = {
        pistolCooldown: 0.25,
        haloCooldown: 0.2,
        haloRingCooldown: 0.4,
        coreCooldown: 0.15,
        coreSoundCooldown: 0,
        clawCooldown: 0.5,
        clawSwing: 0,
        laserCooldown: 0.2,
        wallTimer: 1.0,
        dropT,
        haloGroup: b.haloGroup,
        haloGroupOuter: b.haloGroupOuter,
        clockHandMin: b.clockHandMin,
        clockHandHr: b.clockHandHr,
        clawArm: b.clawArm,
        pistolMuzzle: b.pistolMuzzle,
        laserMuzzle: b.laserMuzzle,
        coreMuzzle: b.coreMuzzle,
      };
    }

    const unit: PlacedUnit = {
      id,
      type,
      x,
      z,
      yaw: 0,
      cooldown: 0.18,
      recoil: 0,
      flashTimer: 0,
      group: built.group,
      aimPivot: built.aimPivot,
      gunArm: built.gunArm,
      muzzleFlash: built.muzzleFlash,
      muzzlePoint: built.muzzlePoint,
      rangeGroup,
      rangeRingMat,
      rangeFillMat,
      clickHit,
      turret,
      spinner: built.spinner,
      titan,
      titanCam,
      tvMan,
      upgradedCam,
      titanTv,
      upgradedSpeaker,
      upgradedTv,
      camBase,
      titanClock,
      titanDrill,
      smallSpecial,
      upgradedClock,
      synergyActive: false,
      synergyRing,
      synergyRingMat,
      level: 1,
      totalSpent: def.cost,
    };

    (built.group.userData as { disposeParts?: () => void }).disposeParts =
      built.dispose;

    this.units.push(unit);
    this.updateTitanSynergy();
    return unit;
  }

  public getClickHitMeshes(): THREE.Mesh[] {
    return this.clickHitMeshes;
  }

  public getCountByType(type: UnitTypeId): number {
    let n = 0;
    for (let i = 0; i < this.units.length; i++) {
      if (this.units[i].type === type) n++;
    }
    return n;
  }

  public getCounts(): Record<UnitTypeId, number> {
    const counts: Record<UnitTypeId, number> = {
      homeless: 0,
      policeman: 0,
      grenadier: 0,
      archer: 0,
      uzi: 0,
      sniper: 0,
      scientist: 0,
      rpg: 0,
      miniguner: 0,
      titan_speakerman: 0,
      flamethrower: 0,
      titan_cameraman: 0,
      tv_man: 0,
      upgraded_titan_cameraman: 0,
      santa_tv_man: 0,
      titan_tv_man: 0,
      cameraman: 0,
      upgraded_titan_speakerman: 0,
      upgraded_titan_tv_man: 0,
      small_camera_base: 0,
      titan_clockman: 0,
      titan_drillman: 0,
      drillman: 0,
      speakerman: 0,
      clockman: 0,
      upgraded_titan_clockman: 0,
      upgraded_titan_drillman: 0,
      large_speakerman: 0,
    };
    for (let i = 0; i < this.units.length; i++) {
      counts[this.units[i].type]++;
    }
    return counts;
  }

  public selectUnit(id: number | null): void {
    this.selectedUnitId = id;
    for (const u of this.units) {
      u.rangeGroup.visible = u.id === id;
    }
  }

  public getSelectedUnitId(): number | null {
    return this.selectedUnitId;
  }

  public getSelectedUnitInfo(): SelectedUnitInfo | null {
    if (this.selectedUnitId === null) return null;
    const u = this.units.find((item) => item.id === this.selectedUnitId);
    if (!u) return null;
    const def = UNIT_DEFINITIONS[u.type];
    const dmgMult = getLevelDmgMult(u.type, u.level);
    const rangeMult = getLevelRangeMult(u.type, u.level);
    const fireRateMult = getLevelFireRateMult(u.type, u.level);
    const maxLevel = getMaxUnitLevel(u.type);
    return {
      id: u.id,
      type: u.type,
      name: def.name,
      weapon: def.weapon,
      cost: def.cost,
      sellRefund: Math.floor(u.totalSpent * 0.5),
      damage: Math.round(def.damage * dmgMult),
      fireInterval: def.fireInterval / fireRateMult,
      range: Number((def.range * rangeMult).toFixed(1)),
      aoeRadius: def.aoeRadius,
      turretMaxHp: def.turretMaxHp,
      turretRespawnSec: def.turretRespawnSec,
      burnDuration: def.burnDuration,
      burnDamage: def.burnDamage ? Math.round(def.burnDamage * dmgMult) : undefined,
      burnInterval: def.burnInterval,
      waveIncome: def.waveIncome ? Math.round(def.waveIncome * dmgMult) : undefined,
      trioBuffActive: u.synergyActive,
      level: u.level,
      maxLevel,
      upgradeCost: getUpgradeCost(u.type, u.level),
      dmgMult,
      rangeMult,
      fireRateMult,
    };
  }

  public getUnitUpgradeCost(id: number): number | null {
    const u = this.units.find((item) => item.id === id);
    if (!u) return null;
    return getUpgradeCost(u.type, u.level);
  }

  public upgradeUnit(id: number): { success: boolean; level: number; cost: number } {
    const u = this.units.find((item) => item.id === id);
    if (!u) return { success: false, level: 1, cost: 0 };
    const maxLevel = getMaxUnitLevel(u.type);
    const cost = getUpgradeCost(u.type, u.level);
    if (cost === null || u.level >= maxLevel) {
      return { success: false, level: u.level, cost: 0 };
    }
    u.level += 1;
    u.totalSpent += cost;
    const rangeMult = getLevelRangeMult(u.type, u.level);
    // Subtle visual pop per upgrade level
    const scaleBoost = 1 + (u.level - 1) * 0.02;
    u.group.scale.setScalar(scaleBoost);
    // Keep range circle accurate in world units despite parent group scale
    u.rangeGroup.scale.setScalar(rangeMult / scaleBoost);
    this.spawnSonicRing(u.x, u.z, 2.0 + u.level * 0.15, 0xfacc15);
    return { success: true, level: u.level, cost };
  }

  public getWaveIncome(): number {
    let total = 0;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      const baseInc = UNIT_DEFINITIONS[u.type].waveIncome;
      if (baseInc) {
        total += Math.round(baseInc * getLevelDmgMult(u.type, u.level));
      }
    }
    return total;
  }

  private getTitanFamily(
    type: UnitTypeId,
  ): 'speakerman' | 'cameraman' | 'tv' | null {
    if (type === 'titan_speakerman' || type === 'upgraded_titan_speakerman')
      return 'speakerman';
    if (type === 'titan_cameraman' || type === 'upgraded_titan_cameraman')
      return 'cameraman';
    if (type === 'titan_tv_man' || type === 'upgraded_titan_tv_man') return 'tv';
    return null;
  }

  /** Trio synergy: if all 3 Titan families (Speakerman, Cameraman/Upgraded, TV Man) are within 20 m, each gets +12% dmg and -15% attack interval */
  private updateTitanSynergy(): void {
    const synergyRadius = getWorldRange(20);
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!this.getTitanFamily(u.type)) {
        u.synergyActive = false;
        if (u.synergyRing) u.synergyRing.visible = false;
        continue;
      }
      let hasSpeaker = false;
      let hasCam = false;
      let hasTv = false;
      for (let j = 0; j < this.units.length; j++) {
        const o = this.units[j];
        const fam = this.getTitanFamily(o.type);
        if (!fam) continue;
        if (Math.hypot(o.x - u.x, o.z - u.z) <= synergyRadius) {
          if (fam === 'speakerman') hasSpeaker = true;
          else if (fam === 'cameraman') hasCam = true;
          else if (fam === 'tv') hasTv = true;
        }
      }
      u.synergyActive = hasSpeaker && hasCam && hasTv;
      if (u.synergyRing) {
        u.synergyRing.visible = u.synergyActive;
      }
    }
  }

  public removeUnit(id: number): UnitDefinition | null {
    const idx = this.units.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    const u = this.units[idx];
    const def = UNIT_DEFINITIONS[u.type];

    this.scene.remove(u.group);
    u.rangeRingMat.dispose();
    u.rangeFillMat.dispose();
    u.synergyRingMat?.dispose();
    const disposeParts = (u.group.userData as { disposeParts?: () => void })
      .disposeParts;
    disposeParts?.();

    if (u.turret) {
      this.scene.remove(u.turret.root);
      u.turret.dispose();
    }
    if (u.titan) {
      this.scene.remove(u.titan.eatJawGroup);
      (u.titan.eatJawGroup.userData as { dispose?: () => void }).dispose?.();
    }
    if (u.titanCam) {
      this.scene.remove(u.titanCam.heliRoot);
      u.titanCam.disposeHeli();
      for (let k = this.allies.length - 1; k >= 0; k--) {
        if (this.allies[k].ownerId === u.id) {
          this.scene.remove(this.allies[k].group);
          this.allies[k].dispose();
          this.allies.splice(k, 1);
        }
      }
    }
    if (u.upgradedTv) {
      this.scene.remove(u.upgradedTv.coreBeamMesh);
    }
    if (u.camBase) {
      for (let k = this.allies.length - 1; k >= 0; k--) {
        if (this.allies[k].ownerId === u.id) {
          this.scene.remove(this.allies[k].group);
          this.allies[k].dispose();
          this.allies.splice(k, 1);
        }
      }
    }
    if (u.titanDrill || u.upgradedClock) {
      for (let k = this.drillWalls.length - 1; k >= 0; k--) {
        if (this.drillWalls[k].ownerId === u.id) {
          this.scene.remove(this.drillWalls[k].group);
          this.drillWalls[k].dispose();
          this.drillWalls.splice(k, 1);
        }
      }
    }

    const hitIdx = this.clickHitMeshes.indexOf(u.clickHit);
    if (hitIdx !== -1) this.clickHitMeshes.splice(hitIdx, 1);

    this.units.splice(idx, 1);
    if (this.selectedUnitId === id) {
      this.selectedUnitId = null;
    }
    this.updateTitanSynergy();
    return { ...def, cost: u.totalSpent };
  }

  private spawnCoreLaserBeam(
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex = 0xff1f57,
  ): void {
    const dist = from.distanceTo(to);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(this.coreBeamGeo, mat);
    beam.position.copy(from).lerp(to, 0.5);
    beam.scale.set(1, 1, Math.max(0.1, dist));
    beam.lookAt(to);
    this.scene.add(beam);
    this.laserBeams.push({ mesh: beam, life: 0, maxLife: 0.14 });
  }

  private spawnSonicRing(
    x: number,
    z: number,
    radius: number,
    colorHex = 0xe11d48,
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.expRingGeo, mat);
    ring.position.set(x, HERO_BLOCK.height + 0.12, z);
    ring.scale.setScalar(0.6);
    this.scene.add(ring);
    this.sonicRings.push({ mesh: ring, life: 0, maxLife: 0.28, radius });
  }

  private spawnClawSlash(
    x: number,
    y: number,
    z: number,
    yaw: number,
    colorHex = 0xff2a5f,
  ): void {
    const g = new THREE.Group();
    const slashGeo = new THREE.BoxGeometry(0.1, 1.85, 0.08);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    for (const offset of [-0.3, 0, 0.3]) {
      const bar = new THREE.Mesh(slashGeo, mat);
      bar.position.set(offset, 0, 0);
      bar.rotation.z = -0.58;
      g.add(bar);
    }
    g.position.set(x, y + 1.0, z);
    g.rotation.y = yaw;
    g.userData = { slashGeo, mat };
    this.scene.add(g);
    this.clawSlashes.push({ group: g, life: 0, maxLife: 0.22 });
  }

  private spawnTracer(
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex = 0xfde047,
  ): void {
    const geo = new THREE.BufferGeometry().setFromPoints([
      from.clone(),
      to.clone(),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0, maxLife: 0.085 });
  }

  private spawnBomb(
    from: THREE.Vector3,
    to: THREE.Vector3,
    damage: number,
    aoeRadius: number,
  ): void {
    const g = new THREE.Group();
    const body = new THREE.Mesh(this.bombBodyGeo, this.bombBodyMat);
    body.castShadow = true;
    g.add(body);

    const fuse = new THREE.Mesh(this.bombFuseGeo, this.bombFuseMat);
    fuse.position.set(0, 0.2, 0);
    g.add(fuse);

    g.position.copy(from);
    this.scene.add(g);

    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const duration = THREE.MathUtils.clamp(0.32 + dist * 0.015, 0.36, 0.65);

    this.bombs.push({
      mesh: g,
      start: from.clone(),
      target: to.clone(),
      elapsed: 0,
      duration,
      damage,
      aoeRadius,
    });
  }

  private spawnRocket(
    from: THREE.Vector3,
    to: THREE.Vector3,
    damage: number,
    aoeRadius: number,
  ): void {
    const g = new THREE.Group();
    const body = new THREE.Mesh(this.arrowShaftGeo, this.bombBodyMat);
    body.scale.set(2.4, 2.4, 0.85);
    g.add(body);

    const tip = new THREE.Mesh(this.arrowHeadGeo, this.bombFuseMat);
    tip.position.set(0, 0, 0.44);
    tip.scale.set(1.6, 1.6, 1.6);
    g.add(tip);

    const glow = new THREE.Mesh(this.bombFuseGeo, this.arrowFletchMat);
    glow.position.set(0, 0, -0.36);
    glow.scale.setScalar(1.3);
    g.add(glow);

    g.position.copy(from);
    g.lookAt(to);
    this.scene.add(g);

    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const duration = THREE.MathUtils.clamp(0.16 + dist * 0.015, 0.18, 0.44);

    // Reuse bombs list with negative/sentinel? No, spawn as bomb with a faster flat arc by tagging userData
    g.userData = { isRocket: true };
    this.bombs.push({
      mesh: g,
      start: from.clone(),
      target: to.clone(),
      elapsed: 0,
      duration,
      damage,
      aoeRadius,
    });
    this.onRocketLaunch();
  }

  private spawnArrow(
    from: THREE.Vector3,
    to: THREE.Vector3,
    targetId: number,
    damage: number,
  ): void {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(this.arrowShaftGeo, this.arrowWoodMat);
    g.add(shaft);

    const head = new THREE.Mesh(this.arrowHeadGeo, this.arrowSteelMat);
    head.position.set(0, 0, 0.45);
    g.add(head);

    const fletch = new THREE.Mesh(this.arrowFletchGeo, this.arrowFletchMat);
    fletch.position.set(0, 0, -0.34);
    g.add(fletch);

    g.position.copy(from);
    g.lookAt(to);
    this.scene.add(g);

    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const duration = THREE.MathUtils.clamp(0.14 + dist * 0.011, 0.14, 0.34);

    this.arrows.push({
      mesh: g,
      start: from.clone(),
      target: to.clone(),
      targetId,
      elapsed: 0,
      duration,
      damage,
    });
    this.onArrowShot();
  }

  private spawnEnergyOrb(
    from: THREE.Vector3,
    to: THREE.Vector3,
    damage: number,
    aoeRadius: number,
    colorHex = 0xe879f9,
  ): void {
    const g = new THREE.Group();
    const coreGeo = new THREE.SphereGeometry(0.68, 16, 14);
    const coreMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.94,
    });
    const innerGeo = new THREE.SphereGeometry(0.38, 12, 10);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
    });
    g.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(innerGeo, innerMat));
    g.position.copy(from);
    g.userData = {
      isEnergyOrb: true,
      expColor: colorHex,
      disposeOrb: () => {
        coreGeo.dispose();
        coreMat.dispose();
        innerGeo.dispose();
        innerMat.dispose();
      },
    };
    this.scene.add(g);

    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const duration = THREE.MathUtils.clamp(0.28 + dist * 0.018, 0.3, 0.62);
    this.bombs.push({
      mesh: g,
      start: from.clone(),
      target: to.clone(),
      elapsed: 0,
      duration,
      damage,
      aoeRadius,
    });
    this.onRocketLaunch();
  }

  private spawnExplosion(
    x: number,
    z: number,
    radius: number,
    sphereColor = 0xf97316,
    ringColor = 0xfef08a,
  ): void {
    const sphereMat = new THREE.MeshBasicMaterial({
      color: sphereColor,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const sphere = new THREE.Mesh(this.expSphereGeo, sphereMat);
    sphere.position.set(x, HERO_BLOCK.height + 0.35, z);
    sphere.scale.setScalar(0.5);
    this.scene.add(sphere);

    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.expRingGeo, ringMat);
    ring.position.set(x, HERO_BLOCK.height + 0.08, z);
    ring.scale.setScalar(0.4);
    this.scene.add(ring);

    this.explosions.push({ sphere, ring, life: 0, maxLife: 0.42, radius });
    this.onExplosion(x, z);
  }

  private spawnFlamePool(
    x: number,
    z: number,
    radius: number,
    colorHex = 0xf97316,
  ): void {
    if (this.flamePools.length >= 16) {
      const oldest = this.flamePools.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const mesh = new THREE.Mesh(this.flamePoolGeo, mat);
    mesh.position.set(x, HERO_BLOCK.height + 0.04, z);
    mesh.scale.setScalar(radius * 0.45);
    this.scene.add(mesh);
    this.flamePools.push({
      mesh,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.25,
      radius,
    });
  }

  private spawnFlameStream(
    start: THREE.Vector3,
    target: THREE.Vector3,
    splashWorldRadius: number,
    redMode = false,
  ): void {
    const dx = target.x - start.x;
    const dz = target.z - start.z;
    const horizLen = Math.max(1.2, Math.hypot(dx, dz));
    const fwdX = dx / horizLen;
    const fwdZ = dz / horizLen;
    const rightX = -fwdZ;
    const rightZ = fwdX;
    const dy = target.y - start.y;

    const pushPuff = (
      vx: number,
      vy: number,
      vz: number,
      gravity: number,
      startScale: number,
      endScale: number,
      startColor: THREE.Color,
      endColor: THREE.Color,
      maxOpacity: number,
      maxLife: number,
      isDroplet: boolean,
      jitterPos = 0.08,
    ) => {
      if (this.flamePuffs.length >= 280) {
        const oldest = this.flamePuffs.shift();
        if (oldest) {
          this.scene.remove(oldest.mesh);
          (oldest.mesh.material as THREE.Material).dispose();
        }
      }
      const mat = new THREE.MeshBasicMaterial({
        color: startColor.clone(),
        transparent: true,
        opacity: maxOpacity,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.flamePuffGeo, mat);
      mesh.position.set(
        start.x + (Math.random() - 0.5) * jitterPos,
        start.y + (Math.random() - 0.5) * jitterPos,
        start.z + (Math.random() - 0.5) * jitterPos,
      );
      mesh.scale.setScalar(startScale);
      this.scene.add(mesh);
      this.flamePuffs.push({
        mesh,
        vx,
        vy,
        vz,
        gravity,
        startScale,
        endScale,
        startColor,
        endColor,
        maxOpacity,
        life: 0,
        maxLife,
        isDroplet,
      });
    };

    // 1) White-hot tight inner fuel core
    for (let k = 0; k < 2; k++) {
      const life = 0.16 + Math.random() * 0.08;
      const spread = (Math.random() - 0.5) * 1.4;
      const reach = horizLen * (0.55 + Math.random() * 0.35);
      pushPuff(
        (fwdX * reach + rightX * spread) / life,
        (dy * 0.55) / life + (Math.random() - 0.5) * 0.8,
        (fwdZ * reach + rightZ * spread) / life,
        -0.8,
        0.48,
        1.15,
        redMode ? this.redFlameCoreA : this.flameColorCoreA,
        redMode ? this.redFlameCoreB : this.flameColorCoreB,
        0.95,
        life,
        false,
        0.05,
      );
    }

    // 2) Wide billowing cone spray (AOE feel)
    for (let k = 0; k < 5; k++) {
      const life = 0.28 + Math.random() * 0.22;
      const sideSpread = (Math.random() - 0.5) * splashWorldRadius * 2.05;
      const reach = horizLen * (0.65 + Math.random() * 0.52);
      pushPuff(
        (fwdX * reach + rightX * sideSpread) / life,
        (dy / life) * 0.75 + 0.35 + (Math.random() - 0.5) * 2.0,
        (fwdZ * reach + rightZ * sideSpread) / life,
        -2.6,
        0.62,
        2.55 + Math.random() * 0.9,
        redMode ? this.redFlameFireA : this.flameColorFireA,
        redMode ? this.redFlameFireB : this.flameColorFireB,
        0.82,
        life,
        false,
        0.12,
      );
    }

    // 3) Dark billowing heat-smoke curl rising off the end of the flame cone
    for (let k = 0; k < 2; k++) {
      const life = 0.45 + Math.random() * 0.28;
      const sideSpread = (Math.random() - 0.5) * splashWorldRadius * 2.3;
      const reach = horizLen * (0.85 + Math.random() * 0.35);
      pushPuff(
        (fwdX * reach + rightX * sideSpread) / life,
        1.6 + Math.random() * 1.4,
        (fwdZ * reach + rightZ * sideSpread) / life,
        -3.2,
        0.85,
        3.2,
        redMode ? this.redFlameSmokeA : this.flameColorSmokeA,
        redMode ? this.redFlameSmokeB : this.flameColorSmokeB,
        0.46,
        life,
        false,
        0.18,
      );
    }

    // 4) Heavy burning napalm splash droplets arcing down to the road
    for (let k = 0; k < 3; k++) {
      const life = 0.38 + Math.random() * 0.25;
      const sideSpread = (Math.random() - 0.5) * splashWorldRadius * 2.1;
      const reach = horizLen * (0.5 + Math.random() * 0.65);
      pushPuff(
        (fwdX * reach + rightX * sideSpread) / life,
        1.8 + Math.random() * 2.6,
        (fwdZ * reach + rightZ * sideSpread) / life,
        14.5,
        0.34,
        0.52,
        redMode ? this.redFlameDropA : this.flameColorDropA,
        redMode ? this.redFlameDropB : this.flameColorDropB,
        0.95,
        life,
        true,
        0.1,
      );
    }

    // 5) Glowing burning fuel splash pool on the ground around impact
    if (Math.random() < 0.65) {
      this.spawnFlamePool(
        target.x + (Math.random() - 0.5) * 1.1,
        target.z + (Math.random() - 0.5) * 1.1,
        splashWorldRadius * (0.55 + Math.random() * 0.3),
        redMode ? 0xff1e42 : 0xf97316,
      );
    }
  }

  public update(frameDt: number, realZombies: ZombieWaveManager): void {
    const active = realZombies.getActiveZombies();
    let proxyDmgMult = 1;
    const scaledZombies = {
      getActiveZombies: () => realZombies.getActiveZombies(),
      damageZombie: (id: number, dmg: number, bypassShield?: boolean) =>
        realZombies.damageZombie(id, Math.round(dmg * proxyDmgMult), bypassShield),
      damageInRadius: (x: number, z: number, radius: number, dmg: number) =>
        realZombies.damageInRadius(x, z, radius, Math.round(dmg * proxyDmgMult)),
      applyBurn: (id: number, dur: number, dmg: number, intv: number) =>
        realZombies.applyBurn(id, dur, Math.round(dmg * proxyDmgMult), intv),
      applyBlind: (id: number, speedFactor: number, duration: number) =>
        realZombies.applyBlind(id, speedFactor, duration),
      applyStun: (id: number, dur: number) => realZombies.applyStun(id, dur),
      slowInRadius: (x: number, z: number, radius: number, factor: number, dur: number) =>
        realZombies.slowInRadius(x, z, radius, factor, dur),
      collideWithBarrier: (id: number, hp: number) => realZombies.collideWithBarrier(id, hp),
    } as unknown as ZombieWaveManager;

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      const def = UNIT_DEFINITIONS[u.type];
      const lvlDmg = getLevelDmgMult(u.type, u.level);
      const lvlRate = getLevelFireRateMult(u.type, u.level);
      const lvlRange = getLevelRangeMult(u.type, u.level);
      const dt = frameDt * lvlRate;
      proxyDmgMult = lvlDmg;
      const zombies = scaledZombies;

      u.cooldown = Math.max(0, u.cooldown - dt);

      if (u.flashTimer > 0) {
        u.flashTimer -= dt;
        if (u.flashTimer <= 0) {
          u.muzzleFlash.visible = false;
        }
      }

      if (u.recoil > 0) {
        u.recoil = Math.max(0, u.recoil - dt * 4.5);
        if (u.type === 'grenadier') {
          u.gunArm.position.z = 0.02 + u.recoil * 0.14;
          u.gunArm.rotation.x = -u.recoil * 0.65;
        } else if (u.type === 'homeless') {
          // Big overhead swing bonk with the beer glass
          u.gunArm.position.z = 0.02 + u.recoil * 0.22;
          u.gunArm.rotation.x = Math.sin(u.recoil * Math.PI) * 1.15;
        } else if (u.type === 'sniper') {
          u.gunArm.position.z = 0.02 - u.recoil * 0.22;
          u.gunArm.rotation.x = -u.recoil * 0.42;
        } else {
          u.gunArm.position.z = 0.02 - u.recoil * 0.1;
          u.gunArm.rotation.x = -u.recoil * 0.25;
        }
      } else {
        u.gunArm.position.z = 0.02;
        u.gunArm.rotation.x = 0;
      }

      // Special handling: Scientist controls his 3000 HP road turret/base
      if (u.type === 'scientist' && u.turret) {
        const t = u.turret;
        if (!t.alive) {
          t.respawnTimer -= dt;
          if (t.respawnTimer <= 0) {
            t.alive = true;
            t.hp = t.maxHp;
            t.respawnTimer = 0;
            t.lastShownSec = -1;
            t.solidGroup.visible = true;
            t.holoPad.visible = false;
            drawTurretBar(t.hpCanvas, t.hp, t.maxHp, null);
            t.hpTex.needsUpdate = true;
            this.spawnExplosion(t.x, t.z, 1.8);
          } else {
            const sec = Math.ceil(t.respawnTimer);
            if (sec !== t.lastShownSec) {
              t.lastShownSec = sec;
              drawTurretBar(t.hpCanvas, 0, t.maxHp, t.respawnTimer);
              t.hpTex.needsUpdate = true;
            }
          }
          continue;
        }

        // Scientist watches his active road turret
        const sdx = t.x - u.x;
        const sdz = t.z - u.z;
        u.aimPivot.rotation.y = Math.atan2(sdx, sdz);

        if (u.flashTimer <= 0) {
          t.muzzleFlash.visible = false;
        }

        // 1) Check direct zombie collisions against the 3000 HP road turret
        const currentActive = zombies.getActiveZombies();
        const hitIds: number[] = [];
        for (let j = 0; j < currentActive.length; j++) {
          const z = currentActive[j];
          if (
            Math.hypot(z.group.position.x - t.x, z.group.position.z - t.z) <
            0.95
          ) {
            hitIds.push(z.id);
          }
        }
        let hpChanged = false;
        for (let j = 0; j < hitIds.length && t.hp > 0; j++) {
          const res = zombies.collideWithBarrier(hitIds[j], t.hp);
          if (res.damageUsed > 0) {
            t.hp = Math.max(0, t.hp - res.damageUsed);
            hpChanged = true;
          }
        }
        if (t.hp <= 0) {
          t.alive = false;
          t.respawnTimer = t.respawnDuration;
          t.lastShownSec = Math.ceil(t.respawnDuration);
          t.solidGroup.visible = false;
          t.holoPad.visible = true;
          drawTurretBar(t.hpCanvas, 0, t.maxHp, t.respawnTimer);
          t.hpTex.needsUpdate = true;
          this.spawnExplosion(t.x, t.z, 3.0);
          continue;
        } else if (hpChanged) {
          drawTurretBar(t.hpCanvas, t.hp, t.maxHp, null);
          t.hpTex.needsUpdate = true;
        }

        // 2) Turret cannon shoots leading zombie within range (10 HP every 0.4 s)
        const turretRange = getWorldRange(def.range);
        const targetPool = zombies.getActiveZombies();
        let tTarget = null as (typeof targetPool)[number] | null;
        let tBestProg = -1;
        for (let j = 0; j < targetPool.length; j++) {
          const z = targetPool[j];
          const dist = Math.hypot(
            z.group.position.x - t.x,
            z.group.position.z - t.z,
          );
          if (dist <= turretRange && z.t > tBestProg) {
            tBestProg = z.t;
            tTarget = z;
          }
        }

        if (tTarget) {
          const dx = tTarget.group.position.x - t.x;
          const dz = tTarget.group.position.z - t.z;
          const targetWorldYaw = Math.atan2(dx, dz) - t.baseYaw;
          let delta = targetWorldYaw - t.aimYaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          t.aimYaw += delta * (1 - Math.exp(-16 * dt));
          t.cannonPivot.rotation.y = t.aimYaw;

          if (u.cooldown <= 0) {
            u.cooldown = def.fireInterval;
            u.flashTimer = 0.065;
            t.muzzleFlash.visible = true;
            t.muzzleFlash.rotation.z = Math.random() * Math.PI;
            t.root.updateMatrixWorld(true);
            t.muzzlePoint.getWorldPosition(this._muzzleWorld);
            const targetHeight =
              tTarget.kind === 'boss'
                ? 1.45
                : tTarget.kind === 'mutant'
                  ? 1.18
                  : tTarget.kind === 'runner'
                    ? 0.72
                    : 0.85;
            const targetPt = new THREE.Vector3(
              tTarget.group.position.x,
              tTarget.group.position.y + targetHeight,
              tTarget.group.position.z,
            );
            this.spawnTracer(this._muzzleWorld, targetPt, 0x22d3ee);
            this.onLaserShot();
            zombies.damageZombie(tTarget.id, def.damage);
          }
        }
        continue;
      }

      // Special handling: Titan Speakerman (Heart Core Red Laser + Slowing Speakers + Claw + Eating)
      if (u.type === 'titan_speakerman' && u.titan) {
        const ts = u.titan;
        const dmgMult = u.synergyActive ? 1.12 : 1.0;
        const cdMult = u.synergyActive ? 0.85 : 1.0;
        if (u.synergyRing && u.synergyRingMat && u.synergyActive) {
          u.synergyRingMat.opacity = 0.65 + Math.sin(performance.now() * 0.008 + u.id) * 0.25;
        }

        // Animate claw swipe return
        if (ts.clawSwing > 0) {
          ts.clawSwing = Math.max(0, ts.clawSwing - dt * 5.0);
          u.gunArm.rotation.x = -Math.sin(ts.clawSwing * Math.PI) * 1.15;
          u.gunArm.rotation.z = Math.sin(ts.clawSwing * Math.PI) * 0.4;
        } else {
          u.gunArm.rotation.x = 0;
          u.gunArm.rotation.z = 0;
        }

        // Ability 1: Heart Core Red Laser (range 50 m, 100 HP every 0.4 s)
        const laserRange = getWorldRange(50);
        let lTarget = null as (typeof active)[number] | null;
        let lBestProg = -1;
        for (let j = 0; j < active.length; j++) {
          const z = active[j];
          const dist = Math.hypot(
            z.group.position.x - u.x,
            z.group.position.z - u.z,
          );
          if (dist <= laserRange && z.t > lBestProg) {
            lBestProg = z.t;
            lTarget = z;
          }
        }
        if (lTarget) {
          const dx = lTarget.group.position.x - u.x;
          const dz = lTarget.group.position.z - u.z;
          const targetYaw = Math.atan2(dx, dz);
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-10 * dt));
          u.aimPivot.rotation.y = u.yaw;

          if (u.cooldown <= 0) {
            u.cooldown = 0.4 * cdMult;
            u.flashTimer = 0.14;
            u.muzzleFlash.visible = true;
            u.muzzleFlash.rotation.z = Math.random() * Math.PI;
            u.group.updateMatrixWorld(true);
            u.muzzlePoint.getWorldPosition(this._muzzleWorld);
            const tH =
              lTarget.kind === 'boss'
                ? 1.55
                : lTarget.kind === 'tank' || lTarget.kind === 'mutant'
                  ? 1.25
                  : 0.9;
            const endPt = new THREE.Vector3(
              lTarget.group.position.x,
              lTarget.group.position.y + tH,
              lTarget.group.position.z,
            );
            this.spawnCoreLaserBeam(this._muzzleWorld, endPt);
            this.onCoreLaser();
            zombies.damageZombie(lTarget.id, Math.round(100 * dmgMult));
          }
        }

        // Ability 2: Sonic Speakers (range 12 m, 250 HP every 0.3 s + SLOW, does NOT stop zombies)
        ts.speakerCooldown = Math.max(0, ts.speakerCooldown - dt);
        if (ts.speakerCooldown <= 0) {
          const speakerRange = getWorldRange(12);
          const pool = zombies.getActiveZombies();
          let anyInRange = false;
          for (let j = 0; j < pool.length; j++) {
            const z = pool[j];
            if (
              Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z) <=
              speakerRange
            ) {
              anyInRange = true;
              break;
            }
          }
          if (anyInRange) {
            ts.speakerCooldown = 0.3 * cdMult;
            this.spawnSonicRing(u.x, u.z, speakerRange);
            this.onSpeakerPulse();
            zombies.slowInRadius(u.x, u.z, speakerRange, 0.45, 0.7);
            zombies.damageInRadius(u.x, u.z, speakerRange, Math.round(250 * dmgMult));
          }
        }

        // Ability 3: Claw strike ("Szpon" — range 10 m, 2500 HP every 2.0 s)
        ts.clawCooldown = Math.max(0, ts.clawCooldown - dt);
        if (ts.clawCooldown <= 0) {
          const clawRange = getWorldRange(10);
          const pool = zombies.getActiveZombies();
          let clawTarget = null as (typeof pool)[number] | null;
          let bestEffHp = -1;
          for (let j = 0; j < pool.length; j++) {
            const z = pool[j];
            const d = Math.hypot(
              z.group.position.x - u.x,
              z.group.position.z - u.z,
            );
            const effHp = z.hp + z.armor;
            if (d <= clawRange && effHp > bestEffHp) {
              bestEffHp = effHp;
              clawTarget = z;
            }
          }
          if (clawTarget) {
            ts.clawCooldown = 2.0 * cdMult;
            ts.clawSwing = 1.0;
            const cYaw = Math.atan2(
              clawTarget.group.position.x - u.x,
              clawTarget.group.position.z - u.z,
            );
            this.spawnClawSlash(
              clawTarget.group.position.x,
              clawTarget.group.position.y,
              clawTarget.group.position.z,
              cYaw,
            );
            this.onClawSlash();
            zombies.damageZombie(clawTarget.id, Math.round(2500 * dmgMult));
          }
        }

        // Ability 4: Eating ("Jedzenie" — every 15 s grabs strongest zombie in 30 m, eats for 15 s dealing 3000 HP every 1.5 s)
        if (ts.eatTargetId !== null) {
          const currentZ = zombies
            .getActiveZombies()
            .find((zb) => zb.id === ts.eatTargetId);
          ts.eatActiveTimer -= dt;
          if (!currentZ || ts.eatActiveTimer <= 0) {
            ts.eatTargetId = null;
            ts.eatActiveTimer = 0;
            ts.eatCooldown = 15.0;
            ts.eatJawGroup.visible = false;
          } else {
            // Pull & hold the zombie right in front of Titan Speakerman's jaw while chomping
            ts.jawPhase += dt * 7.5;
            const chomp = Math.abs(Math.sin(ts.jawPhase));
            const jawX = u.x + Math.sin(u.yaw) * 1.45;
            const jawZ = u.z + Math.cos(u.yaw) * 1.45;
            const jawY = HERO_BLOCK.height + 3.45 + chomp * 0.22;

            currentZ.group.position.set(jawX, jawY - 0.85, jawZ);
            currentZ.group.rotation.y += dt * 2.2;
            zombies.applyStun(currentZ.id, 0.35);

            ts.eatJawGroup.visible = true;
            ts.eatJawGroup.position.set(jawX, jawY, jawZ);
            ts.eatJawGroup.rotation.y = u.yaw;
            ts.upperJaw.position.y = 0.2 + chomp * 0.34;
            ts.lowerJaw.position.y = -0.2 - chomp * 0.34;

            ts.eatTickTimer -= dt;
            if (ts.eatTickTimer <= 0) {
              ts.eatTickTimer = 1.5 * cdMult;
              this.onEatBite();
              const died = zombies.damageZombie(currentZ.id, Math.round(3000 * dmgMult));
              if (died) {
                ts.eatTargetId = null;
                ts.eatActiveTimer = 0;
                ts.eatCooldown = 15.0;
                ts.eatJawGroup.visible = false;
              }
            }
          }
        } else {
          ts.eatJawGroup.visible = false;
          ts.eatCooldown = Math.max(0, ts.eatCooldown - dt);
          if (ts.eatCooldown <= 0) {
            const eatRange = getWorldRange(30);
            const pool = zombies.getActiveZombies();
            let strongest = null as (typeof pool)[number] | null;
            let bestEffHp = -1;
            for (let j = 0; j < pool.length; j++) {
              const z = pool[j];
              const d = Math.hypot(
                z.group.position.x - u.x,
                z.group.position.z - u.z,
              );
              const effHp = z.hp + z.armor;
              if (d <= eatRange && effHp > bestEffHp) {
                bestEffHp = effHp;
                strongest = z;
              }
            }
            if (strongest) {
              ts.eatTargetId = strongest.id;
              ts.eatActiveTimer = 15.0;
              ts.eatTickTimer = 0.15;
              ts.jawPhase = 0;
              ts.eatJawGroup.visible = true;
              zombies.applyStun(strongest.id, 0.45);
            }
          }
        }
        continue;
      }

      // Special handling: Titan Cameraman (Blue Core 100/0.1s @50m + Hammer 10000/1s @12m + Helicopter 150/0.4s @20m + 5 Cameraman squad / 60s)
      if (u.type === 'titan_cameraman' && u.titanCam) {
        const tc = u.titanCam;
        const dmgMult = u.synergyActive ? 1.12 : 1.0;
        const cdMult = u.synergyActive ? 0.85 : 1.0;
        if (u.synergyRing && u.synergyRingMat && u.synergyActive) {
          u.synergyRingMat.opacity = 0.65 + Math.sin(performance.now() * 0.008 + u.id) * 0.25;
        }
        tc.heliPhase += dt * 2.2;
        tc.mainRotor.rotation.y += dt * 34;
        tc.tailRotor.rotation.x += dt * 42;
        tc.heliRoot.position.y = tc.heliY + Math.sin(tc.heliPhase) * 0.22;
        if (tc.heliFlashTimer > 0) {
          tc.heliFlashTimer -= dt;
          if (tc.heliFlashTimer <= 0) tc.heliFlash.visible = false;
        }

        // 1) Blue heart core laser (range 50 m, 100 HP every 0.1 s)
        const coreRange = getWorldRange(50);
        const corePool = zombies.getActiveZombies();
        let coreTarget = null as (typeof corePool)[number] | null;
        let coreBest = -1;
        for (let j = 0; j < corePool.length; j++) {
          const z = corePool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= coreRange && z.t > coreBest) {
            coreBest = z.t;
            coreTarget = z;
          }
        }
        if (coreTarget) {
          const targetYaw = Math.atan2(
            coreTarget.group.position.x - u.x,
            coreTarget.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-12 * dt));
          u.aimPivot.rotation.y = u.yaw;

          if (u.cooldown <= 0) {
            u.cooldown = def.fireInterval * cdMult;
            u.flashTimer = 0.06;
            u.muzzleFlash.visible = true;
            u.group.updateMatrixWorld(true);
            u.muzzlePoint.getWorldPosition(this._muzzleWorld);
            const th = coreTarget.kind === 'boss' ? 1.45 : coreTarget.kind === 'mutant' ? 1.18 : 0.85;
            const targetPt = new THREE.Vector3(
              coreTarget.group.position.x,
              coreTarget.group.position.y + th,
              coreTarget.group.position.z,
            );
            this.spawnCoreLaserBeam(this._muzzleWorld, targetPt, 0x38bdf8);
            this.onBlueCoreLaser();
            zombies.damageZombie(coreTarget.id, Math.round(def.damage * dmgMult));
          }
        }

        // 2) Colossal Warhammer slam (range 12 m, 10 000 HP every 1.0 s)
        if (tc.hammerSwing > 0) {
          tc.hammerSwing = Math.max(0, tc.hammerSwing - dt * 3.8);
          u.gunArm.rotation.x = Math.sin(tc.hammerSwing * Math.PI) * 1.45;
          u.gunArm.rotation.y = 0;
        } else {
          u.gunArm.rotation.x = 0;
        }
        tc.hammerCooldown = Math.max(0, tc.hammerCooldown - dt);
        if (tc.hammerCooldown <= 0) {
          const hammerRange = getWorldRange(12);
          const hPool = zombies.getActiveZombies();
          let hTarget = null as (typeof hPool)[number] | null;
          let hBestEff = -1;
          for (let j = 0; j < hPool.length; j++) {
            const z = hPool[j];
            const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
            const effHp = z.hp + z.armor;
            if (d <= hammerRange && effHp > hBestEff) {
              hBestEff = effHp;
              hTarget = z;
            }
          }
          if (hTarget) {
            tc.hammerCooldown = 1.0 * cdMult;
            tc.hammerSwing = 1.0;
            this.onHammerSlam();
            this.spawnSonicRing(hTarget.group.position.x, hTarget.group.position.z, 3.2, 0x38bdf8);
            zombies.damageZombie(hTarget.id, Math.round(10000 * dmgMult));
          }
        }

        // 3) Companion Helicopter autocannon (range 20 m, 150 HP every 0.4 s)
        tc.heliCooldown = Math.max(0, tc.heliCooldown - dt);
        const heliRange = getWorldRange(20);
        const heliPool = zombies.getActiveZombies();
        let heliTarget = null as (typeof heliPool)[number] | null;
        let heliBest = -1;
        for (let j = 0; j < heliPool.length; j++) {
          const z = heliPool[j];
          const d = Math.hypot(z.group.position.x - tc.heliX, z.group.position.z - tc.heliZ);
          if (d <= heliRange && z.t > heliBest) {
            heliBest = z.t;
            heliTarget = z;
          }
        }
        if (heliTarget) {
          const hYaw = Math.atan2(
            heliTarget.group.position.x - tc.heliX,
            heliTarget.group.position.z - tc.heliZ,
          );
          let hd = hYaw - tc.heliYaw;
          while (hd > Math.PI) hd -= Math.PI * 2;
          while (hd < -Math.PI) hd += Math.PI * 2;
          tc.heliYaw += hd * (1 - Math.exp(-10 * dt));
          tc.heliPivot.rotation.y = tc.heliYaw;

          if (tc.heliCooldown <= 0) {
            tc.heliCooldown = 0.4 * cdMult;
            tc.heliFlashTimer = 0.06;
            tc.heliFlash.visible = true;
            tc.heliRoot.updateMatrixWorld(true);
            tc.heliMuzzle.getWorldPosition(this._muzzleWorld);
            const hPt = new THREE.Vector3(
              heliTarget.group.position.x,
              heliTarget.group.position.y + 0.9,
              heliTarget.group.position.z,
            );
            this.spawnTracer(this._muzzleWorld, hPt, 0x38bdf8);
            this.onHeliShot();
            zombies.damageZombie(heliTarget.id, Math.round(150 * dmgMult));
          }
        }

        // 4) Helicopter deploys 5 allied Cameraman soldiers every 60 s (walking backward toward zombie exit!)
        if (tc.pendingDropCount > 0) {
          tc.dropStaggerTimer -= dt;
          if (tc.dropStaggerTimer <= 0) {
            tc.dropStaggerTimer = 0.35;
            tc.pendingDropCount--;
            const soldier = buildAllyCameraman(u.id, tc.dropT);
            const pt = this.pathCurve.getPointAt(soldier.t);
            soldier.group.position.set(pt.x, HERO_BLOCK.height, pt.z);
            this.scene.add(soldier.group);
            this.allies.push(soldier);
          }
        } else {
          tc.dropCooldown -= dt;
          if (tc.dropCooldown <= 0) {
            tc.dropCooldown = 60.0;
            tc.pendingDropCount = 5;
            tc.dropStaggerTimer = 0.05;
          }
        }
        continue;
      }

      // Special handling: Upgraded Titan Cameraman (Core 2500/0.2s @45m + Hammer 50000/3s @20m + Dual Hand Lasers 500/0.1s each @45m + Twin Shoulder TVs Slow 25% AOE @45m)
      if (u.type === 'upgraded_titan_cameraman' && u.upgradedCam) {
        const uc = u.upgradedCam;
        const dmgMult = u.synergyActive ? 1.12 : 1.0;
        const cdMult = u.synergyActive ? 0.85 : 1.0;
        if (u.synergyRing && u.synergyRingMat && u.synergyActive) {
          u.synergyRingMat.opacity = 0.65 + Math.sin(performance.now() * 0.008 + u.id) * 0.25;
        }
        const mainRange = getWorldRange(45);
        const hammerRange = getWorldRange(20);
        const pool = zombies.getActiveZombies();

        // Pick leading and second-leading targets inside 45 m
        let lead = null as (typeof pool)[number] | null;
        let second = null as (typeof pool)[number] | null;
        let leadT = -1;
        let secondT = -1;
        const slowIds: number[] = [];
        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= mainRange) {
            slowIds.push(z.id);
            if (z.t > leadT) {
              second = lead;
              secondT = leadT;
              lead = z;
              leadT = z.t;
            } else if (z.t > secondT) {
              second = z;
              secondT = z.t;
            }
          }
        }

        if (lead) {
          const targetYaw = Math.atan2(
            lead.group.position.x - u.x,
            lead.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-12 * dt));
          u.aimPivot.rotation.y = u.yaw;

          // 1) Core laser: 2500 HP every 0.2 s @ 45 m
          if (u.cooldown <= 0) {
            u.cooldown = def.fireInterval * cdMult;
            u.flashTimer = 0.08;
            u.muzzleFlash.visible = true;
            u.group.updateMatrixWorld(true);
            u.muzzlePoint.getWorldPosition(this._muzzleWorld);
            const th =
              lead.kind === 'boss' ? 1.45 : lead.kind === 'mutant' ? 1.18 : 0.85;
            const targetPt = new THREE.Vector3(
              lead.group.position.x,
              lead.group.position.y + th,
              lead.group.position.z,
            );
            this.spawnCoreLaserBeam(this._muzzleWorld, targetPt, 0x00e5ff);
            this.onBlueCoreLaser();
            zombies.damageZombie(lead.id, Math.round(def.damage * dmgMult));
          }

          // 2) Dual hand lasers: left & right each 500 HP every 0.1 s @ 45 m
          uc.leftLaserCooldown = Math.max(0, uc.leftLaserCooldown - dt);
          uc.rightLaserCooldown = Math.max(0, uc.rightLaserCooldown - dt);
          if (uc.leftLaserCooldown <= 0) {
            const tL = lead;
            uc.leftLaserCooldown = 0.1 * cdMult;
            u.group.updateMatrixWorld(true);
            uc.leftMuzzle.getWorldPosition(this._muzzleWorld);
            const th =
              tL.kind === 'boss' ? 1.45 : tL.kind === 'mutant' ? 1.18 : 0.85;
            const ptL = new THREE.Vector3(
              tL.group.position.x,
              tL.group.position.y + th,
              tL.group.position.z,
            );
            this.spawnCoreLaserBeam(this._muzzleWorld, ptL, 0x38bdf8);
            zombies.damageZombie(tL.id, Math.round(500 * dmgMult));
          }
          if (uc.rightLaserCooldown <= 0) {
            const tR = second ?? lead;
            uc.rightLaserCooldown = 0.1 * cdMult;
            u.group.updateMatrixWorld(true);
            uc.rightMuzzle.getWorldPosition(this._muzzleWorld);
            const th =
              tR.kind === 'boss' ? 1.45 : tR.kind === 'mutant' ? 1.18 : 0.85;
            const ptR = new THREE.Vector3(
              tR.group.position.x,
              tR.group.position.y + th,
              tR.group.position.z,
            );
            this.spawnCoreLaserBeam(this._muzzleWorld, ptR, 0x38bdf8);
            this.onLaserShot();
            zombies.damageZombie(tR.id, Math.round(500 * dmgMult));
          }
        } else {
          uc.leftLaserCooldown = Math.max(0, uc.leftLaserCooldown - dt);
          uc.rightLaserCooldown = Math.max(0, uc.rightLaserCooldown - dt);
        }

        // 3) Twin shoulder TVs: Slow 25% AOE @ 45 m
        uc.tvRingCooldown = Math.max(0, uc.tvRingCooldown - dt);
        if (slowIds.length > 0) {
          uc.tvBeamLeft.visible = true;
          uc.tvBeamRight.visible = true;
          const beamMat = uc.tvBeamLeft.material as THREE.MeshBasicMaterial;
          beamMat.opacity = 0.16 + Math.sin(performance.now() * 0.02 + u.id) * 0.07;
          if (uc.tvRingCooldown <= 0) {
            uc.tvRingCooldown = 0.85;
            this.spawnSonicRing(u.x, u.z, mainRange * 0.65, 0xd946ef);
          }
          for (let j = 0; j < slowIds.length; j++) {
            zombies.applyBlind(slowIds[j], 0.75, 0.3);
          }
        } else {
          uc.tvBeamLeft.visible = false;
          uc.tvBeamRight.visible = false;
        }

        // 4) Giant Warhammer slam: 50 000 HP every 3.0 s @ 20 m
        if (uc.hammerSwing > 0) {
          uc.hammerSwing = Math.max(0, uc.hammerSwing - dt * 2.8);
          u.gunArm.rotation.x = Math.sin(uc.hammerSwing * Math.PI) * 1.55;
          u.gunArm.rotation.y = 0;
        } else {
          u.gunArm.rotation.x = 0;
        }
        uc.hammerCooldown = Math.max(0, uc.hammerCooldown - dt);
        if (uc.hammerCooldown <= 0) {
          const hPool = zombies.getActiveZombies();
          let hTarget = null as (typeof hPool)[number] | null;
          let hBestEff = -1;
          for (let j = 0; j < hPool.length; j++) {
            const z = hPool[j];
            const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
            const effHp = z.hp + z.armor;
            if (d <= hammerRange && effHp > hBestEff) {
              hBestEff = effHp;
              hTarget = z;
            }
          }
          if (hTarget) {
            uc.hammerCooldown = 3.0 * cdMult;
            uc.hammerSwing = 1.0;
            this.onHammerSlam();
            this.spawnSonicRing(
              hTarget.group.position.x,
              hTarget.group.position.z,
              5.4,
              0x00e5ff,
            );
            zombies.damageZombie(hTarget.id, Math.round(50000 * dmgMult));
          }
        }
        continue;
      }

      // Special handling: Santa TV Man (income unit: +350 cash per wave, gentle festive sway)
      if (u.type === 'santa_tv_man') {
        u.aimPivot.rotation.y = Math.sin(performance.now() * 0.0018 + u.id) * 0.22;
        continue;
      }

      // Special handling: Titan TV Man (Giant TV 45m AOE slow 25% + 200 HP / 0.07s + Claw 20m 5000 HP / 2s)
      if (u.type === 'titan_tv_man' && u.titanTv) {
        const tt = u.titanTv;
        const dmgMult = u.synergyActive ? 1.12 : 1.0;
        const cdMult = u.synergyActive ? 0.85 : 1.0;
        if (u.synergyRing && u.synergyRingMat && u.synergyActive) {
          u.synergyRingMat.opacity = 0.65 + Math.sin(performance.now() * 0.008 + u.id) * 0.25;
        }
        const tvRange = getWorldRange(45);
        const clawRange = getWorldRange(20);
        const pool = zombies.getActiveZombies();
        const hitIds: number[] = [];
        let lead = null as (typeof pool)[number] | null;
        let leadT = -1;
        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= tvRange) {
            hitIds.push(z.id);
            if (z.t > leadT) {
              leadT = z.t;
              lead = z;
            }
          }
        }

        tt.tvCooldown = Math.max(0, tt.tvCooldown - dt);
        tt.tvRingCooldown = Math.max(0, tt.tvRingCooldown - dt);
        tt.tvSoundCooldown = Math.max(0, tt.tvSoundCooldown - dt);

        if (lead && hitIds.length > 0) {
          const targetYaw = Math.atan2(
            lead.group.position.x - u.x,
            lead.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-11 * dt));
          u.aimPivot.rotation.y = u.yaw;

          tt.screenBeam.visible = true;
          const beamMat = tt.screenBeam.material as THREE.MeshBasicMaterial;
          beamMat.opacity = 0.16 + Math.sin(performance.now() * 0.025 + u.id) * 0.08;

          if (tt.tvRingCooldown <= 0) {
            tt.tvRingCooldown = 0.55;
            this.spawnSonicRing(u.x, u.z, tvRange * 0.6, 0xd946ef);
          }
          if (tt.tvSoundCooldown <= 0) {
            tt.tvSoundCooldown = 0.35;
            this.onTvStatic();
          }

          if (tt.tvCooldown <= 0) {
            tt.tvCooldown = 0.07 * cdMult;
            const tvDmg = Math.round(200 * dmgMult);
            for (let j = 0; j < hitIds.length; j++) {
              const zid = hitIds[j];
              zombies.applyBlind(zid, 0.75, 0.3); // 25% slow
              zombies.damageZombie(zid, tvDmg, true);
            }
          }
        } else {
          tt.screenBeam.visible = false;
        }

        // Giant purple energy Claw (20 m, 5000 HP every 2 s)
        if (tt.clawSwing > 0) {
          tt.clawSwing = Math.max(0, tt.clawSwing - dt * 4.2);
          u.gunArm.rotation.x = -Math.sin(tt.clawSwing * Math.PI) * 1.3;
          u.gunArm.rotation.z = Math.sin(tt.clawSwing * Math.PI) * 0.35;
        } else {
          u.gunArm.rotation.x = 0;
          u.gunArm.rotation.z = 0;
        }
        tt.clawCooldown = Math.max(0, tt.clawCooldown - dt);
        if (tt.clawCooldown <= 0) {
          const cPool = zombies.getActiveZombies();
          let cTarget = null as (typeof cPool)[number] | null;
          let cBestEff = -1;
          for (let j = 0; j < cPool.length; j++) {
            const z = cPool[j];
            const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
            const effHp = z.hp + z.armor;
            if (d <= clawRange && effHp > cBestEff) {
              cBestEff = effHp;
              cTarget = z;
            }
          }
          if (cTarget) {
            tt.clawCooldown = 2.0 * cdMult;
            tt.clawSwing = 1.0;
            const cYaw = Math.atan2(
              cTarget.group.position.x - u.x,
              cTarget.group.position.z - u.z,
            );
            this.spawnClawSlash(
              cTarget.group.position.x,
              cTarget.group.position.y,
              cTarget.group.position.z,
              cYaw,
              0xd946ef,
            );
            this.onClawSlash();
            zombies.damageZombie(cTarget.id, Math.round(5000 * dmgMult));
          }
        }
        continue;
      }

      // Special handling: Upgraded Titan Speakerman (Speakers 25m AOE slow 35% + 5000/0.1s + Red Flamethrower Core 15m 10000/0.1s + Twin Splash Cannons 45m 4500/0.2s each)
      if (u.type === 'upgraded_titan_speakerman' && u.upgradedSpeaker) {
        const us = u.upgradedSpeaker;
        const dmgMult = u.synergyActive ? 1.12 : 1.0;
        const cdMult = u.synergyActive ? 0.85 : 1.0;
        if (u.synergyRing && u.synergyRingMat && u.synergyActive) {
          u.synergyRingMat.opacity =
            0.65 + Math.sin(performance.now() * 0.008 + u.id) * 0.25;
        }
        const cannonRange = getWorldRange(45);
        const speakerRange = getWorldRange(25);
        const coreRange = getWorldRange(15);
        const pool = zombies.getActiveZombies();

        let lead = null as (typeof pool)[number] | null;
        let second = null as (typeof pool)[number] | null;
        let coreTarget = null as (typeof pool)[number] | null;
        let leadT = -1;
        let secondT = -1;
        let coreT = -1;
        let hasSpeakerTarget = false;

        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= cannonRange) {
            if (z.t > leadT) {
              second = lead;
              secondT = leadT;
              lead = z;
              leadT = z.t;
            } else if (z.t > secondT) {
              second = z;
              secondT = z.t;
            }
          }
          if (d <= speakerRange) hasSpeakerTarget = true;
          if (d <= coreRange && z.t > coreT) {
            coreT = z.t;
            coreTarget = z;
          }
        }

        const faceTarget = coreTarget ?? lead;
        if (faceTarget) {
          const targetYaw = Math.atan2(
            faceTarget.group.position.x - u.x,
            faceTarget.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-12 * dt));
          u.aimPivot.rotation.y = u.yaw;
        }

        // 1) Massive speaker array: AOE 25 m, slow 35% (0.65), 5000 HP every 0.1 s
        us.speakerCooldown = Math.max(0, us.speakerCooldown - dt);
        us.speakerRingCooldown = Math.max(0, us.speakerRingCooldown - dt);
        if (hasSpeakerTarget) {
          if (us.speakerRingCooldown <= 0) {
            us.speakerRingCooldown = 0.4;
            this.spawnSonicRing(u.x, u.z, speakerRange * 0.8, 0xff1e42);
            this.onSpeakerPulse();
          }
          if (us.speakerCooldown <= 0) {
            us.speakerCooldown = 0.1 * cdMult;
            zombies.slowInRadius(u.x, u.z, speakerRange, 0.65, 0.35);
            zombies.damageInRadius(
              u.x,
              u.z,
              speakerRange,
              Math.round(5000 * dmgMult),
            );
          }
        }

        // 2) Close-range RED Flamethrower Core: 15 m, 10000 HP every 0.1 s (AOE + splash)
        us.coreCooldown = Math.max(0, us.coreCooldown - dt);
        us.coreSoundCooldown = Math.max(0, us.coreSoundCooldown - dt);
        if (coreTarget && us.coreCooldown <= 0) {
          us.coreCooldown = 0.1 * cdMult;
          u.flashTimer = 0.08;
          u.muzzleFlash.visible = true;
          u.group.updateMatrixWorld(true);
          us.coreMuzzle.getWorldPosition(this._muzzleWorld);
          const splashWorldRadius = getWorldRange(6.5);
          const targetPt = new THREE.Vector3(
            coreTarget.group.position.x,
            coreTarget.group.position.y + 0.85,
            coreTarget.group.position.z,
          );
          this.spawnFlameStream(
            this._muzzleWorld,
            targetPt,
            splashWorldRadius,
            true,
          );
          if (us.coreSoundCooldown <= 0) {
            us.coreSoundCooldown = 0.18;
            this.onFlameShot();
          }
          zombies.damageInRadius(
            coreTarget.group.position.x,
            coreTarget.group.position.z,
            splashWorldRadius,
            Math.round(10000 * dmgMult),
          );
        }

        // 3) Twin Splash Cannons: 45 m, 4500 HP every 0.2 s each
        us.leftCannonCooldown = Math.max(0, us.leftCannonCooldown - dt);
        us.rightCannonCooldown = Math.max(0, us.rightCannonCooldown - dt);
        const cannonSplash = getWorldRange(6.0);
        if (lead && us.leftCannonCooldown <= 0) {
          us.leftCannonCooldown = 0.2 * cdMult;
          u.group.updateMatrixWorld(true);
          us.leftMuzzle.getWorldPosition(this._muzzleWorld);
          const tL = lead;
          const ptL = new THREE.Vector3(
            tL.group.position.x,
            tL.group.position.y + 0.85,
            tL.group.position.z,
          );
          this.spawnCoreLaserBeam(this._muzzleWorld, ptL, 0xff1e42);
          this.spawnExplosion(
            tL.group.position.x,
            tL.group.position.z,
            cannonSplash,
            0xff1e42,
            0xff99ac,
          );
          zombies.damageInRadius(
            tL.group.position.x,
            tL.group.position.z,
            cannonSplash,
            Math.round(4500 * dmgMult),
          );
        }
        if ((second ?? lead) && us.rightCannonCooldown <= 0) {
          us.rightCannonCooldown = 0.2 * cdMult;
          const tR = second ?? lead!;
          u.group.updateMatrixWorld(true);
          us.rightMuzzle.getWorldPosition(this._muzzleWorld);
          const ptR = new THREE.Vector3(
            tR.group.position.x,
            tR.group.position.y + 0.85,
            tR.group.position.z,
          );
          this.spawnCoreLaserBeam(this._muzzleWorld, ptR, 0xff1e42);
          this.spawnExplosion(
            tR.group.position.x,
            tR.group.position.z,
            cannonSplash,
            0xff1e42,
            0xff99ac,
          );
          zombies.damageInRadius(
            tR.group.position.x,
            tR.group.position.z,
            cannonSplash,
            Math.round(4500 * dmgMult),
          );
        }
        continue;
      }

      // Special handling: Upgraded Titan TV Man (Many Screens 35m AOE slow 50% + 7500/0.1s + Continuous Purple Core Laser 55m 5000/0.1s + Pink Claws 20m 250000/3s stun 5s + Charging Energy Orb 10s -> 500000 splash)
      if (u.type === 'upgraded_titan_tv_man' && u.upgradedTv) {
        const ut = u.upgradedTv;
        const dmgMult = u.synergyActive ? 1.12 : 1.0;
        const cdMult = u.synergyActive ? 0.85 : 1.0;
        const now = performance.now();
        if (u.synergyRing && u.synergyRingMat && u.synergyActive) {
          u.synergyRingMat.opacity = 0.65 + Math.sin(now * 0.008 + u.id) * 0.25;
        }
        // Subtle animated jetpack thrust flame flicker
        const jFlicker = 0.85 + Math.sin(now * 0.032 + u.id) * 0.22;
        ut.jetFlameLeft.scale.set(1, jFlicker, 1);
        ut.jetFlameRight.scale.set(1, jFlicker, 1);

        const coreRange = getWorldRange(55);
        const screenRange = getWorldRange(35);
        const clawRange = getWorldRange(20);
        const pool = zombies.getActiveZombies();
        const screenIds: number[] = [];
        let lead = null as (typeof pool)[number] | null;
        let strongestOrbTarget = null as (typeof pool)[number] | null;
        let leadT = -1;
        let bestOrbEff = -1;

        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= coreRange) {
            if (z.t > leadT) {
              leadT = z.t;
              lead = z;
            }
            const eff = z.hp + z.armor;
            if (eff > bestOrbEff) {
              bestOrbEff = eff;
              strongestOrbTarget = z;
            }
          }
          if (d <= screenRange) {
            screenIds.push(z.id);
          }
        }

        // Aim toward lead target
        if (lead) {
          const targetYaw = Math.atan2(
            lead.group.position.x - u.x,
            lead.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-12 * dt));
          u.aimPivot.rotation.y = u.yaw;

          // 1) Continuous Purple Core Laser (55 m, hits every 0.1 s for 5000 HP)
          u.group.updateMatrixWorld(true);
          ut.coreMuzzle.getWorldPosition(this._muzzleWorld);
          const th =
            lead.kind === 'boss' ? 1.45 : lead.kind === 'mutant' ? 1.18 : 0.85;
          const beamEnd = new THREE.Vector3(
            lead.group.position.x,
            lead.group.position.y + th,
            lead.group.position.z,
          );
          const beamLen = this._muzzleWorld.distanceTo(beamEnd);
          ut.coreBeamMesh.visible = true;
          ut.coreBeamMesh.position.copy(this._muzzleWorld).lerp(beamEnd, 0.5);
          const pulse = 0.88 + Math.sin(now * 0.045) * 0.24;
          ut.coreBeamMesh.scale.set(pulse, pulse, Math.max(0.1, beamLen));
          ut.coreBeamMesh.lookAt(beamEnd);

          ut.coreCooldown = Math.max(0, ut.coreCooldown - dt);
          if (ut.coreCooldown <= 0) {
            ut.coreCooldown = 0.1 * cdMult;
            this.onBlueCoreLaser();
            zombies.damageZombie(lead.id, Math.round(5000 * dmgMult), true);
          }
        } else {
          ut.coreBeamMesh.visible = false;
          ut.coreCooldown = Math.max(0, ut.coreCooldown - dt);
        }

        // 2) Many Screens AOE (35 m, slow 50% -> 0.50, 7500 HP every 0.1 s)
        ut.screenCooldown = Math.max(0, ut.screenCooldown - dt);
        ut.screenRingCooldown = Math.max(0, ut.screenRingCooldown - dt);
        ut.screenSoundCooldown = Math.max(0, ut.screenSoundCooldown - dt);
        if (screenIds.length > 0) {
          ut.screenBeam.visible = true;
          const bMat = ut.screenBeam.material as THREE.MeshBasicMaterial;
          bMat.opacity = 0.18 + Math.sin(now * 0.025 + u.id) * 0.08;
          if (ut.screenRingCooldown <= 0) {
            ut.screenRingCooldown = 0.45;
            this.spawnSonicRing(u.x, u.z, screenRange * 0.72, 0xc026d3);
          }
          if (ut.screenSoundCooldown <= 0) {
            ut.screenSoundCooldown = 0.35;
            this.onTvStatic();
          }
          if (ut.screenCooldown <= 0) {
            ut.screenCooldown = 0.1 * cdMult;
            const scrDmg = Math.round(7500 * dmgMult);
            for (let j = 0; j < screenIds.length; j++) {
              const zid = screenIds[j];
              zombies.applyBlind(zid, 0.5, 0.35); // 50% slow
              zombies.damageZombie(zid, scrDmg, true);
            }
          }
        } else {
          ut.screenBeam.visible = false;
        }

        // 3) Giant Pink Stun Claws (20 m, 250 000 HP every 3 s, STUN 5 s!)
        if (ut.clawSwing > 0) {
          ut.clawSwing = Math.max(0, ut.clawSwing - dt * 3.8);
          u.gunArm.rotation.x = -Math.sin(ut.clawSwing * Math.PI) * 1.4;
          u.gunArm.rotation.z = Math.sin(ut.clawSwing * Math.PI) * 0.38;
        } else {
          u.gunArm.rotation.x = 0;
          u.gunArm.rotation.z = 0;
        }
        ut.clawCooldown = Math.max(0, ut.clawCooldown - dt);
        if (ut.clawCooldown <= 0) {
          const cPool = zombies.getActiveZombies();
          let cTarget = null as (typeof cPool)[number] | null;
          let cBestEff = -1;
          for (let j = 0; j < cPool.length; j++) {
            const z = cPool[j];
            const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
            const effHp = z.hp + z.armor;
            if (d <= clawRange && effHp > cBestEff) {
              cBestEff = effHp;
              cTarget = z;
            }
          }
          if (cTarget) {
            ut.clawCooldown = 3.0 * cdMult;
            ut.clawSwing = 1.0;
            const cYaw = Math.atan2(
              cTarget.group.position.x - u.x,
              cTarget.group.position.z - u.z,
            );
            this.spawnClawSlash(
              cTarget.group.position.x,
              cTarget.group.position.y,
              cTarget.group.position.z,
              cYaw,
              0xff47b5,
            );
            this.onClawSlash();
            zombies.applyStun(cTarget.id, 5.0);
            zombies.damageZombie(cTarget.id, Math.round(250000 * dmgMult));
          }
        }

        // 4) Hand Energy Orb Weapon: charges for 10 s, fires massive SPLASH orb dealing 500 000 HP!
        const chargeTime = 10.0 * cdMult;
        ut.orbCharge = Math.min(chargeTime, ut.orbCharge + dt);
        const pct = ut.orbCharge / chargeTime;
        ut.orbMesh.scale.setScalar(
          0.12 + pct * 0.96 + (pct >= 1 ? Math.sin(now * 0.02) * 0.08 : 0),
        );
        if (pct >= 1 && strongestOrbTarget) {
          ut.orbCharge = 0;
          ut.orbMesh.scale.setScalar(0.12);
          u.group.updateMatrixWorld(true);
          ut.orbMuzzle.getWorldPosition(this._muzzleWorld);
          const orbTargetPt = new THREE.Vector3(
            strongestOrbTarget.group.position.x,
            strongestOrbTarget.group.position.y + 0.9,
            strongestOrbTarget.group.position.z,
          );
          this.spawnEnergyOrb(
            this._muzzleWorld,
            orbTargetPt,
            Math.round(500000 * dmgMult),
            getWorldRange(9.0),
            0xe879f9,
          );
        }
        continue;
      }

      // Special handling: TV Man (750 cost, 15 m AOE blind + light slow 15% + 1 HP / 0.001 s)
      if (u.type === 'tv_man' && u.tvMan) {
        const tv = u.tvMan;
        const tvRange = getWorldRange(def.range);
        const tvPool = zombies.getActiveZombies();
        const hitIds: number[] = [];
        let lead = null as (typeof tvPool)[number] | null;
        let leadT = -1;
        for (let j = 0; j < tvPool.length; j++) {
          const z = tvPool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= tvRange) {
            hitIds.push(z.id);
            if (z.t > leadT) {
              leadT = z.t;
              lead = z;
            }
          }
        }
        tv.soundCooldown = Math.max(0, tv.soundCooldown - dt);
        tv.ringCooldown = Math.max(0, tv.ringCooldown - dt);

        if (lead && hitIds.length > 0) {
          const targetYaw = Math.atan2(
            lead.group.position.x - u.x,
            lead.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-14 * dt));
          u.aimPivot.rotation.y = u.yaw;

          tv.screenBeam.visible = true;
          const beamMat = tv.screenBeam.material as THREE.MeshBasicMaterial;
          beamMat.opacity = 0.18 + Math.sin(performance.now() * 0.03 + u.id) * 0.09;

          if (tv.ringCooldown <= 0) {
            tv.ringCooldown = 0.45;
            this.spawnSonicRing(u.x, u.z, tvRange, 0xc026d3);
          }
          if (tv.soundCooldown <= 0) {
            tv.soundCooldown = 0.35;
            this.onTvStatic();
          }

          // 1 HP every 0.001 s = 1000 * dt HP per frame, continuous throttled bar redraw
          const tickDamage = dt / 0.001;
          for (let j = 0; j < hitIds.length; j++) {
            const zid = hitIds[j];
            zombies.applyBlind(zid, 0.85, 0.25); // very light 15% slow
            zombies.damageZombie(zid, tickDamage, true);
          }
        } else {
          tv.screenBeam.visible = false;
        }
        continue;
      }

      // Special handling: Small Camera Base (flying camera spawning Cameramen, Large Speakermen, and TV Men)
      if (u.type === 'small_camera_base' && u.camBase) {
        const cb = u.camBase;
        cb.hoverPhase += dt * 2.8;
        cb.hoverBody.position.y = 2.05 + Math.sin(cb.hoverPhase) * 0.14;
        cb.rotorL.rotation.y += dt * 22;
        cb.rotorR.rotation.y -= dt * 22;
        const blink = Math.sin(cb.hoverPhase * 3.1) > 0 ? 0x38bdf8 : 0x0ea5e9;
        cb.beaconMat.color.setHex(blink);

        // Rotate gently toward nearest enemy
        const bPool = zombies.getActiveZombies();
        let nearZ = null as (typeof bPool)[number] | null;
        let nearD = Infinity;
        for (let j = 0; j < bPool.length; j++) {
          const z = bPool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d < nearD) {
            nearD = d;
            nearZ = z;
          }
        }
        if (nearZ) {
          const targetYaw = Math.atan2(
            nearZ.group.position.x - u.x,
            nearZ.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-5 * dt));
          u.aimPivot.rotation.y = u.yaw;
        }

        // Spawn timers: 3 Cameramen / 5 s, 2 Large Speakermen / 30 s, 3 TV Men / 60 s
        cb.camTimer -= dt;
        if (cb.camTimer <= 0) {
          cb.camTimer = 5.0;
          cb.pendingQueue.push('base_cam', 'base_cam', 'base_cam');
        }
        cb.speakerTimer -= dt;
        if (cb.speakerTimer <= 0) {
          cb.speakerTimer = 30.0;
          cb.pendingQueue.push('base_large_speaker', 'base_large_speaker');
        }
        cb.tvTimer -= dt;
        if (cb.tvTimer <= 0) {
          cb.tvTimer = 60.0;
          cb.pendingQueue.push('base_tv', 'base_tv', 'base_tv');
        }

        // Cap active allies for smooth performance
        if (cb.pendingQueue.length > 0) {
          cb.staggerTimer -= dt;
          if (cb.staggerTimer <= 0) {
            cb.staggerTimer = 0.25;
            const nextKind = cb.pendingQueue.shift()!;
            if (this.allies.length < 48) {
              const soldier = buildBaseAllyUnit(u.id, nextKind, cb.dropT);
              const pt = this.pathCurve.getPointAt(soldier.t);
              soldier.group.position.set(pt.x, HERO_BLOCK.height, pt.z);
              this.scene.add(soldier.group);
              this.allies.push(soldier);
            }
          }
        }
        continue;
      }

      // Special handling: Titan Clockman (Time Halo 15m 50000/0.1s + Sword 45m 125000/1s + Pistol 55m 75000/1s + Flame Core 12m 225/0.5s)
      if (u.type === 'titan_clockman' && u.titanClock) {
        const tc = u.titanClock;
        // Spin halo and clock hands smoothly
        tc.haloGroup.rotation.z += dt * 1.65;
        tc.clockHandMin.rotation.z -= dt * 2.4;
        tc.clockHandHr.rotation.z -= dt * 0.45;
        if (tc.swordSwing > 0) {
          tc.swordSwing = Math.max(0, tc.swordSwing - dt * 3.8);
          tc.swordArm.rotation.x = -Math.sin(tc.swordSwing * Math.PI) * 1.15;
        } else {
          tc.swordArm.rotation.x *= Math.exp(-10 * dt);
        }

        const haloRange = getWorldRange(15);
        const swordRange = getWorldRange(45);
        const pistolRange = getWorldRange(55);
        const coreRange = getWorldRange(12);
        const pool = zombies.getActiveZombies();
        const haloIds: number[] = [];
        const coreIds: number[] = [];
        let swordTarget = null as (typeof pool)[number] | null;
        let pistolTarget = null as (typeof pool)[number] | null;
        let coreTarget = null as (typeof pool)[number] | null;
        let leadSwordT = -1;
        let leadPistolT = -1;
        let leadCoreT = -1;

        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= haloRange) haloIds.push(z.id);
          if (d <= coreRange) {
            coreIds.push(z.id);
            if (z.t > leadCoreT) {
              leadCoreT = z.t;
              coreTarget = z;
            }
          }
          if (d <= swordRange && z.t > leadSwordT) {
            leadSwordT = z.t;
            swordTarget = z;
          }
          if (d <= pistolRange && z.t > leadPistolT) {
            leadPistolT = z.t;
            pistolTarget = z;
          }
        }

        const lookTarget = swordTarget ?? pistolTarget ?? coreTarget;
        if (lookTarget) {
          const targetYaw = Math.atan2(
            lookTarget.group.position.x - u.x,
            lookTarget.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-8 * dt));
          u.aimPivot.rotation.y = u.yaw;
        }

        // 1) Time Halo (Aureola czasu): 15 m, 50 000 HP every 0.1 s AOE
        tc.haloCooldown -= dt;
        tc.haloRingCooldown -= dt;
        if (haloIds.length > 0 && tc.haloCooldown <= 0) {
          tc.haloCooldown = 0.1;
          if (tc.haloRingCooldown <= 0) {
            tc.haloRingCooldown = 0.35;
            this.spawnSonicRing(u.x, u.z, haloRange, 0xfacc15);
          }
          for (let j = 0; j < haloIds.length; j++) {
            zombies.damageZombie(haloIds[j], 50000, true);
          }
        }

        // 2) Time Sword (Miecz czasu): 45 m, 125 000 HP every 1.0 s
        tc.swordCooldown -= dt;
        if (swordTarget && tc.swordCooldown <= 0) {
          tc.swordCooldown = 1.0;
          tc.swordSwing = 1.0;
          this.spawnClawSlash(
            swordTarget.group.position.x,
            swordTarget.group.position.y + 1.0,
            swordTarget.group.position.z,
            u.yaw,
            0xfacc15,
          );
          this.onClawSlash();
          zombies.damageZombie(swordTarget.id, 125000);
        }

        // 3) Time Pistol (Pistolet czasu): 55 m, 75 000 HP every 1.0 s
        tc.pistolCooldown -= dt;
        if (pistolTarget && tc.pistolCooldown <= 0) {
          tc.pistolCooldown = 1.0;
          u.group.updateMatrixWorld(true);
          tc.pistolMuzzle.getWorldPosition(this._muzzleWorld);
          const pt = new THREE.Vector3(
            pistolTarget.group.position.x,
            pistolTarget.group.position.y + 0.9,
            pistolTarget.group.position.z,
          );
          this.spawnTracer(this._muzzleWorld, pt, 0x38bdf8);
          this.onFireShot();
          zombies.damageZombie(pistolTarget.id, 75000);
        }

        // 4) Flamethrower-style Core: 12 m, 225 HP every 0.5 s
        tc.coreCooldown -= dt;
        tc.coreSoundCooldown = Math.max(0, tc.coreSoundCooldown - dt);
        if (coreTarget && tc.coreCooldown <= 0) {
          tc.coreCooldown = 0.5;
          u.group.updateMatrixWorld(true);
          tc.coreMuzzle.getWorldPosition(this._muzzleWorld);
          const ct = new THREE.Vector3(
            coreTarget.group.position.x,
            HERO_BLOCK.height + 0.65,
            coreTarget.group.position.z,
          );
          this.spawnFlameStream(this._muzzleWorld, ct, getWorldRange(3.5), false);
          this.spawnFlamePool(ct.x, ct.z, getWorldRange(3.0), 0xf59e0b);
          if (tc.coreSoundCooldown <= 0) {
            tc.coreSoundCooldown = 0.4;
            this.onFlameShot();
          }
          for (let j = 0; j < coreIds.length; j++) {
            zombies.damageZombie(coreIds[j], 225, true);
          }
        }
        continue;
      }

      // Special handling: Upgraded Titan Drillman (Dragon True Form — uses ALL 7 weapons!)
      // 1) Dragon Jaw Eat/Chomp (18m, 42M/2.4s + instant devour on weakened non-boss)
      // 2) Right-Arm Giant Spiral Drill (48m, 3M/0.12s)
      // 3) Left Spiked Claw Stun AOE (16m, 18M/2.2s, stun 3.5s)
      // 4) Crimson Chest Core Laser + Flame Pulse (54m, 12M/0.2s)
      // 5) Twin Shoulder Black Drill Spike Missiles (52m, 2x 6M Splash/0.8s)
      // 6) Giant Steel Scythe Wings Shockwave AOE (34m, 5.5M/0.6s + slow 35%)
      // 7) Segmented Drill Dragon Tail Whip AOE (26m, 3.5M/0.5s)
      if (u.type === 'upgraded_titan_drillman' && u.upgradedDrill) {
        const ud = u.upgradedDrill;
        ud.drillSpinGroup.rotation.z += dt * 24;

        // Smooth weapon animations
        if (ud.jawAnim > 0) {
          ud.jawAnim = Math.max(0, ud.jawAnim - dt * 2.8);
          ud.jawGroup.rotation.x = Math.sin(ud.jawAnim * Math.PI) * 0.92;
        } else {
          ud.jawGroup.rotation.x *= Math.exp(-10 * dt);
        }
        if (ud.drillThrust > 0) {
          ud.drillThrust = Math.max(0, ud.drillThrust - dt * 5.0);
          ud.drillArmGroup.position.z = 0.1 + Math.sin(ud.drillThrust * Math.PI) * 0.95;
        } else {
          ud.drillArmGroup.position.z = 0.1;
        }
        if (ud.clawSwing > 0) {
          ud.clawSwing = Math.max(0, ud.clawSwing - dt * 3.5);
          ud.clawArmGroup.rotation.x = -Math.sin(ud.clawSwing * Math.PI) * 1.15;
        } else {
          ud.clawArmGroup.rotation.x *= Math.exp(-9 * dt);
        }
        if (ud.wingFlap > 0) {
          ud.wingFlap = Math.max(0, ud.wingFlap - dt * 3.0);
          const flap = Math.sin(ud.wingFlap * Math.PI) * 0.48;
          ud.wingL.rotation.y = -flap;
          ud.wingR.rotation.y = flap;
        } else {
          ud.wingL.rotation.y *= Math.exp(-6 * dt);
          ud.wingR.rotation.y *= Math.exp(-6 * dt);
        }
        if (ud.tailWhip > 0) {
          ud.tailWhip = Math.max(0, ud.tailWhip - dt * 4.2);
          ud.tailGroup.rotation.y = Math.sin(ud.tailWhip * Math.PI * 2) * 0.85;
        } else {
          ud.tailGroup.rotation.y = Math.sin(performance.now() * 0.0024 + u.id) * 0.18;
        }

        const coreR = getWorldRange(54);
        const spikeR = getWorldRange(52);
        const drillR = getWorldRange(48);
        const wingR = getWorldRange(34);
        const tailR = getWorldRange(26);
        const jawR = getWorldRange(18);
        const clawR = getWorldRange(16);

        const pool = zombies.getActiveZombies();
        const wingIds: number[] = [];
        const tailIds: number[] = [];
        const clawIds: number[] = [];
        let coreT = null as (typeof pool)[number] | null;
        let spikeT = null as (typeof pool)[number] | null;
        let drillT = null as (typeof pool)[number] | null;
        let jawT = null as (typeof pool)[number] | null;
        let leadCoreT = -1;
        let leadSpikeT = -1;
        let leadDrillT = -1;
        let bestJawHp = -1;

        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= wingR) wingIds.push(z.id);
          if (d <= tailR) tailIds.push(z.id);
          if (d <= clawR) clawIds.push(z.id);
          if (d <= jawR && z.hp > bestJawHp) {
            bestJawHp = z.hp;
            jawT = z;
          }
          if (d <= drillR && z.t > leadDrillT) {
            leadDrillT = z.t;
            drillT = z;
          }
          if (d <= spikeR && z.t > leadSpikeT) {
            leadSpikeT = z.t;
            spikeT = z;
          }
          if (d <= coreR && z.t > leadCoreT) {
            leadCoreT = z.t;
            coreT = z;
          }
        }

        const lookT = jawT ?? drillT ?? coreT;
        if (lookT) {
          const targetYaw = Math.atan2(
            lookT.group.position.x - u.x,
            lookT.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-8 * dt));
          u.aimPivot.rotation.y = u.yaw;
        }

        // 1) Dragon Jaw Eat / Devour: 18m, 42M / 2.4s (instantly devours weakened non-boss enemies!)
        ud.biteCooldown -= dt;
        if (jawT && ud.biteCooldown <= 0) {
          ud.biteCooldown = 2.4;
          ud.jawAnim = 1.0;
          u.group.updateMatrixWorld(true);
          ud.jawMuzzle.getWorldPosition(this._muzzleWorld);
          const jp = new THREE.Vector3(
            jawT.group.position.x,
            jawT.group.position.y + 0.9,
            jawT.group.position.z,
          );
          this.spawnCoreLaserBeam(this._muzzleWorld, jp, 0xff1e42);
          this.spawnSonicRing(jawT.group.position.x, jawT.group.position.z, getWorldRange(6.5), 0xff1e42);
          this.spawnFlamePool(jawT.group.position.x, jawT.group.position.z, getWorldRange(4.0), 0xef4444);
          this.onClawSlash();
          const isBoss = jawT.kind === 'boss' || jawT.isFinalBoss;
          const devourDmg = !isBoss && jawT.hp <= jawT.maxHp * 0.65 ? Math.max(42_000_000, jawT.hp + 1) : 42_000_000;
          zombies.damageZombie(jawT.id, devourDmg, true);
        }

        // 2) Right-Arm Giant Spiral Drill: 48m, 3M / 0.12s
        ud.drillCooldown -= dt;
        if (drillT && ud.drillCooldown <= 0) {
          ud.drillCooldown = 0.12;
          ud.drillThrust = 1.0;
          u.group.updateMatrixWorld(true);
          ud.drillMuzzle.getWorldPosition(this._muzzleWorld);
          const dp = new THREE.Vector3(
            drillT.group.position.x,
            drillT.group.position.y + 0.95,
            drillT.group.position.z,
          );
          this.spawnTracer(this._muzzleWorld, dp, 0xe2e8f0);
          this.spawnTracer(this._muzzleWorld, dp, 0xff1e42);
          zombies.damageZombie(drillT.id, 3_000_000, true);
        }

        // 3) Left Spiked Claw Stun Slash: 16m, 18M / 2.2s + Stun 3.5s
        ud.clawCooldown -= dt;
        if (clawIds.length > 0 && ud.clawCooldown <= 0) {
          ud.clawCooldown = 2.2;
          ud.clawSwing = 1.0;
          this.onClawSlash();
          this.spawnSonicRing(u.x, u.z, clawR, 0xdc2626);
          for (let j = 0; j < clawIds.length; j++) {
            zombies.applyStun(clawIds[j], 3.5);
            zombies.damageZombie(clawIds[j], 18_000_000, true);
          }
        }

        // 4) Blazing Crimson Chest Core Laser: 54m, 12M / 0.2s + flame ground burst
        ud.coreCooldown -= dt;
        ud.corePulseCooldown = Math.max(0, ud.corePulseCooldown - dt);
        if (coreT && ud.coreCooldown <= 0) {
          ud.coreCooldown = 0.2;
          u.group.updateMatrixWorld(true);
          ud.coreMuzzle.getWorldPosition(this._muzzleWorld);
          const cp = new THREE.Vector3(
            coreT.group.position.x,
            coreT.group.position.y + 0.95,
            coreT.group.position.z,
          );
          this.spawnCoreLaserBeam(this._muzzleWorld, cp, 0xff1e42);
          if (ud.corePulseCooldown <= 0) {
            ud.corePulseCooldown = 0.45;
            this.spawnFlamePool(cp.x, cp.z, getWorldRange(3.6), 0xff2e4c);
            this.onBlueCoreLaser();
          }
          zombies.damageZombie(coreT.id, 12_000_000, true);
        }

        // 5) Twin Shoulder Black Drill Spike Missiles: 52m, 2x 6M Splash (6m) / 0.8s
        ud.spikeCooldown -= dt;
        if (spikeT && ud.spikeCooldown <= 0) {
          ud.spikeCooldown = 0.8;
          u.group.updateMatrixWorld(true);
          const spTarget = new THREE.Vector3(
            spikeT.group.position.x,
            spikeT.group.position.y + 0.9,
            spikeT.group.position.z,
          );
          ud.shoulderMuzzleL.getWorldPosition(this._muzzleWorld);
          this.spawnTracer(this._muzzleWorld, spTarget, 0xff3b5c);
          ud.shoulderMuzzleR.getWorldPosition(this._muzzleWorld);
          this.spawnTracer(this._muzzleWorld, spTarget, 0x1e293b);
          this.spawnSonicRing(spTarget.x, spTarget.z, getWorldRange(6), 0xf97316);
          this.onFireShot();
          zombies.damageInRadius(spTarget.x, spTarget.z, getWorldRange(6), 12_000_000);
        }

        // 6) Giant Curved Steel Scythe-Wings Shockwave AOE: 34m, 5.5M / 0.6s + Slow 35%
        ud.wingCooldown -= dt;
        ud.wingRingCooldown -= dt;
        if (wingIds.length > 0 && ud.wingCooldown <= 0) {
          ud.wingCooldown = 0.6;
          ud.wingFlap = 1.0;
          if (ud.wingRingCooldown <= 0) {
            ud.wingRingCooldown = 0.7;
            this.spawnSonicRing(u.x, u.z, wingR, 0x94a3b8);
            this.spawnSonicRing(u.x, u.z, wingR * 0.72, 0xff1e42);
          }
          zombies.slowInRadius(u.x, u.z, wingR, 0.65, 1.1);
          for (let j = 0; j < wingIds.length; j++) {
            zombies.damageZombie(wingIds[j], 5_500_000, true);
          }
        }

        // 7) Segmented Drill Dragon Tail Whip AOE: 26m, 3.5M / 0.5s
        ud.tailCooldown -= dt;
        if (tailIds.length > 0 && ud.tailCooldown <= 0) {
          ud.tailCooldown = 0.5;
          ud.tailWhip = 1.0;
          u.group.updateMatrixWorld(true);
          ud.tailTipMuzzle.getWorldPosition(this._muzzleWorld);
          const firstTail = pool.find((z) => z.id === tailIds[0]);
          if (firstTail) {
            this.spawnTracer(
              this._muzzleWorld,
              new THREE.Vector3(firstTail.group.position.x, firstTail.group.position.y + 0.75, firstTail.group.position.z),
              0xf97316,
            );
          }
          for (let j = 0; j < tailIds.length; j++) {
            zombies.damageZombie(tailIds[j], 3_500_000, true);
          }
        }
        continue;
      }

      // Special handling: Titan DrillMan (Drills 45m 125k/0.1s + Seismic 15m 2.5M/0.4s + Core Laser 50m 125k/0.1s + Drill Walls 60s max 4)
      if (u.type === 'titan_drillman' && u.titanDrill) {
        const td = u.titanDrill;
        td.drillL.rotation.z += dt * 18;
        td.drillR.rotation.z -= dt * 18;

        const coreRange = getWorldRange(50);
        const drillRange = getWorldRange(45);
        const quakeRange = getWorldRange(15);
        const pool = zombies.getActiveZombies();
        const quakeIds: number[] = [];
        let leadCore = null as (typeof pool)[number] | null;
        let leadDrill = null as (typeof pool)[number] | null;
        let leadCoreT = -1;
        let leadDrillT = -1;

        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= quakeRange) quakeIds.push(z.id);
          if (d <= drillRange && z.t > leadDrillT) {
            leadDrillT = z.t;
            leadDrill = z;
          }
          if (d <= coreRange && z.t > leadCoreT) {
            leadCoreT = z.t;
            leadCore = z;
          }
        }

        const lookT = leadDrill ?? leadCore;
        if (lookT) {
          const targetYaw = Math.atan2(
            lookT.group.position.x - u.x,
            lookT.group.position.z - u.z,
          );
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-9 * dt));
          u.aimPivot.rotation.y = u.yaw;
        }

        // 1) Arm Drills: 125 000 HP every 0.1 s within 45 m
        td.drillCooldown -= dt;
        if (leadDrill && td.drillCooldown <= 0) {
          td.drillCooldown = 0.1;
          u.group.updateMatrixWorld(true);
          td.drillMuzzleL.getWorldPosition(this._muzzleWorld);
          const lp = new THREE.Vector3(
            leadDrill.group.position.x,
            leadDrill.group.position.y + 0.9,
            leadDrill.group.position.z,
          );
          this.spawnTracer(this._muzzleWorld, lp, 0xf59e0b);
          td.drillMuzzleR.getWorldPosition(this._muzzleWorld);
          this.spawnTracer(this._muzzleWorld, lp, 0xfde047);
          zombies.damageZombie(leadDrill.id, 125000, true);
        }

        // 2) Close-range Ground Drilling AOE: 2 500 000 HP every 0.4 s within 15 m
        td.quakeCooldown -= dt;
        td.quakeRingCooldown -= dt;
        if (quakeIds.length > 0 && td.quakeCooldown <= 0) {
          td.quakeCooldown = 0.4;
          if (td.quakeRingCooldown <= 0) {
            td.quakeRingCooldown = 0.4;
            this.spawnSonicRing(u.x, u.z, quakeRange, 0xf97316);
          }
          for (let j = 0; j < quakeIds.length; j++) {
            zombies.damageZombie(quakeIds[j], 2500000, true);
          }
        }

        // 3) Core Laser: 125 000 HP every 0.1 s within 50 m
        td.coreCooldown -= dt;
        if (leadCore && td.coreCooldown <= 0) {
          td.coreCooldown = 0.1;
          u.group.updateMatrixWorld(true);
          td.coreMuzzle.getWorldPosition(this._muzzleWorld);
          const cp = new THREE.Vector3(
            leadCore.group.position.x,
            leadCore.group.position.y + 0.95,
            leadCore.group.position.z,
          );
          this.spawnCoreLaserBeam(this._muzzleWorld, cp, 0xf59e0b);
          this.onBlueCoreLaser();
          zombies.damageZombie(leadCore.id, 125000, true);
        }

        // 4) Drill Wall Spawner: every 60 s, limit 4 alive (spawns next when one dies)
        let ownWalls = 0;
        const usedSlots = new Set<number>();
        for (let k = 0; k < this.drillWalls.length; k++) {
          if (this.drillWalls[k].ownerId === u.id) {
            ownWalls++;
            usedSlots.add(this.drillWalls[k].slotIndex);
          }
        }
        if (ownWalls < 4) {
          td.wallTimer -= dt;
          if (td.wallTimer <= 0) {
            td.wallTimer = 60.0;
            const slotOffsets = [0, 0.045, -0.045, 0.09];
            let slotIdx = 0;
            for (let s = 0; s < 4; s++) {
              if (!usedSlots.has(s)) {
                slotIdx = s;
                break;
              }
            }
            const wt = Math.max(0.04, Math.min(0.96, td.dropT + slotOffsets[slotIdx]));
            const wPt = this.pathCurve.getPointAt(wt);
            const wTan = this.pathCurve.getTangentAt(wt);
            const wYaw = Math.atan2(-wTan.x, -wTan.z);
            const wall = buildDrillWall(u.id, slotIdx, wPt.x, wPt.z, wYaw);
            this.scene.add(wall.group);
            this.drillWalls.push(wall);
            this.spawnSonicRing(wPt.x, wPt.z, 2.2, 0xf97316);
          }
        }
        continue;
      }

      // Special handling: Drillman (Drills 16m 120/0.25s + Seismic AOE 12m 180/1.5s + 20% Slow)
      if (u.type === 'drillman' && u.smallSpecial) {
        const sp = u.smallSpecial;
        if (sp.leftSpinner) sp.leftSpinner.rotation.z += dt * 16;
        if (sp.rightSpinner) sp.rightSpinner.rotation.z -= dt * 16;
        const mainRange = getWorldRange(16);
        const quakeRange = getWorldRange(12);
        const pool = zombies.getActiveZombies();
        const quakeIds: number[] = [];
        let lead = null as (typeof pool)[number] | null;
        let leadT = -1;
        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= quakeRange) quakeIds.push(z.id);
          if (d <= mainRange && z.t > leadT) {
            leadT = z.t;
            lead = z;
          }
        }
        if (lead) {
          const targetYaw = Math.atan2(lead.group.position.x - u.x, lead.group.position.z - u.z);
          u.yaw = targetYaw;
          u.aimPivot.rotation.y = targetYaw;
          u.cooldown -= dt;
          if (u.cooldown <= 0) {
            u.cooldown = 0.25;
            u.group.updateMatrixWorld(true);
            u.muzzlePoint.getWorldPosition(this._muzzleWorld);
            this.spawnTracer(this._muzzleWorld, new THREE.Vector3(lead.group.position.x, lead.group.position.y + 0.85, lead.group.position.z), 0xf59e0b);
            zombies.damageZombie(lead.id, 120, true);
          }
        }
        sp.secondaryCooldown -= dt;
        if (quakeIds.length > 0 && sp.secondaryCooldown <= 0) {
          sp.secondaryCooldown = 1.5;
          this.spawnSonicRing(u.x, u.z, quakeRange, 0xf59e0b);
          zombies.slowInRadius(u.x, u.z, quakeRange, 0.8, 1.8);
          for (let j = 0; j < quakeIds.length; j++) zombies.damageZombie(quakeIds[j], 180, true);
        }
        continue;
      }

      // Special handling: Speakerman (Hand Punch AOE + Sound Blast 22m 90/0.2s + Slow 25%)
      if (u.type === 'speakerman' && u.smallSpecial) {
        const sp = u.smallSpecial;
        const soundRange = getWorldRange(22);
        const punchRange = getWorldRange(28);
        const pool = zombies.getActiveZombies();
        const soundIds: number[] = [];
        let lead = null as (typeof pool)[number] | null;
        let leadT = -1;
        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= soundRange) soundIds.push(z.id);
          if (d <= punchRange && z.t > leadT) {
            leadT = z.t;
            lead = z;
          }
        }
        // Smooth punch arm recoil back to rest
        u.gunArm.position.z *= Math.exp(-dt * 14);
        if (lead) {
          u.yaw = Math.atan2(lead.group.position.x - u.x, lead.group.position.z - u.z);
          u.aimPivot.rotation.y = u.yaw;
          sp.secondaryCooldown -= dt;
          if (sp.secondaryCooldown <= 0) {
            sp.secondaryCooldown = 0.65;
            // Expressive forward punch thrust with his right hand!
            u.gunArm.position.z = 0.42;
            this.spawnSonicRing(lead.group.position.x, lead.group.position.z, getWorldRange(4), 0xef4444);
            zombies.damageInRadius(lead.group.position.x, lead.group.position.z, getWorldRange(4), 280);
          }
        }
        u.cooldown -= dt;
        sp.ringCooldown -= dt;
        if (soundIds.length > 0 && u.cooldown <= 0) {
          u.cooldown = 0.2;
          u.gunArm.position.z = Math.max(u.gunArm.position.z, 0.24);
          if (sp.ringCooldown <= 0) {
            sp.ringCooldown = 0.5;
            this.spawnSonicRing(u.x, u.z, soundRange, 0xef4444);
          }
          zombies.slowInRadius(u.x, u.z, soundRange, 0.75, 0.6);
          for (let j = 0; j < soundIds.length; j++) zombies.damageZombie(soundIds[j], 90, true);
        }
        continue;
      }

      // Special handling: Large Speakerman (Heavy Fist Slam AOE 16m 450/0.9s + Speaker Blast AOE 24m 160/0.25s + Slow 30%)
      if (u.type === 'large_speakerman' && u.smallSpecial) {
        const sp = u.smallSpecial;
        const slamRange = getWorldRange(16);
        const soundRange = getWorldRange(24);
        const pool = zombies.getActiveZombies();
        const soundIds: number[] = [];
        let lead = null as (typeof pool)[number] | null;
        let leadT = -1;
        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= soundRange) soundIds.push(z.id);
          if (d <= slamRange && z.t > leadT) {
            leadT = z.t;
            lead = z;
          }
        }
        if (lead) {
          u.yaw = Math.atan2(lead.group.position.x - u.x, lead.group.position.z - u.z);
          u.aimPivot.rotation.y = u.yaw;
          sp.secondaryCooldown -= dt;
          if (sp.secondaryCooldown <= 0) {
            sp.secondaryCooldown = 0.9;
            u.recoil = 1.0;
            u.flashTimer = 0.1;
            u.muzzleFlash.visible = true;
            this.spawnSonicRing(
              lead.group.position.x,
              lead.group.position.z,
              getWorldRange(6),
              0xff1e42,
            );
            this.onFireShot();
            zombies.damageInRadius(
              lead.group.position.x,
              lead.group.position.z,
              getWorldRange(6),
              450,
            );
          }
        }
        u.cooldown -= dt;
        sp.ringCooldown -= dt;
        if (soundIds.length > 0 && u.cooldown <= 0) {
          u.cooldown = 0.25;
          if (sp.ringCooldown <= 0) {
            sp.ringCooldown = 0.55;
            this.spawnSonicRing(u.x, u.z, soundRange, 0xef4444);
          }
          zombies.slowInRadius(u.x, u.z, soundRange, 0.7, 1.2);
          for (let j = 0; j < soundIds.length; j++) zombies.damageZombie(soundIds[j], 160, true);
        }
        continue;
      }

      // Special handling: Clockman (Time Pistol Splash 30m 320/0.4s + Time Pulse AOE 20m 150/0.8s + Slow 30%)
      if (u.type === 'clockman' && u.smallSpecial) {
        const sp = u.smallSpecial;
        if (u.spinner) u.spinner.rotation.z += dt * 2.2;
        const pistolRange = getWorldRange(30);
        const pulseRange = getWorldRange(20);
        const pool = zombies.getActiveZombies();
        const pulseIds: number[] = [];
        let lead = null as (typeof pool)[number] | null;
        let leadT = -1;
        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= pulseRange) pulseIds.push(z.id);
          if (d <= pistolRange && z.t > leadT) {
            leadT = z.t;
            lead = z;
          }
        }
        if (lead) {
          u.yaw = Math.atan2(lead.group.position.x - u.x, lead.group.position.z - u.z);
          u.aimPivot.rotation.y = u.yaw;
          u.cooldown -= dt;
          if (u.cooldown <= 0) {
            u.cooldown = 0.4;
            u.group.updateMatrixWorld(true);
            u.muzzlePoint.getWorldPosition(this._muzzleWorld);
            const pt = new THREE.Vector3(lead.group.position.x, lead.group.position.y + 0.85, lead.group.position.z);
            this.spawnTracer(this._muzzleWorld, pt, 0x38bdf8);
            zombies.damageInRadius(lead.group.position.x, lead.group.position.z, getWorldRange(3.5), 320);
          }
        }
        sp.secondaryCooldown -= dt;
        if (pulseIds.length > 0 && sp.secondaryCooldown <= 0) {
          sp.secondaryCooldown = 0.8;
          this.spawnSonicRing(u.x, u.z, pulseRange, 0xfacc15);
          zombies.slowInRadius(u.x, u.z, pulseRange, 0.7, 1.2);
          for (let j = 0; j < pulseIds.length; j++) zombies.damageZombie(pulseIds[j], 150, true);
        }
        continue;
      }

      // Special handling: Upgraded Titan Clockman (cost 1.5M, limit 1)
      // Pistol 55m 2.25M/1s | Halo 45m 4.5M/0.5s | Flame Core 15m 25M/0.2s (yellow) | Claw 12m 50M/5s (stun 10s) | Laser 30m 12M/0.5s | Walls max 2 (150M HP, 10M/1s)
      if (u.type === 'upgraded_titan_clockman' && u.upgradedClock) {
        const uc = u.upgradedClock;
        uc.haloGroup.rotation.z += dt * 1.9;
        uc.haloGroupOuter.rotation.z -= dt * 1.25;
        uc.clockHandMin.rotation.z -= dt * 3.2;
        uc.clockHandHr.rotation.z -= dt * 0.65;
        if (uc.clawSwing > 0) {
          uc.clawSwing = Math.max(0, uc.clawSwing - dt * 3.4);
          uc.clawArm.rotation.x = -Math.sin(uc.clawSwing * Math.PI) * 1.1;
        } else {
          uc.clawArm.rotation.x *= Math.exp(-9 * dt);
        }

        const pistolR = getWorldRange(55);
        const haloR = getWorldRange(45);
        const laserR = getWorldRange(30);
        const coreR = getWorldRange(15);
        const clawR = getWorldRange(12);
        const pool = zombies.getActiveZombies();
        const haloIds: number[] = [];
        const coreIds: number[] = [];
        const clawIds: number[] = [];
        let pistolT = null as (typeof pool)[number] | null;
        let laserT = null as (typeof pool)[number] | null;
        let coreT = null as (typeof pool)[number] | null;
        let leadPT = -1;
        let leadLT = -1;
        let leadCT = -1;

        for (let j = 0; j < pool.length; j++) {
          const z = pool[j];
          const d = Math.hypot(z.group.position.x - u.x, z.group.position.z - u.z);
          if (d <= haloR) haloIds.push(z.id);
          if (d <= coreR) {
            coreIds.push(z.id);
            if (z.t > leadCT) { leadCT = z.t; coreT = z; }
          }
          if (d <= clawR) clawIds.push(z.id);
          if (d <= laserR && z.t > leadLT) { leadLT = z.t; laserT = z; }
          if (d <= pistolR && z.t > leadPT) { leadPT = z.t; pistolT = z; }
        }

        const lookT = laserT ?? pistolT ?? coreT;
        if (lookT) {
          const targetYaw = Math.atan2(lookT.group.position.x - u.x, lookT.group.position.z - u.z);
          let delta = targetYaw - u.yaw;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          u.yaw += delta * (1 - Math.exp(-8 * dt));
          u.aimPivot.rotation.y = u.yaw;
        }

        // 1) Time Halo: 45 m, 4.5M / 0.5 s AOE + slow
        uc.haloCooldown -= dt;
        uc.haloRingCooldown -= dt;
        if (haloIds.length > 0 && uc.haloCooldown <= 0) {
          uc.haloCooldown = 0.5;
          if (uc.haloRingCooldown <= 0) {
            uc.haloRingCooldown = 0.65;
            this.spawnSonicRing(u.x, u.z, haloR, 0xfacc15);
          }
          zombies.slowInRadius(u.x, u.z, haloR, 0.72, 0.9);
          for (let j = 0; j < haloIds.length; j++) zombies.damageZombie(haloIds[j], 4_500_000, true);
        }

        // 2) Time Pistol: 55 m, 2.25M / 1.0 s
        uc.pistolCooldown -= dt;
        if (pistolT && uc.pistolCooldown <= 0) {
          uc.pistolCooldown = 1.0;
          u.group.updateMatrixWorld(true);
          uc.pistolMuzzle.getWorldPosition(this._muzzleWorld);
          this.spawnTracer(this._muzzleWorld, new THREE.Vector3(pistolT.group.position.x, pistolT.group.position.y + 0.95, pistolT.group.position.z), 0x38bdf8);
          this.onFireShot();
          zombies.damageZombie(pistolT.id, 2_250_000);
        }

        // 3) Arm Laser: 30 m, 12M / 0.5 s
        uc.laserCooldown -= dt;
        if (laserT && uc.laserCooldown <= 0) {
          uc.laserCooldown = 0.5;
          u.group.updateMatrixWorld(true);
          uc.laserMuzzle.getWorldPosition(this._muzzleWorld);
          this.spawnCoreLaserBeam(this._muzzleWorld, new THREE.Vector3(laserT.group.position.x, laserT.group.position.y + 0.95, laserT.group.position.z), 0x38bdf8);
          this.onBlueCoreLaser();
          zombies.damageZombie(laserT.id, 12_000_000, true);
        }

        // 4) Yellow Flamethrower Core: 15 m, 25M / 0.2 s
        uc.coreCooldown -= dt;
        uc.coreSoundCooldown = Math.max(0, uc.coreSoundCooldown - dt);
        if (coreT && uc.coreCooldown <= 0) {
          uc.coreCooldown = 0.2;
          u.group.updateMatrixWorld(true);
          uc.coreMuzzle.getWorldPosition(this._muzzleWorld);
          const ct = new THREE.Vector3(coreT.group.position.x, HERO_BLOCK.height + 0.65, coreT.group.position.z);
          this.spawnFlameStream(this._muzzleWorld, ct, getWorldRange(4.0), false);
          this.spawnFlamePool(ct.x, ct.z, getWorldRange(3.2), 0xfef08a);
          if (uc.coreSoundCooldown <= 0) {
            uc.coreSoundCooldown = 0.35;
            this.onFlameShot();
          }
          for (let j = 0; j < coreIds.length; j++) zombies.damageZombie(coreIds[j], 25_000_000, true);
        }

        // 5) Stun Claw: 12 m, every 5.0 s stuns for 10.0 s and deals 50M dmg!
        uc.clawCooldown -= dt;
        if (clawIds.length > 0 && uc.clawCooldown <= 0) {
          uc.clawCooldown = 5.0;
          uc.clawSwing = 1.0;
          this.onClawSlash();
          this.spawnSonicRing(u.x, u.z, clawR, 0xfef08a);
          for (let j = 0; j < clawIds.length; j++) {
            zombies.applyStun(clawIds[j], 10.0);
            zombies.damageZombie(clawIds[j], 50_000_000, true);
          }
        }

        // 6) Time Wall Spawner: limit 2 alive, 150M HP, 10M dmg / 1.0 s
        let ownWalls = 0;
        const usedSlots = new Set<number>();
        for (let k = 0; k < this.drillWalls.length; k++) {
          if (this.drillWalls[k].ownerId === u.id) {
            ownWalls++;
            usedSlots.add(this.drillWalls[k].slotIndex);
          }
        }
        if (ownWalls < 2) {
          uc.wallTimer -= dt;
          if (uc.wallTimer <= 0) {
            uc.wallTimer = 30.0;
            const slotOffsets = [0, 0.055];
            const slotIdx = !usedSlots.has(0) ? 0 : 1;
            const wt = Math.max(0.04, Math.min(0.96, uc.dropT + slotOffsets[slotIdx]));
            const wPt = this.pathCurve.getPointAt(wt);
            const wTan = this.pathCurve.getTangentAt(wt);
            const wYaw = Math.atan2(-wTan.x, -wTan.z);
            const wall = buildClockWall(u.id, slotIdx, wPt.x, wPt.z, wYaw);
            this.scene.add(wall.group);
            this.drillWalls.push(wall);
            this.spawnSonicRing(wPt.x, wPt.z, 2.5, 0xfacc15);
          }
        }
        continue;
      }

      // Target leading zombie furthest along the winding path within range
      const worldRange = getWorldRange(def.range * lvlRange);
      let bestTarget = null as (typeof active)[number] | null;
      let bestProgress = -1;
      for (let j = 0; j < active.length; j++) {
        const z = active[j];
        const dist = Math.hypot(
          z.group.position.x - u.x,
          z.group.position.z - u.z,
        );
        if (dist <= worldRange && z.t > bestProgress) {
          bestProgress = z.t;
          bestTarget = z;
        }
      }

      if (bestTarget) {
        const dx = bestTarget.group.position.x - u.x;
        const dz = bestTarget.group.position.z - u.z;
        const targetYaw = Math.atan2(dx, dz);
        let delta = targetYaw - u.yaw;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        u.yaw += delta * (1 - Math.exp(-14 * dt));
        u.aimPivot.rotation.y = u.yaw;

        if (u.type === 'miniguner' && u.spinner) {
          u.spinner.rotation.z += dt * 26;
        }

        if (u.cooldown <= 0) {
          u.cooldown = def.fireInterval;
          u.recoil = 1.0;
          u.flashTimer = u.type === 'miniguner' ? 0.055 : 0.075;
          u.muzzleFlash.visible = true;
          u.muzzleFlash.rotation.z = Math.random() * Math.PI;

          u.group.updateMatrixWorld(true);
          u.muzzlePoint.getWorldPosition(this._muzzleWorld);

          if (u.type === 'grenadier') {
            const landPt = new THREE.Vector3(
              bestTarget.group.position.x,
              HERO_BLOCK.height + 0.18,
              bestTarget.group.position.z,
            );
            this.spawnBomb(
              this._muzzleWorld,
              landPt,
              Math.round(def.damage * lvlDmg),
              getWorldRange(def.aoeRadius ?? 5.5),
            );
          } else if (u.type === 'rpg') {
            const landPt = new THREE.Vector3(
              bestTarget.group.position.x,
              HERO_BLOCK.height + 0.35,
              bestTarget.group.position.z,
            );
            this.spawnRocket(
              this._muzzleWorld,
              landPt,
              Math.round(def.damage * lvlDmg),
              getWorldRange(def.aoeRadius ?? 7.5),
            );
          } else if (u.type === 'archer') {
            const targetHeight =
              bestTarget.kind === 'boss'
                ? 1.45
                : bestTarget.kind === 'mutant'
                  ? 1.18
                  : bestTarget.kind === 'runner'
                    ? 0.72
                    : 0.85;
            const targetPt = new THREE.Vector3(
              bestTarget.group.position.x,
              bestTarget.group.position.y + targetHeight,
              bestTarget.group.position.z,
            );
            this.spawnArrow(
              this._muzzleWorld,
              targetPt,
              bestTarget.id,
              Math.round(def.damage * lvlDmg),
            );
          } else if (u.type === 'flamethrower') {
            const targetHeight =
              bestTarget.kind === 'boss'
                ? 1.4
                : bestTarget.kind === 'mutant'
                  ? 1.15
                  : bestTarget.kind === 'runner'
                    ? 0.7
                    : 0.85;
            const splashWorldRadius = getWorldRange(def.aoeRadius ?? 6.5);
            const sweepAngle = Math.sin(performance.now() * 0.009 + u.id) * 0.16;
            u.gunArm.rotation.y = sweepAngle;
            const tx = bestTarget.group.position.x;
            const tz = bestTarget.group.position.z;
            const dx = tx - u.x;
            const dz = tz - u.z;
            const distToTarget = Math.max(0.5, Math.hypot(dx, dz));
            const baseFwdX = dx / distToTarget;
            const baseFwdZ = dz / distToTarget;
            const cosS = Math.cos(sweepAngle);
            const sinS = Math.sin(sweepAngle);
            const fwdX = baseFwdX * cosS - baseFwdZ * sinS;
            const fwdZ = baseFwdX * sinS + baseFwdZ * cosS;

            const sprayEndX = u.x + fwdX * distToTarget;
            const sprayEndZ = u.z + fwdZ * distToTarget;
            const targetPt = new THREE.Vector3(
              sprayEndX,
              bestTarget.group.position.y + targetHeight,
              sprayEndZ,
            );
            this.spawnFlameStream(this._muzzleWorld, targetPt, splashWorldRadius);
            this.onFlameShot();

            // True AOE cone + splash hit on every zombie inside the spray cone OR splash radius
            const burnDur = def.burnDuration ?? 10;
            const burnDmg = def.burnDamage ?? 500;
            const burnInt = def.burnInterval ?? 2;
            const cosHalfCone = Math.cos(0.48); // ~55° wide cone
            const maxConeReach = worldRange + 1.25;
            const pool = zombies.getActiveZombies();
            const hitIds: number[] = [];
            for (let j = 0; j < pool.length; j++) {
              const zb = pool[j];
              const zx = zb.group.position.x;
              const zz = zb.group.position.z;
              const toSplashDist = Math.hypot(zx - tx, zz - tz);
              let inCone = false;
              const vx = zx - u.x;
              const vz = zz - u.z;
              const vLen = Math.hypot(vx, vz);
              if (vLen <= maxConeReach) {
                if (vLen < 1.1) {
                  inCone = true;
                } else {
                  const dot = (vx * fwdX + vz * fwdZ) / vLen;
                  if (dot >= cosHalfCone) inCone = true;
                }
              }
              if (inCone || toSplashDist <= splashWorldRadius) {
                hitIds.push(zb.id);
              }
            }
            for (let j = 0; j < hitIds.length; j++) {
              const id = hitIds[j];
              zombies.applyBurn(id, burnDur, burnDmg, burnInt);
              zombies.damageZombie(id, def.damage);
            }
          } else {
            const targetHeight =
              bestTarget.kind === 'boss'
                ? 1.45
                : bestTarget.kind === 'mutant'
                  ? 1.18
                  : bestTarget.kind === 'runner'
                    ? 0.72
                    : 0.85;
            const targetPt = new THREE.Vector3(
              bestTarget.group.position.x,
              bestTarget.group.position.y + targetHeight,
              bestTarget.group.position.z,
            );
            this.spawnTracer(
              this._muzzleWorld,
              targetPt,
              u.type === 'homeless'
                ? 0xbef264
                : u.type === 'sniper'
                  ? 0xfb7185
                  : u.type === 'miniguner'
                    ? 0xfef08a
                    : 0xfde047,
            );
            if (u.type === 'uzi') {
              this.onUziShot();
            } else if (u.type === 'sniper') {
              this.onSniperShot();
            } else if (u.type === 'miniguner') {
              this.onMinigunShot();
            } else if (u.type === 'homeless') {
              this.onGlassBonk();
            } else {
              this.onFireShot();
            }
            zombies.damageZombie(bestTarget.id, def.damage);
          }
        }
      } else if (u.type === 'flamethrower') {
        u.gunArm.rotation.y *= 1 - Math.exp(-8 * dt);
      }
    }

    const dt = frameDt;
    const zombies = realZombies;

    // Update flying arrows
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const ar = this.arrows[i];
      ar.elapsed += dt;
      const p = Math.min(1, ar.elapsed / ar.duration);
      const x = THREE.MathUtils.lerp(ar.start.x, ar.target.x, p);
      const z = THREE.MathUtils.lerp(ar.start.z, ar.target.z, p);
      const arc = 0.45 * 4 * p * (1 - p);
      const y = THREE.MathUtils.lerp(ar.start.y, ar.target.y, p) + arc;
      ar.mesh.position.set(x, y, z);

      if (p >= 1) {
        this.scene.remove(ar.mesh);
        this.arrows.splice(i, 1);
        zombies.damageZombie(ar.targetId, ar.damage);
      }
    }

    // Update flying AOE grenades along parabolic arcs
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.elapsed += dt;
      const p = Math.min(1, b.elapsed / b.duration);
      const x = THREE.MathUtils.lerp(b.start.x, b.target.x, p);
      const z = THREE.MathUtils.lerp(b.start.z, b.target.z, p);
      const isRocket = Boolean((b.mesh.userData as { isRocket?: boolean }).isRocket);
      const isEnergyOrb = Boolean(
        (b.mesh.userData as { isEnergyOrb?: boolean }).isEnergyOrb,
      );
      const arcHeight = isRocket
        ? 0.25
        : isEnergyOrb
          ? 1.4
          : 3.2 + Math.hypot(b.target.x - b.start.x, b.target.z - b.start.z) * 0.14;
      const y =
        THREE.MathUtils.lerp(b.start.y, b.target.y, p) +
        4 * arcHeight * p * (1 - p);

      b.mesh.position.set(x, y, z);
      if (isRocket) {
        b.mesh.lookAt(b.target.x, b.target.y, b.target.z);
      } else if (!isEnergyOrb) {
        b.mesh.rotation.x += dt * 11;
        b.mesh.rotation.z += dt * 7;
      }

      if (p >= 1) {
        this.scene.remove(b.mesh);
        this.bombs.splice(i, 1);
        const ud = b.mesh.userData as {
          expColor?: number;
          disposeOrb?: () => void;
        };
        ud.disposeOrb?.();
        if (isEnergyOrb) {
          this.spawnExplosion(
            b.target.x,
            b.target.z,
            b.aoeRadius,
            ud.expColor ?? 0xe879f9,
            0xfdf4ff,
          );
          this.spawnSonicRing(b.target.x, b.target.z, b.aoeRadius, 0xc026d3);
        } else {
          this.spawnExplosion(b.target.x, b.target.z, b.aoeRadius);
        }
        zombies.damageInRadius(b.target.x, b.target.z, b.aoeRadius, b.damage);
      }
    }

    // Update explosion shockwave VFX
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life += dt;
      const t = ex.life / ex.maxLife;
      if (t >= 1) {
        this.scene.remove(ex.sphere);
        this.scene.remove(ex.ring);
        (ex.sphere.material as THREE.Material).dispose();
        (ex.ring.material as THREE.Material).dispose();
        this.explosions.splice(i, 1);
      } else {
        const sScale = 0.4 + Math.sin(t * Math.PI * 0.65) * (ex.radius * 0.48);
        ex.sphere.scale.setScalar(sScale);
        (ex.sphere.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;

        ex.ring.scale.setScalar(0.5 + t * ex.radius);
        (ex.ring.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.95;
      }
    }

    // Update tracer beams
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      } else {
        (tr.line.material as THREE.LineBasicMaterial).opacity =
          1 - tr.life / tr.maxLife;
      }
    }

    // Update Titan Speakerman red heart-core laser beams
    for (let i = this.laserBeams.length - 1; i >= 0; i--) {
      const lb = this.laserBeams[i];
      lb.life += dt;
      if (lb.life >= lb.maxLife) {
        this.scene.remove(lb.mesh);
        (lb.mesh.material as THREE.Material).dispose();
        this.laserBeams.splice(i, 1);
      } else {
        const k = 1 - lb.life / lb.maxLife;
        lb.mesh.scale.x = k * 1.15;
        lb.mesh.scale.y = k * 1.15;
        (lb.mesh.material as THREE.MeshBasicMaterial).opacity = k * 0.96;
      }
    }

    // Update Titan Speakerman expanding sonic speaker rings
    for (let i = this.sonicRings.length - 1; i >= 0; i--) {
      const sr = this.sonicRings[i];
      sr.life += dt;
      const t = sr.life / sr.maxLife;
      if (t >= 1) {
        this.scene.remove(sr.mesh);
        (sr.mesh.material as THREE.Material).dispose();
        this.sonicRings.splice(i, 1);
      } else {
        sr.mesh.scale.setScalar(0.6 + t * sr.radius);
        (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      }
    }

    // Update Titan Speakerman claw slash VFX
    for (let i = this.clawSlashes.length - 1; i >= 0; i--) {
      const cs = this.clawSlashes[i];
      cs.life += dt;
      const t = cs.life / cs.maxLife;
      if (t >= 1) {
        this.scene.remove(cs.group);
        const ud = cs.group.userData as { slashGeo?: THREE.BufferGeometry; mat?: THREE.Material };
        ud.slashGeo?.dispose();
        ud.mat?.dispose();
        this.clawSlashes.splice(i, 1);
      } else {
        cs.group.scale.setScalar(0.8 + t * 0.9);
        const ud = cs.group.userData as { mat?: THREE.MeshBasicMaterial };
        if (ud.mat) ud.mat.opacity = (1 - t) * 0.95;
      }
    }

    // Update Flamethrower fire stream puffs (color ramp, expansion, buoyancy & napalm droplet bounce)
    const groundY = HERO_BLOCK.height + 0.08;
    for (let i = this.flamePuffs.length - 1; i >= 0; i--) {
      const fp = this.flamePuffs[i];
      fp.life += dt;
      const t = fp.life / fp.maxLife;
      if (t >= 1) {
        this.scene.remove(fp.mesh);
        (fp.mesh.material as THREE.Material).dispose();
        this.flamePuffs.splice(i, 1);
      } else {
        fp.vy -= fp.gravity * dt;
        fp.mesh.position.x += fp.vx * dt;
        fp.mesh.position.y += fp.vy * dt;
        fp.mesh.position.z += fp.vz * dt;
        // Drag slows forward rush so flames billow realistically
        const drag = Math.exp(-3.4 * dt);
        fp.vx *= drag;
        fp.vz *= drag;
        if (fp.isDroplet && fp.mesh.position.y < groundY) {
          fp.mesh.position.y = groundY;
          fp.vy = Math.abs(fp.vy) * 0.35;
          fp.vx *= 0.55;
          fp.vz *= 0.55;
        }
        const scale = THREE.MathUtils.lerp(fp.startScale, fp.endScale, t);
        fp.mesh.scale.setScalar(scale);
        const mat = fp.mesh.material as THREE.MeshBasicMaterial;
        mat.color.copy(fp.startColor).lerp(fp.endColor, t);
        mat.opacity = (1 - t * t) * fp.maxOpacity;
      }
    }

    // Update ground splash burning fuel pools
    for (let i = this.flamePools.length - 1; i >= 0; i--) {
      const pl = this.flamePools[i];
      pl.life += dt;
      const t = pl.life / pl.maxLife;
      if (t >= 1) {
        this.scene.remove(pl.mesh);
        (pl.mesh.material as THREE.Material).dispose();
        this.flamePools.splice(i, 1);
      } else {
        const flicker = 0.92 + Math.sin(pl.life * 28) * 0.1;
        pl.mesh.scale.setScalar(THREE.MathUtils.lerp(pl.radius * 0.45, pl.radius, Math.min(1, t * 2.5)) * flicker);
        (pl.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.44;
      }
    }
    // Update allied soldiers walking backward toward exit (stop when attacking, resume when idle!)
    const pathLen = Math.max(1, this.pathCurve.getLength());
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i];
      const kind: AllyKind = a.allyKind ?? 'titan_cam';
      const attackRange = a.rangeWorld ?? 7.0;
      const curPt = this.pathCurve.getPointAt(a.t);

      // Find nearest zombie in attack range first so ally stops while firing/punching
      const activeNow = zombies.getActiveZombies();
      let best = null as (typeof activeNow)[number] | null;
      let bestD = Infinity;
      for (let j = 0; j < activeNow.length; j++) {
        const z = activeNow[j];
        const d = Math.hypot(
          z.group.position.x - curPt.x,
          z.group.position.z - curPt.z,
        );
        if (d <= attackRange && d < bestD) {
          bestD = d;
          best = z;
        }
      }

      let pt = curPt;
      if (!best) {
        // No target in range: walk backward toward zombie exit (t -> 0)
        a.t -= (a.speed * dt) / pathLen;
        if (a.t <= 0.01) {
          this.scene.remove(a.group);
          a.dispose();
          this.allies.splice(i, 1);
          continue;
        }
        pt = this.pathCurve.getPointAt(a.t);
        const tan = this.pathCurve.getTangentAt(a.t);
        a.group.position.set(pt.x, HERO_BLOCK.height, pt.z);
        a.group.rotation.y = Math.atan2(-tan.x, -tan.z);
        a.walkPhase += dt * 11;
        const swing = Math.sin(a.walkPhase) * 0.55;
        a.leftLeg.rotation.x = swing;
        a.rightLeg.rotation.x = -swing;
        if (a.screenBeam) a.screenBeam.visible = false;
      } else {
        // Target in range: STOP marching, face the zombie, and fight
        a.group.position.set(pt.x, HERO_BLOCK.height, pt.z);
        a.group.rotation.y = Math.atan2(
          best.group.position.x - pt.x,
          best.group.position.z - pt.z,
        );
        a.leftLeg.rotation.x *= Math.exp(-12 * dt);
        a.rightLeg.rotation.x *= Math.exp(-12 * dt);
      }

      // Collide directly with zombies on the road (trade HP)
      const collIds: number[] = [];
      for (let j = 0; j < activeNow.length; j++) {
        const z = activeNow[j];
        if (Math.hypot(z.group.position.x - pt.x, z.group.position.z - pt.z) < 0.85) {
          collIds.push(z.id);
        }
      }
      let hpDirty = false;
      for (let j = 0; j < collIds.length && a.hp > 0; j++) {
        const res = zombies.collideWithBarrier(collIds[j], a.hp);
        if (res.damageUsed > 0) {
          a.hp = Math.max(0, a.hp - res.damageUsed);
          hpDirty = true;
        }
      }
      if (a.hp <= 0) {
        this.scene.remove(a.group);
        a.dispose();
        this.allies.splice(i, 1);
        continue;
      }
      if (hpDirty) {
        drawAllyHpBar(a.hpCanvas, a.hp, a.maxHp);
        a.hpTex.needsUpdate = true;
      }

      // Smooth punch arm decay for Large Speakerman
      if (a.rightArm && a.punchSwing !== undefined) {
        a.punchSwing = Math.max(0, a.punchSwing - dt * 5.2);
        a.rightArm.rotation.x = -Math.sin(a.punchSwing * Math.PI) * 1.45;
      }

      // Execute attacks when standing still with target in range
      a.fireCooldown = Math.max(0, a.fireCooldown - dt);
      if (a.tvCooldown !== undefined) {
        a.tvCooldown = Math.max(0, a.tvCooldown - dt);
      }
      if (!best) continue;

      if (kind === 'base_large_speaker') {
        // Melee punch: 200 HP every 0.5 s
        if (a.fireCooldown <= 0) {
          a.fireCooldown = 0.5;
          a.punchSwing = 1.0;
          this.onClawSlash();
          zombies.damageZombie(best.id, 200);
        }
      } else if (kind === 'base_tv') {
        // TV screen: slows by 15% and deals 12 HP every 0.1 s
        if (a.screenBeam) {
          a.screenBeam.visible = true;
          const bMat = a.screenBeam.material as THREE.MeshBasicMaterial;
          bMat.opacity = 0.18 + Math.sin(performance.now() * 0.03 + a.ownerId) * 0.08;
        }
        if ((a.tvCooldown ?? 0) <= 0) {
          a.tvCooldown = 0.1;
          zombies.applyBlind(best.id, 0.85, 0.25);
          zombies.damageZombie(best.id, 12, true);
        }
        // Pistol: 250 HP every 0.5 s
        if (a.fireCooldown <= 0) {
          a.fireCooldown = 0.5;
          a.group.updateMatrixWorld(true);
          a.muzzlePoint.getWorldPosition(this._muzzleWorld);
          const bp = new THREE.Vector3(
            best.group.position.x,
            best.group.position.y + 0.85,
            best.group.position.z,
          );
          this.spawnTracer(this._muzzleWorld, bp, 0xd946ef);
          this.onFireShot();
          zombies.damageZombie(best.id, 250);
        }
      } else if (kind === 'base_cam') {
        // Base Cameraman pistol: 100 HP every 1.0 s
        if (a.fireCooldown <= 0) {
          a.fireCooldown = 1.0;
          a.group.updateMatrixWorld(true);
          a.muzzlePoint.getWorldPosition(this._muzzleWorld);
          const bp = new THREE.Vector3(
            best.group.position.x,
            best.group.position.y + 0.85,
            best.group.position.z,
          );
          this.spawnTracer(this._muzzleWorld, bp, 0x22d3ee);
          this.onFireShot();
          zombies.damageZombie(best.id, 100);
        }
      } else {
        // Titan Cameraman ally pistol: 250 HP every 1.2 s
        if (a.fireCooldown <= 0) {
          a.fireCooldown = 1.2;
          a.group.updateMatrixWorld(true);
          a.muzzlePoint.getWorldPosition(this._muzzleWorld);
          const bp = new THREE.Vector3(
            best.group.position.x,
            best.group.position.y + 0.85,
            best.group.position.z,
          );
          this.spawnTracer(this._muzzleWorld, bp, 0x38bdf8);
          this.onFireShot();
          zombies.damageZombie(best.id, 250);
        }
      }
    }

    // Update Drill Walls (Titan DrillMan: 15M HP, 50k/0.0001s) & Time Walls (Upgraded Titan Clockman: 150M HP, 10M/1s)
    if (this.drillWalls.length > 0) {
      const zActive = zombies.getActiveZombies();
      const drillWallDmgFrame = (50000 / 0.0001) * dt;
      for (let i = this.drillWalls.length - 1; i >= 0; i--) {
        const w = this.drillWalls[i];
        if (w.wallKind === 'clock') {
          w.drills[0].rotation.z += dt * 1.6;
          w.drills[1].rotation.z -= dt * 1.6;
        } else {
          for (let d = 0; d < w.drills.length; d++) {
            w.drills[d].rotation.z += dt * 16;
          }
        }
        let hpDirty = false;
        const hitIds: number[] = [];
        for (let j = 0; j < zActive.length; j++) {
          const z = zActive[j];
          if (Math.hypot(z.group.position.x - w.x, z.group.position.z - w.z) <= (w.wallKind === 'clock' ? 2.5 : 2.2)) {
            hitIds.push(z.id);
          }
        }
        let clockShouldHit = false;
        if (w.wallKind === 'clock') {
          w.attackTimer -= dt;
          if (hitIds.length > 0 && w.attackTimer <= 0) {
            w.attackTimer = 1.0;
            clockShouldHit = true;
            this.spawnSonicRing(w.x, w.z, 2.4, 0xfacc15);
          }
        }
        for (let j = 0; j < hitIds.length && w.hp > 0; j++) {
          const zid = hitIds[j];
          if (w.wallKind === 'drill') {
            zombies.damageZombie(zid, drillWallDmgFrame, true);
          } else if (clockShouldHit) {
            zombies.damageZombie(zid, 10_000_000, true);
          }
          const res = zombies.collideWithBarrier(zid, w.hp);
          if (res.damageUsed > 0) {
            w.hp = Math.max(0, w.hp - res.damageUsed);
            hpDirty = true;
          }
        }
        if (w.hp <= 0) {
          this.scene.remove(w.group);
          w.dispose();
          this.drillWalls.splice(i, 1);
          continue;
        }
        if (hpDirty) {
          drawAllyHpBar(w.hpCanvas, w.hp, w.maxHp);
          w.hpTex.needsUpdate = true;
        }
      }
    }
  }

  public clearEffects(): void {
    for (const u of this.units) {
      if (u.muzzleFlash) u.muzzleFlash.visible = false;
      u.flashTimer = 0;
      if (u.turret) {
        u.turret.muzzleFlash.visible = false;
      }
      if (u.titan) {
        u.titan.eatActiveTimer = 0;
        u.titan.eatTickTimer = 0;
        u.titan.eatTargetId = null;
        u.titan.eatJawGroup.visible = false;
      }
      if (u.titanCam) {
        u.titanCam.heliFlash.visible = false;
        u.titanCam.heliFlashTimer = 0;
        u.titanCam.pendingDropCount = 0;
        u.titanCam.dropStaggerTimer = 0;
      }
      if (u.tvMan) {
        u.tvMan.screenBeam.visible = false;
      }
      if (u.upgradedCam) {
        u.upgradedCam.tvBeamLeft.visible = false;
        u.upgradedCam.tvBeamRight.visible = false;
      }
      if (u.titanTv) {
        u.titanTv.screenBeam.visible = false;
      }
      if (u.upgradedTv) {
        u.upgradedTv.screenBeam.visible = false;
        u.upgradedTv.coreBeamMesh.visible = false;
        u.upgradedTv.orbCharge = 0;
        u.upgradedTv.orbMesh.scale.setScalar(0.12);
      }
      if (u.camBase) {
        u.camBase.pendingQueue = [];
        u.camBase.staggerTimer = 0;
      }
    }

    for (const a of this.allies) {
      this.scene.remove(a.group);
      a.dispose();
    }
    this.allies = [];

    for (const w of this.drillWalls) {
      this.scene.remove(w.group);
      w.dispose();
    }
    this.drillWalls = [];

    for (const tr of this.tracers) {
      this.scene.remove(tr.line);
      tr.line.geometry.dispose();
      (tr.line.material as THREE.Material).dispose();
    }
    this.tracers = [];

    for (const lb of this.laserBeams) {
      this.scene.remove(lb.mesh);
      (lb.mesh.material as THREE.Material).dispose();
    }
    this.laserBeams = [];

    for (const sr of this.sonicRings) {
      this.scene.remove(sr.mesh);
      (sr.mesh.material as THREE.Material).dispose();
    }
    this.sonicRings = [];

    for (const cs of this.clawSlashes) {
      this.scene.remove(cs.group);
      const ud = cs.group.userData as { slashGeo?: THREE.BufferGeometry; mat?: THREE.Material };
      ud.slashGeo?.dispose();
      ud.mat?.dispose();
    }
    this.clawSlashes = [];

    for (const fp of this.flamePuffs) {
      this.scene.remove(fp.mesh);
      (fp.mesh.material as THREE.Material).dispose();
    }
    this.flamePuffs = [];

    for (const pl of this.flamePools) {
      this.scene.remove(pl.mesh);
      (pl.mesh.material as THREE.Material).dispose();
    }
    this.flamePools = [];

    for (const b of this.bombs) {
      this.scene.remove(b.mesh);
      (b.mesh.userData as { disposeOrb?: () => void }).disposeOrb?.();
    }
    this.bombs = [];

    for (const ar of this.arrows) {
      this.scene.remove(ar.mesh);
    }
    this.arrows = [];

    for (const ex of this.explosions) {
      this.scene.remove(ex.sphere);
      this.scene.remove(ex.ring);
      (ex.sphere.material as THREE.Material).dispose();
      (ex.ring.material as THREE.Material).dispose();
    }
    this.explosions = [];
  }

  public clearAll(): void {
    this.clearEffects();
    for (const u of this.units) {
      this.scene.remove(u.group);
      u.rangeRingMat.dispose();
      u.rangeFillMat.dispose();
      u.synergyRingMat?.dispose();
      const disposeParts = (u.group.userData as { disposeParts?: () => void })
        .disposeParts;
      disposeParts?.();
      if (u.turret) {
        this.scene.remove(u.turret.root);
        u.turret.dispose();
      }
      if (u.titan) {
        this.scene.remove(u.titan.eatJawGroup);
        (u.titan.eatJawGroup.userData as { dispose?: () => void }).dispose?.();
      }
      if (u.titanCam) {
        this.scene.remove(u.titanCam.heliRoot);
        u.titanCam.disposeHeli();
      }
      if (u.upgradedTv) {
        this.scene.remove(u.upgradedTv.coreBeamMesh);
      }
    }
    this.units = [];
    this.clickHitMeshes = [];
    this.selectedUnitId = null;
  }

  public dispose(): void {
    this.clearAll();
    this.rangeRingGeoCache.forEach((g) => g.dispose());
    this.rangeRingGeoCache.clear();
    this.rangeFillGeoCache.forEach((g) => g.dispose());
    this.rangeFillGeoCache.clear();
    this.clickHitGeo.dispose();
    this.titanClickHitGeo.dispose();
    this.invisibleMat.dispose();
    this.bombBodyGeo.dispose();
    this.bombFuseGeo.dispose();
    this.bombBodyMat.dispose();
    this.bombFuseMat.dispose();
    this.arrowShaftGeo.dispose();
    this.arrowHeadGeo.dispose();
    this.arrowFletchGeo.dispose();
    this.arrowWoodMat.dispose();
    this.arrowSteelMat.dispose();
    this.arrowFletchMat.dispose();
    this.expSphereGeo.dispose();
    this.expRingGeo.dispose();
    this.coreBeamGeo.dispose();
    this.flamePuffGeo.dispose();
    this.flamePoolGeo.dispose();
  }
}
