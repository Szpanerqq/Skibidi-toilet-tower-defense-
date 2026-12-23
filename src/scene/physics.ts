import { Collider, ColliderBox, ColliderRamp, HERO_BLOCK, SurfaceType } from './types';

export interface PlayerBody {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  height: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  surface: SurfaceType;
  onMainBlock: boolean;
}

export const PHYSICS = {
  gravity: 26.0,
  jumpSpeed: 10.2,
  walkSpeed: 8.6,
  sprintSpeed: 13.8,
  groundAccel: 56.0,
  groundDecel: 48.0,
  airAccel: 24.0,
  airDecel: 6.0,
  stepHeight: 0.56,
  coyoteTime: 0.14,
  jumpBufferTime: 0.14,
  arenaRadius: 52.0,
} as const;

export function getRampSurfaceY(ramp: ColliderRamp, x: number, z: number): number {
  let t = 0;
  switch (ramp.riseDir) {
    case '+x':
      t = (x - ramp.minX) / (ramp.maxX - ramp.minX);
      break;
    case '-x':
      t = (ramp.maxX - x) / (ramp.maxX - ramp.minX);
      break;
    case '+z':
      t = (z - ramp.minZ) / (ramp.maxZ - ramp.minZ);
      break;
    case '-z':
      t = (ramp.maxZ - z) / (ramp.maxZ - ramp.minZ);
      break;
  }
  const clamped = Math.max(0, Math.min(1, t));
  return ramp.lowY + (ramp.highY - ramp.lowY) * clamped;
}

function isCircleOverBox(
  cx: number,
  cz: number,
  radius: number,
  box: ColliderBox,
): boolean {
  const nearX = Math.max(box.minX, Math.min(cx, box.maxX));
  const nearZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
  const dx = cx - nearX;
  const dz = cz - nearZ;
  return dx * dx + dz * dz < radius * radius;
}

function isPointInRamp(cx: number, cz: number, pad: number, ramp: ColliderRamp): boolean {
  return (
    cx >= ramp.minX - pad &&
    cx <= ramp.maxX + pad &&
    cz >= ramp.minZ - pad &&
    cz <= ramp.maxZ + pad
  );
}

/** Query the highest walkable surface directly below (x, z) at or below feetY + snapUp */
export function queryGroundBelow(
  x: number,
  z: number,
  feetY: number,
  radius: number,
  colliders: Collider[],
  snapUp = 0.08,
): { height: number; surface: SurfaceType; id: string } {
  let bestY = 0;
  let bestSurface: SurfaceType = 'grass';
  let bestId = 'ground';

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.kind === 'box') {
      if (
        isCircleOverBox(x, z, radius * 0.65, c) &&
        c.maxY <= feetY + snapUp &&
        c.maxY > bestY
      ) {
        bestY = c.maxY;
        bestSurface = c.surface;
        bestId = c.id;
      }
    } else {
      if (isPointInRamp(x, z, radius * 0.25, c)) {
        const ry = getRampSurfaceY(c, x, z);
        if (ry <= feetY + snapUp + 0.14 && ry > bestY) {
          bestY = ry;
          bestSurface = c.surface;
          bestId = c.id;
        }
      }
    }
  }

  return { height: bestY, surface: bestSurface, id: bestId };
}

