import * as THREE from 'three';
import { HERO_BLOCK } from './types';
import {
  getUnlockedInfected,
  getUnlockedSkibidis,
  INFECTED_UNIT_VARIANTS,
  InfectedUnitVariantDef,
  SKIBIDI_VARIANTS,
  SkibidiVariantDef,
} from './enemyCatalog';

export type ZombieKind =
  | 'normal'
  | 'runner'
  | 'mutant'
  | 'splitter'
  | 'medic'
  | 'tank'
  | 'ghost'
  | 'bomber'
  | 'skibidi'
  | 'boss';
export type ArmorTier = 'none' | 'light' | 'heavy';

export interface ActiveZombie {
  id: number;
  kind: ZombieKind;
  isBoss: boolean;
  bossWave: number | null;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  armorTier: ArmorTier;
  speed: number;
  damageToCastle: number;
  reward: number;
  /** Progress along pathCurve from 0 (exit) to 1 (castle) */
  t: number;
  walkPhase: number;
  hitFlash: number;
  stunTimer: number;
  slowTimer: number;
  slowFactor: number;
  blindTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  burnDamage: number;
  burnInterval: number;
  barDirty: boolean;
  barRedrawCooldown: number;
  healTimer: number;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  armorGroup: THREE.Group | null;
  burnGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  hpCanvas: HTMLCanvasElement;
  hpTex: THREE.CanvasTexture;
  hpSprite: THREE.Sprite;
  hitBox: THREE.Mesh;
  displayName?: string;
  isFinalBoss?: boolean;
  reflectShieldActive: boolean;
  reflectShieldTimer: number;
  reflectShieldCooldown: number;
  reflectShieldFlash: number;
  reflectShieldMesh?: THREE.Mesh;
  reflectShieldMat?: THREE.MeshBasicMaterial;
  isInfected?: boolean;
  electricGroup?: THREE.Group;
  electricBolts?: THREE.Mesh[];
  shockPhase?: number;
  spiderLegs?: THREE.Group[];
  extraDisposables: Array<{ dispose: () => void }>;
}

export interface WaveStatusSnapshot {
  wave: number;
  maxWaves: number;
  isBossWave: boolean;
  bossAlive: boolean;
  enemiesRemaining: number;
  castleHp: number;
  castleMaxHp: number;
}

export interface ZombieManagerCallbacks {
  onKill: (reward: number, isBoss: boolean) => void;
  onReachCastle: (damage: number) => void;
  onWaveChange: (wave: number, isBossWave: boolean) => void;
  onVictory: () => void;
}

interface ZombieSpawnSpec {
  kind: ZombieKind;
  isBoss: boolean;
  hp: number;
  armor: number;
  armorTier: ArmorTier;
  speed: number;
  damage: number;
  reward: number;
  startT?: number;
  displayName?: string;
  isFinalBoss?: boolean;
  skibidiVariant?: SkibidiVariantDef;
  infectedVariant?: InfectedUnitVariantDef;
  isSpider?: boolean;
}

const MAX_WAVES = 9_999_999;
const LIGHT_ARMOR_START_WAVE = 5;
const INFECTED_START_WAVE = 5;
const MUTANT_START_WAVE = 8;
const SPLITTER_START_WAVE = 12;
const MEDIC_START_WAVE = 18;
const RUNNER_START_WAVE = 25;
const TANK_START_WAVE = 30;
const GHOST_START_WAVE = 40;
const HEAVY_ARMOR_START_WAVE = 50;
const BOMBER_START_WAVE = 60;

