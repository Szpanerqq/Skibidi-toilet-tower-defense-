import * as THREE from 'three';
import { createContactShadowTexture } from './textures';

export interface CharacterHandle {
  group: THREE.Group;
  shadowDisc: THREE.Mesh;
  updateAnimation: (
    dt: number,
    speed: number,
    grounded: boolean,
    vy: number,
    elapsed: number,
    justLanded: boolean,
    onFootstep: () => void,
  ) => void;
  setVisible: (visible: boolean) => void;
  updateShadow: (groundY: number, playerY: number) => void;
  dispose: () => void;
}

function makePlayerCameraFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  // Matte-charcoal camera body face
  const bg = ctx.createLinearGradient(0, 0, 0, 176);
  bg.addColorStop(0, '#2a3240');
  bg.addColorStop(1, '#151a24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 176);

  // Corner mounting screws
  ctx.fillStyle = '#0c1018';
  for (const [sx, sy] of [
    [22, 22],
    [234, 22],
    [22, 154],
    [234, 154],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c1018';
  }

  // Silver machined lens bezel
  const cx = 116;
  const cy = 88;
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#94a3b8';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 50, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fillStyle = '#020617';
  ctx.fill();

  // Blue glossy lens reflections
  ctx.beginPath();
  ctx.arc(cx - 10, cy - 10, 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 9, cy + 9, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(96, 165, 250, 0.55)';
  ctx.fill();

  // Crisp white "TELA" logo on the right cheek
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TELA', 210, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePlayerShirtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Icy light-blue office shirt
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#eef6ff');
  grad.addColorStop(0.7, '#d9ecff');
  grad.addColorStop(1, '#c7e0fb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle seam edges
  ctx.strokeStyle = '#9bb8d9';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  // Crisp V collar
  ctx.fillStyle = '#c5dcf5';
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(128, 62);
  ctx.lineTo(192, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(68, 2);
  ctx.lineTo(128, 58);
  ctx.lineTo(188, 2);
  ctx.stroke();

  // Red tie knot + blade
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(114, 22);
  ctx.lineTo(142, 22);
  ctx.lineTo(136, 48);
  ctx.lineTo(120, 48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(120, 48);
  ctx.lineTo(136, 48);
  ctx.lineTo(146, 200);
  ctx.lineTo(128, 232);
  ctx.lineTo(110, 200);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tie sheen stripe
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(124, 54, 4, 140);

  // Black belt & silver buckle along bottom edge
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 222, 256, 34);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(108, 226, 40, 26);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(116, 232, 24, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Articulated blocky TELA Cameraman player avatar pivoted strictly at bottom-center (y = 0) */
export function buildCharacter(scene: THREE.Scene): CharacterHandle {
  const root = new THREE.Group();
  root.name = 'player-cameraman';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const disposables: Array<{ dispose: () => void }> = [];

  const camFaceTex = makePlayerCameraFaceTexture();
  const shirtFrontTex = makePlayerShirtTexture();
  disposables.push(camFaceTex, shirtFrontTex);

  const camBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.42,
    metalness: 0.42,
  });
  const camFaceMat = new THREE.MeshStandardMaterial({
    map: camFaceTex,
    roughness: 0.36,
    metalness: 0.38,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xd9ecff,
    roughness: 0.72,
    metalness: 0.02,
  });
  const shirtFrontMat = new THREE.MeshStandardMaterial({
    map: shirtFrontTex,
    roughness: 0.68,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x11151d,
    roughness: 0.78,
    metalness: 0.08,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x090c12,
    roughness: 0.48,
    metalness: 0.16,
  });
  const handMat = new THREE.MeshStandardMaterial({
    color: 0xf7dfc2,
    roughness: 0.62,
    metalness: 0.0,
  });
  const lensRimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
  });
  const lensGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.25,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x0a0d14,
    roughness: 0.5,
    metalness: 0.25,
  });

  disposables.push(
    camBodyMat,
    camFaceMat,
    shirtMat,
    shirtFrontMat,
    pantsMat,
    shoeMat,
    handMat,
    lensRimMat,
    lensGlassMat,
    beltMat,
  );

  // Blocky legs pivoted at hip height (y = 0.70)
  const legGeo = new THREE.BoxGeometry(0.28, 0.62, 0.29);
  const shoeGeo = new THREE.BoxGeometry(0.29, 0.13, 0.34);
  const armGeo = new THREE.BoxGeometry(0.25, 0.56, 0.27);
  const handGeo = new THREE.BoxGeometry(0.24, 0.14, 0.25);
  disposables.push(legGeo, shoeGeo, armGeo, handGeo);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.70, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.y = -0.31;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.635, 0.025);
  leftShoe.castShadow = true;
  leftLegPivot.add(leftLeg, leftShoe);
  bodyRig.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.70, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.y = -0.31;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.635, 0.025);
  rightShoe.castShadow = true;
  rightLegPivot.add(rightLeg, rightShoe);
  bodyRig.add(rightLegPivot);

  // Blocky torso with icy light-blue shirt, red tie & belt on +Z front face
  const torsoGeo = new THREE.BoxGeometry(0.62, 0.68, 0.32);
  const torsoMesh = new THREE.Mesh(torsoGeo, [
    shirtMat,
    shirtMat,
    shirtMat,
    beltMat,
    shirtFrontMat,
    shirtMat,
  ]);
  torsoMesh.position.y = 1.04;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyRig.add(torsoMesh);

  // Blocky arms pivoted at shoulders
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.445, 1.32, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.y = -0.25;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(handGeo, handMat);
  leftHand.position.y = -0.58;
  leftHand.castShadow = true;
  leftArmPivot.add(leftArm, leftHand);
  bodyRig.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.445, 1.32, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.y = -0.25;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(handGeo, handMat);
  rightHand.position.y = -0.58;
  rightHand.castShadow = true;
  rightArmPivot.add(rightArm, rightHand);
  bodyRig.add(rightArmPivot);

  // Iconic black rounded-box TELA camera head facing +Z
  const neckGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.12, 10);
  const neck = new THREE.Mesh(neckGeo, camBodyMat);
  neck.position.y = 1.40;
  bodyRig.add(neck);

  const headGeo = new THREE.BoxGeometry(0.76, 0.50, 0.44);
  const head = new THREE.Mesh(headGeo, [
    camBodyMat,
    camBodyMat,
    camBodyMat,
    camBodyMat,
    camFaceMat,
    camBodyMat,
  ]);
  head.position.set(0, 1.67, 0.02);
  head.castShadow = true;
  head.receiveShadow = true;
  bodyRig.add(head);

  // Protruding 3D lens barrel & glossy glass core on front (+Z)
  const bezelGeo = new THREE.CylinderGeometry(0.165, 0.18, 0.12, 20);
  const bezel = new THREE.Mesh(bezelGeo, lensRimMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(-0.04, 1.67, 0.255);
  bezel.castShadow = true;
  bodyRig.add(bezel);

  const glassGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.135, 18);
  const glass = new THREE.Mesh(glassGeo, lensGlassMat);
  glass.rotation.x = Math.PI / 2;
  glass.position.set(-0.04, 1.67, 0.26);
  bodyRig.add(glass);

  // Rear viewfinder detail on camera back (-Z)
  const backKnobGeo = new THREE.BoxGeometry(0.24, 0.16, 0.08);
  const backKnob = new THREE.Mesh(backKnobGeo, lensRimMat);
  backKnob.position.set(0, 1.69, -0.22);
  bodyRig.add(backKnob);

  // Side top handle strip for unmistakable Cameraman silhouette
  const topBtnGeo = new THREE.BoxGeometry(0.14, 0.06, 0.14);
  const topBtn = new THREE.Mesh(topBtnGeo, lensRimMat);
  topBtn.position.set(0.2, 1.94, 0.02);
  bodyRig.add(topBtn);

  disposables.push(
    torsoGeo,
    neckGeo,
    headGeo,
    bezelGeo,
    glassGeo,
    backKnobGeo,
    topBtnGeo,
  );

  // Soft grounded radial contact shadow disc
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  scene.add(shadowDisc);
  disposables.push(shadowTex, shadowGeo, shadowMat);

  scene.add(root);

  let walkPhase = 0;
  let lastStepHalf = 0;
  let squashScaleY = 1;
  let squashVel = 0;

  return {
    group: root,
    shadowDisc,
    updateAnimation: (
      dt,
      speed,
      grounded,
      vy,
      elapsed,
      justLanded,
      onFootstep,
    ) => {
      if (justLanded) {
        squashScaleY = 0.78;
        squashVel = 0;
      }

      // Spring back squash-and-stretch to 1.0
      const stiffness = 140;
      const damping = 16;
      const force = (1 - squashScaleY) * stiffness;
      squashVel = (squashVel + force * dt) * Math.exp(-damping * dt);
      squashScaleY += squashVel * dt;
      const invXZ = 1 / Math.sqrt(Math.max(0.65, squashScaleY));
      bodyRig.scale.set(invXZ, squashScaleY, invXZ);

      const moveFactor = Math.min(1, speed / 5.2);

      if (grounded && speed > 0.25) {
        const freq = 5.5 + speed * 1.15;
        walkPhase += dt * freq;

        const currentHalf = Math.floor(walkPhase / Math.PI);
        if (currentHalf !== lastStepHalf) {
          lastStepHalf = currentHalf;
          onFootstep();
        }

        const swing = Math.sin(walkPhase) * (0.50 + moveFactor * 0.26);
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.85;
        rightArmPivot.rotation.x = swing * 0.85;
        leftArmPivot.rotation.z = -0.04;
        rightArmPivot.rotation.z = 0.04;

        bodyRig.position.y = Math.abs(Math.sin(walkPhase)) * 0.075 * moveFactor;
        bodyRig.rotation.x = THREE.MathUtils.damp(
          bodyRig.rotation.x,
          speed > 6.5 ? 0.12 : 0.04,
          10,
          dt,
        );
      } else if (!grounded) {
        const airTilt = THREE.MathUtils.clamp(-vy * 0.045, -0.35, 0.35);
        leftLegPivot.rotation.x = THREE.MathUtils.damp(
          leftLegPivot.rotation.x,
          0.38 + airTilt,
          10,
          dt,
        );
        rightLegPivot.rotation.x = THREE.MathUtils.damp(
          rightLegPivot.rotation.x,
          -0.28 - airTilt,
          10,
          dt,
        );
        leftArmPivot.rotation.x = THREE.MathUtils.damp(
          leftArmPivot.rotation.x,
          -0.85,
          9,
          dt,
        );
        rightArmPivot.rotation.x = THREE.MathUtils.damp(
          rightArmPivot.rotation.x,
          -0.62,
          9,
          dt,
        );
        leftArmPivot.rotation.z = -0.22;
        rightArmPivot.rotation.z = 0.22;
        bodyRig.position.y = THREE.MathUtils.damp(bodyRig.position.y, 0, 10, dt);
        bodyRig.rotation.x = THREE.MathUtils.damp(
          bodyRig.rotation.x,
          airTilt * 0.35,
          8,
          dt,
        );
      } else {
        const damp = 1 - Math.exp(-12 * dt);
        leftLegPivot.rotation.x *= 1 - damp;
        rightLegPivot.rotation.x *= 1 - damp;
        leftArmPivot.rotation.x *= 1 - damp;
        rightArmPivot.rotation.x *= 1 - damp;
        leftArmPivot.rotation.z = THREE.MathUtils.damp(
          leftArmPivot.rotation.z,
          -0.03 - Math.sin(elapsed * 2) * 0.015,
          8,
          dt,
        );
        rightArmPivot.rotation.z = THREE.MathUtils.damp(
          rightArmPivot.rotation.z,
          0.03 + Math.sin(elapsed * 2) * 0.015,
          8,
          dt,
        );
        bodyRig.position.y = Math.sin(elapsed * 2.1) * 0.014;
        bodyRig.rotation.x *= 1 - damp;
      }
    },
    setVisible: (visible: boolean) => {
      bodyRig.visible = visible;
    },
    updateShadow: (groundY: number, playerY: number) => {
      const gap = Math.max(0, playerY - groundY);
      shadowDisc.position.set(root.position.x, groundY + 0.016, root.position.z);
      const scale = Math.max(0.45, 1.0 - gap * 0.12);
      shadowDisc.scale.set(scale, scale, 1);
      shadowMat.opacity = Math.max(0.14, 0.56 - gap * 0.11);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      scene.remove(root, shadowDisc);
    },
  };
}
