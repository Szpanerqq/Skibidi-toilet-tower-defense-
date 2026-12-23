import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BlockMaterialId,
  CameraMode,
  HERO_BLOCK,
  HudSnapshot,
  TimeOfDay,
} from './types';
import { buildBlockWorld, BlockWorldHandle } from './blockWorld';
import { buildCharacter, CharacterHandle } from './character';
import {
  PlayerBody,
  queryGroundBelow,
  stepPlayerPhysics,
} from './physics';
import { SoundEngine } from './audio';
import { ZombieWaveManager } from './zombies';
import {
  buildUnitMesh,
  getWorldRange,
  SelectedUnitInfo,
  UNIT_DEFINITIONS,
  UnitManager,
  UnitTypeId,
} from './units';
import { calculateProgressCoins, GAME_MODES, GameModeId } from '../game/meta';

export interface GameHudState {
  mode: GameModeId;
  cash: number;
  unlimitedCash: boolean;
  paused: boolean;
  gameSpeed: 1 | 2;
  wave: number;
  maxWaves: number;
  isBossWave: boolean;
  canSkipWave: boolean;
  castleHp: number;
  castleMaxHp: number;
  placingUnit: UnitTypeId | null;
  selectedUnit: SelectedUnitInfo | null;
  timeStopActiveSec: number;
  timeStopCooldownSec: number;
  upgTimeStopActiveSec: number;
  upgTimeStopCooldownSec: number;
  runEarnedCoins: number;
  unitCounts: Record<UnitTypeId, number>;
}

export interface DefeatSummary {
  mode: GameModeId;
  clearedWaves: number;
  maxWaves: number;
  earnedCoins: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameStateChange?: (state: GameHudState) => void;
  onCastleDestroyed?: (summary: DefeatSummary) => void;
  onWaveBonus?: (wave: number, bonus: number, lobbyCoinsDelta?: number) => void;
  onProgressCoins?: (delta: number, clearedWaves: number, totalRunCoins: number) => void;
  onVictory?: (mode: GameModeId, remainingCoins: number, totalRunCoins: number) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onContextLost?: (lost: boolean) => void;
}

const CASTLE_MAX_HP = 200;
const INITIAL_CASH = 250;
const WAVE_BONUS_CASH = 30;
const CLICK_DAMAGE = 25;

interface DustParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