function formatHpNum(n: number): string {
  const v = Math.max(0, Math.ceil(n));
  if (!Number.isFinite(v)) return '∞';
  if (v >= 1e18) return `${(v / 1e18).toFixed(2)}Qi`;
  if (v >= 1e15) return `${(v / 1e15).toFixed(2)}Qa`;
  if (v >= 1_000_000_000_000) return `${(v / 1_000_000_000_000).toFixed(2)}T`;
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v >= 100_000_000 ? 0 : 1)}M`;
  if (v >= 100_000) return `${(v / 1_000).toFixed(0)}k`;
  return String(v);
}

function formatSpacedInt(n: number): string {
  return Math.max(0, Math.ceil(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function drawZombieHealthBar(
  canvas: HTMLCanvasElement,
  hp: number,
  maxHp: number,
  armor: number,
  maxArmor: number,
  armorTier: ArmorTier,
  kind: ZombieKind,
  bossWave: number | null,
  displayName?: string,
  isFinalBoss = false,
  shieldActive = false,
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const isBoss = kind === 'boss';
  const isMutant = kind === 'mutant';
  const isRunner = kind === 'runner';
  const hasArmor = maxArmor > 0 && armor > 0;

  const bx = 12;
  const bw = w - 24;
  const bh = isFinalBoss ? 44 : isBoss ? 40 : 34;
  const ah = isBoss ? 24 : 20;
  const r = 7;

  // Stack neatly from bottom upward so bars stay anchored consistently above head
  const by = h - bh - 8;
  const armorY = hasArmor ? by - ah - 6 : by;
  const tagY = hasArmor ? armorY - 14 : by - 14;

  // Optional crisp label above bars for Boss / Special / Skibidi / Variant archetypes
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const specialTag: Record<string, { label: string; color: string }> = {
    boss: { label: `BOSS ${bossWave ?? ''}`, color: '#fda4af' },
    mutant: { label: 'MUTANT', color: '#bef264' },
    splitter: { label: 'ROZDZIELACZ', color: '#d8b4fe' },
    medic: { label: 'MEDYK', color: '#86efac' },
    tank: { label: 'CZOŁG', color: '#94a3b8' },
    ghost: { label: 'DUCH', color: '#67e8f9' },
    bomber: { label: 'BOMBOWIEC', color: '#fdba74' },
    skibidi: { label: 'SKIBIDI', color: '#f9a8d4' },
  };
  let tagLabel = displayName ?? specialTag[kind]?.label;
  let tagColor = isFinalBoss
    ? '#fde047'
    : tagLabel?.startsWith('Infected ')
      ? '#38bdf8'
      : kind === 'skibidi'
        ? '#f9a8d4'
        : specialTag[kind]?.color ?? '#e2e8f0';
  if (shieldActive) {
    tagLabel = 'TARCZA ODBIJA!';
    tagColor = '#38bdf8';
  }
  if (tagLabel) {
    ctx.font = `800 ${isFinalBoss ? 20 : isBoss ? 19 : 16}px "Plus Jakarta Sans", sans-serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(6, 10, 16, 0.96)';
    const maxTagW = w - 16;
    ctx.strokeText(tagLabel, w / 2, Math.max(15, tagY), maxTagW);
    ctx.fillStyle = tagColor;
    ctx.fillText(tagLabel, w / 2, Math.max(15, tagY), maxTagW);
  }

  // Armor bar with shield badge (drawn right above HP bar while armor holds)
  if (hasArmor) {
    ctx.fillStyle = 'rgba(8, 12, 20, 0.96)';
    ctx.beginPath();
    ctx.roundRect(bx - 3, armorY - 3, bw + 6, ah + 6, 6);
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 30, 46, 0.98)';
    ctx.beginPath();
    ctx.roundRect(bx, armorY, bw, ah, 4);
    ctx.fill();

    const aRatio = Math.max(0, Math.min(1, armor / Math.max(1, maxArmor)));
    const aGrad = ctx.createLinearGradient(bx, armorY, bx, armorY + ah);
    if (armorTier === 'heavy') {
      aGrad.addColorStop(0, '#bae6fd');
      aGrad.addColorStop(0.5, '#3b82f6');
      aGrad.addColorStop(1, '#1e40af');
    } else {
      aGrad.addColorStop(0, '#f0f9ff');
      aGrad.addColorStop(1, '#38bdf8');
    }
    ctx.fillStyle = aGrad;
    ctx.beginPath();
    ctx.roundRect(bx + 1, armorY + 1, Math.max(4, (bw - 2) * aRatio), ah - 2, 3);
    ctx.fill();

    // Small crisp armor outline for heavy armor
    if (armorTier === 'heavy') {
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - 1, armorY - 1, bw + 2, ah + 2, 5);
      ctx.stroke();
    }

    ctx.font = `800 ${isBoss ? 17 : 15}px "Plus Jakarta Sans", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.95)';
    const armorLabel = `🛡 ${Math.ceil(armor)}`;
    ctx.strokeText(armorLabel, w / 2, armorY + ah / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(armorLabel, w / 2, armorY + ah / 2 + 1);
  }

  // HP Frame (bold high-contrast dark border)
  ctx.fillStyle = 'rgba(6, 10, 16, 0.96)';
  ctx.beginPath();
  ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, r + 3);
  ctx.fill();

  // HP Track
  ctx.fillStyle = 'rgba(28, 34, 46, 0.98)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, r);
  ctx.fill();

  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (isBoss) {
      grad.addColorStop(0, '#fb7185');
      grad.addColorStop(1, '#9f1239');
    } else if (isMutant) {
      grad.addColorStop(0, '#a3e635');
      grad.addColorStop(1, '#3f6212');
    } else if (kind === 'splitter') {
      grad.addColorStop(0, '#c084fc');
      grad.addColorStop(1, '#6b21a8');
    } else if (kind === 'medic') {
      grad.addColorStop(0, '#4ade80');
      grad.addColorStop(1, '#047857');
    } else if (kind === 'tank') {
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(1, '#334155');
    } else if (kind === 'ghost') {
      grad.addColorStop(0, '#a5f3fc');
      grad.addColorStop(1, '#0891b2');
    } else if (kind === 'bomber') {
      grad.addColorStop(0, '#fb923c');
      grad.addColorStop(1, '#b91c1c');
    } else if (isRunner) {
      grad.addColorStop(0, '#fdba74');
      grad.addColorStop(1, '#c2410c');
    } else if (ratio > 0.5) {
      grad.addColorStop(0, '#4ade80');
      grad.addColorStop(1, '#15803d');
    } else if (ratio > 0.25) {
      grad.addColorStop(0, '#facc15');
      grad.addColorStop(1, '#a16207');
    } else {
      grad.addColorStop(0, '#f87171');
      grad.addColorStop(1, '#991b1b');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, Math.max(6, (bw - 4) * ratio), bh - 4, r - 2);
    ctx.fill();
  }

  // Bold HP number centered directly inside the bar
  const hpText = isFinalBoss
    ? `${formatSpacedInt(hp)}`
    : isBoss
      ? `${formatHpNum(hp)} / ${formatHpNum(maxHp)}`
      : `${formatHpNum(hp)}`;
  ctx.font = `800 ${isFinalBoss ? 24 : isBoss ? 23 : 22}px "Plus Jakarta Sans", sans-serif`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(6, 10, 16, 0.96)';
  ctx.strokeText(hpText, w / 2, by + bh / 2 + 1, bw - 8);
  ctx.fillStyle = shieldActive ? '#7dd3fc' : '#ffffff';
  ctx.fillText(hpText, w / 2, by + bh / 2 + 1, bw - 8);
}

export class ZombieWaveManager {
  private scene: THREE.Scene;
  private pathCurve: THREE.CatmullRomCurve3;
  private pathLength: number;
  private maxAnisotropy: number;
  private callbacks: ZombieManagerCallbacks;

  private zombies: ActiveZombie[] = [];
  private hitMeshes: THREE.Mesh[] = [];
  private nextId = 1;

  // Wave state
  private wave = 1;
  private maxWaves = MAX_WAVES;
  private modeHpMult = 1.0;
  private modeSpeedMult = 1.0;
  private gameMode = 'easy';
  private spawnQueue: ZombieSpawnSpec[] = [];
  private spawnTimer = 0.6;
  private betweenWaveTimer = 0;
  private waitingNextWave = false;
  private autoSkip = false;
  private waveTotalSpawns = 0;
  private waveSpawnedCount = 0;
  private skipWaveReady = false;
  private victoryTriggered = false;
  private timeStopTimer = 0;
  private listEpoch = 0;

  // Shared geometries (pooled for high performance)
  private legGeo = new THREE.BoxGeometry(0.16, 0.44, 0.16);
  private torsoGeo = new THREE.BoxGeometry(0.42, 0.48, 0.24);
  private armGeo = new THREE.BoxGeometry(0.13, 0.13, 0.46);
  private headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  private eyeGeo = new THREE.BoxGeometry(0.06, 0.05, 0.04);
  private shoulderGeo = new THREE.BoxGeometry(0.22, 0.18, 0.28);
  private crownGeo = new THREE.ConeGeometry(0.06, 0.18, 4);
  private hitBoxGeo = new THREE.BoxGeometry(0.75, 1.55, 0.75);

  // Armor geometries (chunky & unmistakable from elevated camera view)
  private helmetCapGeo = new THREE.BoxGeometry(0.46, 0.2, 0.46);
  private helmetRimGeo = new THREE.BoxGeometry(0.5, 0.06, 0.5);
  private helmetBackGeo = new THREE.BoxGeometry(0.46, 0.26, 0.12);
  private helmetCrestGeo = new THREE.BoxGeometry(0.1, 0.1, 0.44);
  private visorGeo = new THREE.BoxGeometry(0.4, 0.09, 0.07);
  private chestPlateGeo = new THREE.BoxGeometry(0.56, 0.42, 0.36);
  private chestStripeGeo = new THREE.BoxGeometry(0.59, 0.08, 0.38);
  private heavyChestGeo = new THREE.BoxGeometry(0.64, 0.5, 0.42);
  private heavyPauldronGeo = new THREE.BoxGeometry(0.32, 0.28, 0.38);
  private lightPauldronGeo = new THREE.BoxGeometry(0.28, 0.22, 0.34);
  private bracerGeo = new THREE.BoxGeometry(0.22, 0.22, 0.28);
  private greaveGeo = new THREE.BoxGeometry(0.22, 0.28, 0.22);
  private riotShieldGeo = new THREE.BoxGeometry(0.1, 0.88, 0.56);
  private riotShieldWindowGeo = new THREE.BoxGeometry(0.12, 0.16, 0.38);

  // Mutant & special archetype accent geometries
  private mutantHumpGeo = new THREE.BoxGeometry(0.48, 0.34, 0.32);
  private mutantArmBigGeo = new THREE.BoxGeometry(0.22, 0.22, 0.56);
  private mutantSpineGeo = new THREE.ConeGeometry(0.07, 0.26, 5);
  private specialOrbGeo = new THREE.SphereGeometry(0.18, 10, 10);
  private medicCrossHGeo = new THREE.BoxGeometry(0.24, 0.06, 0.05);
  private medicCrossVGeo = new THREE.BoxGeometry(0.06, 0.24, 0.05);

  // Shared materials
  private pantsMat = new THREE.MeshStandardMaterial({
    color: 0x374151,
    roughness: 0.9,
  });
  private normalSkinMat = new THREE.MeshStandardMaterial({
    color: 0x6ea05f,
    roughness: 0.78,
  });
  private runnerSkinMat = new THREE.MeshStandardMaterial({
    color: 0xd97746,
    roughness: 0.65,
  });
  private mutantSkinMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c2b,
    roughness: 0.72,
  });
  private splitterSkinMat = new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: 0x581c87,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });
  private medicSkinMat = new THREE.MeshStandardMaterial({
    color: 0xdcfce7,
    roughness: 0.62,
  });
  private tankSkinMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.68,
    roughness: 0.35,
  });
  private ghostSkinMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.52,
    roughness: 0.2,
  });
  private bomberSkinMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.7,
  });
  private bossSkinMat = new THREE.MeshStandardMaterial({
    color: 0x455a4a,
    roughness: 0.68,
  });
  private eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private runnerEyeMat = new THREE.MeshBasicMaterial({ color: 0xffedd5 });
  private mutantEyeMat = new THREE.MeshBasicMaterial({ color: 0xbef264 });
  private splitterEyeMat = new THREE.MeshBasicMaterial({ color: 0xf0abfc });
  private medicCrossMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  private bomberOrbMat = new THREE.MeshBasicMaterial({ color: 0xff5722 });
  private splitterOrbMat = new THREE.MeshBasicMaterial({ color: 0xd946ef });
  private bossEyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c });
  private burnOuterGeo = new THREE.ConeGeometry(0.24, 0.72, 6);
  private burnInnerGeo = new THREE.ConeGeometry(0.14, 0.48, 6);
  private burnOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.85,
  });
  private burnInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.92,
  });

  private armorLightMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.86,
    roughness: 0.24,
  });
  private armorLightTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    metalness: 0.65,
    roughness: 0.25,
  });
  private armorHeavyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.92,
    roughness: 0.2,
  });
  private armorHeavyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x2563eb,
    emissiveIntensity: 0.95,
    metalness: 0.7,
    roughness: 0.2,
  });
  private armorGoldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.45,
    metalness: 0.85,
    roughness: 0.22,
  });
  private mutantSpineMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    emissive: 0x65a30d,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });
  private bossArmorMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    metalness: 0.72,
    roughness: 0.35,
  });
  private crownMat = new THREE.MeshStandardMaterial({
    color: 0xe6b44d,
    metalness: 0.85,
    roughness: 0.24,
  });
  private invisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });

  // Pre-allocated temp vectors (Zero GC)
  private _pos = new THREE.Vector3();
  private _tan = new THREE.Vector3();

  constructor(
    scene: THREE.Scene,
    pathCurve: THREE.CatmullRomCurve3,
    maxAnisotropy: number,
    callbacks: ZombieManagerCallbacks,
  ) {
    this.scene = scene;
    this.pathCurve = pathCurve;
    this.pathLength = pathCurve.getLength();
    this.maxAnisotropy = maxAnisotropy;
    this.callbacks = callbacks;

    this.prepareWave(1);
  }

  public setPathCurve(curve: THREE.CatmullRomCurve3): void {
    this.pathCurve = curve;
    this.pathLength = curve.getLength();
  }

  public setModeConfig(
    maxWaves: number,
    hpMult: number,
    speedMult: number,
    modeId: string = 'easy',
  ): void {
    this.maxWaves = Number.isFinite(maxWaves) ? Math.max(1, Math.floor(maxWaves)) : Infinity;
    this.modeHpMult = Math.max(0.1, hpMult);
    this.modeSpeedMult = Math.max(0.25, speedMult);
    this.gameMode = modeId;
  }

  public getMaxWaves(): number {
    return this.maxWaves;
  }

  public getCurrentWave(): number {
    return this.wave;
  }

  public isBossWave(w: number = this.wave): boolean {
    return (Number.isFinite(this.maxWaves) && w === this.maxWaves) || (w > 0 && w % 10 === 0);
  }

  public triggerTimeStop(durationSec: number): void {
    this.timeStopTimer = Math.max(this.timeStopTimer, durationSec);
  }

  public clearTimeStop(): void {
    this.timeStopTimer = 0;
  }

  public getTimeStopRemaining(): number {
    return this.timeStopTimer;
  }

  public getActiveZombies(): readonly ActiveZombie[] {
    return this.zombies;
  }

  public getHitMeshes(): THREE.Mesh[] {
    return this.hitMeshes;
  }

  private pickArmorForWave(w: number, index: number, kind: ZombieKind): ArmorTier {
    if (kind === 'runner' || kind === 'ghost' || kind === 'bomber') return 'none';
    if (kind === 'tank') return 'heavy';
    if (kind === 'boss') {
      return w >= HEAVY_ARMOR_START_WAVE ? 'heavy' : w >= 20 ? 'light' : 'none';
    }
    if (w >= HEAVY_ARMOR_START_WAVE) {
      if (kind === 'mutant') return 'heavy';
      return index % 3 !== 0 ? 'heavy' : 'light';
    }
    if (w >= LIGHT_ARMOR_START_WAVE) {
      if (kind === 'mutant') return w >= 18 && index % 2 === 0 ? 'light' : 'none';
      const chanceMod = w >= 20 ? 2 : 3;
      return index % chanceMod === 0 ? 'light' : 'none';
    }
    return 'none';
  }

  private makeArmorAmount(baseHp: number, tier: ArmorTier, w: number): number {
    if (tier === 'light') {
      const pct = 0.8 + Math.min(0.45, Math.max(0, w - LIGHT_ARMOR_START_WAVE) * 0.008);
      return Math.round(baseHp * pct);
    }
    if (tier === 'heavy') {
      const pct = 1.65 + Math.min(1.0, Math.max(0, w - HEAVY_ARMOR_START_WAVE) * 0.006);
      return Math.round(baseHp * pct);
    }
    return 0;
  }

  private calcReward(
    kind: ZombieKind,
    hp: number,
    armor: number,
    armorTier: ArmorTier,
    w: number,
  ): number {
    if (kind === 'boss') {
      return Math.round(175 + w * 35);
    }
    const armorWeight = armorTier === 'heavy' ? 1.45 : armorTier === 'light' ? 1.0 : 0;
    const effHp = hp + armor * armorWeight;
    const base = Math.round(3 + Math.pow(Math.max(1, effHp), 0.52) * 0.56);
    if (kind === 'tank') return Math.round(base * 2.1);
    if (kind === 'mutant') return Math.round(base * 1.75);
    if (kind === 'splitter' || kind === 'medic') return Math.round(base * 1.5);
    if (kind === 'bomber') return Math.round(base * 1.35);
    if (kind === 'ghost') return Math.round(base * 1.25);
    if (kind === 'runner') return Math.max(4, Math.round(base * 0.85));
    const armorBonus = armorTier === 'heavy' ? 20 : armorTier === 'light' ? 5 : 0;
    return Math.max(6, base + armorBonus);
  }

  private prepareWave(w: number, keepExisting = false): void {
    this.wave = w;
    const leftoverQueue = keepExisting ? [...this.spawnQueue] : [];
    this.spawnQueue = [];
    this.waitingNextWave = false;
    this.skipWaveReady = false;

    const isBossW = this.isBossWave(w);
    const isFinalWave = Number.isFinite(this.maxWaves) && w >= this.maxWaves && this.maxWaves >= 9_999_999;
    // Smooth scaling across waves 1..9999998 (bounded finite numbers)
    const rawBaseHp = (35 + (w - 1) * 42 + Math.pow(Math.max(0, w - 1), 1.55) * 3.8) * this.modeHpMult;
    const baseHp = Math.min(1e13, Math.round(rawBaseHp));
    const baseSpeed = (1.75 + Math.min(2.15, (w - 1) * 0.008)) * this.modeSpeedMult;
    const baseDamage = 16 + Math.min(190, Math.floor((w - 1) * 0.4));

    const unlockedS = getUnlockedSkibidis(w);
    const unlockedInf = getUnlockedInfected(w);

    const pickFrom = <T,>(arr: T[], idx: number): T => {
      if (arr.length === 1) return arr[0];
      const windowStart = Math.max(0, Math.floor(arr.length * 0.35));
      const poolLen = arr.length - windowStart;
      if ((idx + w) % 3 === 0) {
        return arr[(idx * 7 + w * 13) % arr.length];
      }
      return arr[windowStart + ((idx * 11 + w * 5) % poolLen)];
    };

    if (isFinalWave) {
      // Wave 9999999: INSANE FINAL WAVE — 250 Skibidi Toilets + 50 Infected Titans + 5 Guardians + 999B+ G-Man Final Boss!
      const finalQueue: ZombieSpawnSpec[] = [];

      // 250 Skibidi Toilets with crazy HP
      for (let i = 0; i < 250; i++) {
        const sv = SKIBIDI_VARIANTS[(i * 17 + 5) % SKIBIDI_VARIANTS.length];
        const hp = Math.min(1e16, Math.round(Math.max(5_000_000_000, baseHp * sv.hpMult * 8)));
        const armor = Math.min(1e16, Math.round(hp * Math.max(0.75, sv.armorMult)));
        finalQueue.push({
          kind: 'skibidi',
          isBoss: false,
          hp,
          armor,
          armorTier: 'heavy',
          speed: Math.min(5.2, baseSpeed * sv.speedMult),
          damage: 999,
          reward: Math.round(25000 + sv.tier * 10000),
          displayName: sv.name,
          skibidiVariant: sv,
        });
      }

      // 50 electrocuted Infected unit Titans/Elites
      for (let i = 0; i < 50; i++) {
        const inf = INFECTED_UNIT_VARIANTS[(i * 5 + 3) % INFECTED_UNIT_VARIANTS.length];
        const hp = Math.min(1e16, Math.round(Math.max(12_000_000_000, baseHp * inf.hpMult * 12)));
        const armor = Math.min(1e16, Math.round(hp * Math.max(1.0, inf.armorMult)));
        finalQueue.push({
          kind: 'mutant',
          isBoss: false,
          hp,
          armor,
          armorTier: 'heavy',
          speed: Math.min(5.1, baseSpeed * inf.speedMult),
          damage: 999,
          reward: Math.round(50000 + inf.tier * 20000),
          displayName: inf.name,
          infectedVariant: inf,
        });
      }

      for (let i = 0; i < finalQueue.length; i++) {
        const swap = (i * 23 + 7) % finalQueue.length;
        const tmp = finalQueue[i];
        finalQueue[i] = finalQueue[swap];
        finalQueue[swap] = tmp;
      }
      this.spawnQueue.push(...finalQueue);

      // 5 Heavy Guardians right before the Final Boss
      for (let mb = 0; mb < 5; mb++) {
        const mbHp = Math.round(150_000_000_000 + mb * 75_000_000_000);
        this.spawnQueue.push({
          kind: 'boss',
          isBoss: true,
          hp: mbHp,
          armor: Math.round(mbHp * 0.5),
          armorTier: 'heavy',
          speed: 1.25,
          damage: 999,
          reward: 500000,
          displayName: `STRAŻNIK ${mb + 1}`,
        });
      }

      // INSANE FINAL BOSS: 999 999 999 999 HP (~1 Trillion), Crown, Cape & Reflect Shield!
      this.spawnQueue.push({
        kind: 'boss',
        isBoss: true,
        isFinalBoss: true,
        hp: 999_999_999_999,
        armor: 150_000_000_000,
        armorTier: 'heavy',
        speed: 0.78,
        damage: 9999,
        reward: 99_999_999,
        displayName: 'FINAL BOSS · G-MAN KRÓL',
      });

      this.waveTotalSpawns = this.spawnQueue.length;
      this.waveSpawnedCount = 0;
      if (leftoverQueue.length > 0) this.spawnQueue.push(...leftoverQueue);
      this.spawnTimer = 0.08;
      this.callbacks.onWaveChange(w, true);
      return;
    }

    // Normal waves 1..9999998: pure Skibidi Toilets (603 types!) + Infected Units (from Wave 5!) — NO regular zombies
    const skibidiCount = isBossW
      ? Math.min(48, 8 + Math.floor(w * 0.48))
      : Math.min(68, w === 1 ? 6 : 5 + Math.floor(w * 0.7));
    const infectedCount =
      w >= INFECTED_START_WAVE && unlockedInf.length > 0
        ? Math.min(18, Math.max(1, Math.floor((w - 3) / 4)))
        : 0;

    const queue: ZombieSpawnSpec[] = [];

    // Spawn Skibidi Toilets RIGHT FROM WAVE 1 (and iconic Spider Toilets heavily on Easy Mode!)
    for (let i = 0; i < skibidiCount; i++) {
      const sv = pickFrom(unlockedS, i);
      const spawnSpider =
        this.gameMode === 'easy'
          ? i % 3 !== 2 // ~67% Spider Toilets on Easy matching the gameplay screenshot!
          : Boolean(sv.hasSpiderLegs);
      const hp = Math.max(14, Math.min(1e16, Math.round(baseHp * sv.hpMult * (spawnSpider ? 1.08 : 1.0))));
      const fallbackTier = this.pickArmorForWave(w, i, 'normal');
      const armorTier = spawnSpider && this.gameMode === 'easy' && w <= 6 ? 'none' : sv.armorTier !== 'none' ? sv.armorTier : fallbackTier;
      const armor =
        armorTier === 'none'
          ? 0
          : sv.armorMult > 0
            ? Math.round(hp * sv.armorMult)
            : this.makeArmorAmount(hp, armorTier, w);
      queue.push({
        kind: 'skibidi',
        isBoss: false,
        hp,
        armor,
        armorTier,
        speed: Math.min(5.0, baseSpeed * sv.speedMult * (spawnSpider ? 1.05 : 1.0) + (i % 2) * 0.08),
        damage: Math.max(5, Math.min(250, Math.round(baseDamage * sv.dmgMult))),
        reward: Math.max(
          5,
          Math.round(this.calcReward('normal', hp, armor, armorTier, w) * 1.15),
        ),
        displayName: spawnSpider ? 'Spider Toilet' : sv.name,
        skibidiVariant: spawnSpider
          ? {
              ...sv,
              name: 'Spider Toilet',
              porcelainColor: 0xf8fafc,
              headColor: 0xfde047,
              accentColor: 0x2563eb,
              hasSpiderLegs: true,
              scale: Math.max(0.95, Math.min(1.18, sv.scale)),
            }
          : sv,
        isSpider: spawnSpider,
      });
    }

    // Mix Electrocuted Infected Unit Zombies RIGHT FROM WAVE 5!
    for (let i = 0; i < infectedCount; i++) {
      const inf = pickFrom(unlockedInf, i);
      const hp = Math.max(120, Math.min(1e16, Math.round(baseHp * inf.hpMult * 1.35)));
      const armor = inf.armorMult > 0 ? Math.round(hp * inf.armorMult) : 0;
      queue.push({
        kind: inf.isTitan ? 'tank' : 'mutant',
        isBoss: false,
        hp,
        armor,
        armorTier: inf.armorTier,
        speed: Math.min(5.0, baseSpeed * inf.speedMult + (i % 2) * 0.05),
        damage: Math.max(12, Math.min(400, Math.round(baseDamage * inf.dmgMult))),
        reward: Math.max(
          25,
          Math.round(this.calcReward('mutant', hp, armor, inf.armorTier, w) * 1.4),
        ),
        displayName: inf.name,
        infectedVariant: inf,
      });
    }

    // Deterministic interleave so zombies, Skibidis & Infected march side-by-side
    for (let i = 0; i < queue.length; i++) {
      const swap = (i * 17 + w * 7) % queue.length;
      const tmp = queue[i];
      queue[i] = queue[swap];
      queue[swap] = tmp;
    }
    this.spawnQueue.push(...queue);

    // Boss every 10 waves
    if (isBossW) {
      const bossHp = Math.min(1e14, Math.round(900 + w * 260 + Math.pow(w, 1.62) * 18));
      const bossArmorTier = this.pickArmorForWave(w, 0, 'boss');
      const bossArmor = this.makeArmorAmount(bossHp, bossArmorTier, w);
      const bossSpeed = Math.max(0.92, 1.38 - Math.min(0.35, w * 0.00004));
      const bossDamage = Math.min(400, 90 + Math.floor(w * 0.25));
      this.spawnQueue.push({
        kind: 'boss',
        isBoss: true,
        hp: bossHp,
        armor: bossArmor,
        armorTier: bossArmorTier,
        speed: bossSpeed,
        damage: bossDamage,
        reward: this.calcReward('boss', bossHp, bossArmor, bossArmorTier, w),
        displayName: `BOSS ${w}`,
      });
    }

    this.waveTotalSpawns = this.spawnQueue.length;
    this.waveSpawnedCount = 0;
    if (leftoverQueue.length > 0) {
      this.spawnQueue.push(...leftoverQueue);
    }
    this.spawnTimer = 0.45;
    this.callbacks.onWaveChange(w, isBossW);
  }

  private buildArmorOverlay(tier: ArmorTier, isMutant: boolean): THREE.Group {
    const ag = new THREE.Group();
    const isHeavy = tier === 'heavy';
    const plateMat = isHeavy ? this.armorHeavyMat : this.armorLightMat;
    const trimMat = isHeavy ? this.armorHeavyTrimMat : this.armorLightTrimMat;
    const widen = isMutant ? 1.12 : 1.0;

    // Prominent steel/titanium helmet with rim, rear guard & crest
    const helmet = new THREE.Mesh(this.helmetCapGeo, plateMat);
    helmet.position.set(0, 1.21, 0.04);
    helmet.scale.set(widen, 1, widen);
    helmet.castShadow = true;
    ag.add(helmet);

    const hRim = new THREE.Mesh(this.helmetRimGeo, trimMat);
    hRim.position.set(0, 1.13, 0.04);
    hRim.scale.set(widen, 1, widen);
    ag.add(hRim);

    const hBack = new THREE.Mesh(this.helmetBackGeo, plateMat);
    hBack.position.set(0, 1.09, -0.17 * widen);
    hBack.scale.set(widen, 1, 1);
    ag.add(hBack);

    const crest = new THREE.Mesh(
      this.helmetCrestGeo,
      isHeavy ? this.armorGoldTrimMat : trimMat,
    );
    crest.position.set(0, 1.33, 0.04);
    ag.add(crest);

    if (isHeavy) {
      // Bright glowing riot visor slit on heavy armor
      const visor = new THREE.Mesh(this.visorGeo, this.armorHeavyTrimMat);
      visor.position.set(0, 1.11, 0.25 * widen);
      ag.add(visor);
    }

    // Thick armored chestplate + bright high-contrast chest trim band
    const chest = new THREE.Mesh(
      isHeavy ? this.heavyChestGeo : this.chestPlateGeo,
      plateMat,
    );
    chest.position.set(0, 0.72, 0);
    chest.scale.set(widen, 1, widen);
    chest.castShadow = true;
    ag.add(chest);

    const stripe = new THREE.Mesh(
      this.chestStripeGeo,
      isHeavy ? this.armorGoldTrimMat : trimMat,
    );
    stripe.position.set(0, 0.78, 0);
    stripe.scale.set(isHeavy ? widen * 1.12 : widen, 1, isHeavy ? widen * 1.12 : widen);
    ag.add(stripe);

    // Oversized shoulder pauldrons clearly sticking past the silhouette
    const pGeo = isHeavy ? this.heavyPauldronGeo : this.lightPauldronGeo;
    const shL = new THREE.Mesh(pGeo, plateMat);
    shL.position.set(-0.34 * widen, 0.92, 0);
    shL.castShadow = true;
    const shR = new THREE.Mesh(pGeo, plateMat);
    shR.position.set(0.34 * widen, 0.92, 0);
    shR.castShadow = true;
    ag.add(shL, shR);

    // Armored shin greaves on both legs
    const grL = new THREE.Mesh(this.greaveGeo, plateMat);
    grL.position.set(-0.11, 0.21, 0.03);
    const grR = new THREE.Mesh(this.greaveGeo, plateMat);
    grR.position.set(0.11, 0.21, 0.03);
    ag.add(grL, grR);

    if (isHeavy) {
      // Heavy forearm bracers + huge front Riot Shield on left side
      const brL = new THREE.Mesh(this.bracerGeo, plateMat);
      brL.position.set(-0.3 * widen, 0.82, 0.26);
      const brR = new THREE.Mesh(this.bracerGeo, plateMat);
      brR.position.set(0.3 * widen, 0.82, 0.26);
      ag.add(brL, brR);

      const shield = new THREE.Mesh(this.riotShieldGeo, plateMat);
      shield.position.set(-0.38 * widen, 0.72, 0.42);
      shield.rotation.y = 0.55;
      shield.castShadow = true;
      ag.add(shield);

      const sWindow = new THREE.Mesh(this.riotShieldWindowGeo, this.armorHeavyTrimMat);
      sWindow.position.set(-0.38 * widen, 0.96, 0.44);
      sWindow.rotation.y = 0.55;
      ag.add(sWindow);
    }

    return ag;
  }

  private spawnZombie(spec: ZombieSpawnSpec): void {
    const id = this.nextId++;
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);
    const extraDisposables: Array<{ dispose: () => void }> = [];
    const mkG = <T extends THREE.BufferGeometry>(geo: T): T => {
      extraDisposables.push(geo);
      return geo;
    };
    const mkM = <T extends THREE.Material>(mat: T): T => {
      extraDisposables.push(mat);
      return mat;
    };

    const sv = spec.skibidiVariant;
    const inf = spec.infectedVariant;
    const isFinalBoss = Boolean(spec.isFinalBoss);
    const isInfected = Boolean(inf);

    let scaleX = 1.0;
    let scaleY = 1.0;
    let scaleZ = 1.0;
    if (isFinalBoss) {
      scaleX = 2.85;
      scaleY = 2.85;
      scaleZ = 2.85;
    } else if (spec.kind === 'boss') {
      const s = 1.68 + Math.min(0.75, this.wave * 0.00012);
      scaleX = s;
      scaleY = s;
      scaleZ = s;
    } else if (inf) {
      scaleX = inf.scale;
      scaleY = inf.scale;
      scaleZ = inf.scale;
    } else if (sv) {
      scaleX = sv.scale;
      scaleY = sv.scale;
      scaleZ = sv.scale;
    } else if (spec.kind === 'tank') {
      scaleX = 1.62;
      scaleY = 1.5;
      scaleZ = 1.62;
    } else if (spec.kind === 'mutant') {
      scaleX = 1.45;
      scaleY = 1.38;
      scaleZ = 1.42;
    } else if (spec.kind === 'splitter') {
      scaleX = 1.15;
      scaleY = 1.08;
      scaleZ = 1.15;
    } else if (spec.kind === 'ghost') {
      scaleX = 0.88;
      scaleY = 1.05;
      scaleZ = 0.88;
    } else if (spec.kind === 'runner') {
      scaleX = 0.84;
      scaleY = 0.94;
      scaleZ = 0.84;
      bodyPivot.rotation.x = 0.28;
    }

    let bodyMat: THREE.MeshStandardMaterial;
    let leftLeg: THREE.Mesh;
    let rightLeg: THREE.Mesh;
    let leftArm: THREE.Mesh;
    let rightArm: THREE.Mesh;
    let armorGroup: THREE.Group | null = null;
    let reflectShieldMesh: THREE.Mesh | undefined;
    let reflectShieldMat: THREE.MeshBasicMaterial | undefined;
    let electricGroup: THREE.Group | undefined;
    let electricBolts: THREE.Mesh[] | undefined;
    let spiderLegs: THREE.Group[] | undefined;

    if (spec.kind === 'skibidi' && sv) {
      // Dedicated procedural 3D SKIBIDI TOILET model!
      bodyMat = new THREE.MeshStandardMaterial({
        color: sv.porcelainColor,
        roughness: sv.tier >= 4 ? 0.28 : 0.42,
        metalness: sv.tier >= 4 ? 0.45 : 0.12,
      });
      const headMat = mkM(
        new THREE.MeshStandardMaterial({
          color: sv.headColor,
          roughness: 0.65,
        }),
      );
      const accentMat = mkM(
        new THREE.MeshStandardMaterial({
          color: sv.accentColor,
          emissive: sv.tier >= 3 ? sv.accentColor : 0x000000,
          emissiveIntensity: sv.tier >= 3 ? 0.55 : 0,
          roughness: 0.35,
          metalness: 0.5,
        }),
      );
      const eyeM = mkM(new THREE.MeshBasicMaterial({ color: sv.eyeColor }));
      const darkM = mkM(
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
      );

      // Porcelain base pedestal + bowl + seat rim + cistern tank (elevated higher when Spider Toilet!)
      const isSpiderModel = Boolean(spec.isSpider || sv.hasSpiderLegs);
      const liftY = isSpiderModel ? 0.56 : 0;
      const pedestal = new THREE.Mesh(
        mkG(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 12)),
        bodyMat,
      );
      pedestal.position.set(0, 0.16 + liftY, 0.04);
      pedestal.castShadow = true;
      const bowl = new THREE.Mesh(
        mkG(new THREE.CylinderGeometry(0.38, 0.24, 0.38, 14)),
        bodyMat,
      );
      bowl.position.set(0, 0.46 + liftY, 0.06);
      bowl.castShadow = true;
      const rim = new THREE.Mesh(
        mkG(new THREE.TorusGeometry(0.34, 0.065, 8, 18)),
        bodyMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.66 + liftY, 0.06);
      const tank = new THREE.Mesh(
        mkG(new THREE.BoxGeometry(0.56, 0.62, 0.26)),
        bodyMat,
      );
      tank.position.set(0, 0.72 + liftY, -0.34);
      tank.castShadow = true;
      const tankLid = new THREE.Mesh(
        mkG(new THREE.BoxGeometry(0.62, 0.09, 0.32)),
        isSpiderModel ? bodyMat : accentMat,
      );
      tankLid.position.set(0, 1.05 + liftY, -0.34);
      const handle = new THREE.Mesh(
        mkG(new THREE.BoxGeometry(0.14, 0.05, 0.05)),
        this.armorGoldTrimMat,
      );
      handle.position.set(0.22, 0.9 + liftY, -0.2);
      bodyPivot.add(pedestal, bowl, rim, tank, tankLid, handle);

      // Iconic blue collar ring around neck when Spider Toilet
      if (isSpiderModel) {
        const collar = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.21, 0.24, 0.22, 10)),
          accentMat,
        );
        collar.position.set(0, 0.72 + liftY, 0.06);
        bodyPivot.add(collar);
      }

      // Expressive popping head(s) out of the toilet bowl
      const addSkibidiHead = (hx: number, hy: number, hz: number, sc: number) => {
        const hg = new THREE.Group();
        hg.position.set(hx, hy + liftY, hz);
        hg.scale.setScalar(sc);
        const hMesh = new THREE.Mesh(this.headGeo, headMat);
        hMesh.castShadow = true;
        const neck = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.12, 0.16, 0.26, 8)),
          headMat,
        );
        neck.position.set(0, -0.2, 0);
        const eL = new THREE.Mesh(this.eyeGeo, eyeM);
        eL.position.set(-0.08, 0.04, 0.17);
        const eR = new THREE.Mesh(this.eyeGeo, eyeM);
        eR.position.set(0.08, 0.04, 0.17);
        const mouth = new THREE.Mesh(
          mkG(new THREE.BoxGeometry(0.18, 0.06, 0.05)),
          darkM,
        );
        mouth.position.set(0, -0.07, 0.16);
        hg.add(hMesh, neck, eL, eR, mouth);
        if (sv.hasSunglasses) {
          const sg = new THREE.Mesh(
            mkG(new THREE.BoxGeometry(0.36, 0.1, 0.06)),
            darkM,
          );
          sg.position.set(0, 0.05, 0.18);
          hg.add(sg);
        }
        if (sv.hasHeadphones) {
          const band = new THREE.Mesh(
            mkG(new THREE.TorusGeometry(0.2, 0.035, 6, 14, Math.PI)),
            accentMat,
          );
          band.position.set(0, 0.12, 0);
          const cupL = new THREE.Mesh(
            mkG(new THREE.BoxGeometry(0.07, 0.16, 0.14)),
            accentMat,
          );
          cupL.position.set(-0.2, 0.02, 0);
          const cupR = cupL.clone();
          cupR.position.x = 0.2;
          hg.add(band, cupL, cupR);
        }
        bodyPivot.add(hg);
      };

      addSkibidiHead(0, 0.96, 0.06, 1.0);
      if (sv.hasMultiHead) {
        addSkibidiHead(-0.28, 0.86, 0.04, 0.72);
        addSkibidiHead(0.28, 0.86, 0.04, 0.72);
      }

      if (sv.hasJetpack) {
        const jL = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.1, 0.13, 0.45, 8)),
          darkM,
        );
        jL.position.set(-0.26, 0.65, -0.52);
        const jR = jL.clone();
        jR.position.x = 0.26;
        const fL = new THREE.Mesh(
          mkG(new THREE.ConeGeometry(0.09, 0.26, 8)),
          accentMat,
        );
        fL.rotation.x = Math.PI;
        fL.position.set(-0.26, 0.32, -0.52);
        const fR = fL.clone();
        fR.position.x = 0.26;
        bodyPivot.add(jL, jR, fL, fR);
      }
      if (sv.hasLasers) {
        const lL = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.06, 0.08, 0.56, 8)),
          accentMat,
        );
        lL.rotation.x = Math.PI / 2;
        lL.position.set(-0.42, 0.72, 0.22);
        const lR = lL.clone();
        lR.position.x = 0.42;
        bodyPivot.add(lL, lR);
      }
      if (sv.hasSaw) {
        const saw = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 14)),
          this.armorLightMat,
        );
        saw.rotation.x = Math.PI / 2;
        saw.position.set(0, 0.38, 0.44);
        bodyPivot.add(saw);
      }
      if (sv.hasCore) {
        const core = new THREE.Mesh(
          mkG(new THREE.SphereGeometry(0.16, 10, 10)),
          accentMat,
        );
        core.position.set(0, 0.48, 0.39);
        bodyPivot.add(core);
      }
      if (sv.hasShield) {
        const sh = new THREE.Mesh(
          mkG(new THREE.BoxGeometry(0.54, 0.46, 0.06)),
          this.armorLightTrimMat,
        );
        sh.position.set(0, 0.42, 0.46);
        bodyPivot.add(sh);
      }
      if (sv.hasWings) {
        const wGeo = mkG(new THREE.BoxGeometry(0.68, 0.14, 0.36));
        const wL = new THREE.Mesh(wGeo, accentMat);
        wL.position.set(-0.56, 0.85, -0.34);
        wL.rotation.z = 0.42;
        const wR = new THREE.Mesh(wGeo, accentMat);
        wR.position.set(0.56, 0.85, -0.34);
        wR.rotation.z = -0.42;
        bodyPivot.add(wL, wR);
      }
      if (sv.hasCape) {
        const cape = new THREE.Mesh(
          mkG(new THREE.BoxGeometry(0.62, 0.82, 0.05)),
          accentMat,
        );
        cape.position.set(0, 0.56, -0.52);
        cape.rotation.x = 0.18;
        bodyPivot.add(cape);
      }
      if (sv.hasCrown) {
        for (let i = -1; i <= 1; i++) {
          const sp = new THREE.Mesh(this.crownGeo, this.crownMat);
          sp.position.set(i * 0.1, 1.24, 0.06);
          bodyPivot.add(sp);
        }
      }
      if (isSpiderModel) {
        // 4 long articulated dark-grey spider legs bent outward & downward to y = 0
        spiderLegs = [];
        const spMat = mkM(
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            roughness: 0.5,
            metalness: 0.45,
          }),
        );
        const femurGeo = mkG(new THREE.BoxGeometry(0.085, 0.085, 0.56));
        const tibiaGeo = mkG(new THREE.BoxGeometry(0.07, 0.74, 0.07));
        const angles = [
          Math.PI * 0.26,
          Math.PI * 0.74,
          -Math.PI * 0.26,
          -Math.PI * 0.74,
        ];
        for (let li = 0; li < angles.length; li++) {
          const ang = angles[li];
          const legPivot = new THREE.Group();
          legPivot.position.set(Math.sin(ang) * 0.28, 0.68, Math.cos(ang) * 0.24);
          legPivot.rotation.y = ang;
          const femur = new THREE.Mesh(femurGeo, spMat);
          femur.position.set(0, 0.14, 0.25);
          femur.rotation.x = -0.45;
          femur.castShadow = true;
          const tibia = new THREE.Mesh(tibiaGeo, spMat);
          tibia.position.set(0, -0.24, 0.52);
          tibia.rotation.x = 0.22;
          tibia.castShadow = true;
          legPivot.add(femur, tibia);
          bodyPivot.add(legPivot);
          spiderLegs.push(legPivot);
        }
      }
      if (sv.hasRockets) {
        const podGeo = mkG(new THREE.BoxGeometry(0.18, 0.2, 0.44));
        const tipGeo = mkG(new THREE.ConeGeometry(0.08, 0.18, 8));
        for (const sx of [-0.46, 0.46]) {
          const pod = new THREE.Mesh(podGeo, darkM);
          pod.position.set(sx, 0.92, -0.18);
          const tip = new THREE.Mesh(tipGeo, accentMat);
          tip.rotation.x = Math.PI / 2;
          tip.position.set(sx, 0.92, 0.12);
          bodyPivot.add(pod, tip);
        }
      }
      if (sv.hasTurret) {
        const base = new THREE.Mesh(
          mkG(new THREE.BoxGeometry(0.24, 0.16, 0.28)),
          darkM,
        );
        base.position.set(0, 1.15, -0.34);
        const barrel = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8)),
          this.armorLightMat,
        );
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.17, -0.02);
        bodyPivot.add(base, barrel);
      }
      if (sv.hasAntenna) {
        const pole = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.02, 0.025, 0.46, 6)),
          darkM,
        );
        pole.position.set(-0.2, 1.28, -0.34);
        const orb = new THREE.Mesh(
          mkG(new THREE.SphereGeometry(0.065, 8, 8)),
          accentMat,
        );
        orb.position.set(-0.2, 1.54, -0.34);
        bodyPivot.add(pole, orb);
      }
      if (sv.hasHalo) {
        const halo = new THREE.Mesh(
          mkG(new THREE.TorusGeometry(0.56, 0.045, 6, 20)),
          accentMat,
        );
        halo.position.set(0, 1.0, -0.44);
        bodyPivot.add(halo);
      }

      // Reusable dummy limb references for animation loop (toilet hops/rocks instead of walking)
      leftLeg = new THREE.Mesh(this.eyeGeo, this.invisibleHitMat);
      rightLeg = leftLeg;
      leftArm = leftLeg;
      rightArm = leftLeg;
    } else if (inf) {
      // Electrocuted Infected Unit Zombie (looks like the unit head + body, constantly crackling with blue electricity!)
      bodyMat = new THREE.MeshStandardMaterial({
        color: inf.suitColor,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.48,
        roughness: 0.35,
        metalness: inf.isTitan ? 0.72 : 0.42,
      });
      const darkMetal = mkM(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.38,
          metalness: 0.72,
        }),
      );
      const blueGlow = mkM(
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      const whiteBolt = mkM(
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
      );

      // Legs + torso + arms
      leftLeg = new THREE.Mesh(this.legGeo, darkMetal);
      leftLeg.position.set(-0.11, 0.22, 0);
      leftLeg.castShadow = true;
      rightLeg = new THREE.Mesh(this.legGeo, darkMetal);
      rightLeg.position.set(0.11, 0.22, 0);
      rightLeg.castShadow = true;
      const torso = new THREE.Mesh(this.torsoGeo, bodyMat);
      torso.position.set(0, 0.68, 0);
      torso.castShadow = true;
      const chestCore = new THREE.Mesh(
        mkG(new THREE.OctahedronGeometry(0.11, 0)),
        blueGlow,
      );
      chestCore.position.set(0, 0.74, 0.16);
      leftArm = new THREE.Mesh(inf.isTitan ? this.mutantArmBigGeo : this.armGeo, bodyMat);
      leftArm.position.set(inf.isTitan ? -0.32 : -0.27, 0.82, 0.22);
      rightArm = new THREE.Mesh(inf.isTitan ? this.mutantArmBigGeo : this.armGeo, bodyMat);
      rightArm.position.set(inf.isTitan ? 0.32 : 0.27, 0.82, 0.22);
      bodyPivot.add(leftLeg, rightLeg, torso, chestCore, leftArm, rightArm);

      // Signature faction head matching the infected unit!
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.08, 0.04);
      if (inf.unitHead === 'tv') {
        const tvBox = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.46, 0.34, 0.28)), darkMetal);
        const screen = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.38, 0.24, 0.04)), blueGlow);
        screen.position.z = 0.14;
        headGroup.add(tvBox, screen);
      } else if (inf.unitHead === 'speaker') {
        const spk = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.38, 0.36, 0.32)), darkMetal);
        const cone = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.12, 0.06, 0.08, 12)), blueGlow);
        cone.rotation.x = Math.PI / 2;
        cone.position.z = 0.16;
        headGroup.add(spk, cone);
      } else if (inf.unitHead === 'drill') {
        const dome = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.16, 0.22, 0.32, 10)), bodyMat);
        const cone = new THREE.Mesh(mkG(new THREE.ConeGeometry(0.15, 0.42, 10)), blueGlow);
        cone.rotation.x = Math.PI / 2;
        cone.position.z = 0.24;
        headGroup.add(dome, cone);
      } else if (inf.unitHead === 'clock') {
        const face = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16)), this.crownMat);
        face.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(mkG(new THREE.TorusGeometry(0.24, 0.04, 8, 18)), blueGlow);
        const hand = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.03, 0.16, 0.03)), whiteBolt);
        hand.position.set(0, 0.06, 0.1);
        headGroup.add(face, rim, hand);
      } else if (inf.unitHead === 'drone') {
        const hull = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.42, 0.22, 0.36)), darkMetal);
        const lens = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10)), blueGlow);
        lens.rotation.x = Math.PI / 2;
        lens.position.z = 0.2;
        const wing = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.76, 0.05, 0.18)), bodyMat);
        wing.position.set(0, 0.1, -0.04);
        headGroup.add(hull, lens, wing);
      } else {
        const camBody = new THREE.Mesh(mkG(new THREE.BoxGeometry(0.32, 0.26, 0.42)), darkMetal);
        const lens = new THREE.Mesh(mkG(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 10)), blueGlow);
        lens.rotation.x = Math.PI / 2;
        lens.position.z = 0.24;
        headGroup.add(camBody, lens);
      }
      bodyPivot.add(headGroup);

      if (inf.isUpgraded) {
        const halo = new THREE.Mesh(
          mkG(new THREE.TorusGeometry(0.42, 0.035, 8, 20)),
          blueGlow,
        );
        halo.position.set(0, 1.16, -0.22);
        bodyPivot.add(halo);
      }

      // Crackling BLUE ELECTRIC ARCS & SPARKS orbiting constantly!
      electricGroup = new THREE.Group();
      electricGroup.position.set(0, 0.78, 0);
      electricBolts = [];
      const boltGeo = mkG(new THREE.BoxGeometry(0.038, 0.56, 0.038));
      const arcRingGeo = mkG(new THREE.TorusGeometry(0.56, 0.024, 6, 16));
      const arcRing = new THREE.Mesh(arcRingGeo, blueGlow);
      arcRing.rotation.x = Math.PI / 2;
      electricGroup.add(arcRing);
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, b % 2 === 0 ? whiteBolt : blueGlow);
        bolt.position.set(Math.cos(ang) * 0.44, (b % 2 === 0 ? 0.12 : -0.1), Math.sin(ang) * 0.44);
        bolt.rotation.set(ang * 0.7, ang, (b % 2 === 0 ? 0.65 : -0.65));
        electricGroup.add(bolt);
        electricBolts.push(bolt);
      }
      bodyPivot.add(electricGroup);

      if (spec.armorTier !== 'none' && spec.armor > 0) {
        armorGroup = this.buildArmorOverlay(spec.armorTier, Boolean(inf.isTitan));
        bodyPivot.add(armorGroup);
      }
    } else {
      const shirtColor = isFinalBoss
        ? 0x1a0b1f
        : spec.kind === 'boss'
            ? 0x3b1d2e
            : spec.kind === 'mutant'
              ? 0x313e1f
              : spec.kind === 'splitter'
                ? 0x581c87
                : spec.kind === 'medic'
                  ? 0xf1f5f9
                  : spec.kind === 'tank'
                    ? 0x0f172a
                    : spec.kind === 'ghost'
                      ? 0xa5f3fc
                      : spec.kind === 'bomber'
                        ? 0xc2410c
                        : spec.kind === 'runner'
                          ? 0x9a3412
                          : 0x566e60;

      bodyMat = new THREE.MeshStandardMaterial({
        color: shirtColor,
        roughness: isFinalBoss || spec.kind === 'boss' || spec.kind === 'tank' ? 0.35 : 0.82,
        metalness: isFinalBoss ? 0.72 : spec.kind === 'tank' ? 0.72 : spec.kind === 'boss' ? 0.25 : 0.0,
        transparent: spec.kind === 'ghost',
        opacity: spec.kind === 'ghost' ? 0.52 : 1.0,
      });

      const skinMat = spec.kind === 'boss'
          ? this.bossSkinMat
          : spec.kind === 'mutant'
            ? this.mutantSkinMat
            : spec.kind === 'splitter'
              ? this.splitterSkinMat
              : spec.kind === 'medic'
                ? this.medicSkinMat
                : spec.kind === 'tank'
                  ? this.tankSkinMat
                  : spec.kind === 'ghost'
                    ? this.ghostSkinMat
                    : spec.kind === 'bomber'
                      ? this.bomberSkinMat
                      : spec.kind === 'runner'
                        ? this.runnerSkinMat
                        : this.normalSkinMat;

      // Legs pivoted near hip
      leftLeg = new THREE.Mesh(this.legGeo, this.pantsMat);
      leftLeg.position.set(-0.11, 0.22, 0);
      leftLeg.castShadow = spec.kind !== 'ghost';
      bodyPivot.add(leftLeg);

      rightLeg = new THREE.Mesh(this.legGeo, this.pantsMat);
      rightLeg.position.set(0.11, 0.22, 0);
      rightLeg.castShadow = spec.kind !== 'ghost';
      bodyPivot.add(rightLeg);

      // Torso
      const torso = new THREE.Mesh(this.torsoGeo, bodyMat);
      torso.position.set(0, 0.68, 0);
      torso.castShadow = spec.kind !== 'ghost';
      bodyPivot.add(torso);

      // Outstretched zombie arms facing +Z
      leftArm = new THREE.Mesh(this.armGeo, skinMat);
      leftArm.position.set(-0.27, 0.82, 0.22);
      leftArm.castShadow = spec.kind !== 'ghost';
      bodyPivot.add(leftArm);

      rightArm = new THREE.Mesh(
        spec.kind === 'mutant' || spec.kind === 'tank' || isFinalBoss
          ? this.mutantArmBigGeo
          : this.armGeo,
        skinMat,
      );
      rightArm.position.set(
        spec.kind === 'mutant' || spec.kind === 'tank' || isFinalBoss ? 0.31 : 0.27,
        0.82,
        0.24,
      );
      rightArm.castShadow = spec.kind !== 'ghost';
      bodyPivot.add(rightArm);

      // Head
      const head = new THREE.Mesh(this.headGeo, skinMat);
      head.position.set(0, 1.08, 0.04);
      head.castShadow = spec.kind !== 'ghost';
      bodyPivot.add(head);

      // Glowing eyes
      const eMat = spec.kind === 'boss'
          ? this.bossEyeMat
          : spec.kind === 'mutant'
            ? this.mutantEyeMat
            : spec.kind === 'splitter'
              ? this.splitterEyeMat
              : spec.kind === 'ghost'
                ? this.armorLightTrimMat
                : spec.kind === 'bomber'
                  ? this.bomberOrbMat
                  : spec.kind === 'runner'
                    ? this.runnerEyeMat
                    : this.eyeMat;
      const eyeL = new THREE.Mesh(this.eyeGeo, eMat);
      eyeL.position.set(-0.08, 1.1, 0.21);
      const eyeR = new THREE.Mesh(this.eyeGeo, eMat);
      eyeR.position.set(0.08, 1.1, 0.21);
      bodyPivot.add(eyeL, eyeR);

      // Special archetype details
      if (spec.kind === 'mutant') {
        const hump = new THREE.Mesh(this.mutantHumpGeo, skinMat);
        hump.position.set(0, 0.94, -0.14);
        hump.castShadow = true;
        bodyPivot.add(hump);

        for (let i = -1; i <= 1; i++) {
          const sp = new THREE.Mesh(this.mutantSpineGeo, this.mutantSpineMat);
          sp.position.set(i * 0.14, 1.15 - Math.abs(i) * 0.05, -0.18);
          sp.rotation.x = -0.35;
          bodyPivot.add(sp);
        }
      } else if (spec.kind === 'splitter') {
        const orb = new THREE.Mesh(this.specialOrbGeo, this.splitterOrbMat);
        orb.position.set(0, 0.85, -0.2);
        bodyPivot.add(orb);
        const orb2 = new THREE.Mesh(this.specialOrbGeo, this.splitterOrbMat);
        orb2.scale.setScalar(0.7);
        orb2.position.set(0.18, 0.95, 0.16);
        bodyPivot.add(orb2);
      } else if (spec.kind === 'medic') {
        const cH = new THREE.Mesh(this.medicCrossHGeo, this.medicCrossMat);
        cH.position.set(0, 0.72, 0.14);
        const cV = new THREE.Mesh(this.medicCrossVGeo, this.medicCrossMat);
        cV.position.set(0, 0.72, 0.14);
        bodyPivot.add(cH, cV);
      } else if (spec.kind === 'bomber') {
        const bomb = new THREE.Mesh(this.specialOrbGeo, this.bomberOrbMat);
        bomb.position.set(0, 0.76, 0.28);
        bomb.scale.setScalar(1.25);
        bodyPivot.add(bomb);
      }

      // Breakable Armor overlay (light from wave 5+, heavy from wave 50+)
      if (spec.armorTier !== 'none' && spec.armor > 0) {
        armorGroup = this.buildArmorOverlay(
          spec.armorTier,
          spec.kind === 'mutant' || spec.kind === 'tank' || isFinalBoss,
        );
        bodyPivot.add(armorGroup);
      }

      // Boss pauldrons & golden crown
      if (spec.kind === 'boss') {
        if (!armorGroup) {
          const shL = new THREE.Mesh(this.shoulderGeo, this.bossArmorMat);
          shL.position.set(-0.31, 0.9, 0);
          const shR = new THREE.Mesh(this.shoulderGeo, this.bossArmorMat);
          shR.position.set(0.31, 0.9, 0);
          bodyPivot.add(shL, shR);
        }
        for (let i = -1; i <= 1; i++) {
          const spike = new THREE.Mesh(this.crownGeo, this.crownMat);
          spike.position.set(i * 0.1, spec.armorTier !== 'none' ? 1.38 : 1.32, 0.04);
          bodyPivot.add(spike);
        }
      }

      // FINAL BOSS royal regalia: Giant Golden Crown, Crimson-Gold Cape, Heavy Twin Blades, Chest Core & Reflect Shield Bubble!
      if (isFinalBoss) {
        const royalCapeMat = mkM(
          new THREE.MeshStandardMaterial({
            color: 0x991b1b,
            emissive: 0x450a0a,
            emissiveIntensity: 0.45,
            roughness: 0.65,
          }),
        );
        const bladeMat = mkM(
          new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
        );
        const haloMat = mkM(
          new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
        );

        // Long billowing royal cape
        const capeMain = new THREE.Mesh(
          mkG(new THREE.BoxGeometry(0.68, 1.02, 0.05)),
          royalCapeMat,
        );
        capeMain.position.set(0, 0.56, -0.28);
        capeMain.rotation.x = 0.22;
        const capeTrim = new THREE.Mesh(
          mkG(new THREE.BoxGeometry(0.72, 0.1, 0.06)),
          this.crownMat,
        );
        capeTrim.position.set(0, 0.12, -0.38);
        bodyPivot.add(capeMain, capeTrim);

        // Grand multi-spike royal crown + floating halo ring
        const crownBand = new THREE.Mesh(
          mkG(new THREE.CylinderGeometry(0.24, 0.22, 0.12, 12)),
          this.crownMat,
        );
        crownBand.position.set(0, 1.38, 0.04);
        bodyPivot.add(crownBand);
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2;
          const sp = new THREE.Mesh(this.crownGeo, this.crownMat);
          sp.scale.setScalar(1.35);
          sp.position.set(
            Math.cos(ang) * 0.18,
            1.5,
            0.04 + Math.sin(ang) * 0.18,
          );
          bodyPivot.add(sp);
        }
        const halo = new THREE.Mesh(
          mkG(new THREE.TorusGeometry(0.38, 0.035, 8, 24)),
          haloMat,
        );
        halo.position.set(0, 1.34, -0.22);
        bodyPivot.add(halo);

        // Twin colossal energy blades on arms
        const bladeGeo = mkG(new THREE.BoxGeometry(0.08, 0.92, 0.14));
        const bL = new THREE.Mesh(bladeGeo, bladeMat);
        bL.position.set(-0.34, 0.9, 0.54);
        bL.rotation.x = 0.85;
        const bR = new THREE.Mesh(bladeGeo, bladeMat);
        bR.position.set(0.38, 0.9, 0.58);
        bR.rotation.x = 0.85;
        bodyPivot.add(bL, bR);

        // Chest reactor core
        const core = new THREE.Mesh(
          mkG(new THREE.SphereGeometry(0.14, 12, 12)),
          bladeMat,
        );
        core.position.set(0, 0.78, 0.28);
        bodyPivot.add(core);

        // Giant pulsing Energy Reflect Shield Bubble (activated every 30 s for 3 s!)
        reflectShieldMat = mkM(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        reflectShieldMesh = new THREE.Mesh(
          mkG(new THREE.SphereGeometry(1.08, 20, 16)),
          reflectShieldMat,
        );
        reflectShieldMesh.position.set(0, 0.78, 0);
        reflectShieldMesh.visible = false;
        bodyPivot.add(reflectShieldMesh);
      }
    }

    // Invisible click/target hitbox mesh
    const hitBox = new THREE.Mesh(this.hitBoxGeo, this.invisibleHitMat);
    hitBox.position.set(0, 0.72, 0);
    hitBox.userData = { zombieId: id };
    g.add(hitBox);
    this.hitMeshes.push(hitBox);

    g.scale.set(scaleX, scaleY, scaleZ);

    // High-contrast floating HP + Armor bar sprite above enemy head
    const hpCanvas = document.createElement('canvas');
    hpCanvas.width = isFinalBoss ? 420 : spec.kind === 'boss' ? 360 : spec.kind === 'mutant' ? 288 : 256;
    hpCanvas.height = isFinalBoss ? 128 : spec.kind === 'boss' ? 116 : 96;
    drawZombieHealthBar(
      hpCanvas,
      spec.hp,
      spec.hp,
      spec.armor,
      spec.armor,
      spec.armorTier,
      spec.kind,
      spec.isBoss ? this.wave : null,
      spec.displayName,
      isFinalBoss,
      false,
    );
    const hpTex = new THREE.CanvasTexture(hpCanvas);
    hpTex.colorSpace = THREE.SRGBColorSpace;
    hpTex.minFilter = THREE.LinearFilter;
    hpTex.anisotropy = this.maxAnisotropy;
    const hpMat = new THREE.SpriteMaterial({
      map: hpTex,
      transparent: true,
      depthTest: false,
    });
    const hpSprite = new THREE.Sprite(hpMat);
    if (isFinalBoss) {
      hpSprite.scale.set((4.6 / scaleX) * 1.25, (1.42 / scaleY) * 1.25, 1);
      hpSprite.position.set(0, 2.24, 0);
    } else if (spec.kind === 'boss') {
      hpSprite.scale.set((3.3 / scaleX) * 1.15, (1.06 / scaleY) * 1.15, 1);
      hpSprite.position.set(0, 2.08, 0);
    } else if (spec.kind === 'mutant') {
      hpSprite.scale.set(2.35 / scaleX, 0.78 / scaleY, 1);
      hpSprite.position.set(0, 1.88, 0);
    } else {
      hpSprite.scale.set(1.98 / scaleX, 0.74 / scaleY, 1);
      hpSprite.position.set(0, 1.84, 0);
    }
    hpSprite.renderOrder = 15;
    g.add(hpSprite);

    // Burn flame VFX attached to enemy (shown only while ignited by Flamethrower)
    const burnGroup = new THREE.Group();
    const flameA = new THREE.Mesh(this.burnOuterGeo, this.burnOuterMat);
    flameA.position.set(0, 0.88, 0);
    const flameB = new THREE.Mesh(this.burnInnerGeo, this.burnInnerMat);
    flameB.position.set(0.05, 0.96, 0.04);
    const flameC = new THREE.Mesh(this.burnOuterGeo, this.burnOuterMat);
    flameC.scale.set(0.7, 0.75, 0.7);
    flameC.position.set(-0.14, 0.72, 0.12);
    burnGroup.add(flameA, flameB, flameC);
    burnGroup.visible = false;
    g.add(burnGroup);

    const startT = Math.max(0, Math.min(0.98, spec.startT ?? 0));
    this.pathCurve.getPointAt(startT, this._pos);
    this.pathCurve.getTangentAt(startT, this._tan);
    g.position.set(this._pos.x, HERO_BLOCK.height, this._pos.z);
    g.rotation.y = Math.atan2(this._tan.x, this._tan.z);

    this.scene.add(g);

    this.zombies.push({
      id,
      kind: spec.kind,
      isBoss: spec.isBoss,
      bossWave: spec.isBoss ? this.wave : null,
      hp: spec.hp,
      maxHp: spec.hp,
      armor: spec.armor,
      maxArmor: spec.armor,
      armorTier: spec.armorTier,
      speed: spec.speed,
      damageToCastle: spec.damage,
      reward: spec.reward,
      t: startT,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      stunTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      blindTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDamage: 0,
      burnInterval: 2,
      barDirty: false,
      barRedrawCooldown: 0,
      healTimer: 2.0,
      group: g,
      bodyPivot,
      armorGroup,
      burnGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      bodyMat,
      hpCanvas,
      hpTex,
      hpSprite,
      hitBox,
      displayName: spec.displayName,
      isFinalBoss,
      reflectShieldActive: false,
      reflectShieldTimer: 0,
      reflectShieldCooldown: isFinalBoss ? 30.0 : 0,
      reflectShieldFlash: 0,
      reflectShieldMesh,
      reflectShieldMat,
      isInfected,
      electricGroup,
      electricBolts,
      shockPhase: Math.random() * 20,
      spiderLegs,
      extraDisposables,
    });
  }

  public damageZombie(
    id: number,
    amount: number,
    continuous = false,
  ): boolean {
    const idx = this.zombies.findIndex((z) => z.id === id);
    if (idx === -1) return false;

    const z = this.zombies[idx];
    // Final Boss reflect shield blocks and reflects all incoming hits for 3 s every 30 s!
    if (z.reflectShieldActive) {
      z.reflectShieldFlash = 0.14;
      if (z.reflectShieldMat) {
        z.reflectShieldMat.color.setHex(0xffffff);
        z.reflectShieldMat.opacity = 0.65;
      }
      return false;
    }
    let remainingDmg = amount;

    if (z.armor > 0) {
      // Heavy armor mitigates 45% of incoming damage until shattered
      const effMult = z.armorTier === 'heavy' ? 0.55 : 1.0;
      const armorDmg = remainingDmg * effMult;
      if (armorDmg <= z.armor) {
        z.armor -= armorDmg;
        remainingDmg = 0;
      } else {
        const overflowRatio = (armorDmg - z.armor) / Math.max(0.01, armorDmg);
        remainingDmg = remainingDmg * overflowRatio;
        z.armor = 0;
        if (z.armorGroup) {
          z.armorGroup.visible = false; // Visually shatter armor plates!
        }
      }
      if (!continuous) {
        z.bodyMat.emissive.setHex(z.armorTier === 'heavy' ? 0x60a5fa : 0xbae6fd);
        z.bodyMat.emissiveIntensity = 0.65;
      }
    } else if (!continuous) {
      z.bodyMat.emissive.setHex(0xffffff);
      z.bodyMat.emissiveIntensity = 0.7;
    }

    if (remainingDmg > 0) {
      z.hp -= remainingDmg;
    }
    if (!continuous) {
      z.hitFlash = 0.14;
    }

    if (z.hp <= 0) {
      const reward = z.reward;
      const wasBoss = z.isBoss;
      const wasSplitter = z.kind === 'splitter';
      const splitT = z.t;
      const splitHp = Math.max(15, Math.round(z.maxHp * 0.36));
      const splitDmg = Math.max(6, Math.round(z.damageToCastle * 0.6));
      const splitReward = Math.max(3, Math.round(z.reward * 0.4));
      const splitSpeed = z.speed * 1.9;
      this.removeZombieAt(idx);
      if (wasSplitter) {
        this.spawnSplitChildren(splitT, splitHp, splitDmg, splitReward, splitSpeed);
      }
      this.callbacks.onKill(reward, wasBoss);
      return true;
    }

    if (continuous) {
      z.barDirty = true;
      return false;
    }

    drawZombieHealthBar(
      z.hpCanvas,
      z.hp,
      z.maxHp,
      z.armor,
      z.maxArmor,
      z.armorTier,
      z.kind,
      z.bossWave,
      z.displayName,
      z.isFinalBoss,
      z.reflectShieldActive,
    );
    z.hpTex.needsUpdate = true;
    z.barDirty = false;
    return false;
  }

  private spawnSplitChildren(
    t: number,
    hp: number,
    damage: number,
    reward: number,
    speed: number,
  ): void {
    const miniSv = SKIBIDI_VARIANTS[1] ?? SKIBIDI_VARIANTS[0];
    for (const offset of [-0.006, 0.006]) {
      this.spawnZombie({
        kind: 'skibidi',
        isBoss: false,
        hp,
        armor: 0,
        armorTier: 'none',
        speed,
        damage,
        reward,
        startT: Math.max(0.0, Math.min(0.96, t + offset)),
        displayName: miniSv.name,
        skibidiVariant: miniSv,
      });
    }
  }

  /** Apply stun to a specific zombie (freezes movement & anim while eaten) */
  public applyStun(id: number, duration: number): void {
    const z = this.zombies.find((zb) => zb.id === id);
    if (!z) return;
    z.stunTimer = Math.max(z.stunTimer, duration);
  }

  /** Slow all active zombies inside radius (x, z) without stopping them */
  public slowInRadius(
    x: number,
    z: number,
    radius: number,
    speedFactor: number,
    duration: number,
  ): number {
    let count = 0;
    for (let i = 0; i < this.zombies.length; i++) {
      const zb = this.zombies[i];
      if (Math.hypot(zb.group.position.x - x, zb.group.position.z - z) <= radius) {
        zb.slowTimer = Math.max(zb.slowTimer, duration);
        zb.slowFactor = Math.min(zb.slowFactor, speedFactor);
        count++;
      }
    }
    return count;
  }

  /** Blind a specific zombie with TV Man glare (very light slow + purple tint) */
  public applyBlind(id: number, speedFactor: number, duration: number): void {
    const z = this.zombies.find((zb) => zb.id === id);
    if (!z) return;
    z.blindTimer = Math.max(z.blindTimer, duration);
    z.slowTimer = Math.max(z.slowTimer, duration);
    z.slowFactor = Math.min(z.slowFactor, speedFactor);
  }

  /** Ignite a specific zombie with burn DoT (e.g. 500 HP every 2 s for 10 s) */
  public applyBurn(
    id: number,
    duration: number,
    tickDamage: number,
    tickInterval = 2.0,
  ): void {
    const z = this.zombies.find((zb) => zb.id === id);
    if (!z) return;
    if (z.burnTimer <= 0) {
      z.burnTickTimer = tickInterval;
    }
    z.burnTimer = Math.max(z.burnTimer, duration);
    z.burnDamage = Math.max(z.burnDamage, tickDamage);
    z.burnInterval = tickInterval;
    z.burnGroup.visible = true;
  }

  /** Deal AOE splash damage to all active zombies inside radius (x, z) */
  public damageInRadius(x: number, z: number, radius: number, amount: number): number {
    let hits = 0;
    const hitIds: number[] = [];
    for (let i = 0; i < this.zombies.length; i++) {
      const zb = this.zombies[i];
      if (Math.hypot(zb.group.position.x - x, zb.group.position.z - z) <= radius) {
        hitIds.push(zb.id);
      }
    }
    for (let i = 0; i < hitIds.length; i++) {
      this.damageZombie(hitIds[i], amount);
      hits++;
    }
    return hits;
  }

  /**
   * Direct collision between a zombie and a Scientist road turret/base.
   * The zombie loses up to `availableHp` (armor first, then HP); returns the exact HP drained from the turret.
   */
  public collideWithBarrier(
    id: number,
    availableHp: number,
  ): { damageUsed: number; killed: boolean } {
    const idx = this.zombies.findIndex((z) => z.id === id);
    if (idx === -1 || availableHp <= 0) {
      return { damageUsed: 0, killed: false };
    }
    const z = this.zombies[idx];
    if (z.reflectShieldActive) {
      z.reflectShieldFlash = 0.14;
      return { damageUsed: 0, killed: false };
    }
    const zombieTotalHp = Math.max(0, z.armor) + Math.max(0, z.hp);
    const deal = Math.min(zombieTotalHp, availableHp);
    if (deal <= 0) return { damageUsed: 0, killed: false };

    let rem = deal;
    if (z.armor > 0) {
      const fromArmor = Math.min(z.armor, rem);
      z.armor -= fromArmor;
      rem -= fromArmor;
      if (z.armor <= 0) {
        z.armor = 0;
        if (z.armorGroup) z.armorGroup.visible = false;
      }
    }
    if (rem > 0) {
      z.hp -= rem;
    }
    z.hitFlash = 0.16;
    z.bodyMat.emissive.setHex(0x22d3ee);
    z.bodyMat.emissiveIntensity = 0.75;

    if (z.hp <= 0.01) {
      const reward = z.reward;
      const wasBoss = z.isBoss;
      const wasSplitter = z.kind === 'splitter';
      const splitT = z.t;
      const splitHp = Math.max(15, Math.round(z.maxHp * 0.36));
      const splitDmg = Math.max(6, Math.round(z.damageToCastle * 0.6));
      const splitReward = Math.max(3, Math.round(z.reward * 0.4));
      const splitSpeed = z.speed * 1.9;
      this.removeZombieAt(idx);
      if (wasSplitter) {
        this.spawnSplitChildren(splitT, splitHp, splitDmg, splitReward, splitSpeed);
      }
      this.callbacks.onKill(reward, wasBoss);
      return { damageUsed: deal, killed: true };
    }

    drawZombieHealthBar(
      z.hpCanvas,
      z.hp,
      z.maxHp,
      z.armor,
      z.maxArmor,
      z.armorTier,
      z.kind,
      z.bossWave,
      z.displayName,
      z.isFinalBoss,
      z.reflectShieldActive,
    );
    z.hpTex.needsUpdate = true;
    return { damageUsed: deal, killed: false };
  }

  private removeZombieAt(idx: number): void {
    const z = this.zombies[idx];
    this.scene.remove(z.group);
    z.bodyMat.dispose();
    z.hpTex.dispose();
    z.hpSprite.material.dispose();
    for (const d of z.extraDisposables) d.dispose();

    const hmIdx = this.hitMeshes.indexOf(z.hitBox);
    if (hmIdx !== -1) this.hitMeshes.splice(hmIdx, 1);

    this.zombies.splice(idx, 1);
  }

  public clearAllZombies(): void {
    this.listEpoch++;
    while (this.zombies.length > 0) {
      this.removeZombieAt(this.zombies.length - 1);
    }
  }

  public reset(): void {
    this.clearAllZombies();
    this.victoryTriggered = false;
    this.betweenWaveTimer = 0;
    this.timeStopTimer = 0;
    this.prepareWave(1);
  }

  public canSkipWave(): boolean {
    return this.skipWaveReady && !this.victoryTriggered;
  }

  public skipWave(): boolean {
    if (this.victoryTriggered) return false;
    // Do NOT delete existing enemies from the previous wave — just spawn the next wave on top!
    this.waitingNextWave = false;
    this.betweenWaveTimer = 0;
    this.skipWaveReady = false;
    if (Number.isFinite(this.maxWaves) && this.wave >= this.maxWaves) {
      if (this.zombies.length === 0 && this.spawnQueue.length === 0) {
        this.victoryTriggered = true;
        this.callbacks.onVictory();
      }
      return true;
    }
    this.prepareWave(this.wave + 1, true);
    return true;
  }

  public setAutoSkip(enabled: boolean): void {
    this.autoSkip = enabled;
    if (enabled && this.skipWaveReady && !this.victoryTriggered) {
      this.skipWave();
    } else if (
      enabled &&
      !this.victoryTriggered &&
      this.waitingNextWave &&
      this.spawnQueue.length === 0 &&
      this.zombies.length === 0
    ) {
      if (Number.isFinite(this.maxWaves) && this.wave >= this.maxWaves) {
        this.victoryTriggered = true;
        this.callbacks.onVictory();
      } else {
        this.waitingNextWave = false;
        this.betweenWaveTimer = 0;
        this.prepareWave(this.wave + 1);
      }
    }
  }

  public setWave(targetWave: number): boolean {
    const cap = Number.isFinite(this.maxWaves) ? this.maxWaves : MAX_WAVES;
    const clamped = Math.max(1, Math.min(cap, Math.floor(targetWave)));
    if (!Number.isFinite(clamped)) return false;
    this.victoryTriggered = false;
    this.clearAllZombies();
    this.spawnQueue = [];
    this.waitingNextWave = false;
    this.betweenWaveTimer = 0;
    this.prepareWave(clamped);
    return true;
  }

  public update(dt: number): void {
    if (this.victoryTriggered) return;

    const timeStopped = this.timeStopTimer > 0;
    if (timeStopped) {
      this.timeStopTimer = Math.max(0, this.timeStopTimer - dt);
    }

    const isInsaneFinal = Number.isFinite(this.maxWaves) && this.maxWaves >= 9_999_999 && this.wave >= this.maxWaves;
    const maxActiveCap = isInsaneFinal ? 260 : 130;

    // Spawn queued enemies from the Exit doorway (paused while Time Stop is active!)
    if (!timeStopped && this.spawnQueue.length > 0 && this.zombies.length < maxActiveCap) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnZombie(next);
        this.waveSpawnedCount++;
        if (
          !this.skipWaveReady &&
          this.waveTotalSpawns > 0 &&
          this.waveSpawnedCount >= Math.ceil(this.waveTotalSpawns / 2) &&
          (!Number.isFinite(this.maxWaves) || this.wave < this.maxWaves)
        ) {
          this.skipWaveReady = true;
          if (this.autoSkip) {
            this.skipWave();
            return;
          }
        }
        this.spawnTimer =
          isInsaneFinal
            ? next.isFinalBoss
              ? 1.5
              : 0.08
            : next.kind === 'boss'
              ? 1.4
              : next.kind === 'runner'
                ? Math.max(0.22, 0.55 - Math.max(0, this.wave - RUNNER_START_WAVE) * 0.005)
                : next.kind === 'mutant'
                  ? Math.max(0.7, 1.4 - Math.max(0, this.wave - MUTANT_START_WAVE) * 0.008)
                  : Math.max(0.28, 1.15 - this.wave * 0.004);
      }
    } else if (!timeStopped && this.spawnQueue.length === 0 && this.zombies.length === 0) {
      if (this.autoSkip) {
        if (Number.isFinite(this.maxWaves) && this.wave >= this.maxWaves) {
          this.victoryTriggered = true;
          this.callbacks.onVictory();
        } else {
          this.waitingNextWave = false;
          this.betweenWaveTimer = 0;
          this.prepareWave(this.wave + 1);
        }
      } else if (!this.waitingNextWave) {
        this.waitingNextWave = true;
        this.betweenWaveTimer = 2.4;
      } else {
        this.betweenWaveTimer -= dt;
        if (this.betweenWaveTimer <= 0) {
          if (Number.isFinite(this.maxWaves) && this.wave >= this.maxWaves) {
            this.victoryTriggered = true;
            this.callbacks.onVictory();
          } else {
            this.prepareWave(this.wave + 1);
          }
        }
      }
    }

    // Advance all active zombies along the very winding path
    const epoch = this.listEpoch;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (!z) continue;

      if (z.slowTimer > 0) {
        z.slowTimer -= dt;
        if (z.slowTimer <= 0) {
          z.slowTimer = 0;
          z.slowFactor = 1;
        }
      }

      if (z.blindTimer > 0) {
        z.blindTimer -= dt;
        if (z.blindTimer < 0) z.blindTimer = 0;
      }

      // Final Boss Reflect Shield cycle: paused during Time Stop!
      if (!timeStopped && z.isFinalBoss && z.reflectShieldMesh && z.reflectShieldMat) {
        if (z.reflectShieldActive) {
          z.reflectShieldTimer -= dt;
          z.reflectShieldMesh.visible = true;
          const pulse = 1.0 + Math.sin(performance.now() * 0.02) * 0.05;
          z.reflectShieldMesh.scale.setScalar(pulse);
          if (z.reflectShieldFlash > 0) {
            z.reflectShieldFlash -= dt;
          } else {
            z.reflectShieldMat.color.setHex(0x38bdf8);
            z.reflectShieldMat.opacity = 0.28 + Math.sin(performance.now() * 0.014) * 0.1;
          }
          if (z.reflectShieldTimer <= 0) {
            z.reflectShieldActive = false;
            z.reflectShieldCooldown = 30.0;
            z.reflectShieldMesh.visible = false;
            z.barDirty = true;
          }
        } else {
          z.reflectShieldCooldown -= dt;
          if (z.reflectShieldCooldown <= 0) {
            z.reflectShieldActive = true;
            z.reflectShieldTimer = 3.0;
            z.reflectShieldMesh.visible = true;
            z.barDirty = true;
          }
        }
      }

      if (z.barRedrawCooldown > 0) {
        z.barRedrawCooldown -= dt;
      }
      if (z.barDirty && z.barRedrawCooldown <= 0) {
        z.barDirty = false;
        z.barRedrawCooldown = 0.08;
        drawZombieHealthBar(
          z.hpCanvas,
          z.hp,
          z.maxHp,
          z.armor,
          z.maxArmor,
          z.armorTier,
          z.kind,
          z.bossWave,
          z.displayName,
          z.isFinalBoss,
          z.reflectShieldActive,
        );
        z.hpTex.needsUpdate = true;
      }

      if (z.burnTimer > 0) {
        z.burnTimer -= dt;
        z.burnTickTimer -= dt;
        z.burnGroup.visible = true;
        const flicker = 0.85 + Math.sin(z.burnTimer * 28 + z.id) * 0.22;
        z.burnGroup.scale.set(flicker, 0.9 + Math.cos(z.burnTimer * 34 + z.id) * 0.26, flicker);
        z.burnGroup.rotation.y += dt * 4.2;

        if (z.burnTickTimer <= 0) {
          z.burnTickTimer = z.burnInterval;
          const died = this.damageZombie(z.id, z.burnDamage);
          if (this.listEpoch !== epoch) return;
          if (died) continue;
        }
        if (z.burnTimer <= 0) {
          z.burnTimer = 0;
          z.burnDamage = 0;
          z.burnGroup.visible = false;
        }
      } else if (z.burnGroup.visible) {
        z.burnGroup.visible = false;
      }

      if (timeStopped) {
        // Frozen in golden-cyan Time Stop aura
        z.bodyMat.emissive.setHex(0xfbbf24);
        z.bodyMat.emissiveIntensity = 0.42;
      } else if (z.stunTimer > 0) {
        z.stunTimer -= dt;
        // Visually tint grabbed zombie while Titan is eating it
        z.bodyMat.emissive.setHex(0xe11d48);
        z.bodyMat.emissiveIntensity = 0.55;
      } else {
        const speedMult = z.slowTimer > 0 ? z.slowFactor : 1;
        const moveDt = dt * speedMult;
        z.t += (z.speed * moveDt) / Math.max(1, this.pathLength);

        if (z.t >= 1.0) {
          const dmg = z.damageToCastle;
          this.removeZombieAt(i);
          this.callbacks.onReachCastle(dmg);
          // onReachCastle may trigger restartMatch()/clearAllZombies() synchronously
          if (this.listEpoch !== epoch) return;
          continue;
        }

        this.pathCurve.getPointAt(z.t, this._pos);
        this.pathCurve.getTangentAt(z.t, this._tan);
        z.group.position.set(this._pos.x, HERO_BLOCK.height, this._pos.z);
        z.group.rotation.y = Math.atan2(this._tan.x, this._tan.z);

        // Distinct walk / bounce / spider scuttle cycles per archetype
        if (z.kind === 'skibidi') {
          if (z.spiderLegs && z.spiderLegs.length > 0) {
            z.walkPhase += moveDt * 15.0;
            z.bodyPivot.position.y = Math.abs(Math.sin(z.walkPhase * 0.5)) * 0.08;
            z.bodyPivot.rotation.z = Math.sin(z.walkPhase * 0.5) * 0.06;
            for (let li = 0; li < z.spiderLegs.length; li++) {
              const s = li % 2 === 0 ? 1 : -1;
              z.spiderLegs[li].rotation.x = Math.sin(z.walkPhase + s * 1.4) * 0.28;
            }
          } else {
            z.walkPhase += moveDt * 12.0;
            z.bodyPivot.position.y = Math.abs(Math.sin(z.walkPhase)) * 0.14;
            z.bodyPivot.rotation.z = Math.sin(z.walkPhase * 0.5) * 0.08;
          }
        } else if (z.kind === 'runner' || z.kind === 'ghost') {
          z.walkPhase += moveDt * 16.5;
          const swing = Math.sin(z.walkPhase) * 0.72;
          z.leftLeg.rotation.x = swing;
          z.rightLeg.rotation.x = -swing;
          z.leftArm.rotation.x = -swing * 0.55;
          z.rightArm.rotation.x = swing * 0.55;
        } else if (z.kind === 'mutant' || z.kind === 'tank') {
          z.walkPhase += moveDt * 2.6;
          const swing = Math.sin(z.walkPhase) * 0.34;
          z.leftLeg.rotation.x = swing;
          z.rightLeg.rotation.x = -swing;
          z.bodyPivot.rotation.z = Math.sin(z.walkPhase) * 0.08;
          z.leftArm.rotation.x = Math.sin(z.walkPhase * 0.5) * 0.14;
          z.rightArm.rotation.x = -Math.sin(z.walkPhase * 0.5) * 0.16;
        } else {
          z.walkPhase += moveDt * (z.kind === 'boss' ? 4.4 : 6.4);
          const swing = Math.sin(z.walkPhase) * 0.42;
          z.leftLeg.rotation.x = swing;
          z.rightLeg.rotation.x = -swing;
          z.leftArm.rotation.x = Math.sin(z.walkPhase * 0.5) * 0.1;
          z.rightArm.rotation.x = -Math.sin(z.walkPhase * 0.5) * 0.1;
        }

        // Electrocuted Infected visual twitch + crackling blue arcs
        if (z.isInfected && z.electricGroup && z.electricBolts) {
          z.shockPhase = (z.shockPhase ?? 0) + dt * 26;
          z.bodyPivot.rotation.z = Math.sin(z.shockPhase * 1.7) * 0.16;
          z.bodyPivot.position.x = Math.sin(z.shockPhase * 3.1) * 0.045;
          z.electricGroup.rotation.y += dt * 7.5;
          for (let b = 0; b < z.electricBolts.length; b++) {
            const bolt = z.electricBolts[b];
            bolt.visible = ((Math.floor(z.shockPhase + b * 2) % 3) !== 0);
            bolt.scale.y = 0.65 + Math.abs(Math.sin(z.shockPhase * 1.3 + b)) * 0.9;
          }
        }

        if (z.hitFlash <= 0) {
          if (z.burnTimer > 0) {
            z.bodyMat.emissive.setHex(0xf97316);
            z.bodyMat.emissiveIntensity = 0.42;
          } else if (z.blindTimer > 0) {
            z.bodyMat.emissive.setHex(0xc084fc);
            z.bodyMat.emissiveIntensity = 0.52;
          } else if (z.slowTimer > 0) {
            z.bodyMat.emissive.setHex(0xfb7185);
            z.bodyMat.emissiveIntensity = 0.28;
          } else if (z.isInfected) {
            z.bodyMat.emissive.setHex(0x38bdf8);
            z.bodyMat.emissiveIntensity = 0.42 + Math.abs(Math.sin((z.shockPhase ?? 0) * 1.9)) * 0.48;
          }
        }

        // Medic heals nearby zombies (+8% max HP every 2.5 s)
        if (z.kind === 'medic') {
          z.healTimer -= dt;
          if (z.healTimer <= 0) {
            z.healTimer = 2.5;
            for (let j = 0; j < this.zombies.length; j++) {
              const ally = this.zombies[j];
              if (ally.hp >= ally.maxHp) continue;
              const dist = Math.hypot(
                ally.group.position.x - z.group.position.x,
                ally.group.position.z - z.group.position.z,
              );
              if (dist <= 3.2) {
                ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.08);
                ally.bodyMat.emissive.setHex(0x22c55e);
                ally.bodyMat.emissiveIntensity = 0.55;
                ally.hitFlash = 0.18;
                drawZombieHealthBar(
                  ally.hpCanvas,
                  ally.hp,
                  ally.maxHp,
                  ally.armor,
                  ally.maxArmor,
                  ally.armorTier,
                  ally.kind,
                  ally.bossWave,
                  ally.displayName,
                  ally.isFinalBoss,
                  ally.reflectShieldActive,
                );
                ally.hpTex.needsUpdate = true;
              }
            }
          }
        }
      }

      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        if (
          z.hitFlash <= 0 &&
          z.stunTimer <= 0 &&
          z.slowTimer <= 0 &&
          z.burnTimer <= 0 &&
          z.blindTimer <= 0 &&
          !z.isInfected
        ) {
          z.bodyMat.emissiveIntensity = 0;
        }
      } else if (
        z.stunTimer <= 0 &&
        z.slowTimer <= 0 &&
        z.burnTimer <= 0 &&
        z.blindTimer <= 0 &&
        !z.isInfected &&
        !timeStopped &&
        z.bodyMat.emissiveIntensity > 0
      ) {
        z.bodyMat.emissiveIntensity = 0;
      }
    }
  }

  public dispose(): void {
    this.clearAllZombies();
    this.legGeo.dispose();
    this.torsoGeo.dispose();
    this.armGeo.dispose();
    this.headGeo.dispose();
    this.eyeGeo.dispose();
    this.shoulderGeo.dispose();
    this.crownGeo.dispose();
    this.hitBoxGeo.dispose();
    this.helmetCapGeo.dispose();
    this.helmetRimGeo.dispose();
    this.helmetBackGeo.dispose();
    this.helmetCrestGeo.dispose();
    this.visorGeo.dispose();
    this.chestPlateGeo.dispose();
    this.chestStripeGeo.dispose();
    this.heavyChestGeo.dispose();
    this.heavyPauldronGeo.dispose();
    this.lightPauldronGeo.dispose();
    this.bracerGeo.dispose();
    this.greaveGeo.dispose();
    this.riotShieldGeo.dispose();
    this.riotShieldWindowGeo.dispose();
    this.mutantHumpGeo.dispose();
    this.mutantArmBigGeo.dispose();
    this.mutantSpineGeo.dispose();
    this.specialOrbGeo.dispose();
    this.medicCrossHGeo.dispose();
    this.medicCrossVGeo.dispose();
    this.pantsMat.dispose();
    this.normalSkinMat.dispose();
    this.runnerSkinMat.dispose();
    this.mutantSkinMat.dispose();
    this.splitterSkinMat.dispose();
    this.medicSkinMat.dispose();
    this.tankSkinMat.dispose();
    this.ghostSkinMat.dispose();
    this.bomberSkinMat.dispose();
    this.bossSkinMat.dispose();
    this.eyeMat.dispose();
    this.runnerEyeMat.dispose();
    this.mutantEyeMat.dispose();
    this.splitterEyeMat.dispose();
    this.medicCrossMat.dispose();
    this.bomberOrbMat.dispose();
    this.splitterOrbMat.dispose();
    this.bossEyeMat.dispose();
    this.burnOuterGeo.dispose();
    this.burnInnerGeo.dispose();
    this.burnOuterMat.dispose();
    this.burnInnerMat.dispose();
    this.armorLightMat.dispose();
    this.armorLightTrimMat.dispose();
    this.armorHeavyMat.dispose();
    this.armorHeavyTrimMat.dispose();
    this.armorGoldTrimMat.dispose();
    this.mutantSpineMat.dispose();
    this.bossArmorMat.dispose();
    this.crownMat.dispose();
    this.invisibleHitMat.dispose();
  }
}