/** Resolve horizontal circle vs box collisions with smooth step-up support */
function resolveHorizontalBox(body: PlayerBody, box: ColliderBox): void {
  // Ignore boxes that are well above or completely below the player
  if (body.y >= box.maxY - 0.01) return;
  if (body.y + body.height <= box.minY + 0.01) return;

  // If the top is within automatic step-up height and player is roughly grounded, let vertical snap handle it
  const heightAboveFeet = box.maxY - body.y;
  if (heightAboveFeet <= PHYSICS.stepHeight && body.vy <= 1.2) {
    return;
  }

  const nearX = Math.max(box.minX, Math.min(body.x, box.maxX));
  const nearZ = Math.max(box.minZ, Math.min(body.z, box.maxZ));
  const dx = body.x - nearX;
  const dz = body.z - nearZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= body.radius * body.radius) return;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = body.radius - dist;
    const nx = dx / dist;
    const nz = dz / dist;
    body.x += nx * push;
    body.z += nz * push;
  } else {
    // Player center is inside box — push out along shallowest axis
    const dLeft = Math.abs(body.x - box.minX);
    const dRight = Math.abs(box.maxX - body.x);
    const dFront = Math.abs(body.z - box.minZ);
    const dBack = Math.abs(box.maxZ - body.z);
    const m = Math.min(dLeft, dRight, dFront, dBack);
    if (m === dLeft) body.x = box.minX - body.radius;
    else if (m === dRight) body.x = box.maxX + body.radius;
    else if (m === dFront) body.z = box.minZ - body.radius;
    else body.z = box.maxZ + body.radius;
  }
}

/** Resolve horizontal collision against the side walls of a ramp when approaching from the side */
function resolveHorizontalRamp(body: PlayerBody, ramp: ColliderRamp): void {
  const pad = body.radius * 0.45;
  if (
    body.x < ramp.minX - pad ||
    body.x > ramp.maxX + pad ||
    body.z < ramp.minZ - pad ||
    body.z > ramp.maxZ + pad
  ) {
    return;
  }

  const rampY = getRampSurfaceY(ramp, body.x, body.z);
  const diff = rampY - body.y;

  // Allow walking smoothly onto the ramp from low end or stepping down onto it
  if (diff <= PHYSICS.stepHeight + 0.08) return;

  // Push out sideways if hitting the tall flank of the ramp
  if (ramp.riseDir === '+x' || ramp.riseDir === '-x') {
    const dMin = Math.abs(body.z - ramp.minZ);
    const dMax = Math.abs(ramp.maxZ - body.z);
    if (dMin < dMax) body.z = ramp.minZ - pad;
    else body.z = ramp.maxZ + pad;
  } else {
    const dMin = Math.abs(body.x - ramp.minX);
    const dMax = Math.abs(ramp.maxX - body.x);
    if (dMin < dMax) body.x = ramp.minX - pad;
    else body.x = ramp.maxX + pad;
  }
}

export interface StepResult {
  justLanded: boolean;
  landSpeed: number;
  justJumped: boolean;
}