// Pre-allocated math helpers outside the render loop (Zero GC)
const _tmpVec3 = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _deckPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -HERO_BLOCK.height);
const _intersectPt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class WalkableBlockEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremEnv: THREE.WebGLRenderTarget;
  private world: BlockWorldHandle;
  private character: CharacterHandle;
  private audio: SoundEngine;
  private zombies: ZombieWaveManager;
  private units: UnitManager;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();

  // Placement ghost previews (one reusable preview per unit type)
  private placingUnit: UnitTypeId | null = null;
  private placementValid = false;
  private ghosts: Record<
    UnitTypeId,
    {
      group: THREE.Group;
      ringMat: THREE.MeshBasicMaterial;
      fillMat: THREE.MeshBasicMaterial;
      ringGeo: THREE.RingGeometry;
      fillGeo: THREE.CircleGeometry;
      disposeParts: () => void;
    }
  >;

  // Game state
  private activeMode: GameModeId = 'easy';
  private cash = INITIAL_CASH;
  private unlimitedCash = false;
  private paused = false;
  private gameSpeed: 1 | 2 = 1;
  private castleHp = CASTLE_MAX_HP;
  private currentWave = 1;
  private timeStopActiveSec = 0;
  private timeStopCooldownSec = 0;
  private upgTimeStopActiveSec = 0;
  private upgTimeStopCooldownSec = 0;
  private lastEmittedTimeStopSec = -1;
  private lastEmittedCanSkipWave = false;
  private currentIsBossWave = false;
  private paidProgressCoins = 0;
  private maxClearedWave = 0;
  private ignoreNextWavePayout = false;

  private player: PlayerBody = {
    x: -10.2,
    y: HERO_BLOCK.height,
    z: 12.8,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 0.36,
    height: 1.72,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    surface: 'oak',
    onMainBlock: true,
  };

  private playerYaw = Math.PI / 2;
  private cameraMode: CameraMode = 'third';
  private camYaw = -0.45;
  private camPitch = 0.66;
  private camDist = 29.0;
  private targetCamDist = 29.0;
  private fpPitch = -0.14;
  private currentFov = 50;

  // Input state
  private keys = new Set<string>();
  private jumpQueued = false;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private isDragging = false;
  private activePointerId: number | null = null;
  private downPointerX = 0;
  private downPointerY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Particle pool for soft footsteps & landing puffs
  private dustPool: DustParticle[] = [];
  private dustGeo: THREE.SphereGeometry;
  private dustMat: THREE.MeshBasicMaterial;
  private dustCursor = 0;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastHudPush = 0;
  private elapsed = 0;

  constructor(
    container: HTMLElement,
    initialMaterial: BlockMaterialId,
    initialTime: TimeOfDay,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = 'grab';

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h, false);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 280);
    this.camera.rotation.order = 'YXZ';

    // Mandatory procedural studio environment map on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnv = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.pmremEnv.texture;
    pmrem.dispose();

    this.audio = new SoundEngine();

    this.world = buildBlockWorld(
      this.scene,
      this.renderer,
      this.isSoftwareGl,
      initialMaterial,
      initialTime,
    );

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.zombies = new ZombieWaveManager(
      this.scene,
      this.world.pathCurve,
      maxAniso,
      {
        onKill: (reward) => {
          this.cash += reward;
          this.audio.playMaterialSwitch();
          this.emitGameState();
        },
        onReachCastle: (damage) => {
          this.castleHp = Math.max(0, this.castleHp - damage);
          this.world.setCastleHp(this.castleHp, CASTLE_MAX_HP);
          this.world.pulseCastleHit();
          this.audio.playLand('stone', 9);
          if (this.castleHp <= 0) {
            const summary: DefeatSummary = {
              mode: this.activeMode,
              clearedWaves: Math.max(0, this.currentWave - 1),
              maxWaves: this.zombies?.getMaxWaves() ?? GAME_MODES[this.activeMode].waves,
              earnedCoins: this.paidProgressCoins,
            };
            this.restartMatch();
            this.callbacks.onCastleDestroyed?.(summary);
          } else {
            this.emitGameState();
          }
        },
        onWaveChange: (wave, isBossWave) => {
          this.currentWave = wave;
          this.currentIsBossWave = isBossWave;
          if (wave > 1) {
            const cleared = wave - 1;
            const unitBonus = this.units?.getWaveIncome() ?? 0;
            const totalBonus = WAVE_BONUS_CASH + unitBonus;
            this.cash += totalBonus;
            let lobbyDelta = 0;
            if (this.ignoreNextWavePayout) {
              this.ignoreNextWavePayout = false;
              this.maxClearedWave = cleared;
              this.paidProgressCoins = calculateProgressCoins(this.activeMode, cleared);
            } else if (cleared > this.maxClearedWave) {
              const targetCoins = calculateProgressCoins(this.activeMode, cleared);
              lobbyDelta = Math.max(0, targetCoins - this.paidProgressCoins);
              this.maxClearedWave = cleared;
              this.paidProgressCoins += lobbyDelta;
              if (lobbyDelta > 0) {
                this.callbacks.onProgressCoins?.(
                  lobbyDelta,
                  cleared,
                  this.paidProgressCoins,
                );
              }
            }
            this.callbacks.onWaveBonus?.(wave, totalBonus, lobbyDelta);
          } else if (this.ignoreNextWavePayout) {
            this.ignoreNextWavePayout = false;
          }
          this.emitGameState();
        },
        onVictory: () => {
          const cfg = GAME_MODES[this.activeMode];
          const remaining = Number.isFinite(cfg.waves)
            ? Math.max(0, cfg.rewardCoins - this.paidProgressCoins)
            : 0;
          this.paidProgressCoins += remaining;
          this.callbacks.onVictory?.(this.activeMode, remaining, this.paidProgressCoins);
        },
      },
    );
    this.units = new UnitManager(
      this.scene,
      this.world.pathCurve,
      () => {
        this.audio.playGunshot();
      },
      () => {
        this.audio.playUziShot();
      },
      () => {
        this.audio.playSniperShot();
      },
      () => {
        this.audio.playLaserShot();
      },
      () => {
        this.audio.playRocketLaunch();
      },
      () => {
        this.audio.playMinigunShot();
      },
      () => {
        this.audio.playCoreLaser();
      },
      () => {
        this.audio.playSpeakerPulse();
      },
      () => {
        this.audio.playEatBite();
      },
      () => {
        this.audio.playClawSlash();
      },
      () => {
        this.audio.playFlamethrower();
      },
      () => {
        this.audio.playBlueCoreLaser();
      },
      () => {
        this.audio.playHammerSlam();
      },
      () => {
        this.audio.playHeliShot();
      },
      () => {
        this.audio.playTvStatic();
      },
      () => {
        this.audio.playArrowShot();
      },
      () => {
        this.audio.playGlassBonk();
      },
      (x, z) => {
        this.audio.playExplosion();
        this.spawnDust(x, HERO_BLOCK.height + 0.15, z, 12);
      },
    );
    this.units.setPathCurve(
      this.world.pathCurve,
      this.world.exitPos,
      this.world.castlePos,
    );

    // Build reusable translucent placement ghosts with filled range circles per unit type
    const makeGhost = (type: UnitTypeId) => {
      const def = UNIT_DEFINITIONS[type];
      const built = buildUnitMesh(type, true);
      built.group.visible = false;

      const worldRange = getWorldRange(def.range);
      const ringGeo = new THREE.RingGeometry(worldRange - 0.14, worldRange, 80);
      ringGeo.rotateX(-Math.PI / 2);
      const fillGeo = new THREE.CircleGeometry(worldRange - 0.14, 80);
      fillGeo.rotateX(-Math.PI / 2);

      const fillMat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });

      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.position.y = 0.03;
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = 0.04;
      built.group.add(fillMesh, ringMesh);
      this.scene.add(built.group);

      return {
        group: built.group,
        ringMat,
        fillMat,
        ringGeo,
        fillGeo,
        disposeParts: built.dispose,
      };
    };

    this.ghosts = {
      homeless: makeGhost('homeless'),
      policeman: makeGhost('policeman'),
      grenadier: makeGhost('grenadier'),
      archer: makeGhost('archer'),
      uzi: makeGhost('uzi'),
      sniper: makeGhost('sniper'),
      scientist: makeGhost('scientist'),
      rpg: makeGhost('rpg'),
      miniguner: makeGhost('miniguner'),
      titan_speakerman: makeGhost('titan_speakerman'),
      flamethrower: makeGhost('flamethrower'),
      titan_cameraman: makeGhost('titan_cameraman'),
      tv_man: makeGhost('tv_man'),
      upgraded_titan_cameraman: makeGhost('upgraded_titan_cameraman'),
      santa_tv_man: makeGhost('santa_tv_man'),
      titan_tv_man: makeGhost('titan_tv_man'),
      cameraman: makeGhost('cameraman'),
      upgraded_titan_speakerman: makeGhost('upgraded_titan_speakerman'),
      upgraded_titan_tv_man: makeGhost('upgraded_titan_tv_man'),
      small_camera_base: makeGhost('small_camera_base'),
      titan_clockman: makeGhost('titan_clockman'),
      titan_drillman: makeGhost('titan_drillman'),
      drillman: makeGhost('drillman'),
      speakerman: makeGhost('speakerman'),
      clockman: makeGhost('clockman'),
      upgraded_titan_clockman: makeGhost('upgraded_titan_clockman'),
      upgraded_titan_drillman: makeGhost('upgraded_titan_drillman'),
      large_speakerman: makeGhost('large_speakerman'),
    };

    this.emitGameState();

    this.character = buildCharacter(this.scene);
    this.placePlayerNearExit();
    this.character.group.position.set(
      this.player.x,
      this.player.y,
      this.player.z,
    );
    this.character.group.rotation.y = this.playerYaw;
    this.character.updateShadow(HERO_BLOCK.height, this.player.y);

    // Pre-allocate footstep dust particle pool
    this.dustGeo = new THREE.SphereGeometry(0.11, 7, 7);
    this.dustMat = new THREE.MeshBasicMaterial({
      color: 0xf4efe6,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(this.dustGeo, this.dustMat);
      m.visible = false;
      this.scene.add(m);
      this.dustPool.push({
        mesh: m,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.45,
        active: false,
      });
    }

    // Snap camera immediately to initial scenic 3/4 view showing stairs + ramp + explorer on Klocek
    this.snapCameraImmediate();

    // Pre-warm shaders once on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.pushHud(true);

    this.clock.start();
    this.tick();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
    ) {
      return;
    }

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.code === 'Space' && !e.repeat) {
      this.jumpQueued = true;
    }

    if (!e.repeat && e.code === 'KeyV') {
      this.setCameraMode(this.cameraMode === 'third' ? 'first' : 'third');
      this.callbacks.onCameraModeChange?.(this.cameraMode);
    }

    if (!e.repeat && e.code === 'Escape' && this.placingUnit) {
      this.cancelPlacement();
    }

    if (!e.repeat && e.code === 'KeyR') {
      this.resetToBlock();
    }

    this.keys.add(e.code);
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
      this.keys.add(`Key${k.toUpperCase()}`);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
      this.keys.delete(`Key${k.toUpperCase()}`);
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.isDragging = false;
    this.activePointerId = null;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.button !== 2) return;
    this.isDragging = true;
    this.activePointerId = e.pointerId;
    this.downPointerX = e.clientX;
    this.downPointerY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.renderer.domElement.style.cursor = 'grabbing';
  };

  private handlePointerMove = (e: PointerEvent): void => {
    // Update placement ghost cursor projection onto the Klocek surface
    if (this.placingUnit) {
      this.updatePlacementPreview(e.clientX, e.clientY);
    }

    if (!this.isDragging || e.pointerId !== this.activePointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const sens = this.cameraMode === 'first' ? 0.0052 : 0.006;
    this.camYaw -= dx * sens;

    if (this.cameraMode === 'third') {
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + dy * sens,
        0.1,
        1.18,
      );
    } else {
      this.fpPitch = THREE.MathUtils.clamp(
        this.fpPitch - dy * sens,
        -1.15,
        1.15,
      );
    }
  };

  private hideAllGhosts(): void {
    const allGhosts = Object.values(this.ghosts);
    for (let i = 0; i < allGhosts.length; i++) {
      allGhosts[i].group.visible = false;
    }
  }

  private updatePlacementPreview(clientX: number, clientY: number): void {
    if (!this.placingUnit) return;
    const ghost = this.ghosts[this.placingUnit];
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    _pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(_deckPlane, _intersectPt);
    if (!hit) {
      ghost.group.visible = false;
      this.placementValid = false;
      return;
    }

    ghost.group.visible = true;
    ghost.group.position.set(hit.x, HERO_BLOCK.height, hit.z);
    const def = UNIT_DEFINITIONS[this.placingUnit];
    const underLimit =
      def.limit === undefined ||
      this.units.getCountByType(this.placingUnit) < def.limit;
    const canAfford = this.unlimitedCash || this.cash >= def.cost;
    const valid =
      underLimit && canAfford && this.units.canPlaceAt(hit.x, hit.z);
    this.placementValid = valid;
    const colorHex = valid ? 0x4ade80 : 0xf87171;
    ghost.ringMat.color.setHex(colorHex);
    ghost.fillMat.color.setHex(colorHex);
  }

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.activePointerId) {
      const moved = Math.hypot(
        e.clientX - this.downPointerX,
        e.clientY - this.downPointerY,
      );
      this.isDragging = false;
      this.activePointerId = null;
      this.renderer.domElement.style.cursor = this.placingUnit
        ? 'crosshair'
        : 'grab';

      if (e.button === 2 && this.placingUnit) {
        this.cancelPlacement();
        return;
      }

      if (e.button === 0 && moved < 6) {
        if (this.placingUnit) {
          this.tryPlaceUnitAtClientPos(e.clientX, e.clientY);
        } else {
          this.tryClickUnitOrZombie(e.clientX, e.clientY);
        }
      }
    }
  };

  private tryPlaceUnitAtClientPos(clientX: number, clientY: number): void {
    if (this.paused || !this.placingUnit) return;
    this.updatePlacementPreview(clientX, clientY);
    const def = UNIT_DEFINITIONS[this.placingUnit];
    const ghost = this.ghosts[this.placingUnit];
    const underLimit =
      def.limit === undefined ||
      this.units.getCountByType(this.placingUnit) < def.limit;
    const canAfford = this.unlimitedCash || this.cash >= def.cost;
    if (!this.placementValid || !underLimit || !canAfford) return;

    if (!this.unlimitedCash) {
      this.cash -= def.cost;
    }
    const placed = this.units.placeUnit(
      this.placingUnit,
      ghost.group.position.x,
      ghost.group.position.z,
    );
    this.units.selectUnit(placed.id);
    this.audio.playMaterialSwitch();
    this.spawnDust(placed.x, HERO_BLOCK.height, placed.z, 8);
    this.cancelPlacement();
    this.emitGameState();
  }

  private tryClickUnitOrZombie(clientX: number, clientY: number): void {
    if (this.paused) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    _pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(_pointerNdc, this.camera);

    // Check zombies first so shooting them feels immediate
    const zombieHits = this.raycaster.intersectObjects(
      this.zombies.getHitMeshes(),
      false,
    );
    if (zombieHits.length > 0) {
      const id = zombieHits[0].object.userData.zombieId as number | undefined;
      if (typeof id === 'number') {
        const hpPoint = zombieHits[0].point;
        this.spawnDust(hpPoint.x, hpPoint.y, hpPoint.z, 4);
        this.zombies.damageZombie(id, CLICK_DAMAGE);
        return;
      }
    }

    // Check placed units to toggle their stats card & filled range circle
    const unitHits = this.raycaster.intersectObjects(
      this.units.getClickHitMeshes(),
      false,
    );
    if (unitHits.length > 0) {
      const uid = unitHits[0].object.userData.unitId as number | undefined;
      if (typeof uid === 'number') {
        this.units.selectUnit(
          this.units.getSelectedUnitId() === uid ? null : uid,
        );
        this.emitGameState();
        return;
      }
    }

    if (this.units.getSelectedUnitId() !== null) {
      this.units.selectUnit(null);
      this.emitGameState();
    }
  }

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    if (this.cameraMode === 'third') {
      this.targetCamDist = THREE.MathUtils.clamp(
        this.targetCamDist + e.deltaY * 0.02,
        4.6,
        64.0,
      );
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost?.(false);
  };

  private spawnDust(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.dustPool[this.dustCursor];
      this.dustCursor = (this.dustCursor + 1) % this.dustPool.length;
      const angle = Math.random() * Math.PI * 2;
      const spd = 0.5 + Math.random() * 1.1;
      p.mesh.position.set(
        x + Math.cos(angle) * 0.16,
        y + 0.08,
        z + Math.sin(angle) * 0.16,
      );
      p.mesh.scale.setScalar(0.55 + Math.random() * 0.5);
      p.mesh.visible = true;
      p.vx = Math.cos(angle) * spd;
      p.vy = 0.7 + Math.random() * 0.85;
      p.vz = Math.sin(angle) * spd;
      p.life = 0;
      p.maxLife = 0.34 + Math.random() * 0.18;
      p.active = true;
    }
  }

  private updateDust(dt: number): void {
    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 1.6 * dt;
      p.mesh.scale.setScalar((1 - t * 0.65) * 0.9);
    }
  }

  private clearDust(): void {
    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      p.active = false;
      p.life = 0;
      p.mesh.visible = false;
    }
  }

  private snapCameraImmediate(): void {
    const targetY = this.player.y + 1.15;
    _targetLook.set(this.player.x * 0.6, targetY, this.player.z * 0.5);
    this.camera.position.set(
      _targetLook.x +
        Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
      _targetLook.y + Math.sin(this.camPitch) * this.camDist,
      _targetLook.z +
        Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
    );
    this.camera.lookAt(_targetLook);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    if (this.paused) {
      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) {
        this.afterDraw(this.tick);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsed += dt;

    // Collect movement input relative to camera yaw
    let inputRight = this.touchMoveX;
    let inputForward = -this.touchMoveZ;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

    const sprinting =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Camera basis on XZ plane
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    const wishX = fwdX * inputForward + rightX * inputRight;
    const wishZ = fwdZ * inputForward + rightZ * inputRight;

    const step = stepPlayerPhysics(
      this.player,
      wishX,
      wishZ,
      sprinting,
      this.jumpQueued,
      dt,
      this.world.colliders,
    );
    this.jumpQueued = false;

    if (step.justJumped) {
      this.audio.playJump();
      this.spawnDust(this.player.x, this.player.y, this.player.z, 5);
    }
    if (step.justLanded) {
      this.audio.playLand(this.player.surface, step.landSpeed);
      this.spawnDust(this.player.x, this.player.y, this.player.z, 7);
    }

    const horizSpeed = Math.hypot(this.player.vx, this.player.vz);

    // Smoothly turn explorer toward movement direction in 3rd-person
    if (horizSpeed > 0.25 && this.cameraMode === 'third') {
      const targetYaw = Math.atan2(this.player.vx, this.player.vz);
      let deltaYaw = targetYaw - this.playerYaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.playerYaw += deltaYaw * (1 - Math.exp(-19 * dt));
    } else if (this.cameraMode === 'first') {
      this.playerYaw = this.camYaw + Math.PI;
    }

    // Update character transform & shadow grounded on actual surface below
    this.character.group.position.set(
      this.player.x,
      this.player.y,
      this.player.z,
    );
    this.character.group.rotation.y = this.playerYaw;

    const shadowGround = queryGroundBelow(
      this.player.x,
      this.player.z,
      this.player.y + 0.05,
      this.player.radius,
      this.world.colliders,
      0.08,
    );
    this.character.updateShadow(shadowGround.height, this.player.y);

    this.character.updateAnimation(
      dt,
      horizSpeed,
      this.player.grounded,
      this.player.vy,
      this.elapsed,
      step.justLanded,
      () => {
        this.audio.playFootstep(this.player.surface, sprinting);
        this.spawnDust(this.player.x, this.player.y, this.player.z, 2);
      },
    );

    const simSteps = this.gameSpeed;
    for (let s = 0; s < simSteps; s++) {
      if (this.timeStopActiveSec > 0) {
        this.timeStopActiveSec = Math.max(0, this.timeStopActiveSec - dt);
        if (this.timeStopActiveSec === 0) {
          this.timeStopCooldownSec = 60.0;
        }
      } else if (this.timeStopCooldownSec > 0) {
        this.timeStopCooldownSec = Math.max(0, this.timeStopCooldownSec - dt);
      }
      if (this.upgTimeStopActiveSec > 0) {
        this.upgTimeStopActiveSec = Math.max(0, this.upgTimeStopActiveSec - dt);
        if (this.upgTimeStopActiveSec === 0) {
          this.upgTimeStopCooldownSec = 150.0;
        }
      } else if (this.upgTimeStopCooldownSec > 0) {
        this.upgTimeStopCooldownSec = Math.max(0, this.upgTimeStopCooldownSec - dt);
      }
      this.zombies.update(dt);
      this.units.update(dt, this.zombies);
    }
    const tsCheck =
      Math.ceil(this.timeStopActiveSec) * 1000000 +
      Math.ceil(this.timeStopCooldownSec) * 10000 +
      Math.ceil(this.upgTimeStopActiveSec) * 200 +
      Math.ceil(this.upgTimeStopCooldownSec);
    const canSkipNow = this.zombies?.canSkipWave() ?? false;
    if (tsCheck !== this.lastEmittedTimeStopSec || canSkipNow !== this.lastEmittedCanSkipWave) {
      this.lastEmittedTimeStopSec = tsCheck;
      this.lastEmittedCanSkipWave = canSkipNow;
      this.emitGameState();
    }

    this.world.update(this.elapsed);
    this.updateDust(dt);

    // Smooth FOV widen slightly while sprinting
    const targetFov = sprinting && horizSpeed > 9.2 ? 55 : 50;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Update camera
    if (this.cameraMode === 'third') {
      this.camDist = THREE.MathUtils.damp(
        this.camDist,
        this.targetCamDist,
        12,
        dt,
      );
      _targetLook.set(this.player.x, this.player.y + 1.15, this.player.z);
      _tmpVec3.set(
        _targetLook.x +
          Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
        Math.max(
          0.65,
          _targetLook.y + Math.sin(this.camPitch) * this.camDist,
        ),
        _targetLook.z +
          Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
      );
      const camBlend = this.isSoftwareGl ? 1 : 1 - Math.exp(-16 * dt);
      this.camera.position.lerp(_tmpVec3, camBlend);
      this.camera.lookAt(_targetLook);
    } else {
      const bob =
        this.player.grounded && horizSpeed > 0.4
          ? Math.sin(this.elapsed * (sprinting ? 14 : 10)) * 0.05
          : 0;
      this.camera.position.set(
        this.player.x,
        this.player.y + 1.56 + bob,
        this.player.z,
      );
      this.camera.rotation.y = this.camYaw;
      this.camera.rotation.x = this.fpPitch;
      this.camera.rotation.z = 0;
    }

    this.renderer.render(this.scene, this.camera);

    // Push throttled HUD updates (8 Hz max so React stays ultra light)
    if (this.elapsed - this.lastHudPush > 0.12) {
      this.pushHud(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  /** Software-WebGL pacing using WebGL2 fenceSync so headless/software rendering never starves the main thread */
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private pushHud(force: boolean): void {
    if (force || this.elapsed - this.lastHudPush > 0.12) {
      this.lastHudPush = this.elapsed;
      this.callbacks.onHudUpdate({
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        surface: this.player.surface,
        onBlock: this.player.onMainBlock,
        isGrounded: this.player.grounded,
        isMoving: Math.hypot(this.player.vx, this.player.vz) > 0.35,
      });
    }
  }

  // --- Public Controls ---
  public setBlockMaterial(id: BlockMaterialId): void {
    this.world.setBlockMaterial(id);
    if (this.player.onMainBlock) {
      this.player.surface = id;
    }
    this.audio.playMaterialSwitch();
    this.pushHud(true);
  }

  public setTimeOfDay(time: TimeOfDay): void {
    this.world.setTimeOfDay(time);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.character.setVisible(mode === 'third');
    this.character.shadowDisc.visible = mode === 'third';
    if (mode === 'third') {
      this.snapCameraImmediate();
    } else {
      this.fpPitch = -0.1;
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.audio.setEnabled(enabled);
  }

  public setTouchMovement(x: number, z: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.isDragging = false;
      this.activePointerId = null;
      this.cancelPlacement();
    } else {
      // Discard accumulated pause time so nothing jumps on resume
      this.clock.getDelta();
      this.emitGameState();
    }
  }

  public setGameSpeed(speed: 1 | 2): void {
    this.gameSpeed = speed;
    this.emitGameState();
  }

  public toggleGameSpeed(): void {
    this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
    this.emitGameState();
  }

  public setUnlimitedCash(enabled: boolean): void {
    this.unlimitedCash = enabled;
    this.emitGameState();
  }

  public addCash(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.cash += Math.round(amount);
    this.emitGameState();
  }

  public startPlacement(type: UnitTypeId): void {
    if (this.paused) return;
    const def = UNIT_DEFINITIONS[type];
    const underLimit =
      def.limit === undefined || this.units.getCountByType(type) < def.limit;
    const canAfford = this.unlimitedCash || this.cash >= def.cost;
    if (!underLimit || !canAfford) return;
    this.hideAllGhosts();
    this.placingUnit = type;
    this.units.selectUnit(null);
    this.renderer.domElement.style.cursor = 'crosshair';
    this.emitGameState();
  }

  public cancelPlacement(): void {
    this.placingUnit = null;
    this.placementValid = false;
    this.hideAllGhosts();
    this.renderer.domElement.style.cursor = 'grab';
    this.emitGameState();
  }

  public clearSelection(): void {
    this.units.selectUnit(null);
    this.emitGameState();
  }

  public sellUnit(id: number): number {
    const def = this.units.removeUnit(id);
    if (!def) return 0;
    const refund = Math.floor(def.cost / 2);
    if (refund > 0) {
      this.cash += refund;
    }
    this.audio.playMaterialSwitch();
    this.emitGameState();
    return refund;
  }

  public upgradeUnit(id: number): boolean {
    const cost = this.units.getUnitUpgradeCost(id);
    if (cost === null) return false;
    if (!this.unlimitedCash && this.cash < cost) return false;
    const res = this.units.upgradeUnit(id);
    if (!res.success) return false;
    if (!this.unlimitedCash) {
      this.cash -= cost;
    }
    this.audio.playMaterialSwitch();
    this.emitGameState();
    return true;
  }

  public upgradeSelectedUnit(): boolean {
    const sel = this.units.getSelectedUnitId();
    if (sel === null) return false;
    return this.upgradeUnit(sel);
  }

  public skipWave(): void {
    // Keep all active previous-wave enemies & effects alive when skipping!
    this.zombies.skipWave();
    this.emitGameState();
  }

  public setAutoSkip(enabled: boolean): void {
    this.zombies.setAutoSkip(enabled);
    this.emitGameState();
  }

  public setWave(wave: number): void {
    this.units.clearEffects();
    this.clearDust();
    this.ignoreNextWavePayout = true;
    this.zombies.setWave(wave);
    this.emitGameState();
  }

  public activateTimeStop(): boolean {
    if ((this.units?.getCountByType('titan_clockman') ?? 0) <= 0) return false;
    if (this.timeStopActiveSec > 0 || this.timeStopCooldownSec > 0) return false;
    this.timeStopActiveSec = 60.0;
    this.timeStopCooldownSec = 0;
    this.zombies.triggerTimeStop(60.0);
    this.lastEmittedTimeStopSec = -1;
    this.emitGameState();
    return true;
  }

  public activateUpgradedTimeStop(): boolean {
    if ((this.units?.getCountByType('upgraded_titan_clockman') ?? 0) <= 0) return false;
    if (this.upgTimeStopActiveSec > 0 || this.upgTimeStopCooldownSec > 0) return false;
    this.upgTimeStopActiveSec = 60.0;
    this.upgTimeStopCooldownSec = 0;
    this.zombies.triggerTimeStop(60.0);
    this.lastEmittedTimeStopSec = -1;
    this.emitGameState();
    return true;
  }

  public emitGameState(): void {
    this.callbacks.onGameStateChange?.({
      mode: this.activeMode,
      cash: this.cash,
      unlimitedCash: this.unlimitedCash,
      paused: this.paused,
      gameSpeed: this.gameSpeed,
      wave: this.currentWave,
      maxWaves: this.zombies?.getMaxWaves() ?? 30,
      isBossWave: this.currentIsBossWave,
      canSkipWave: this.zombies?.canSkipWave() ?? false,
      castleHp: this.castleHp,
      castleMaxHp: CASTLE_MAX_HP,
      placingUnit: this.placingUnit,
      selectedUnit: this.units?.getSelectedUnitInfo() ?? null,
      timeStopActiveSec: Math.ceil(this.timeStopActiveSec),
      timeStopCooldownSec: Math.ceil(this.timeStopCooldownSec),
      upgTimeStopActiveSec: Math.ceil(this.upgTimeStopActiveSec),
      upgTimeStopCooldownSec: Math.ceil(this.upgTimeStopCooldownSec),
      runEarnedCoins: this.paidProgressCoins,
      unitCounts: this.units?.getCounts() ?? {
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
      },
    });
  }

  private placePlayerNearExit(): void {
    const startPt = this.world.pathCurve.getPointAt(0);
    const tan = this.world.pathCurve.getTangentAt(0);
    const nx = -tan.z;
    const nz = tan.x;
    const toCenterDot = nx * -startPt.x + nz * -startPt.z;
    const side = toCenterDot >= 0 ? 1 : -1;
    this.player.x = THREE.MathUtils.clamp(startPt.x + tan.x * 2.2 + nx * side * 1.5, -13.5, 13.5);
    this.player.z = THREE.MathUtils.clamp(startPt.z + tan.z * 2.2 + nz * side * 1.5, -13.5, 13.5);
    this.player.y = HERO_BLOCK.height;
    this.playerYaw = Math.atan2(tan.x, tan.z);
  }

  public startMatch(mode: GameModeId): void {
    this.activeMode = mode;
    const cfg = GAME_MODES[mode];
    this.zombies.setModeConfig(cfg.waves, cfg.hpMult, cfg.speedMult, mode);
    this.restartMatch();
  }

  public restartMatch(): void {
    const cfg = GAME_MODES[this.activeMode];
    this.zombies.setModeConfig(cfg.waves, cfg.hpMult, cfg.speedMult, this.activeMode);
    this.cash = this.activeMode === 'easy' ? 400 : INITIAL_CASH;
    this.castleHp = CASTLE_MAX_HP;
    this.timeStopActiveSec = 0;
    this.timeStopCooldownSec = 0;
    this.upgTimeStopActiveSec = 0;
    this.upgTimeStopCooldownSec = 0;
    this.lastEmittedTimeStopSec = -1;
    this.lastEmittedCanSkipWave = false;
    this.paidProgressCoins = 0;
    this.maxClearedWave = 0;
    this.ignoreNextWavePayout = false;
    this.cancelPlacement();
    this.clearDust();
    this.units.clearAll();
    const newCurve = this.world.setMapTheme(this.activeMode);
    this.zombies.setPathCurve(newCurve);
    this.units.setPathCurve(newCurve, this.world.exitPos, this.world.castlePos);
    this.world.setCastleHp(CASTLE_MAX_HP, CASTLE_MAX_HP);
    this.zombies.reset();
    this.resetToBlock();
    this.emitGameState();
  }

  public resetToBlock(): void {
    this.placePlayerNearExit();
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.grounded = true;
    this.player.onMainBlock = true;
    this.character.group.position.set(
      this.player.x,
      this.player.y,
      this.player.z,
    );
    this.character.group.rotation.y = this.playerYaw;
    this.character.updateShadow(HERO_BLOCK.height, this.player.y);
    this.camYaw = -0.45;
    this.camPitch = 0.66;
    this.targetCamDist = 29.0;
    this.camDist = 29.0;
    this.spawnDust(this.player.x, this.player.y, this.player.z, 8);
    if (this.cameraMode === 'third') this.snapCameraImmediate();
    this.pushHud(true);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.dustPool.forEach((p) => this.scene.remove(p.mesh));
    this.dustGeo.dispose();
    this.dustMat.dispose();
    (
      [
        'homeless',
        'policeman',
        'grenadier',
        'archer',
        'uzi',
        'sniper',
        'scientist',
        'rpg',
        'miniguner',
        'titan_speakerman',
        'flamethrower',
        'titan_cameraman',
        'tv_man',
        'upgraded_titan_cameraman',
        'santa_tv_man',
        'titan_tv_man',
        'cameraman',
        'upgraded_titan_speakerman',
        'upgraded_titan_tv_man',
        'small_camera_base',
        'titan_clockman',
        'titan_drillman',
        'drillman',
        'speakerman',
        'clockman',
        'upgraded_titan_clockman',
        'upgraded_titan_drillman',
      ] as UnitTypeId[]
    ).forEach((t) => {
      const gh = this.ghosts[t];
      this.scene.remove(gh.group);
      gh.ringGeo.dispose();
      gh.fillGeo.dispose();
      gh.ringMat.dispose();
      gh.fillMat.dispose();
      gh.disposeParts();
    });
    this.units.dispose();
    this.zombies.dispose();
    this.world.dispose();
    this.character.dispose();
    this.audio.dispose();
    this.pmremEnv.dispose();
    this.renderer.dispose();

    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
