import * as THREE from 'three';
import {
  BlockMaterialId,
  Collider,
  HERO_BLOCK,
  TimeOfDay,
} from './types';
import {
  createBlockTextureSet,
  createGroundTextures,
  ProceduralTextureSet,
} from './textures';

export interface BlockWorldHandle {
  group: THREE.Group;
  colliders: Collider[];
  pathCurve: THREE.CatmullRomCurve3;
  exitPos: THREE.Vector3;
  castlePos: THREE.Vector3;
  regenerateRoad: () => THREE.CatmullRomCurve3;
  setMapTheme: (mode: string) => THREE.CatmullRomCurve3;
  setCastleHp: (hp: number, maxHp: number) => void;
  pulseCastleHit: () => void;
  setBlockMaterial: (id: BlockMaterialId) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function createThemeFloorTexture(
  kind: 'concrete' | 'city' | 'sand',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  if (kind === 'concrete') {
    ctx.fillStyle = '#c5d2e3';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const a = 0.04 + Math.random() * 0.06;
      ctx.fillStyle = i % 2 === 0 ? `rgba(148,163,184,${a})` : `rgba(241,245,249,${a})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 24 + Math.random() * 44, 18 + Math.random() * 38);
    }
  } else if (kind === 'city') {
    ctx.fillStyle = '#6c7c91';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(30,41,59,0.22)';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(203,213,225,0.06)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 16, 16);
    }
  } else {
    ctx.fillStyle = '#e6c58b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(180,124,62,0.1)' : 'rgba(254,243,199,0.12)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * 512, Math.random() * 512, 26 + Math.random() * 36, 10 + Math.random() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRedBrickTex(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e2d7d0';
  ctx.fillRect(0, 0, 256, 128);
  const bw = 64;
  const bh = 32;
  for (let row = 0; row < 4; row++) {
    const off = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#b9382e' : '#a82f27';
      ctx.fillRect(col * bw + off + 3, row * bh + 3, bw - 6, bh - 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWoodenCrateTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c4c28';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#533018';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(236, 236);
  ctx.moveTo(236, 20);
  ctx.lineTo(20, 236);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSquareEasyRoad(): RoadLayoutResult {
  // Crisp square-cornered switchback matching the Easy Mode screenshot!
  const pts: Array<[number, number]> = [
    [-12.2, 11.4],
    [-12.2, 11.4],
    [-11.8, 11.4],
    [11.4, 11.4],
    [11.6, 11.4],
    [11.6, 11.0],
    [11.6, 5.4],
    [11.6, 5.0],
    [11.2, 5.0],
    [-10.2, 5.0],
    [-10.6, 5.0],
    [-10.6, 4.6],
    [-10.6, -1.0],
    [-10.6, -1.4],
    [-10.2, -1.4],
    [10.8, -1.4],
    [11.2, -1.4],
    [11.2, -1.8],
    [11.2, -8.2],
    [11.2, -8.6],
    [10.8, -8.6],
    [-11.4, -8.6],
    [-11.6, -8.6],
  ];
  const vectors = pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.02);
  return {
    curve,
    exitPos: new THREE.Vector3(-12.8, 0, 11.4),
    castlePos: new THREE.Vector3(-12.6, 0, -8.6),
    key: 'easy_warehouse_rect',
  };
}

interface RoadLayoutResult {
  curve: THREE.CatmullRomCurve3;
  exitPos: THREE.Vector3;
  castlePos: THREE.Vector3;
  key: string;
}

const ROAD_TEMPLATES: Array<{
  id: string;
  exit: [number, number];
  castle: [number, number];
  points: Array<[number, number]>;
}> = [
  {
    // Spiral coil wrapping outside-in toward a central castle
    id: 'spiral',
    exit: [-13.0, 12.6],
    castle: [2.1, 0.2],
    points: [
      [-12.1, 12.6],
      [-4.0, 12.8],
      [4.5, 12.4],
      [11.4, 12.0],
      [12.7, 9.0],
      [12.4, 2.0],
      [12.7, -5.5],
      [11.9, -11.4],
      [8.8, -12.5],
      [1.0, -12.2],
      [-6.8, -12.6],
      [-11.6, -11.6],
      [-12.6, -8.4],
      [-12.2, -1.2],
      [-12.5, 5.2],
      [-10.6, 7.6],
      [-4.4, 7.4],
      [2.8, 7.2],
      [7.0, 6.2],
      [7.4, 2.2],
      [7.2, -3.6],
      [5.8, -7.2],
      [1.2, -7.4],
      [-4.4, -7.0],
      [-6.9, -5.0],
      [-6.7, 0.2],
      [-5.1, 2.2],
      [-1.1, 2.0],
      [1.2, 0.6],
    ],
  },
  {
    // Tall north-south vertical canyons with wide rounded U-turns
    id: 'vertical_canyons',
    exit: [-12.4, -12.8],
    castle: [12.2, -12.6],
    points: [
      [-12.4, -11.9],
      [-12.8, -4.5],
      [-11.8, 3.8],
      [-12.2, 10.6],
      [-10.0, 12.6],
      [-6.8, 12.2],
      [-4.8, 9.6],
      [-5.4, 2.5],
      [-4.2, -5.5],
      [-4.8, -11.2],
      [-2.2, -12.6],
      [1.2, -12.3],
      [3.4, -9.8],
      [2.8, -3.0],
      [4.2, 4.6],
      [3.6, 10.8],
      [6.0, 12.6],
      [9.4, 12.4],
      [11.8, 10.2],
      [12.4, 3.4],
      [11.4, -4.6],
      [12.2, -11.6],
    ],
  },
  {
    // Diagonal organic river with asymmetric S-bends
    id: 'diagonal_river',
    exit: [-13.0, 11.6],
    castle: [12.7, -12.1],
    points: [
      [-12.1, 11.5],
      [-7.4, 12.3],
      [-4.4, 9.4],
      [-4.0, 5.8],
      [-6.8, 3.4],
      [-11.4, 1.4],
      [-12.2, -2.0],
      [-9.8, -5.6],
      [-4.8, -5.2],
      [-0.4, -1.6],
      [2.2, 3.0],
      [0.4, 8.2],
      [3.2, 12.0],
      [8.4, 12.0],
      [12.0, 9.2],
      [11.8, 4.2],
      [8.2, 0.8],
      [4.8, -2.6],
      [4.2, -7.2],
      [7.6, -10.8],
      [11.8, -12.0],
    ],
  },
  {
    // Twin bays with a dramatic central canyon dive
    id: 'twin_bays',
    exit: [-1.8, 12.8],
    castle: [4.9, 12.2],
    points: [
      [-2.7, 12.7],
      [-8.5, 12.4],
      [-12.4, 9.8],
      [-12.4, 3.8],
      [-10.8, -2.2],
      [-12.6, -8.2],
      [-10.2, -12.4],
      [-4.8, -12.6],
      [-1.6, -9.2],
      [-2.2, -2.6],
      [-1.4, 3.8],
      [1.0, 7.6],
      [4.8, 6.6],
      [6.0, 1.2],
      [5.2, -5.8],
      [6.4, -11.4],
      [10.2, -12.6],
      [12.6, -9.6],
      [12.2, -2.0],
      [12.6, 6.2],
      [10.4, 11.4],
      [5.8, 12.2],
    ],
  },
  {
    // Sweeping triple-lobe clover loops across the block
    id: 'clover_loops',
    exit: [-12.2, -9.8],
    castle: [12.2, -12.5],
    points: [
      [-12.2, -8.9],
      [-12.4, -1.8],
      [-12.2, 8.2],
      [-9.0, 12.4],
      [-3.8, 11.4],
      [-2.4, 5.8],
      [-4.4, 0.4],
      [-7.8, -2.8],
      [-6.8, -8.8],
      [-2.2, -12.4],
      [3.4, -11.6],
      [5.2, -6.4],
      [3.2, -0.8],
      [0.8, 4.2],
      [2.4, 10.2],
      [7.4, 12.6],
      [11.8, 9.6],
      [12.4, 2.2],
      [11.6, -5.8],
      [12.2, -11.6],
    ],
  },
  {
    // Grand circular outer amphitheater folding into an inner sanctuary
    id: 'amphitheater',
    exit: [-12.6, -6.0],
    castle: [2.4, 3.1],
    points: [
      [-12.5, -5.0],
      [-12.2, 3.2],
      [-9.2, 9.6],
      [-2.8, 12.4],
      [4.6, 12.0],
      [10.4, 8.2],
      [12.6, 1.4],
      [11.4, -5.8],
      [6.6, -10.8],
      [-0.6, -12.4],
      [-6.2, -10.0],
      [-7.0, -4.6],
      [-4.0, -0.2],
      [-5.8, 4.4],
      [-2.2, 7.8],
      [3.4, 7.2],
      [7.2, 3.2],
      [6.8, -2.8],
      [2.4, -6.4],
      [-1.4, -4.4],
      [1.0, -0.2],
      [2.2, 2.2],
    ],
  },
  {
    // Wide east-west switchback terraces spanning the whole arena
    id: 'horizontal_switchbacks',
    exit: [-12.6, -12.0],
    castle: [12.4, 12.2],
    points: [
      [-11.8, -12.0],
      [-2.5, -12.2],
      [7.8, -11.8],
      [12.2, -9.8],
      [11.8, -6.2],
      [6.4, -5.0],
      [-4.2, -5.4],
      [-11.4, -4.0],
      [-12.4, -0.8],
      [-9.6, 2.0],
      [0.4, 1.8],
      [9.2, 2.4],
      [12.4, 4.8],
      [10.8, 7.8],
      [2.2, 7.6],
      [-7.8, 8.2],
      [-12.0, 10.6],
      [-8.4, 12.5],
      [2.8, 12.4],
      [11.5, 12.2],
    ],
  },
  {
    // Sweeping giant S-wave wrapping around wide corner pockets
    id: 'figure_s_wave',
    exit: [-12.4, 11.4],
    castle: [12.4, -11.4],
    points: [
      [-11.6, 11.4],
      [-5.2, 12.4],
      [4.2, 11.8],
      [11.2, 9.6],
      [12.4, 5.2],
      [8.6, 2.0],
      [1.8, 3.8],
      [-5.8, 4.8],
      [-11.8, 2.4],
      [-12.2, -2.4],
      [-7.2, -5.2],
      [0.4, -3.2],
      [7.8, -1.8],
      [12.2, -4.8],
      [11.8, -10.8],
      [12.0, -11.0],
    ],
  },
  {
    // Sharp geometric fortress battlements along north and south edges
    id: 'zigzag_fortress',
    exit: [-12.6, 0.2],
    castle: [12.4, 0.0],
    points: [
      [-11.8, 0.2],
      [-11.6, -9.8],
      [-7.8, -12.4],
      [-5.2, -10.2],
      [-5.4, -2.2],
      [-3.4, 8.8],
      [-0.6, 12.2],
      [2.2, 9.2],
      [1.8, -2.0],
      [2.6, -10.2],
      [5.4, -12.4],
      [8.4, -10.0],
      [8.2, 1.4],
      [9.4, 10.2],
      [12.2, 10.0],
      [12.4, 1.0],
    ],
  },
  {
    // Giant horseshoe wrapping around a lush central island plateau
    id: 'horseshoe_island',
    exit: [-4.6, 12.6],
    castle: [4.6, 12.6],
    points: [
      [-5.4, 11.8],
      [-11.0, 11.2],
      [-12.5, 5.6],
      [-12.2, -3.4],
      [-10.6, -10.8],
      [-3.2, -12.6],
      [4.2, -12.5],
      [10.8, -10.6],
      [12.5, -3.6],
      [12.0, 5.4],
      [9.8, 9.4],
      [5.8, 7.2],
      [6.4, -1.8],
      [5.6, -7.2],
      [0.0, -8.2],
      [-5.8, -7.0],
      [-6.4, -1.2],
      [-5.6, 6.2],
      [-1.0, 8.4],
      [3.6, 8.8],
      [4.6, 11.8],
    ],
  },
  {
    // Four corner mini-loops spiraling into the central arena
    id: 'corner_labyrinth',
    exit: [-12.2, -12.0],
    castle: [0.0, 0.4],
    points: [
      [-11.2, -12.0],
      [-6.8, -12.2],
      [-6.4, -8.0],
      [-11.6, -7.2],
      [-12.4, -1.8],
      [-12.0, 7.2],
      [-11.6, 11.8],
      [-6.4, 12.2],
      [-5.8, 7.4],
      [-1.2, 7.0],
      [4.6, 7.8],
      [5.6, 12.0],
      [11.4, 11.6],
      [12.2, 6.2],
      [11.8, -3.2],
      [11.4, -11.4],
      [5.8, -12.0],
      [4.8, -6.8],
      [-1.2, -6.0],
      [-5.2, -2.0],
      [-2.8, 2.2],
      [0.0, 0.6],
    ],
  },
  {
    // Narrow hourglass central choke flanked by two grand outer loops
    id: 'hourglass_gorge',
    exit: [-12.4, -8.4],
    castle: [12.4, 8.4],
    points: [
      [-11.6, -8.6],
      [-11.8, -1.4],
      [-11.8, 8.8],
      [-8.4, 12.2],
      [-4.0, 10.8],
      [-3.4, 4.2],
      [-0.8, 0.2],
      [-4.2, -4.4],
      [-5.2, -11.2],
      [-0.4, -12.5],
      [4.8, -11.2],
      [5.4, -4.8],
      [1.8, 0.2],
      [4.8, 4.6],
      [5.2, 11.0],
      [9.4, 12.2],
      [12.2, 9.2],
    ],
  },
  {
    // Royal crown silhouette with 3 tall peaks and broad southern road
    id: 'crown_pass',
    exit: [-12.4, 8.4],
    castle: [12.4, 8.4],
    points: [
      [-11.8, 8.4],
      [-11.8, -3.2],
      [-10.4, -11.8],
      [-7.2, -9.8],
      [-5.4, -1.4],
      [-2.8, -4.2],
      [0.0, -12.2],
      [2.8, -4.2],
      [5.4, -1.4],
      [7.2, -9.8],
      [10.4, -11.8],
      [11.8, -3.2],
      [11.8, 6.2],
      [7.6, 12.0],
      [0.0, 12.4],
      [-6.8, 12.0],
      [-6.6, 6.4],
      [0.0, 6.2],
      [6.4, 6.4],
      [11.6, 8.4],
    ],
  },
  {
    // Diagonal mountain switchbacks curving into delta flats
    id: 'serpent_delta',
    exit: [0.0, -12.6],
    castle: [0.0, 12.6],
    points: [
      [-0.8, -12.0],
      [-9.8, -11.4],
      [-12.4, -7.8],
      [-8.2, -4.4],
      [-1.4, -6.2],
      [6.4, -8.8],
      [11.8, -6.6],
      [11.4, -2.0],
      [4.4, -0.4],
      [-4.8, 0.2],
      [-11.6, 1.8],
      [-12.0, 6.4],
      [-6.4, 8.4],
      [1.8, 6.2],
      [9.4, 4.6],
      [12.2, 8.2],
      [8.8, 11.8],
      [1.0, 12.4],
    ],
  },
];

// Non-repeating shuffle bag so players see a fresh different road every match
let roadBag: number[] = [];

function nextTemplateIndex(excludeTemplateId?: string): number {
  if (roadBag.length === 0) {
    roadBag = ROAD_TEMPLATES.map((_, i) => i);
    for (let i = roadBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roadBag[i], roadBag[j]] = [roadBag[j], roadBag[i]];
    }
    // Avoid immediate repeat across bag boundaries
    if (
      excludeTemplateId &&
      roadBag.length > 1 &&
      ROAD_TEMPLATES[roadBag[roadBag.length - 1]].id === excludeTemplateId
    ) {
      [roadBag[0], roadBag[roadBag.length - 1]] = [
        roadBag[roadBag.length - 1],
        roadBag[0],
      ];
    }
  }
  return roadBag.pop() ?? 0;
}

function generateRoadLayout(excludeKey?: string): RoadLayoutResult {
  const prevId = excludeKey ? excludeKey.replace(/_-?1_-?1$/, '') : undefined;
  const tIdx = nextTemplateIndex(prevId);
  const flipX = Math.random() < 0.5 ? 1 : -1;
  const flipZ = Math.random() < 0.5 ? 1 : -1;
  const tpl = ROAD_TEMPLATES[tIdx];
  const key = `${tpl.id}_${flipX}_${flipZ}`;
  const exitPos = new THREE.Vector3(tpl.exit[0] * flipX, 0, tpl.exit[1] * flipZ);
  const castlePos = new THREE.Vector3(tpl.castle[0] * flipX, 0, tpl.castle[1] * flipZ);
  const pathPoints = tpl.points.map(
    ([px, pz]) => new THREE.Vector3(px * flipX, 0, pz * flipZ),
  );
  const curve = new THREE.CatmullRomCurve3(pathPoints, false, 'centripetal', 0.45);
  return { curve, exitPos, castlePos, key };
}

function drawHealthBar(
  canvas: HTMLCanvasElement,
  hp: number,
  maxHp: number,
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  const bx = 18;
  const by = 40;
  const bw = w - 36;
  const bh = 32;
  const r = 10;

  ctx.fillStyle = 'rgba(15, 23, 34, 0.9)';
  ctx.beginPath();
  ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, r + 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, r - 2);
  ctx.fill();

  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (ratio > 0.5) {
      grad.addColorStop(0, '#4ade80');
      grad.addColorStop(1, '#16a34a');
    } else if (ratio > 0.25) {
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(1, '#d97706');
    } else {
      grad.addColorStop(0, '#f87171');
      grad.addColorStop(1, '#dc2626');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, Math.max(6, (bw - 4) * ratio), bh - 4, r - 3);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(bx + 8, by + 4, Math.max(0, (bw - 16) * ratio), 5);
  }

  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(15, 23, 34, 0.92)';
  const label = `${Math.max(0, Math.ceil(hp))} HP`;
  ctx.strokeText(label, w / 2, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, w / 2, 22);
}

/** Generate a crisp dynamic HP billboard sprite texture floating over the small castle */
function createHealthBarTexture(
  hp: number,
  maxHp: number,
  maxAnisotropy: number,
): { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  drawHealthBar(canvas, hp, maxHp);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return { canvas, tex };
}

/** Procedural crushed gravel (szuter) path texture with multi-toned angular pebbles & compacted dust ruts */
function createPathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  // Compacted dusty grey-brown gravel bed
  ctx.fillStyle = '#8b867b';
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Subtle dusty center-road tonal patches and slight tire ruts
  for (let i = 0; i < 60; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 16 + rand() * 30;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
    grad.addColorStop(
      0,
      rand() > 0.5 ? 'rgba(118,113,103,0.34)' : 'rgba(166,160,148,0.28)',
    );
    grad.addColorStop(1, 'rgba(139,134,123,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint longitudinal dust tracks along U (road width is V)
  ctx.fillStyle = 'rgba(182, 176, 162, 0.16)';
  ctx.fillRect(0, size * 0.24, size, size * 0.14);
  ctx.fillRect(0, size * 0.62, size, size * 0.14);

  // Coarse & medium angular crushed stone chips (szuter) with crisp shadows
  const stoneColors = [
    '#d2cec4', // light limestone chip
    '#b5b0a5', // pale grey gravel
    '#9a958b', // medium granite
    '#7c7972', // dark slate
    '#63615c', // charcoal basalt
    '#a69885', // warm sand pebble
    '#867d70', // earthy brown grit
  ];

  // Tile-wrapping draw helper so texture edges are seamless
  const drawChip = (x: number, y: number, r: number, color: string, sides: number, rot: number) => {
    // Drop shadow for 3D pebble relief
    ctx.fillStyle = 'rgba(42, 39, 34, 0.36)';
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = rot + (s / sides) * Math.PI * 2;
      const rad = r * (0.72 + (s % 2) * 0.34);
      const sx = x + 1.2 + Math.cos(ang) * rad;
      const sy = y + 1.3 + Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();

    // Main angular stone body
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = rot + (s / sides) * Math.PI * 2;
      const rad = r * (0.72 + (s % 2) * 0.34);
      const sx = x + Math.cos(ang) * rad;
      const sy = y + Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  };

  // Medium gravel stones (~520 stones)
  for (let i = 0; i < 520; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2.6 + rand() * 4.4;
    const sides = 5 + Math.floor(rand() * 3);
    const rot = rand() * Math.PI * 2;
    const color = stoneColors[Math.floor(rand() * stoneColors.length)];
    drawChip(x, y, r, color, sides, rot);
    if (x < r * 2) drawChip(x + size, y, r, color, sides, rot);
    if (x > size - r * 2) drawChip(x - size, y, r, color, sides, rot);
    if (y < r * 2) drawChip(x, y + size, r, color, sides, rot);
    if (y > size - r * 2) drawChip(x, y - size, r, color, sides, rot);
  }

  // Fine mineral grit & dust speckles
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = rand() > 0.72 ? 2 : 1.2;
    ctx.fillStyle =
      rand() > 0.52 ? 'rgba(232,228,218,0.34)' : 'rgba(54,50,45,0.34)';
    ctx.fillRect(x, y, sz, sz);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Build a flat extruded ribbon mesh following a 2D Catmull-Rom curve on the block top */
function buildWindingPathGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  let accumLen = 0;
  let prevX = 0;
  let prevZ = 0;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, pt);
    curve.getTangent(t, tan);
    tan.y = 0;
    tan.normalize();

    if (i > 0) {
      accumLen += Math.hypot(pt.x - prevX, pt.z - prevZ);
    }
    prevX = pt.x;
    prevZ = pt.z;

    side.set(-tan.z, 0, tan.x).normalize();

    const lx = pt.x + side.x * halfWidth;
    const lz = pt.z + side.z * halfWidth;
    const rx = pt.x - side.x * halfWidth;
    const rz = pt.z - side.z * halfWidth;

    positions.push(lx, 0, lz, rx, 0, rz);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, accumLen * 0.45, 1, accumLen * 0.45);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Build the blocked exit doorway/gate at the start of the winding path (cannot be entered) */
function buildBlockedExit(
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'blocked-exit';

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x737982,
    roughness: 0.9,
    metalness: 0.05,
  });
  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a8,
    roughness: 0.85,
    metalness: 0.04,
  });
  const woodDoorMat = new THREE.MeshStandardMaterial({
    color: 0x4f3524,
    roughness: 0.82,
    metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.42,
    metalness: 0.82,
  });

  const pillarGeo = new THREE.BoxGeometry(0.28, 1.55, 0.46);
  const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
  leftPillar.position.set(-0.56, 0.775, 0);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;
  g.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rightPillar.position.set(0.56, 0.775, 0);
  rightPillar.castShadow = true;
  rightPillar.receiveShadow = true;
  g.add(rightPillar);

  const lintelGeo = new THREE.BoxGeometry(1.56, 0.28, 0.54);
  const lintel = new THREE.Mesh(lintelGeo, trimStoneMat);
  lintel.position.set(0, 1.62, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  g.add(lintel);

  const capGeo = new THREE.BoxGeometry(1.36, 0.14, 0.42);
  const cap = new THREE.Mesh(capGeo, stoneMat);
  cap.position.set(0, 1.82, 0);
  cap.castShadow = true;
  g.add(cap);

  // Solid sealed wooden door slab so visually it clearly cannot be entered
  const doorGeo = new THREE.BoxGeometry(0.86, 1.48, 0.22);
  const door = new THREE.Mesh(doorGeo, woodDoorMat);
  door.position.set(0, 0.74, -0.02);
  door.castShadow = true;
  door.receiveShadow = true;
  g.add(door);

  // Heavy iron lock bars & cross-brace sealing the exit
  const barHGeo = new THREE.BoxGeometry(0.92, 0.08, 0.28);
  const topBar = new THREE.Mesh(barHGeo, ironMat);
  topBar.position.set(0, 1.05, 0.01);
  const botBar = new THREE.Mesh(barHGeo, ironMat);
  botBar.position.set(0, 0.45, 0.01);
  g.add(topBar, botBar);

  const barDiagGeo = new THREE.BoxGeometry(1.06, 0.075, 0.31);
  const diag1 = new THREE.Mesh(barDiagGeo, ironMat);
  diag1.position.set(0, 0.75, 0.02);
  diag1.rotation.z = 0.58;
  const diag2 = new THREE.Mesh(barDiagGeo, ironMat);
  diag2.position.set(0, 0.75, 0.02);
  diag2.rotation.z = -0.58;
  g.add(diag1, diag2);

  // Vertical iron portcullis rods
  const rodGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.46, 8);
  for (let i = -2; i <= 2; i++) {
    const rod = new THREE.Mesh(rodGeo, ironMat);
    rod.position.set(i * 0.17, 0.74, 0.12);
    g.add(rod);
  }

  // Subtle base threshold step
  const threshGeo = new THREE.BoxGeometry(1.52, 0.06, 0.64);
  const thresh = new THREE.Mesh(threshGeo, trimStoneMat);
  thresh.position.set(0, 0.03, 0);
  thresh.receiveShadow = true;
  g.add(thresh);

  disposables.push(
    stoneMat,
    trimStoneMat,
    woodDoorMat,
    ironMat,
    pillarGeo,
    lintelGeo,
    capGeo,
    doorGeo,
    barHGeo,
    barDiagGeo,
    rodGeo,
    threshGeo,
  );

  return g;
}

/** Build the small miniature Castle (1.5m footprint) at the end of the winding path */
function buildSmallCastle(
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
): {
  group: THREE.Group;
  flag: THREE.Mesh;
  wallMat: THREE.MeshStandardMaterial;
  hpCanvas: HTMLCanvasElement;
  hpTex: THREE.CanvasTexture;
} {
  const g = new THREE.Group();
  g.name = 'small-castle';

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c5,
    roughness: 0.88,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xa69f92,
    roughness: 0.9,
    metalness: 0.03,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x3b5c7d, // Slate blue castle turret roofs
    roughness: 0.62,
    metalness: 0.08,
  });
  const gateMat = new THREE.MeshStandardMaterial({
    color: 0x3a2a20,
    roughness: 0.8,
    metalness: 0.1,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.4,
    metalness: 0.82,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xc94a38,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  // Stone plinth foundation
  const baseGeo = new THREE.BoxGeometry(1.52, 0.14, 1.52);
  const base = new THREE.Mesh(baseGeo, trimMat);
  base.position.y = 0.07;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Main keep walls
  const keepGeo = new THREE.BoxGeometry(1.22, 0.92, 1.22);
  const keep = new THREE.Mesh(keepGeo, wallMat);
  keep.position.y = 0.56;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  // Central inner tall tower
  const centerTowerGeo = new THREE.BoxGeometry(0.62, 0.72, 0.62);
  const centerTower = new THREE.Mesh(centerTowerGeo, wallMat);
  centerTower.position.y = 1.26;
  centerTower.castShadow = true;
  centerTower.receiveShadow = true;
  g.add(centerTower);

  const centerRoofGeo = new THREE.ConeGeometry(0.5, 0.56, 4);
  const centerRoof = new THREE.Mesh(centerRoofGeo, roofMat);
  centerRoof.position.y = 1.88;
  centerRoof.rotation.y = Math.PI / 4;
  centerRoof.castShadow = true;
  g.add(centerRoof);

  // Tiny flag pole & pennant on top of central spire
  const poleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6);
  const pole = new THREE.Mesh(poleGeo, ironMat);
  pole.position.y = 2.28;
  g.add(pole);

  const flagGeo = new THREE.PlaneGeometry(0.32, 0.16);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0.16, 2.4, 0);
  g.add(flag);

  // 4 corner cylindrical turrets with conical roofs
  const turretGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.22, 12);
  const turretCapGeo = new THREE.BoxGeometry(0.46, 0.08, 0.46);
  const roofGeo = new THREE.ConeGeometry(0.29, 0.46, 12);
  const offsets: [number, number][] = [
    [-0.58, -0.58],
    [0.58, -0.58],
    [-0.58, 0.58],
    [0.58, 0.58],
  ];
  for (const [ox, oz] of offsets) {
    const t = new THREE.Mesh(turretGeo, wallMat);
    t.position.set(ox, 0.68, oz);
    t.castShadow = true;
    t.receiveShadow = true;
    g.add(t);

    const cap = new THREE.Mesh(turretCapGeo, trimMat);
    cap.position.set(ox, 1.28, oz);
    g.add(cap);

    const rf = new THREE.Mesh(roofGeo, roofMat);
    rf.position.set(ox, 1.54, oz);
    rf.castShadow = true;
    g.add(rf);
  }

  // Battlement merlons around upper wall perimeter
  const merlonGeo = new THREE.BoxGeometry(0.16, 0.14, 0.14);
  for (const s of [-0.28, 0, 0.28]) {
    for (const face of [-0.56, 0.56]) {
      const mx = new THREE.Mesh(merlonGeo, trimMat);
      mx.position.set(s, 1.09, face);
      g.add(mx);
      const mz = new THREE.Mesh(merlonGeo, trimMat);
      mz.position.set(face, 1.09, s);
      g.add(mz);
    }
  }

  // Sealed miniature arched gate facing +Z / player approach (solidly barred)
  const gateFrameGeo = new THREE.BoxGeometry(0.46, 0.56, 0.14);
  const gateFrame = new THREE.Mesh(gateFrameGeo, trimMat);
  gateFrame.position.set(0, 0.36, 0.61);
  g.add(gateFrame);

  const gateDoorGeo = new THREE.BoxGeometry(0.32, 0.46, 0.16);
  const gateDoor = new THREE.Mesh(gateDoorGeo, gateMat);
  gateDoor.position.set(0, 0.32, 0.62);
  g.add(gateDoor);

  const barGeo = new THREE.BoxGeometry(0.36, 0.045, 0.19);
  const bar1 = new THREE.Mesh(barGeo, ironMat);
  bar1.position.set(0, 0.4, 0.63);
  const bar2 = new THREE.Mesh(barGeo, ironMat);
  bar2.position.set(0, 0.24, 0.63);
  g.add(bar1, bar2);

  // Floating 200 HP health bar billboard right above the small castle
  const { canvas: hpCanvas, tex: hpTex } = createHealthBarTexture(
    200,
    200,
    maxAnisotropy,
  );
  const hpMat = new THREE.SpriteMaterial({
    map: hpTex,
    transparent: true,
    depthTest: false,
  });
  const hpSprite = new THREE.Sprite(hpMat);
  hpSprite.scale.set(2.3, 0.69, 1);
  hpSprite.position.set(0, 2.98, 0);
  hpSprite.renderOrder = 20;
  g.add(hpSprite);

  disposables.push(
    wallMat,
    trimMat,
    roofMat,
    gateMat,
    ironMat,
    flagMat,
    baseGeo,
    keepGeo,
    centerTowerGeo,
    centerRoofGeo,
    poleGeo,
    flagGeo,
    turretGeo,
    turretCapGeo,
    roofGeo,
    merlonGeo,
    gateFrameGeo,
    gateDoorGeo,
    barGeo,
    hpTex,
    hpMat,
  );

  return { group: g, flag, wallMat, hpCanvas, hpTex };
}

export function buildBlockWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  initialMaterial: BlockMaterialId,
  _initialTime: TimeOfDay,
): BlockWorldHandle {
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const disposables: Array<{ dispose: () => void }> = [];

  const textureSet: ProceduralTextureSet = createBlockTextureSet(
    initialMaterial,
    maxAnisotropy,
  );

  const blockMat = new THREE.MeshPhysicalMaterial({
    map: textureSet.map,
    bumpMap: textureSet.bumpMap,
    bumpScale: 0.025,
    roughnessMap: textureSet.roughnessMap,
    roughness: textureSet.baseRoughness,
    metalness: textureSet.metalness,
    clearcoat: textureSet.clearcoat,
    clearcoatRoughness: textureSet.clearcoatRoughness,
  });
  disposables.push(blockMat);

  // --- Daylight Three-Point Rig ---
  const sunLight = new THREE.DirectionalLight(0xfff3dc, 2.35);
  sunLight.position.set(16, 26, 14);
  sunLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 110;
    const d = 36;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0xc2def7, 0x7a8066, 1.05);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x8fb8e6, 0.72);
  rimLight.position.set(-16, 12, -18);
  scene.add(rimLight);

  // --- Gradient Sky Dome ---
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x5c8fc4) },
    uMidColor: { value: new THREE.Color(0xa3c4df) },
    uHorizonColor: { value: new THREE.Color(0xe3ecf2) },
    uSunDir: { value: new THREE.Vector3(16, 26, 14).normalize() },
    uDiscColor: { value: new THREE.Color(0xfff8e6) },
  };
  const skyGeo = new THREE.SphereGeometry(200, 32, 18);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uDiscColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.32, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uDiscColor * pow(sunAmt, 36.0) * 0.25;
        col += uDiscColor * smoothstep(0.996, 0.9992, sunAmt) * 0.6;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);
  disposables.push(skyGeo, skyMat);

  scene.fog = new THREE.FogExp2(0xdce7ef, 0.004);

  // --- Clean Open Horizon Ground ---
  const groundTex = createGroundTextures(maxAnisotropy);
  const groundGeo = new THREE.CircleGeometry(175, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    roughnessMap: groundTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);
  disposables.push(groundTex, groundGeo, groundMat);

  // --- SQUARE KLOCEK (10 x 1.45 x 10) ---
  const blockGeo = new THREE.BoxGeometry(
    HERO_BLOCK.width,
    HERO_BLOCK.height,
    HERO_BLOCK.depth,
  );
  const pos = blockGeo.attributes.position;
  const norm = blockGeo.attributes.normal;
  const uv = blockGeo.attributes.uv;
  const uvScale = 0.14;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, px * uvScale, pz * uvScale);
    } else if (nx >= nz) {
      uv.setXY(i, pz * uvScale, py * uvScale);
    } else {
      uv.setXY(i, px * uvScale, py * uvScale);
    }
  }
  uv.needsUpdate = true;

  const blockMesh = new THREE.Mesh(blockGeo, blockMat);
  blockMesh.name = 'hero-klocek';
  blockMesh.position.y = HERO_BLOCK.height / 2;
  blockMesh.castShadow = true;
  blockMesh.receiveShadow = true;
  group.add(blockMesh);
  disposables.push(blockGeo);

  colliders.push({
    kind: 'box',
    id: 'hero-block',
    minX: -HERO_BLOCK.halfW,
    maxX: HERO_BLOCK.halfW,
    minY: 0,
    maxY: HERO_BLOCK.height,
    minZ: -HERO_BLOCK.halfD,
    maxZ: HERO_BLOCK.halfD,
    surface: initialMaterial,
  });

  // --- VARIED WINDING GRAVEL (SZUTER) PATH SHAPES (14 templates × 4 orientations = 56 unique layouts) ---
  let roadState = generateRoadLayout();
  let pathCurve = roadState.curve;
  const exitPos = roadState.exitPos.clone();
  const castlePos = roadState.castlePos.clone();

  const pathTex = createPathTexture(maxAnisotropy);
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0x57524a,
    roughness: 0.98,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pathMat = new THREE.MeshStandardMaterial({
    map: pathTex,
    roughness: 0.97,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(pathTex, borderMat, pathMat);

  let borderGeo = buildWindingPathGeometry(pathCurve, 420, 0.78);
  const borderMesh = new THREE.Mesh(borderGeo, borderMat);
  borderMesh.position.y = HERO_BLOCK.height + 0.008;
  borderMesh.receiveShadow = true;
  group.add(borderMesh);

  let pathGeo = buildWindingPathGeometry(pathCurve, 420, 0.65);
  const pathMesh = new THREE.Mesh(pathGeo, pathMat);
  pathMesh.position.y = HERO_BLOCK.height + 0.016;
  pathMesh.receiveShadow = true;
  group.add(pathMesh);

  // --- BLOCKED EXIT GATE AT START OF PATH (Solid — cannot enter!) ---
  const exitGroup = buildBlockedExit(disposables);
  group.add(exitGroup);

  const exitCollider: Collider = {
    kind: 'box',
    id: 'blocked-exit',
    minX: exitPos.x - 0.8,
    maxX: exitPos.x + 0.8,
    minY: HERO_BLOCK.height,
    maxY: HERO_BLOCK.height + 2.6,
    minZ: exitPos.z - 0.8,
    maxZ: exitPos.z + 0.8,
    surface: 'stone',
  };
  colliders.push(exitCollider);

  // --- SMALL 200 HP CASTLE AT END OF PATH (Solid — cannot enter!) ---
  const {
    group: castleGroup,
    flag: castleFlag,
    wallMat: castleWallMat,
    hpCanvas: castleHpCanvas,
    hpTex: castleHpTex,
  } = buildSmallCastle(maxAnisotropy, disposables);
  group.add(castleGroup);

  const castleCollider: Collider = {
    kind: 'box',
    id: 'small-castle',
    minX: castlePos.x - 0.82,
    maxX: castlePos.x + 0.82,
    minY: HERO_BLOCK.height,
    maxY: HERO_BLOCK.height + 2.8,
    minZ: castlePos.z - 0.82,
    maxZ: castlePos.z + 0.82,
    surface: 'stone',
  };
  colliders.push(castleCollider);

  const syncEndpoints = () => {
    const startTan = pathCurve.getTangentAt(0);
    const endTan = pathCurve.getTangentAt(1);
    const exitYaw = Math.atan2(startTan.x, startTan.z);
    const castleYaw = Math.atan2(-endTan.x, -endTan.z);

    exitGroup.position.set(exitPos.x, HERO_BLOCK.height, exitPos.z);
    exitGroup.rotation.y = exitYaw;
    const exitWideX = Math.abs(Math.cos(exitYaw)) > 0.5;
    exitCollider.minX = exitPos.x - (exitWideX ? 0.82 : 0.42);
    exitCollider.maxX = exitPos.x + (exitWideX ? 0.82 : 0.42);
    exitCollider.minZ = exitPos.z - (exitWideX ? 0.42 : 0.82);
    exitCollider.maxZ = exitPos.z + (exitWideX ? 0.42 : 0.82);

    castleGroup.position.set(castlePos.x, HERO_BLOCK.height, castlePos.z);
    castleGroup.rotation.y = castleYaw;
    castleCollider.minX = castlePos.x - 0.82;
    castleCollider.maxX = castlePos.x + 0.82;
    castleCollider.minZ = castlePos.z - 0.82;
    castleCollider.maxZ = castlePos.z + 0.82;
  };
  syncEndpoints();

  scene.add(group);

  // --- THEMED ARENA PERIMETER PROPS (placed outside walkable deck) ---
  const concreteFloorTex = createThemeFloorTexture('concrete', maxAnisotropy);
  const cityFloorTex = createThemeFloorTexture('city', maxAnisotropy);
  const sandFloorTex = createThemeFloorTexture('sand', maxAnisotropy);
  const redBrickTex = createRedBrickTex(maxAnisotropy);
  const crateTex = createWoodenCrateTex();
  disposables.push(concreteFloorTex, cityFloorTex, sandFloorTex, redBrickTex, crateTex);

  const easyMatConcrete = new THREE.MeshPhysicalMaterial({ map: concreteFloorTex, roughness: 0.85, metalness: 0.04 });
  const cityFloorMat = new THREE.MeshPhysicalMaterial({ map: cityFloorTex, roughness: 0.82, metalness: 0.1 });
  const desertFloorMat = new THREE.MeshPhysicalMaterial({ map: sandFloorTex, roughness: 0.94, metalness: 0.0 });
  const brickWallMat = new THREE.MeshStandardMaterial({ map: redBrickTex, roughness: 0.88 });
  const upperWallMat = new THREE.MeshStandardMaterial({ color: 0xc2d3e8, roughness: 0.78 });
  const plywoodMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.9 });
  const dumpsterGreenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65, metalness: 0.2 });
  const dumpsterBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48, metalness: 0.1 });
  const fireRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.85 });
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0xb4733c, roughness: 0.9 });
  const darkCrackMat = new THREE.MeshBasicMaterial({ color: 0x0b0f17 });
  const vendingGlowMat = new THREE.MeshBasicMaterial({ color: 0xeef6ff });
  disposables.push(
    easyMatConcrete,
    cityFloorMat,
    desertFloorMat,
    brickWallMat,
    upperWallMat,
    plywoodMat,
    dumpsterGreenMat,
    dumpsterBlueMat,
    fireRedMat,
    crateMat,
    fenceWoodMat,
    darkCrackMat,
    vendingGlowMat,
  );

  // 1) EASY / CAMERAMAN HQ WAREHOUSE PERIMETER
  const easyArenaGroup = new THREE.Group();
  easyArenaGroup.visible = false;
  const backUpper = new THREE.Mesh(new THREE.BoxGeometry(36, 7.2, 1.4), upperWallMat);
  backUpper.position.set(0, HERO_BLOCK.height + 3.6, -16.8);
  const backBrick = new THREE.Mesh(new THREE.BoxGeometry(36, 2.5, 1.5), brickWallMat);
  backBrick.position.set(0, HERO_BLOCK.height + 1.25, -16.72);
  // Boarded plywood windows along north wall
  for (const wx of [-10.5, 0, 10.5]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.7, 0.25), plywoodMat);
    win.position.set(wx, HERO_BLOCK.height + 3.85, -16.05);
    easyArenaGroup.add(win);
  }
  // Jagged dark hole/crack decal on back concrete wall
  const holeA = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.2), darkCrackMat);
  holeA.position.set(0.2, HERO_BLOCK.height + 2.9, -16.0);
  holeA.rotation.z = 0.35;
  const holeB = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.2), darkCrackMat);
  holeB.position.set(0.65, HERO_BLOCK.height + 2.55, -16.0);
  holeB.rotation.z = -0.45;
  // Dark green industrial dumpster with bright blue lid
  const dumpster = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 1.8), dumpsterGreenMat);
  dumpster.position.set(-4.8, HERO_BLOCK.height + 0.82, -15.1);
  const dLid = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.25, 1.9), dumpsterBlueMat);
  dLid.position.set(-4.8, HERO_BLOCK.height + 1.72, -15.1);
  // Red fire extinguisher box + black vertical conduit pipe
  const fireBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.55, 0.45), fireRedMat);
  fireBox.position.set(8.2, HERO_BLOCK.height + 1.15, -15.8);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.2, 6), darkCrackMat);
  pipe.position.set(9.1, HERO_BLOCK.height + 3.6, -15.95);
  // West wall + wooden crate + glowing white vending box
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 34), brickWallMat);
  leftWall.position.set(-16.8, HERO_BLOCK.height + 3.1, 0);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, 2.1), crateMat);
  crate.position.set(-15.0, HERO_BLOCK.height + 1.0, 4.4);
  const vending = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 1.7), upperWallMat);
  vending.position.set(-15.3, HERO_BLOCK.height + 1.2, -3.6);
  const vendScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.8), vendingGlowMat);
  vendScreen.rotation.y = Math.PI / 2;
  vendScreen.position.set(-14.68, HERO_BLOCK.height + 1.4, -3.6);
  // Broken wooden fence on East side
  const fencePost1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.8, 0.32), fenceWoodMat);
  fencePost1.position.set(15.6, HERO_BLOCK.height + 1.4, -9.2);
  const fencePost2 = fencePost1.clone();
  fencePost2.position.z = -5.4;
  for (let p = 0; p < 3; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 3.8), fenceWoodMat);
    plank.position.set(15.6, HERO_BLOCK.height + 0.7 + p * 0.72, -7.3);
    plank.rotation.x = p === 1 ? 0.14 : -0.05;
    easyArenaGroup.add(plank);
  }
  easyArenaGroup.add(backUpper, backBrick, holeA, holeB, dumpster, dLid, fireBox, pipe, leftWall, crate, vending, vendScreen, fencePost1, fencePost2);
  group.add(easyArenaGroup);

  // 2) TOILET CITY (Medium / Extreme) PERIMETER
  const cityArenaGroup = new THREE.Group();
  cityArenaGroup.visible = false;
  const cityTowerMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
  const cityGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const garageDoorMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  disposables.push(cityTowerMat, cityGlassMat, garageDoorMat);
  for (const [bx, bh, bz] of [
    [-13.5, 9.5, -18.5],
    [-4.5, 12.0, -19.2],
    [5.5, 8.2, -18.5],
    [13.5, 11.2, -18.8],
    [-18.8, 9.0, -6.5],
    [-18.8, 7.6, 5.5],
    [18.8, 10.0, -4.5],
  ]) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(6.2, bh, 4.4), cityTowerMat);
    tw.position.set(bx, HERO_BLOCK.height + bh / 2, bz);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.55, 4.5), cityGlassMat);
    stripe.position.set(bx, HERO_BLOCK.height + bh * 0.65, bz);
    cityArenaGroup.add(tw, stripe);
  }
  for (const rx of [-7.5, -1.5, 4.5]) {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.4), garageDoorMat);
    shutter.position.set(rx, HERO_BLOCK.height + 1.1, -16.1);
    cityArenaGroup.add(shutter);
  }
  group.add(cityArenaGroup);

  // 3) DESERT (Hard / Impossible) PERIMETER
  const desertArenaGroup = new THREE.Group();
  desertArenaGroup.visible = false;
  const mesaMat = new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.94 });
  const cactusGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 });
  const saloonMat = new THREE.MeshStandardMaterial({ color: 0x7c4338, roughness: 0.88 });
  const scaffOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, metalness: 0.3 });
  disposables.push(mesaMat, cactusGreenMat, saloonMat, scaffOrangeMat);
  for (const [mx, mw, mh, mz] of [
    [-12.5, 9.5, 4.5, -19.0],
    [0, 12.0, 5.6, -19.6],
    [12.5, 9.5, 4.2, -19.0],
    [-19.2, 4.5, 4.8, -4.0],
    [19.2, 4.5, 4.2, 3.0],
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, 5.2), mesaMat);
    m.position.set(mx, HERO_BLOCK.height + mh / 2, mz);
    desertArenaGroup.add(m);
  }
  // Brown western saloon + blue-grey office + orange scaffolding + green cacti
  const dSaloon = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 3.6), saloonMat);
  dSaloon.position.set(-4.2, HERO_BLOCK.height + 2.6, -16.2);
  const dOffice = new THREE.Mesh(new THREE.BoxGeometry(5.6, 6.8, 3.8), cityTowerMat);
  dOffice.position.set(9.2, HERO_BLOCK.height + 3.4, -16.4);
  const dScaff = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.4, 2.2), scaffOrangeMat);
  dScaff.position.set(-14.2, HERO_BLOCK.height + 2.2, -13.5);
  desertArenaGroup.add(dSaloon, dOffice, dScaff);
  for (const [cx, cz] of [[-10.2, -15.6], [2.4, -15.8], [15.4, -9.8], [-15.8, 7.6]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 3.4, 7), cactusGreenMat);
    trunk.position.set(cx, HERO_BLOCK.height + 1.7, cz);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.4, 6), cactusGreenMat);
    arm.position.set(cx + 0.55, HERO_BLOCK.height + 2.1, cz);
    arm.rotation.z = Math.PI / 2;
    desertArenaGroup.add(trunk, arm);
  }
  group.add(desertArenaGroup);

  let currentMode = 'medium';
  let castleFlash = 0;

  const applyThemeVisuals = (mode: string) => {
    currentMode = mode;
    const isEasy = mode === 'easy';
    const isHQ = mode === 'easy' || mode === 'insane';
    const isCity = mode === 'medium' || mode === 'extreme' || mode === 'endless';
    const isDesert = mode === 'hard' || mode === 'impossible';

    easyArenaGroup.visible = isHQ;
    cityArenaGroup.visible = isCity;
    desertArenaGroup.visible = isDesert;

    if (isHQ) {
      blockMesh.material = easyMatConcrete;
      pathMat.map = null;
      pathMat.color.setHex(0x11151d);
      borderMat.color.setHex(0x05070a);
      scene.fog = new THREE.FogExp2(mode === 'insane' ? 0xbec9d8 : 0xdce7ef, 0.004);
      skyUniforms.uTopColor.value.setHex(mode === 'insane' ? 0x3b4d70 : 0x5c8fc4);
      skyUniforms.uHorizonColor.value.setHex(mode === 'insane' ? 0x9aaec4 : 0xe3ecf2);
    } else if (isCity) {
      blockMesh.material = cityFloorMat;
      pathMat.map = null;
      pathMat.color.setHex(mode === 'extreme' ? 0x161b2a : 0x1f2937);
      borderMat.color.setHex(mode === 'extreme' ? 0xf43f5e : 0xe2e8f0);
      scene.fog = new THREE.FogExp2(mode === 'extreme' ? 0x1f2937 : 0xbfd4e8, 0.0045);
      skyUniforms.uTopColor.value.setHex(mode === 'extreme' ? 0x1e1b4b : 0x3b82f6);
      skyUniforms.uHorizonColor.value.setHex(mode === 'extreme' ? 0x4c1d95 : 0xcbd5e1);
    } else if (isDesert) {
      blockMesh.material = desertFloorMat;
      pathMat.map = null;
      pathMat.color.setHex(mode === 'impossible' ? 0x2b1215 : 0x1e3a5f);
      borderMat.color.setHex(mode === 'impossible' ? 0xfacc15 : 0xf8fafc);
      scene.fog = new THREE.FogExp2(mode === 'impossible' ? 0xd97746 : 0xf3e1c2, 0.0042);
      skyUniforms.uTopColor.value.setHex(mode === 'impossible' ? 0x991b1b : 0x38bdf8);
      skyUniforms.uHorizonColor.value.setHex(mode === 'impossible' ? 0xfb923c : 0xfef3c7);
    } else {
      blockMesh.material = blockMat;
      pathMat.map = pathTex;
      pathMat.color.setHex(0xffffff);
      borderMat.color.setHex(0x57524a);
    }
    pathMat.needsUpdate = true;
    borderMat.needsUpdate = true;

    roadState = isEasy ? buildSquareEasyRoad() : generateRoadLayout(roadState.key);
    pathCurve = roadState.curve;
    exitPos.copy(roadState.exitPos);
    castlePos.copy(roadState.castlePos);
    handle.pathCurve = pathCurve;

    const oldBorder = borderGeo;
    const oldPath = pathGeo;
    borderGeo = buildWindingPathGeometry(pathCurve, 420, isEasy ? 0.84 : 0.78);
    pathGeo = buildWindingPathGeometry(pathCurve, 420, isEasy ? 0.68 : 0.65);
    borderMesh.geometry = borderGeo;
    pathMesh.geometry = pathGeo;
    oldBorder.dispose();
    oldPath.dispose();

    syncEndpoints();
  };

  const handle: BlockWorldHandle = {
    group,
    colliders,
    pathCurve,
    exitPos,
    castlePos,
    regenerateRoad: () => {
      roadState = currentMode === 'easy' ? buildSquareEasyRoad() : generateRoadLayout(roadState.key);
      pathCurve = roadState.curve;
      exitPos.copy(roadState.exitPos);
      castlePos.copy(roadState.castlePos);
      handle.pathCurve = pathCurve;

      const oldBorder = borderGeo;
      const oldPath = pathGeo;
      borderGeo = buildWindingPathGeometry(pathCurve, 420, currentMode === 'easy' ? 0.84 : 0.78);
      pathGeo = buildWindingPathGeometry(pathCurve, 420, currentMode === 'easy' ? 0.68 : 0.65);
      borderMesh.geometry = borderGeo;
      pathMesh.geometry = pathGeo;
      oldBorder.dispose();
      oldPath.dispose();

      syncEndpoints();
      return pathCurve;
    },
    setMapTheme: (mode: string) => {
      applyThemeVisuals(mode);
      return pathCurve;
    },
    setCastleHp: (hp: number, maxHp: number) => {
      drawHealthBar(castleHpCanvas, hp, maxHp);
      castleHpTex.needsUpdate = true;
    },
    pulseCastleHit: () => {
      castleFlash = 0.24;
      castleWallMat.emissive.setHex(0xdc2626);
      castleWallMat.emissiveIntensity = 0.65;
    },
    setBlockMaterial: () => {
      // Handled by map theme
    },
    setTimeOfDay: () => {
      // Handled by map theme
    },
    update: (elapsed: number) => {
      castleFlag.rotation.y = Math.sin(elapsed * 3.8) * 0.22;
      if (castleFlash > 0) {
        castleFlash = Math.max(0, castleFlash - 0.016);
        castleWallMat.emissiveIntensity = castleFlash * 2.4;
      } else if (castleWallMat.emissiveIntensity > 0) {
        castleWallMat.emissiveIntensity = 0;
      }
    },
    dispose: () => {
      borderGeo.dispose();
      pathGeo.dispose();
      textureSet.dispose();
      disposables.forEach((d) => d.dispose());
      scene.remove(group, sunLight, hemiLight, rimLight, skyDome);
    },
  };
  return handle;
}
