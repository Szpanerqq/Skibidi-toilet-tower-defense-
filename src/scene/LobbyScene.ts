import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  getUnitRarity,
  RARITY_META,
  GameModeId,
} from '../game/meta';
import { buildUnitMesh, UnitTypeId } from './units';
import { buildCharacter, CharacterHandle } from './character';

export type LobbyNearbyZone =
  | { kind: 'summon'; label: string }
  | { kind: 'inventory'; label: string }
  | { kind: 'portal'; modeId: GameModeId; label: string }
  | null;

interface SolidBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

interface SolidCircle {
  x: number;
  z: number;
  r: number;
  topY: number;
}

const PLAYER_RADIUS = 0.52;
const STEP_HEIGHT = 0.48;
const ISLAND_HALF = 33.6;

function isSoftwareGlContext(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

/** Procedural crisp plaza concrete tile pattern with seams & subtle grain. */
function createPlazaConcreteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9aa8ba';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = 142 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 8},${shade + 18})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(51,65,85,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  return tex;
}

/** Procedural red-brick texture for Summon Units backdrop & buildings. */
function createRedBrickTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9e2f27';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#c8bfb5';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 256, 3);
    const offset = ((y / 32) % 2) * 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.fillRect(x, y, 3, 32);
    }
  }
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,200,180,0.08)' : 'rgba(60,10,10,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 40, 18);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/** Procedural bright park grass surface texture. */
function createBrightGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4cb919';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 148 + Math.floor(Math.random() * 68);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.4)},${g},${Math.floor(g * 0.14)})`;
    ctx.fillRect(x, y, 3, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

/** Procedural Roman clockwork sanctuary ground emblem (South Plaza). */
function createClockSanctuaryTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  ctx.fillStyle = '#5c410a';
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 244);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.28, '#0c4a6e');
  grad.addColorStop(0.32, '#eab308');
  grad.addColorStop(0.76, '#a16207');
  grad.addColorStop(0.92, '#facc15');
  grad.addColorStop(1, '#713f12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(256, 256, 244, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 86, 256 + Math.sin(a) * 86);
    ctx.lineTo(256 + Math.cos(a) * 234, 256 + Math.sin(a) * 234);
    ctx.stroke();
  }
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 128, 0, Math.PI * 2);
  ctx.stroke();

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(256 + Math.cos(a) * 206, 256 + Math.sin(a) * 206);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(romans[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp glass skyscraper window texture for backdrop buildings. */
function createSkyscraperWindowTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 14; y < 256; y += 36) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, y, 256, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (let x = 10; x < 256; x += 48) {
      ctx.fillRect(x, y + 2, 16, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.needsUpdate = true;
  return tex;
}

export class LobbySceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private character: CharacterHandle;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private isSoftGl = false;

  // Walkable player state (spawns cleanly on the central plaza pad facing North!)
  private playerX = 0;
  private playerY = 0;
  private playerZ = 5.5;
  private playerVy = 0;
  private grounded = true;
  private playerYaw = Math.PI;
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;

  // Real solid collision registry — EVERY prop, wall, speaker, building, tree & pedestal!
  private solidBoxes: SolidBox[] = [];
  private solidCircles: SolidCircle[] = [];

  private portalPositions: Array<{ id: GameModeId; name: string; x: number; z: number }> = [];
  private summonPos = new THREE.Vector3(-21.5, 0, 3.5);
  private invPos = new THREE.Vector3(20.5, 0, 3.5);
  private nearbyZoneKey = '';
  private onNearbyZoneChange?: (zone: LobbyNearbyZone) => void;

  // Camera orbit state
  private yaw = 0.0;
  private targetYaw = 0.0;
  private pitch = 0.34;
  private targetPitch = 0.34;
  private radius = 14.8;
  private targetRadius = 14.8;
  private dragging = false;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private focusMode: 'overview' | 'summon' | 'portals' = 'overview';

  // Animated lobby props
  private summonCoreGroup = new THREE.Group();
  private summonOrbsGroup = new THREE.Group();
  private summonFlashMesh!: THREE.Mesh;
  private summonFlashTimer = 0;
  private summonSpinBoost = false;
  private skyCrystals: THREE.Mesh[] = [];
  private goldHaloGroup = new THREE.Group();
  private particles!: THREE.Points;
  private particleBaseY: Float32Array = new Float32Array(0);
  private disposables: Array<{ dispose: () => void }> = [];

  // Dynamic loadout pedestals (East promenade showcase bay)
  private pedestalMounts: THREE.Group[] = [];
  private pedestalDisposers: Array<() => void> = [];
  private currentLoadoutKey = '';
  private bannerKey = '';
  private summonBoardCanvas!: HTMLCanvasElement;
  private summonBoardTex!: THREE.CanvasTexture;
  private modePads: Map<GameModeId, THREE.MeshBasicMaterial> = new Map();

  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onResizeBound: () => void;

  constructor(
    container: HTMLElement,
    onNearbyZoneChange?: (zone: LobbyNearbyZone) => void,
  ) {
    this.container = container;
    this.onNearbyZoneChange = onNearbyZoneChange;
    this.isSoftGl = isSoftwareGlContext();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(
      this.isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = !this.isSoftGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbce0fd);
    this.scene.fog = new THREE.FogExp2(0xd6ecfc, 0.0046);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      280,
    );

    // Bright sunny daylight lighting rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3b6e24, 1.12);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6dc, 1.65);
    sun.position.set(32, 56, 26);
    sun.castShadow = !this.isSoftGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -48;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 48;
    sun.shadow.camera.bottom = -48;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    rimLight.position.set(-36, 24, -30);
    this.scene.add(rimLight);

    // Procedural PBR Textures
    const concreteTex = createPlazaConcreteTexture();
    concreteTex.anisotropy = maxAniso;
    const grassTex = createBrightGrassTexture();
    grassTex.anisotropy = maxAniso;
    const clockTex = createClockSanctuaryTexture();
    clockTex.anisotropy = maxAniso;
    const brickTex = createRedBrickTexture();
    brickTex.anisotropy = maxAniso;
    const skyBlueTex = createSkyscraperWindowTexture('#1e3a8a', '#38bdf8');
    const skyDarkTex = createSkyscraperWindowTexture('#1f2937', '#64748b');
    this.disposables.push(concreteTex, grassTex, clockTex, brickTex, skyBlueTex, skyDarkTex);

    // Material palette
    const concreteMat = new THREE.MeshStandardMaterial({
      map: concreteTex,
      roughness: 0.78,
      metalness: 0.06,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x26303d,
      roughness: 0.36,
      metalness: 0.76,
    });
    const whiteArchMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.44,
      metalness: 0.14,
    });
    const slateRockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
      metalness: 0.05,
    });
    const brightGrassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.9,
      metalness: 0.0,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.88,
    });
    const deepGoldMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.3,
      metalness: 0.82,
    });
    const redBrickMat = new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.88,
    });
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: 0x1e2532,
      roughness: 0.92,
    });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const cyanBrightMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const padBorderGreen = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    this.disposables.push(
      concreteMat,
      darkSteelMat,
      whiteArchMat,
      slateRockMat,
      brightGrassMat,
      goldMat,
      deepGoldMat,
      redBrickMat,
      asphaltMat,
      cyanGlowMat,
      cyanBrightMat,
      yellowMat,
      whiteMat,
      padBorderGreen,
    );

    // =========================================================================
    // 1. CLEAN, SPACIOUS FLOATING ISLAND PLAZA (Zero holes, zero broken seams!)
    // =========================================================================
    // Underside cliff rock mass
    const underRock = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 22, 14, 12),
      slateRockMat,
    );
    underRock.position.y = -8.6;
    this.scene.add(underRock);

    // Main outer emerald grass deck (78 × 78)
    const grassDeck = new THREE.Mesh(new THREE.BoxGeometry(78, 1.6, 78), brightGrassMat);
    grassDeck.position.y = -0.82;
    grassDeck.receiveShadow = true;
    this.scene.add(grassDeck);

    // Crisp tiled main city courtyard plaza (68 × 68, flush at y = 0)
    const mainPlaza = new THREE.Mesh(new THREE.BoxGeometry(68, 0.2, 68), concreteMat);
    mainPlaza.position.y = -0.1;
    mainPlaza.receiveShadow = true;
    this.scene.add(mainPlaza);

    // Clean perimeter retaining curb + solid glowing cyan guardrail walls (±34)
    const addPerimeterRail = (x: number, z: number, w: number, d: number) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, d), whiteArchMat);
      curb.position.set(x, 0.36, z);
      curb.castShadow = true;
      curb.receiveShadow = true;
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(w > d ? w : 0.24, 0.22, d > w ? d : 0.24),
        cyanGlowMat,
      );
      rail.position.set(x, 1.15, z);
      this.scene.add(curb, rail);
      this.addSolidBox(x, z, w, d, 1.45);
    };
    addPerimeterRail(0, -34.2, 69.2, 0.85);
    addPerimeterRail(0, 34.2, 69.2, 0.85);
    addPerimeterRail(-34.2, 0, 0.85, 69.2);
    addPerimeterRail(34.2, 0, 0.85, 69.2);

    // Four lush raised green park flowerbeds framing the corners (solid curbs!)
    for (const [bx, bz, bw, bd] of [
      [-23, -8, 9, 4.5],
      [23, -8, 9, 4.5],
      [-23, 21, 10, 6.5],
      [23, 21, 10, 6.5],
    ]) {
      const border = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.44, bd + 0.6), whiteArchMat);
      border.position.set(bx, 0.22, bz);
      border.receiveShadow = true;
      const turf = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.48, bd), brightGrassMat);
      turf.position.set(bx, 0.24, bz);
      turf.receiveShadow = true;
      this.scene.add(border, turf);
      this.addSolidBox(bx, bz, bw + 0.6, bd + 0.6, 0.48);
    }

    // Crisp central cross walkway leading clearly to all 4 landmarks!
    const nsWalk = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 42), darkSteelMat);
    nsWalk.position.set(0, 0.02, 5.5);
    nsWalk.receiveShadow = true;
    const ewWalk = new THREE.Mesh(new THREE.BoxGeometry(36, 0.04, 6.4), darkSteelMat);
    ewWalk.position.set(0, 0.02, 3.5);
    ewWalk.receiveShadow = true;
    this.scene.add(nsWalk, ewWalk);

    // Subtle yellow corner brackets around the Spawn pad
    const spawnPad = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.06, 8), darkSteelMat);
    spawnPad.position.set(0, 0.03, 5.5);
    spawnPad.rotation.y = Math.PI / 8;
    spawnPad.receiveShadow = true;
    const spawnRim = new THREE.Mesh(new THREE.RingGeometry(3.85, 4.2, 8), cyanBrightMat);
    spawnRim.rotation.x = -Math.PI / 2;
    spawnRim.rotation.z = Math.PI / 8;
    spawnRim.position.set(0, 0.065, 5.5);
    this.scene.add(spawnPad, spawnRim);

    // =========================================================================
    // 2. NORTH BOULEVARD: 2-LANE ROAD + 3 GRAND MAP SHOWCASE BAYS (NO OVERLAP!)
    //    Cameraman HQ (Easy / Insane) · Toilet City (Medium / Extreme) · Desert (Hard / Impossible)
    // =========================================================================
    const blvd = new THREE.Mesh(new THREE.BoxGeometry(66, 0.06, 6.2), asphaltMat);
    blvd.position.set(0, 0.03, -15.2);
    blvd.receiveShadow = true;
    this.scene.add(blvd);
    for (let sx = -28; sx <= 28; sx += 5.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.075, 0.28), whiteMat);
      dash.position.set(sx, 0.035, -15.2);
      this.scene.add(dash);
    }
    // Crisp white crosswalk leading directly to Toilet City & Endless pad
    for (let cx = -2.2; cx <= 2.2; cx += 0.9) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 5.2), whiteMat);
      stripe.position.set(cx, 0.038, -15.2);
      this.scene.add(stripe);
    }

    const hqBaseMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48, metalness: 0.35 });
    const hqTowerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.5 });
    const cityBaseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.68, metalness: 0.22 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6c38d, roughness: 0.9, metalness: 0.0 });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
    const brickBrownMat = new THREE.MeshStandardMaterial({ color: 0x7c4338, roughness: 0.85 });
    const scaffMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, metalness: 0.35 });
    const skyBlueMat = new THREE.MeshStandardMaterial({ map: skyBlueTex, roughness: 0.4, metalness: 0.4 });
    const skyDarkMat = new THREE.MeshStandardMaterial({ map: skyDarkTex, roughness: 0.45, metalness: 0.35 });
    this.disposables.push(
      hqBaseMat,
      hqTowerMat,
      cityBaseMat,
      sandMat,
      cactusMat,
      brickBrownMat,
      scaffMat,
      skyBlueMat,
      skyDarkMat,
    );

    const makeMapPad = (modeId: GameModeId, px: number, pz: number, label: string, sub: string, accent: string) => {
      const g = new THREE.Group();
      g.position.set(px, 0, pz);
      this.scene.add(g);
      this.portalPositions.push({ id: modeId, name: label, x: px, z: pz });

      const outer = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 4.0), padBorderGreen);
      outer.position.y = 0.07;
      const innerMat = new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.82,
      });
      this.modePads.set(modeId, innerMat);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.16, 3.38), innerMat);
      inner.position.y = 0.08;
      const labelTex = this.createBannerTexture(label, sub, accent);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
      spr.scale.set(4.8, 1.32, 1);
      spr.position.set(0, 2.3, 0);
      g.add(outer, inner, spr);
    };

    const makeBillboard = (x: number, y: number, z: number, title: string, accentHex: string, bgHex: string) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 220;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 220);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, 494, 202);
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(18, 130, 476, 72);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 70px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(title, 256, 108);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(title, 256, 108);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.disposables.push(tex);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(12.2, 4.9, 0.55),
        [
          darkSteelMat,
          darkSteelMat,
          darkSteelMat,
          darkSteelMat,
          new THREE.MeshBasicMaterial({ map: tex }),
          darkSteelMat,
        ],
      );
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      // Sturdy twin support poles (solid!)
      for (const px of [-4.6, 4.6]) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.45, y - 2.0, 0.45), darkSteelMat);
        pole.position.set(x + px, (y - 2.0) / 2, z);
        this.scene.add(pole);
        this.addSolidBox(x + px, z, 0.5, 0.5, y);
      }
      this.scene.add(mesh);
    };

    // 1) CAMERAMAN HQ (Left Bay — Easy & Insane)
    const hqX = -16.5;
    const hqZ = -26.2;
    const hqGroup = new THREE.Group();
    hqGroup.position.set(hqX, 0, hqZ);
    const hqDeck = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.5, 6.2), hqBaseMat);
    hqDeck.position.y = 0.75;
    hqDeck.receiveShadow = true;
    hqDeck.castShadow = true;
    hqGroup.add(hqDeck);
    for (const [tx, th] of [[-4.0, 4.6], [0, 6.8], [4.0, 4.6]]) {
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, th, 2.5), hqTowerMat);
      t1.position.set(tx, 1.5 + th / 2, -0.5);
      t1.castShadow = true;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.1), skyBlueMat);
      t2.position.set(tx, 1.5 + th + 0.9, -0.5);
      hqGroup.add(t1, t2);
    }
    this.scene.add(hqGroup);
    this.addSolidBox(hqX, hqZ, 13.6, 6.2, 8.5);
    makeBillboard(hqX, 11.4, hqZ - 1.2, 'Cameraman HQ', '#38bdf8', '#1d4ed8');
    makeMapPad('easy', hqX - 2.9, -20.4, 'EASY · HQ', '30 FAL · 5s', '#22c55e');
    makeMapPad('insane', hqX + 2.9, -20.4, 'INSANE · HQ', '55 FAL · 5s', '#ef4444');

    // 2) TOILET CITY (Center Bay — Medium & Extreme)
    const cityX = 0;
    const cityZ = -26.2;
    const cityGroup = new THREE.Group();
    cityGroup.position.set(cityX, 0, cityZ);
    const cityDeck = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.5, 6.2), cityBaseMat);
    cityDeck.position.y = 0.75;
    cityDeck.receiveShadow = true;
    cityDeck.castShadow = true;
    const cTowerL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.2, 3.0), skyBlueMat);
    cTowerL.position.set(-3.4, 4.6, -0.8);
    cTowerL.castShadow = true;
    const garage = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 3.0), hqTowerMat);
    garage.position.set(2.4, 3.1, -0.5);
    garage.castShadow = true;
    const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, 0.25), hqBaseMat);
    garageDoor.position.set(1.3, 2.4, 1.02);
    const garageDoor2 = garageDoor.clone();
    garageDoor2.position.x = 3.5;
    cityGroup.add(cityDeck, cTowerL, garage, garageDoor, garageDoor2);
    this.scene.add(cityGroup);
    this.addSolidBox(cityX, cityZ, 13.6, 6.2, 8.5);
    makeBillboard(cityX, 11.4, cityZ - 1.2, 'Toilet City', '#06b6d4', '#1e3a8a');
    makeMapPad('medium', -2.9, -20.4, 'MEDIUM · CITY', '40 FAL · 5s', '#38bdf8');
    makeMapPad('extreme', 2.9, -20.4, 'EXTREME · CITY', '60 FAL · 5s', '#f43f5e');

    // 3) DESERT (Right Bay — Hard & Impossible)
    const desX = 16.5;
    const desZ = -26.2;
    const desertGroup = new THREE.Group();
    desertGroup.position.set(desX, 0, desZ);
    const sandDeck = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.6, 6.2), sandMat);
    sandDeck.position.y = 0.8;
    sandDeck.receiveShadow = true;
    sandDeck.castShadow = true;
    const saloon = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 2.6), brickBrownMat);
    saloon.position.set(-1.6, 3.2, -0.5);
    saloon.castShadow = true;
    const office = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 2.6), skyDarkMat);
    office.position.set(3.4, 3.7, -0.5);
    office.castShadow = true;
    const scaff = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.6), scaffMat);
    scaff.position.set(-4.8, 2.9, 0.2);
    const cactus1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.6, 7), cactusMat);
    cactus1.position.set(0.9, 2.9, 0.4);
    const cactus2 = cactus1.clone();
    cactus2.position.set(-3.4, 2.5, -1.0);
    desertGroup.add(sandDeck, saloon, office, scaff, cactus1, cactus2);
    this.scene.add(desertGroup);
    this.addSolidBox(desX, desZ, 13.6, 6.2, 8.5);
    makeBillboard(desX, 11.4, desZ - 1.2, 'Desert', '#f97316', '#9a3412');
    makeMapPad('hard', desX - 2.9, -20.4, 'HARD · DESERT', '50 FAL · 5s', '#f97316');
    makeMapPad('impossible', desX + 2.9, -20.4, 'IMPOSSIBLE', '75 FAL · 5s', '#dc2626');

    // Center Endless pad cleanly on the main walkway right in front of the crosswalk
    makeMapPad('endless', 0, -9.8, 'ENDLESS', '∞ FAL · 5s', '#a855f7');

    // Towering futuristic skyline obelisk arch behind the 3 bays (zero overlap!)
    const obeliskGroup = new THREE.Group();
    obeliskGroup.position.set(0, 0, -37.5);
    const bladeGeo = new THREE.BoxGeometry(2.8, 36, 4.0);
    const bladeL = new THREE.Mesh(bladeGeo, darkSteelMat);
    bladeL.position.set(-7.5, 17, 0);
    bladeL.rotation.z = -0.18;
    const bladeR = bladeL.clone();
    bladeR.position.x = 7.5;
    bladeR.rotation.z = 0.18;
    const skyBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.4, 68, 16),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    );
    skyBeam.position.set(0, 34, 0);
    const skyBeamCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.9, 70, 12),
      cyanBrightMat,
    );
    skyBeamCore.position.set(0, 35, 0);
    obeliskGroup.add(bladeL, bladeR, skyBeam, skyBeamCore);
    this.scene.add(obeliskGroup);

    // =========================================================================
    // 3. WEST PLAZA: ICONIC DUAL-SPEAKER "SUMMON UNITS" STAGE (ALL SOLID!)
    // =========================================================================
    const sx = this.summonPos.x;
    const sz = this.summonPos.z;
    const machine = new THREE.Group();
    machine.position.set(sx, 0, sz);
    machine.rotation.y = Math.PI / 2; // Face East toward Spawn
    this.scene.add(machine);

    const spkCabinetMat = new THREE.MeshStandardMaterial({
      color: 0x1a1d24,
      roughness: 0.72,
      metalness: 0.18,
    });
    const spkConeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.55,
      metalness: 0.15,
    });
    const spkInnerMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.68,
      metalness: 0.2,
    });
    const stageTopMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.52,
      metalness: 0.35,
    });
    const stoolMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    this.disposables.push(spkCabinetMat, spkConeMat, spkInnerMat, stageTopMat, stoolMat);

    const makeBigSpeaker = (localX: number) => {
      const spk = new THREE.Group();
      spk.position.set(localX, 0, 0.8);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.6, 3.6), spkCabinetMat);
      cab.position.y = 3.8;
      cab.castShadow = true;
      cab.receiveShadow = true;
      const wooferRim = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.32, 24), spkInnerMat);
      wooferRim.rotation.x = Math.PI / 2;
      wooferRim.position.set(0, 2.35, 1.72);
      const wooferCone = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 0.62, 0.42, 24), spkConeMat);
      wooferCone.rotation.x = Math.PI / 2;
      wooferCone.position.set(0, 2.35, 1.66);
      const wooferDome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), spkConeMat);
      wooferDome.scale.set(1, 1, 0.55);
      wooferDome.position.set(0, 2.35, 1.82);
      const hornOuter = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.9, 0.38), spkInnerMat);
      hornOuter.position.set(0, 5.75, 1.72);
      const hornInner = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 0.42), spkConeMat);
      hornInner.position.set(0, 5.75, 1.62);
      spk.add(cab, wooferRim, wooferCone, wooferDome, hornOuter, hornInner);
      machine.add(spk);

      // Register world-space solid collider (machine is rotated +90 deg around Y: worldX = sx + localZ, worldZ = sz - localX)
      this.addSolidBox(sx + 0.8, sz - localX, 3.8, 4.6, 7.6);
    };
    makeBigSpeaker(-5.4);
    makeBigSpeaker(5.4);

    // Jumpable cyan-rimmed octagonal summon stage between speakers
    const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.6, 0.42, 8), darkSteelMat);
    stageBase.position.set(0, 0.21, 1.2);
    stageBase.receiveShadow = true;
    const stageRim = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.72, 8), cyanBrightMat);
    stageRim.rotation.x = -Math.PI / 2;
    stageRim.rotation.z = Math.PI / 8;
    stageRim.position.set(0, 0.43, 1.2);
    const stageDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.06, 8), stageTopMat);
    stageDeck.position.set(0, 0.42, 1.2);
    stageDeck.rotation.y = Math.PI / 8;
    stageDeck.receiveShadow = true;
    // Register walkable stage collider (topY = 0.44 -> player walks/jumps cleanly ON TOP!)
    this.addSolidCircle(sx + 1.2, sz, 4.15, 0.44);

    // Wooden stool + lamp on stage (solid!)
    const stoolSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.75), stoolMat);
    stoolSeat.position.set(0.3, 1.0, 0.9);
    const stoolBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.12), stoolMat);
    stoolBack.position.set(0.3, 1.4, 1.22);
    const stoolLeg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), stoolMat);
    stoolLeg.position.set(0.3, 0.7, 0.9);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 8), yellowMat);
    lampShade.position.set(-1.1, 1.15, 0.9);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.6, 6), spkCabinetMat);
    lampStem.position.set(-1.1, 0.75, 0.9);
    machine.add(stageBase, stageRim, stageDeck, stoolSeat, stoolBack, stoolLeg, lampShade, lampStem);
    this.addSolidBox(sx + 0.9, sz - 0.3, 0.85, 0.85, 1.8);
    this.addSolidCircle(sx + 0.9, sz + 1.1, 0.32, 1.35);

    // Red-brick warehouse backdrop + balcony (ALL SOLID!)
    const backWallBrick = new THREE.Mesh(new THREE.BoxGeometry(10.8, 12.2, 2.4), redBrickMat);
    backWallBrick.position.set(0, 6.1, -3.4);
    backWallBrick.castShadow = true;
    const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.4, 2.4), stageTopMat);
    balconyDeck.position.set(0, 1.2, -1.6);
    const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.9, 0.25), whiteArchMat);
    balconyRail.position.set(0, 2.85, -0.5);
    machine.add(backWallBrick, balconyDeck, balconyRail);
    this.addSolidBox(sx - 3.4, sz, 2.6, 11.2, 12.2);
    this.addSolidBox(sx - 1.6, sz, 2.4, 8.8, 3.2);

    // Live Banner Display Board above speakers
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(10.4, 6.0, 0.55), spkInnerMat);
    boardFrame.position.set(0, 8.6, -1.2);
    this.summonBoardCanvas = document.createElement('canvas');
    this.summonBoardCanvas.width = 768;
    this.summonBoardCanvas.height = 448;
    this.summonBoardTex = new THREE.CanvasTexture(this.summonBoardCanvas);
    this.summonBoardTex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(this.summonBoardTex);
    const boardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(9.8, 5.4),
      new THREE.MeshBasicMaterial({ map: this.summonBoardTex }),
    );
    boardScreen.position.set(0, 8.6, -0.9);
    machine.add(boardFrame, boardScreen);

    this.summonCoreGroup.position.set(0, 3.4, 0.2);
    const innerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        metalness: 0.72,
        roughness: 0.16,
      }),
    );
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 10, 24), cyanBrightMat);
    this.summonCoreGroup.add(innerCrystal, ringA);
    machine.add(this.summonCoreGroup);

    this.summonOrbsGroup.position.set(0, 4.4, 0.4);
    this.summonOrbsGroup.scale.setScalar(0.55);
    machine.add(this.summonOrbsGroup);

    this.summonFlashMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.6, 22, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.summonFlashMesh.position.set(0, 3.8, 1.2);
    machine.add(this.summonFlashMesh);

    const summonSignTex = this.createBannerTexture('Summon Units', '1x: 100 · 10x: 900 · [E]', '#38bdf8');
    const summonSign = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: summonSignTex, transparent: true }),
    );
    summonSign.scale.set(9.2, 2.2, 1);
    summonSign.position.set(0, 5.2, 2.8);
    machine.add(summonSign);

    // Corner side brick buildings framing West side (SOLID!)
    for (const [bx, bz, bw, bh, bd] of [
      [-30.5, -18, 6.2, 10, 8.5],
      [-30.5, 19, 6.2, 8.5, 9.5],
    ]) {
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), redBrickMat);
      bldg.position.set(bx, bh / 2, bz);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.8, bd + 0.6), darkSteelMat);
      roof.position.set(bx, bh + 0.4, bz);
      this.scene.add(bldg, roof);
      this.addSolidBox(bx, bz, bw + 0.6, bd + 0.6, bh + 0.8);
    }

    // =========================================================================
    // 4. EAST PLAZA: 5 LOADOUT SHOWCASE PEDESTALS + TECH HALL (ALL SOLID!)
    // =========================================================================
    const deckEast = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 15.2), darkSteelMat);
    deckEast.position.set(this.invPos.x, 0.17, this.invPos.z);
    deckEast.receiveShadow = true;
    const deckEastRim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 15.2), cyanGlowMat);
    deckEastRim.position.set(this.invPos.x - 2.2, 0.19, this.invPos.z);
    this.scene.add(deckEast, deckEastRim);
    this.addSolidBox(this.invPos.x, this.invPos.z, 4.4, 15.2, 0.36);

    for (let i = 0; i < 5; i++) {
      const pz = this.invPos.z + (i - 2) * 2.85;
      const px = this.invPos.x;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.72, 18), darkSteelMat);
      ped.position.set(px, 0.68, pz);
      ped.castShadow = true;
      ped.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.07, 8, 22), cyanGlowMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, 1.04, pz);
      const mount = new THREE.Group();
      mount.position.set(px, 1.05, pz);
      this.scene.add(ped, rim, mount);
      this.pedestalMounts.push(mount);
      // Every pedestal is a solid cylinder!
      this.addSolidCircle(px, pz, 1.18, 1.4);
    }

    const invSignTex = this.createBannerTexture('EKWIPUNEK', 'TWOJE 5 POSTACI · [E]', '#38bdf8');
    const invSign = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: invSignTex, transparent: true }),
    );
    invSign.scale.set(7.8, 1.9, 1);
    invSign.position.set(this.invPos.x, 4.8, this.invPos.z);
    this.scene.add(invSign);

    // Sleek futuristic Tech Hall backing the East promenade (SOLID!)
    const thX = 28.8;
    const thZ = 3.5;
    const techCore = new THREE.Mesh(new THREE.BoxGeometry(6.8, 9.2, 15.0), skyDarkMat);
    techCore.position.set(thX, 4.6, thZ);
    techCore.castShadow = true;
    const techTrimL = new THREE.Mesh(new THREE.BoxGeometry(7.4, 9.8, 1.4), whiteArchMat);
    techTrimL.position.set(thX, 4.9, thZ - 7.6);
    const techTrimR = techTrimL.clone();
    techTrimR.position.z = thZ + 7.6;
    const techGlow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.6, 5.2), cyanBrightMat);
    techGlow.position.set(thX - 3.45, 4.4, thZ);
    this.scene.add(techCore, techTrimL, techTrimR, techGlow);
    this.addSolidBox(thX, thZ, 7.4, 16.6, 9.8);

    // East corner skyline towers (SOLID!)
    for (const [bx, bz, bw, bh, bd] of [
      [30.5, -18, 6.2, 11.5, 8.5],
      [30.5, 19, 6.2, 9.2, 9.5],
    ]) {
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skyBlueMat);
      bldg.position.set(bx, bh / 2, bz);
      bldg.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.8, bd + 0.6), whiteArchMat);
      roof.position.set(bx, bh + 0.4, bz);
      this.scene.add(bldg, roof);
      this.addSolidBox(bx, bz, bw + 0.6, bd + 0.6, bh + 0.8);
    }

    // =========================================================================
    // 5. SOUTH PLAZA: GOLDEN-BLUE CLOCKWORK SANCTUARY (ALL PYLONS SOLID!)
    // =========================================================================
    const shZ = 25.0;
    const shrine = new THREE.Group();
    shrine.position.set(0, 0, shZ);
    this.scene.add(shrine);

    const dialDisc = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 36),
      new THREE.MeshBasicMaterial({ map: clockTex }),
    );
    dialDisc.rotation.x = -Math.PI / 2;
    dialDisc.position.y = 0.05;
    shrine.add(dialDisc);

    this.goldHaloGroup.position.set(0, 8.2, 1.5);
    const grandGoldArch = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.6, 12, 36), goldMat);
    const innerGoldArch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.3, 10, 32), deepGoldMat);
    this.goldHaloGroup.add(grandGoldArch, innerGoldArch);
    shrine.add(this.goldHaloGroup);

    for (const [px, pz, rz] of [
      [-7.2, -1.6, 0.25],
      [7.2, -1.6, -0.25],
      [-5.6, 4.2, 0.2],
      [5.6, 4.2, -0.2],
    ]) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.25, 4.8, 8), goldMat);
      pylon.position.set(px, 2.4, pz);
      pylon.rotation.z = rz;
      pylon.castShadow = true;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), cyanBrightMat);
      crystal.position.set(px, 5.8, pz);
      shrine.add(pylon, crystal);
      this.skyCrystals.push(crystal);
      // Every golden pylon is solid!
      this.addSolidCircle(px, shZ + pz, 1.32, 5.4);
    }

    // =========================================================================
    // 6. SOLID PARK PROPS: STREET LAMPS, BENCHES & CLUSTER TREES!
    // =========================================================================
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 });
    this.disposables.push(trunkMat, leafMat, benchMat);

    // Solid Trees inside the 4 park planters (so zero blocking of walkways or map bays!)
    const treeCoords: Array<[number, number]> = [
      [-26, -8],
      [-20, -8],
      [20, -8],
      [26, -8],
      [-25, 21],
      [-19.5, 21],
      [19.5, 21],
      [25, 21],
    ];
    treeCoords.forEach(([tx, tz], idx) => {
      const s = 0.9 + (idx % 3) * 0.1;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * s, 0.62 * s, 3.4 * s, 7), trunkMat);
      trunk.position.set(tx, 0.48 + 1.7 * s, tz);
      trunk.castShadow = true;
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * s, 0), leafMat);
      c1.position.set(tx, 0.48 + 3.8 * s, tz);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 * s, 0), leafMat);
      c2.position.set(tx + 0.55 * s, 0.48 + 5.1 * s, tz - 0.35 * s);
      this.scene.add(trunk, c1, c2);
      this.addSolidCircle(tx, tz, 0.72 * s, 4.5);
    });

    // Solid glowing street lamps lining the main boulevard
    for (const [lx, lz] of [
      [-10, -11.4],
      [10, -11.4],
      [-22, -11.4],
      [22, -11.4],
      [-10, 12.2],
      [10, 12.2],
    ]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.55, 8), darkSteelMat);
      base.position.set(lx, 0.275, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.6, 8), darkSteelMat);
      pole.position.set(lx, 2.55, lz);
      pole.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), yellowMat);
      head.position.set(lx, 4.95, lz);
      this.scene.add(base, pole, head);
      this.addSolidCircle(lx, lz, 0.46, 5.2);
    }

    // Solid wooden park benches near Spawn Plaza
    for (const [bx, bz, rot] of [
      [-8.5, 10.5, 0],
      [8.5, 10.5, 0],
      [-8.5, -2.5, 0],
      [8.5, -2.5, 0],
    ]) {
      const bench = new THREE.Group();
      bench.position.set(bx, 0, bz);
      bench.rotation.y = rot;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 1.0), benchMat);
      seat.position.y = 0.58;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.72, 0.2), benchMat);
      back.position.set(0, 1.02, -0.4);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.9), darkSteelMat);
      legL.position.set(-1.3, 0.29, 0);
      const legR = legL.clone();
      legR.position.x = 1.3;
      bench.add(seat, back, legL, legR);
      this.scene.add(bench);
      this.addSolidBox(bx, bz, 3.25, 1.05, 0.65);
    }

    // Floating sunlit sky sparkles
    const pCount = 120;
    const positions = new Float32Array(pCount * 3);
    const colors = new Float32Array(pCount * 3);
    this.particleBaseY = new Float32Array(pCount);
    const cA = new THREE.Color(0xfef08a);
    const cB = new THREE.Color(0x38bdf8);
    const cC = new THREE.Color(0xffffff);
    for (let i = 0; i < pCount; i++) {
      const r = 6 + Math.random() * 34;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      const y = 2.0 + Math.random() * 24;
      positions[i * 3 + 1] = y;
      this.particleBaseY[i] = y;
      positions[i * 3 + 2] = Math.sin(a) * r;
      const col = i % 3 === 0 ? cA : i % 3 === 1 ? cB : cC;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.4,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.particles = new THREE.Points(pGeo, pMat);
    this.scene.add(this.particles);
    this.disposables.push(pGeo, pMat);

    // Spawn walkable TELA Cameraman right on the central plaza pad facing North
    this.character = buildCharacter(this.scene);
    this.character.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.group.rotation.y = this.playerYaw;
    this.character.updateShadow(0, this.playerY);

    this.renderer.domElement.style.cursor = 'grab';
    this.renderer.domElement.style.touchAction = 'none';

    // Camera drag + jump + walk input bindings
    this.onPointerDownBound = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      this.dragging = true;
      this.activePointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.renderer.domElement.style.cursor = 'grabbing';
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      if (this.focusMode !== 'overview') {
        this.focusMode = 'overview';
      }
    };
    this.onPointerMoveBound = (e: PointerEvent) => {
      if (!this.dragging) return;
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.targetYaw -= dx * 0.0062;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.0044, 0.08, 1.15);
    };
    this.onPointerUpBound = (e: PointerEvent) => {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      this.dragging = false;
      this.activePointerId = null;
      this.renderer.domElement.style.cursor = 'grab';
    };
    this.onContextMenuBound = (e: MouseEvent) => e.preventDefault();
    this.onWheelBound = (e: WheelEvent) => {
      this.targetRadius = THREE.MathUtils.clamp(this.targetRadius + e.deltaY * 0.014, 7.5, 48);
    };
    this.onKeyDownBound = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (e.code === 'Space' && this.grounded && !this.keys.has('Space')) {
        this.playerVy = 11.6;
        this.grounded = false;
      }
      this.keys.add(e.code);
    };
    this.onKeyUpBound = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };
    this.onBlurBound = () => {
      this.keys.clear();
      this.dragging = false;
      this.activePointerId = null;
      this.renderer.domElement.style.cursor = 'grab';
    };
    this.onResizeBound = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenuBound);
    this.renderer.domElement.addEventListener('wheel', this.onWheelBound, { passive: true });
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    window.addEventListener('resize', this.onResizeBound);

    if (!this.isSoftGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private addSolidBox(x: number, z: number, width: number, depth: number, height: number): void {
    this.solidBoxes.push({
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
      topY: height,
    });
  }

  private addSolidCircle(x: number, z: number, radius: number, height: number): void {
    this.solidCircles.push({ x, z, r: radius, topY: height });
  }

  /** Pushes player smoothly outside every solid box/circle they cannot step over. */
  private resolveCollisions(): void {
    for (let iter = 0; iter < 2; iter++) {
      // Boxes
      for (let i = 0; i < this.solidBoxes.length; i++) {
        const b = this.solidBoxes[i];
        if (this.playerY >= b.topY - STEP_HEIGHT) continue;
        const cx = Math.max(b.minX, Math.min(this.playerX, b.maxX));
        const cz = Math.max(b.minZ, Math.min(this.playerZ, b.maxZ));
        const dx = this.playerX - cx;
        const dz = this.playerZ - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = PLAYER_RADIUS - dist;
            this.playerX += (dx / dist) * push;
            this.playerZ += (dz / dist) * push;
          } else {
            // Inside box center — push out through nearest edge
            const dL = this.playerX - b.minX;
            const dR = b.maxX - this.playerX;
            const dT = this.playerZ - b.minZ;
            const dB = b.maxZ - this.playerZ;
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) this.playerX = b.minX - PLAYER_RADIUS;
            else if (m === dR) this.playerX = b.maxX + PLAYER_RADIUS;
            else if (m === dT) this.playerZ = b.minZ - PLAYER_RADIUS;
            else this.playerZ = b.maxZ + PLAYER_RADIUS;
          }
        }
      }

      // Cylinders / circles
      for (let i = 0; i < this.solidCircles.length; i++) {
        const c = this.solidCircles[i];
        if (this.playerY >= c.topY - STEP_HEIGHT) continue;
        const dx = this.playerX - c.x;
        const dz = this.playerZ - c.z;
        const minDist = c.r + PLAYER_RADIUS;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            this.playerX = c.x + (dx / dist) * minDist;
            this.playerZ = c.z + (dz / dist) * minDist;
          } else {
            this.playerX = c.x + minDist;
          }
        }
      }
    }

    // Hard island boundary clamp
    this.playerX = THREE.MathUtils.clamp(this.playerX, -ISLAND_HALF + PLAYER_RADIUS, ISLAND_HALF - PLAYER_RADIUS);
    this.playerZ = THREE.MathUtils.clamp(this.playerZ, -ISLAND_HALF + PLAYER_RADIUS, ISLAND_HALF - PLAYER_RADIUS);
  }

  /** Returns highest walkable surface beneath the player's feet. */
  private getGroundHeight(): number {
    let groundY = 0;
    const footR = PLAYER_RADIUS * 0.65;
    for (let i = 0; i < this.solidBoxes.length; i++) {
      const b = this.solidBoxes[i];
      if (b.topY > this.playerY + STEP_HEIGHT) continue;
      if (
        this.playerX + footR > b.minX &&
        this.playerX - footR < b.maxX &&
        this.playerZ + footR > b.minZ &&
        this.playerZ - footR < b.maxZ
      ) {
        if (b.topY > groundY) groundY = b.topY;
      }
    }
    for (let i = 0; i < this.solidCircles.length; i++) {
      const c = this.solidCircles[i];
      if (c.topY > this.playerY + STEP_HEIGHT) continue;
      const dx = this.playerX - c.x;
      const dz = this.playerZ - c.z;
      if (dx * dx + dz * dz <= (c.r + footR) * (c.r + footR)) {
        if (c.topY > groundY) groundY = c.topY;
      }
    }
    return groundY;
  }

  public setTouchMovement(x: number, z: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  private createBannerTexture(title: string, subtitle: string, hex: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(12, 18, 30, 0.88)';
    ctx.strokeStyle = hex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 10, 492, 108, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 256, 48);

    ctx.fillStyle = hex;
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 256, 88);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  public setFocus(mode: 'overview' | 'summon' | 'portals'): void {
    this.focusMode = mode;
    if (mode === 'summon') {
      this.targetYaw = Math.PI * 0.42;
      this.targetPitch = 0.24;
    } else if (mode === 'portals') {
      this.targetYaw = 0;
      this.targetPitch = 0.34;
    } else {
      this.targetPitch = 0.34;
    }
  }

  public setSelectedMode(modeId: GameModeId): void {
    this.modePads.forEach((mat, id) => {
      mat.opacity = id === modeId ? 0.92 : 0.62;
    });
  }

  public triggerSummonFlash(colorNum?: number): void {
    if (colorNum !== undefined) {
      const mat = this.summonFlashMesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorNum);
    }
    this.summonFlashTimer = 1.0;
  }

  public setSummonSpinBoost(active: boolean): void {
    this.summonSpinBoost = active;
  }

  public setBannerFeatured(ids: UnitTypeId[]): void {
    const key = ids.join(',');
    if (key === this.bannerKey) return;
    this.bannerKey = key;
    while (this.summonOrbsGroup.children.length > 0) {
      this.summonOrbsGroup.remove(this.summonOrbsGroup.children[0]);
    }
    ids.forEach((id, idx) => {
      const rar = RARITY_META[getUnitRarity(id)];
      const ang = (idx / Math.max(1, ids.length)) * Math.PI * 2;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 14, 14),
        new THREE.MeshBasicMaterial({ color: rar.colorNum }),
      );
      orb.position.set(Math.cos(ang) * 4.9, Math.sin(ang * 2) * 1.1, Math.sin(ang) * 4.9);
      this.summonOrbsGroup.add(orb);
    });

    if (this.summonBoardCanvas && this.summonBoardTex) {
      const ctx = this.summonBoardCanvas.getContext('2d')!;
      const w = this.summonBoardCanvas.width;
      const h = this.summonBoardCanvas.height;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const barColors: Record<string, string> = {
        common: '#f8fafc',
        rare: '#4ade80',
        epic: '#22d3ee',
        legendary: '#facc15',
        mythic: '#ef4444',
      };

      const rows = ids.slice(0, 7);
      const colW = (w - 54) / 2;
      const rowH = 74;
      rows.forEach((id, idx) => {
        const col = idx < 4 ? 0 : 1;
        const row = idx < 4 ? idx : idx - 4;
        const rx = 20 + col * (colW + 14);
        const ry = 24 + row * (rowH + 12);
        const rName = getUnitRarity(id);
        const fill = idx === rows.length - 1 ? '#a855f7' : (barColors[rName] ?? '#38bdf8');
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(rx, ry, colW, rowH, 10);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#020617';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 6;
        ctx.font = '900 22px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const label = id.replace(/_/g, ' ').toUpperCase();
        ctx.strokeText(label, rx + 16, ry + 26, colW - 32);
        ctx.fillText(label, rx + 16, ry + 26, colW - 32);

        ctx.font = '800 18px "JetBrains Mono", monospace';
        const rarText = rName.toUpperCase();
        ctx.strokeText(rarText, rx + 16, ry + 54);
        ctx.fillText(rarText, rx + 16, ry + 54);
      });

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SUMMON UNITS · CO 30 MIN', w / 2, h - 32);
      this.summonBoardTex.needsUpdate = true;
    }
  }

  public setLoadoutPreview(loadout: Array<UnitTypeId | null>): void {
    const key = loadout.map((x) => x ?? '-').join('|');
    if (key === this.currentLoadoutKey) return;
    this.currentLoadoutKey = key;

    for (const d of this.pedestalDisposers) d();
    this.pedestalDisposers = [];
    for (const m of this.pedestalMounts) {
      while (m.children.length > 0) m.remove(m.children[0]);
    }

    for (let i = 0; i < 5; i++) {
      const id = loadout[i];
      if (!id) continue;
      const built = buildUnitMesh(id, false);
      const isTitan = id.includes('titan');
      built.group.scale.setScalar(isTitan ? 0.36 : 0.92);
      this.pedestalMounts[i].add(built.group);
      this.pedestalDisposers.push(built.dispose);
    }
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // 1. Walkable player movement with FULL solid object collision
    let inputX = this.touchMoveX;
    let inputZ = this.touchMoveZ;
    if (this.focusMode === 'overview') {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;
    }

    const inputLen = Math.hypot(inputX, inputZ);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    let speed = 0;

    if (inputLen > 0.01) {
      const nx = inputX / Math.max(1, inputLen);
      const nz = inputZ / Math.max(1, inputLen);
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      const moveX = nx * cosY + nz * sinY;
      const moveZ = -nx * sinY + nz * cosY;
      const maxSpeed = sprinting ? 14.5 : 9.6;
      speed = maxSpeed * Math.min(1, inputLen);

      this.playerX += moveX * speed * dt;
      this.playerZ += moveZ * speed * dt;

      const desiredYaw = Math.atan2(moveX, moveZ);
      let delta = desiredYaw - this.playerYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      this.playerYaw += delta * (1 - Math.exp(-14 * dt));
    }

    // Resolve solid collisions against every building, speaker, tree, pedestal, bench, lamp, pylon & wall
    this.resolveCollisions();

    // Vertical jump / gravity / step-up support physics
    const supportY = this.getGroundHeight();
    let justLanded = false;
    if (this.grounded) {
      if (supportY < this.playerY - 0.05) {
        this.grounded = false;
      } else {
        this.playerY = supportY;
      }
    }
    if (!this.grounded) {
      this.playerVy -= 29.0 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= supportY) {
        this.playerY = supportY;
        this.playerVy = 0;
        this.grounded = true;
        justLanded = true;
      }
    }

    this.character.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.group.rotation.y = this.playerYaw;
    this.character.updateShadow(supportY, this.playerY);
    this.character.updateAnimation(
      dt,
      speed,
      this.grounded,
      this.playerVy,
      this.elapsed,
      justLanded,
      () => {},
    );

    // 2. Proximity zone detection (Summon stage, Inventory promenade, 7 Map Pads)
    let zone: LobbyNearbyZone = null;
    if (Math.hypot(this.playerX - this.summonPos.x, this.playerZ - this.summonPos.z) < 9.2) {
      zone = { kind: 'summon', label: 'Maszyna Losowania' };
    } else {
      for (const p of this.portalPositions) {
        if (Math.abs(this.playerX - p.x) < 2.15 && Math.abs(this.playerZ - p.z) < 2.15) {
          zone = { kind: 'portal', modeId: p.id, label: p.name };
          break;
        }
      }
      if (!zone && Math.abs(this.playerX - this.invPos.x) < 4.5 && Math.abs(this.playerZ - this.invPos.z) < 8.5) {
        zone = { kind: 'inventory', label: 'Ekwipunek' };
      }
    }
    const zoneKey = zone ? `${zone.kind}:${zone.kind === 'portal' ? zone.modeId : ''}` : '';
    if (zoneKey !== this.nearbyZoneKey) {
      this.nearbyZoneKey = zoneKey;
      this.onNearbyZoneChange?.(zone);
    }

    // 3. Smooth third-person camera framing
    this.yaw += (this.targetYaw - this.yaw) * (1 - Math.exp(-8 * dt));
    this.pitch += (this.targetPitch - this.pitch) * (1 - Math.exp(-8 * dt));

    const desiredDist =
      this.focusMode === 'summon'
        ? 16
        : this.focusMode === 'portals'
          ? 28
          : this.targetRadius;
    this.radius += (desiredDist - this.radius) * (1 - Math.exp(-6 * dt));

    if (this.focusMode === 'overview') {
      const lookX = this.playerX;
      const lookY = 1.65 + this.playerY * 0.65;
      const lookZ = this.playerZ;
      this.camera.position.set(
        lookX + Math.sin(this.yaw) * Math.cos(this.pitch) * this.radius,
        lookY + Math.sin(this.pitch) * this.radius + 1.1,
        lookZ + Math.cos(this.yaw) * Math.cos(this.pitch) * this.radius,
      );
      this.camera.lookAt(lookX, lookY + 0.15, lookZ);
    } else if (this.focusMode === 'summon') {
      this.camera.position.set(
        this.summonPos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.radius + 4,
        Math.sin(this.pitch) * this.radius + 3.2,
        this.summonPos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.radius,
      );
      this.camera.lookAt(this.summonPos.x, 4.8, this.summonPos.z);
    } else {
      this.camera.position.set(
        Math.sin(this.yaw) * Math.cos(this.pitch) * this.radius,
        Math.sin(this.pitch) * this.radius + 5.5,
        Math.cos(this.yaw) * Math.cos(this.pitch) * this.radius - 10,
      );
      this.camera.lookAt(0, 3.6, -24);
    }

    // Animate props
    const spinMult = this.summonSpinBoost ? 6.5 : 1.0;
    this.summonCoreGroup.rotation.y += dt * 0.9 * spinMult;
    this.summonCoreGroup.rotation.x = Math.sin(this.elapsed * (this.summonSpinBoost ? 4.2 : 0.8)) * 0.25;
    this.summonOrbsGroup.rotation.y -= dt * 0.65 * spinMult;
    this.goldHaloGroup.rotation.z += dt * 0.2;

    if (this.summonFlashTimer > 0) {
      this.summonFlashTimer = Math.max(0, this.summonFlashTimer - dt * 1.15);
      const mat = this.summonFlashMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = this.summonFlashTimer * 0.88;
      const s = 1 + (1 - this.summonFlashTimer) * 2.4;
      this.summonFlashMesh.scale.setScalar(s);
    }

    for (let i = 0; i < this.skyCrystals.length; i++) {
      this.skyCrystals[i].rotation.y += dt * 1.1;
      this.skyCrystals[i].position.y = 5.8 + Math.sin(this.elapsed * 1.6 + i) * 0.4;
    }
    for (let i = 0; i < this.pedestalMounts.length; i++) {
      this.pedestalMounts[i].rotation.y += dt * 0.65;
    }

    const posAttr = this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < this.particleBaseY.length; i++) {
      posAttr.setY(
        i,
        this.particleBaseY[i] + Math.sin(this.elapsed * 0.9 + i * 0.37) * 1.2,
      );
    }
    posAttr.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenuBound);
    this.renderer.domElement.removeEventListener('wheel', this.onWheelBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    window.removeEventListener('resize', this.onResizeBound);
    this.character.dispose();
    for (const d of this.pedestalDisposers) d();
    for (const d of this.disposables) d.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