export function stepPlayerPhysics(
  body: PlayerBody,
  wishX: number,
  wishZ: number,
  sprinting: boolean,
  jumpPressed: boolean,
  dt: number,
  colliders: Collider[],
): StepResult {
  const result: StepResult = {
    justLanded: false,
    landSpeed: 0,
    justJumped: false,
  };

  if (jumpPressed) {
    body.jumpBufferTimer = PHYSICS.jumpBufferTime;
  } else {
    body.jumpBufferTimer = Math.max(0, body.jumpBufferTimer - dt);
  }

  if (body.grounded) {
    body.coyoteTimer = PHYSICS.coyoteTime;
  } else {
    body.coyoteTimer = Math.max(0, body.coyoteTimer - dt);
  }

  // Horizontal acceleration & friction
  const wishLen = Math.hypot(wishX, wishZ);
  const maxSpeed = sprinting ? PHYSICS.sprintSpeed : PHYSICS.walkSpeed;
  const targetVx = wishLen > 0.01 ? (wishX / wishLen) * maxSpeed : 0;
  const targetVz = wishLen > 0.01 ? (wishZ / wishLen) * maxSpeed : 0;

  const rate =
    wishLen > 0.01
      ? body.grounded
        ? PHYSICS.groundAccel
        : PHYSICS.airAccel
      : body.grounded
        ? PHYSICS.groundDecel
        : PHYSICS.airDecel;

  const blend = 1 - Math.exp(-rate * dt);
  body.vx += (targetVx - body.vx) * blend;
  body.vz += (targetVz - body.vz) * blend;

  // Trigger jump using coyote time + jump buffer
  if (body.jumpBufferTimer > 0 && body.coyoteTimer > 0) {
    body.vy = PHYSICS.jumpSpeed;
    body.grounded = false;
    body.coyoteTimer = 0;
    body.jumpBufferTimer = 0;
    result.justJumped = true;
  }

  const prevY = body.y;

  // Integrate horizontal movement
  body.x += body.vx * dt;
  body.z += body.vz * dt;

  // Resolve horizontal collisions against boxes and ramp side walls
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.kind === 'box') resolveHorizontalBox(body, c);
    else resolveHorizontalRamp(body, c);
  }

  // Invisible walls on all four edges of the square board so player cannot leave
  const wallPad = body.radius + 0.08;
  const maxX = HERO_BLOCK.halfW - wallPad;
  const minX = -HERO_BLOCK.halfW + wallPad;
  const maxZ = HERO_BLOCK.halfD - wallPad;
  const minZ = -HERO_BLOCK.halfD + wallPad;

  if (body.x < minX) {
    body.x = minX;
    if (body.vx < 0) body.vx = 0;
  } else if (body.x > maxX) {
    body.x = maxX;
    if (body.vx > 0) body.vx = 0;
  }
  if (body.z < minZ) {
    body.z = minZ;
    if (body.vz < 0) body.vz = 0;
  } else if (body.z > maxZ) {
    body.z = maxZ;
    if (body.vz > 0) body.vz = 0;
  }

  // Apply gravity & vertical motion
  if (!body.grounded) {
    body.vy -= PHYSICS.gravity * dt;
  }
  body.y += body.vy * dt;

  // Find supporting surface directly beneath feet
  const allowSnap = body.grounded && body.vy <= 0 ? PHYSICS.stepHeight : 0.08;
  const support = queryGroundBelow(
    body.x,
    body.z,
    Math.max(prevY, body.y),
    body.radius,
    colliders,
    allowSnap,
  );

  // Also check if stepping onto a higher surface slightly above prevY
  const stepSupport = queryGroundBelow(
    body.x,
    body.z,
    prevY + PHYSICS.stepHeight,
    body.radius,
    colliders,
    0.02,
  );

  let targetGroundY = support.height;
  let targetSurface = support.surface;
  let targetId = support.id;

  if (
    body.grounded &&
    body.vy <= 0.1 &&
    stepSupport.height > targetGroundY &&
    stepSupport.height - prevY <= PHYSICS.stepHeight + 0.04
  ) {
    targetGroundY = stepSupport.height;
    targetSurface = stepSupport.surface;
    targetId = stepSupport.id;
  }

  if (body.y <= targetGroundY) {
    const impact = Math.abs(body.vy);
    if (!body.grounded && impact > 1.8) {
      result.justLanded = true;
      result.landSpeed = impact;
    }
    body.y = targetGroundY;
    body.vy = 0;
    body.grounded = true;
    body.surface = targetSurface;
    body.onMainBlock =
      targetId === 'hero-block' || targetId.startsWith('hero-');
  } else {
    // Allow staying glued when walking smoothly down shallow stairs/ramps
    if (
      body.grounded &&
      body.vy <= 0 &&
      body.y - targetGroundY <= 0.36
    ) {
      body.y = targetGroundY;
      body.vy = 0;
      body.grounded = true;
      body.surface = targetSurface;
      body.onMainBlock =
        targetId === 'hero-block' || targetId.startsWith('hero-');
    } else {
      body.grounded = false;
      body.surface = support.surface;
      body.onMainBlock = false;
    }
  }

  // Gentle safety floor clamp
  if (body.y < 0) {
    body.y = 0;
    body.vy = 0;
    body.grounded = true;
    body.surface = 'grass';
    body.onMainBlock = false;
  }

  return result;
}
