import * as THREE from 'three';
import { BlockMaterialId } from './types';

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  baseRoughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  sideTint: number;
  studColor: number;
  showStuds: boolean;
  dispose: () => void;
}

/** Deterministic pseudo-random helper so procedural textures never flicker across reloads */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createOakTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 512;
  const rand = mulberry32(101);

  const colorC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  colorC.width = bumpC.width = roughC.width = size;
  colorC.height = bumpC.height = roughC.height = size;

  const cCtx = colorC.getContext('2d')!;
  const bCtx = bumpC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;

  const plankCount = 8;
  const plankH = size / plankCount;

  cCtx.fillStyle = '#c49664';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#a0a0a0';
  rCtx.fillRect(0, 0, size, size);

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneShift = (rand() - 0.5) * 26;
    const r = Math.round(194 + toneShift);
    const g = Math.round(146 + toneShift * 0.8);
    const b = Math.round(98 + toneShift * 0.6);

    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, y0, size, plankH);

    // Subtle wood roughness variation per plank
    const rVal = Math.round(150 + (rand() - 0.5) * 35);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y0, size, plankH);

    // Longitudinal grain lines
    const grainLines = 28;
    for (let gIdx = 0; gIdx < grainLines; gIdx++) {
      const gy = y0 + (gIdx / grainLines) * plankH + (rand() - 0.5) * 2.5;
      const dark = rand() > 0.35;
      const alpha = 0.05 + rand() * 0.14;
      cCtx.strokeStyle = dark
        ? `rgba(92,56,28,${alpha})`
        : `rgba(236,204,158,${alpha * 0.85})`;
      cCtx.lineWidth = 0.8 + rand() * 1.8;
      cCtx.beginPath();
      const waveAmp = 1.2 + rand() * 2.6;
      const waveFreq = 0.012 + rand() * 0.02;
      const phase = rand() * Math.PI * 2;
      for (let x = 0; x <= size; x += 16) {
        const y = gy + Math.sin(x * waveFreq + phase) * waveAmp;
        if (x === 0) cCtx.moveTo(x, y);
        else cCtx.lineTo(x, y);
      }
      cCtx.stroke();

      bCtx.strokeStyle = dark ? 'rgba(90,90,90,0.3)' : 'rgba(170,170,170,0.22)';
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = gy + Math.sin(x * waveFreq + phase) * waveAmp;
        if (x === 0) bCtx.moveTo(x, y);
        else bCtx.lineTo(x, y);
      }
      bCtx.stroke();
    }

    // Occasional soft wood knot
    if (rand() > 0.42) {
      const kx = 40 + rand() * (size - 80);
      const ky = y0 + 12 + rand() * (plankH - 24);
      const krx = 7 + rand() * 11;
      const kry = 3 + rand() * 4.5;
      cCtx.save();
      cCtx.translate(kx, ky);
      cCtx.fillStyle = 'rgba(84,48,24,0.45)';
      cCtx.beginPath();
      cCtx.ellipse(0, 0, krx, kry, 0, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.strokeStyle = 'rgba(72,40,18,0.28)';
      cCtx.lineWidth = 1.2;
      cCtx.beginPath();
      cCtx.ellipse(0, 0, krx * 1.45, kry * 1.45, 0, 0, Math.PI * 2);
      cCtx.stroke();
      cCtx.restore();
    }

    // End seam (staggered per plank)
    const endX = ((p * 173 + 96) % size);
    cCtx.fillStyle = 'rgba(62,36,18,0.72)';
    cCtx.fillRect(endX, y0, 2.5, plankH);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(endX, y0, 3, plankH);
    rCtx.fillStyle = '#e0e0e0';
    rCtx.fillRect(endX, y0, 3, plankH);

    // Subtle dowel pegs on either side of the seam
    const pegX = (endX + 12) % size;
    cCtx.fillStyle = 'rgba(98,64,34,0.75)';
    cCtx.beginPath();
    cCtx.arc(pegX, y0 + plankH * 0.3, 2.4, 0, Math.PI * 2);
    cCtx.arc(pegX, y0 + plankH * 0.7, 2.4, 0, Math.PI * 2);
    cCtx.fill();

    // Horizontal bevel groove between planks
    cCtx.fillStyle = 'rgba(56,33,16,0.78)';
    cCtx.fillRect(0, y0, size, 2.5);
    cCtx.fillStyle = 'rgba(242,216,178,0.22)';
    cCtx.fillRect(0, y0 + 2.5, size, 1.5);

    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y0, size, 3);
    rCtx.fillStyle = '#e8e8e8';
    rCtx.fillRect(0, y0, size, 3);
  }

  const map = finalizeTexture(colorC, true, 1.5, 1.5, maxAnisotropy);
  const bumpMap = finalizeTexture(bumpC, false, 1.5, 1.5, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughC, false, 1.5, 1.5, maxAnisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    baseRoughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
    sideTint: 0xb68656,
    studColor: 0xc49664,
    showStuds: false,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

function createStoneTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 512;
  const rand = mulberry32(202);

  const colorC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  colorC.width = bumpC.width = roughC.width = size;
  colorC.height = bumpC.height = roughC.height = size;

  const cCtx = colorC.getContext('2d')!;
  const bCtx = bumpC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;

  // Mortar background
  cCtx.fillStyle = '#9b978d';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f0f0f0';
  rCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const cellW = size / cols;
  const cellH = size / rows;
  const gap = 5;

  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 1 ? cellW * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * cellW + offset + gap * 0.5;
      const y = row * cellH + gap * 0.5;
      const w = cellW - gap;
      const h = cellH - gap;

      const shift = (rand() - 0.5) * 18;
      const r = Math.round(212 + shift);
      const g = Math.round(207 + shift);
      const b = Math.round(196 + shift * 0.9);
      cCtx.fillStyle = `rgb(${r},${g},${b})`;
      cCtx.fillRect(x, y, w, h);

      const bv = Math.round(170 + (rand() - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, w, h);

      const rv = Math.round(188 + (rand() - 0.5) * 32);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, w, h);

      // Highlight top/left bevel edge on each stone slab
      cCtx.strokeStyle = 'rgba(255,252,245,0.38)';
      cCtx.lineWidth = 1.5;
      cCtx.beginPath();
      cCtx.moveTo(x + 1, y + h - 1);
      cCtx.lineTo(x + 1, y + 1);
      cCtx.lineTo(x + w - 1, y + 1);
      cCtx.stroke();

      // Travertine mineral strata & pitting
      for (let s = 0; s < 35; s++) {
        const sx = x + rand() * w;
        const sy = y + rand() * h;
        const sw = 1.5 + rand() * 8;
        const sh = 1 + rand() * 2;
        const dark = rand() > 0.3;
        cCtx.fillStyle = dark
          ? `rgba(110,104,92,${0.08 + rand() * 0.14})`
          : `rgba(245,240,228,${0.12 + rand() * 0.14})`;
        cCtx.fillRect(sx, sy, sw, sh);
        if (dark) {
          bCtx.fillStyle = 'rgba(60,60,60,0.4)';
          bCtx.fillRect(sx, sy, sw * 0.8, sh);
        }
      }
    }
  }

  // Fine mineral grain speckles
  for (let i = 0; i < 2400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    cCtx.fillStyle =
      rand() > 0.5 ? 'rgba(85,82,76,0.1)' : 'rgba(255,255,250,0.1)';
    cCtx.fillRect(px, py, 1.4, 1.4);
  }

  const map = finalizeTexture(colorC, true, 1.8, 1.8, maxAnisotropy);
  const bumpMap = finalizeTexture(bumpC, false, 1.8, 1.8, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughC, false, 1.8, 1.8, maxAnisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    baseRoughness: 0.88,
    metalness: 0.0,
    clearcoat: 0.0,
    clearcoatRoughness: 0.9,
    sideTint: 0xc2bdb0,
    studColor: 0xc8c3b8,
    showStuds: false,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

function createTerracottaTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 512;
  const rand = mulberry32(303);

  const colorC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  colorC.width = bumpC.width = roughC.width = size;
  colorC.height = bumpC.height = roughC.height = size;

  const cCtx = colorC.getContext('2d')!;
  const bCtx = bumpC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;

  // Dark mineral grout
  cCtx.fillStyle = '#5c4d44';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#1f1f1f';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f2f2f2';
  rCtx.fillRect(0, 0, size, size);

  const grid = 4;
  const tile = size / grid;
  const gap = 6;

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const x = c * tile + gap * 0.5;
      const y = r * tile + gap * 0.5;
      const w = tile - gap;
      const h = tile - gap;

      const shift = (rand() - 0.5) * 24;
      const cr = Math.round(186 + shift);
      const cg = Math.round(108 + shift * 0.6);
      const cb = Math.round(78 + shift * 0.45);
      cCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
      cCtx.fillRect(x, y, w, h);

      // Subtle kiln edge darkening
      const grad = cCtx.createRadialGradient(
        x + w / 2,
        y + h / 2,
        w * 0.15,
        x + w / 2,
        y + h / 2,
        w * 0.75,
      );
      grad.addColorStop(0, 'rgba(255,205,175,0.08)');
      grad.addColorStop(1, 'rgba(65,28,16,0.22)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(x, y, w, h);

      const bv = Math.round(175 + (rand() - 0.5) * 22);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, w, h);

      const rv = Math.round(180 + (rand() - 0.5) * 28);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, w, h);

      // Inner chamfered decorative square border
      cCtx.strokeStyle = 'rgba(255,220,196,0.16)';
      cCtx.lineWidth = 1.5;
      cCtx.strokeRect(x + 8, y + 8, w - 16, h - 16);

      // Natural clay flecks
      for (let k = 0; k < 28; k++) {
        cCtx.fillStyle =
          rand() > 0.4 ? 'rgba(80,35,20,0.16)' : 'rgba(240,185,150,0.14)';
        cCtx.fillRect(x + rand() * w, y + rand() * h, 2, 2);
      }
    }
  }

  const map = finalizeTexture(colorC, true, 2, 2, maxAnisotropy);
  const bumpMap = finalizeTexture(bumpC, false, 2, 2, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughC, false, 2, 2, maxAnisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    baseRoughness: 0.86,
    metalness: 0.0,
    clearcoat: 0.04,
    clearcoatRoughness: 0.72,
    sideTint: 0xa65f45,
    studColor: 0xba6c50,
    showStuds: false,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

function createToyTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 256;
  const rand = mulberry32(404);

  const colorC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  colorC.width = bumpC.width = roughC.width = size;
  colorC.height = bumpC.height = roughC.height = size;

  const cCtx = colorC.getContext('2d')!;
  const bCtx = bumpC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;

  // Rich tactile Scandinavian cobalt-red? No — classic warm brick crimson-coral or cobalt blue!
  // Cobalt blue contrasts magnificently against warm sky/sun and meadow green.
  cCtx.fillStyle = '#2d66a3';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#555555';
  rCtx.fillRect(0, 0, size, size);

  // Subtle molded panel seam
  cCtx.strokeStyle = 'rgba(18,42,72,0.16)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(2, 2, size - 4, size - 4);

  // Very fine ABS matte-satin micro texture
  for (let i = 0; i < 1200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const alpha = 0.03 + rand() * 0.03;
    cCtx.fillStyle =
      rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,12,28,${alpha})`;
    cCtx.fillRect(px, py, 2, 2);
    const rv = Math.round(70 + (rand() - 0.5) * 20);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(px, py, 2, 2);
  }

  const map = finalizeTexture(colorC, true, 2, 2, maxAnisotropy);
  const bumpMap = finalizeTexture(bumpC, false, 2, 2, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughC, false, 2, 2, maxAnisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    baseRoughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    sideTint: 0x26588e,
    studColor: 0x3170b2,
    showStuds: true,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createBlockTextureSet(
  id: BlockMaterialId,
  maxAnisotropy: number,
): ProceduralTextureSet {
  switch (id) {
    case 'oak':
      return createOakTextures(maxAnisotropy);
    case 'stone':
      return createStoneTextures(maxAnisotropy);
    case 'terracotta':
      return createTerracottaTextures(maxAnisotropy);
    case 'toy':
      return createToyTextures(maxAnisotropy);
  }
}

export function createGroundTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 512;
  const rand = mulberry32(505);

  const colorC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  colorC.width = roughC.width = size;
  colorC.height = roughC.height = size;

  const cCtx = colorC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;

  // Sunlit architectural sage meadow grass
  cCtx.fillStyle = '#8fa67f';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e5e5e5';
  rCtx.fillRect(0, 0, size, size);

  // Soft organic tonal patches so the ground never tiles monotonously
  for (let i = 0; i < 65; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 28 + rand() * 72;
    const grad = cCtx.createRadialGradient(px, py, 2, px, py, rad);
    const warm = rand() > 0.45;
    grad.addColorStop(
      0,
      warm ? 'rgba(154,174,126,0.22)' : 'rgba(116,138,100,0.2)',
    );
    grad.addColorStop(1, 'rgba(143,166,127,0)');
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(px, py, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine grass blade strokes
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 5;
    const tilt = (rand() - 0.5) * 3;
    cCtx.strokeStyle =
      rand() > 0.45 ? 'rgba(104,128,88,0.24)' : 'rgba(176,194,148,0.22)';
    cCtx.lineWidth = 1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + tilt, y - len);
    cCtx.stroke();
  }

  const map = finalizeTexture(colorC, true, 36, 36, maxAnisotropy);
  const roughnessMap = finalizeTexture(roughC, false, 36, 36, maxAnisotropy);

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(15, 20, 26, 0.58)');
  grad.addColorStop(0.5, 'rgba(15, 20, 26, 0.28)');
  grad.addColorStop(1, 'rgba(15, 20, 26, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCompassMedallionTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle brass rings
  ctx.strokeStyle = 'rgba(206, 169, 98, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Radial degree ticks
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 9 === 0 ? 156 : i % 3 === 0 ? 174 : 186;
    ctx.strokeStyle =
      i % 9 === 0 ? 'rgba(218, 182, 110, 0.88)' : 'rgba(200, 165, 96, 0.5)';
    ctx.lineWidth = i % 9 === 0 ? 4.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
    ctx.stroke();
  }

  // Stylized 4-point center star
  ctx.fillStyle = 'rgba(206, 169, 98, 0.65)';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 112 : 24;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Polish cardinal labels
  ctx.fillStyle = 'rgba(220, 188, 118, 0.9)';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - 134);
  ctx.fillText('S', cx, cy + 136);
  ctx.fillText('E', cx + 136, cy);
  ctx.fillText('W', cx - 136, cy);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
