export interface Vec2 {
  x: number;
  y: number;
}

export interface KeyframePose {
  t: number; // Normalized 0..1
  label: string;
  hipX: number;
  hipY: number;
  torsoAngle: number; // Degrees: -90 up, 0 right, -180 left
  headTilt: number;
  leftUpperArm: number;
  leftForearm: number;
  rightUpperArm: number;
  rightForearm: number;
  leftThigh: number;
  leftShin: number;
  leftFoot: number;
  rightThigh: number;
  rightShin: number;
  rightFoot: number;
  groundClamp?: boolean;
}

export interface SkeletonJoints {
  hip: Vec2;
  shoulder: Vec2;
  neck: Vec2;
  head: Vec2;
  leftElbow: Vec2;
  leftHand: Vec2;
  rightElbow: Vec2;
  rightHand: Vec2;
  leftKnee: Vec2;
  leftAnkle: Vec2;
  leftToe: Vec2;
  rightKnee: Vec2;
  rightAnkle: Vec2;
  rightToe: Vec2;
  torsoAngleRad: number;
  headAngleRad: number;
}

const BONES = {
  torso: 58,
  neck: 10,
  headRadius: 19,
  upperArm: 31,
  forearm: 29,
  thigh: 43,
  shin: 42,
  foot: 13,
};

export const ANIMATION_DURATION_MS = 2200;
export const TOTAL_FRAMES = 60;

const KEYFRAMES: KeyframePose[] = [
  {
    t: 0.0,
    label: 'Guarda',
    hipX: -115,
    hipY: -78,
    torsoAngle: -80,
    headTilt: 78,
    leftUpperArm: 52,
    leftForearm: -42,
    rightUpperArm: 68,
    rightForearm: -28,
    leftThigh: 112,
    leftShin: 90,
    leftFoot: 4,
    rightThigh: 66,
    rightShin: 92,
    rightFoot: 4,
    groundClamp: true,
  },
  {
    t: 0.13,
    label: 'Preparação',
    hipX: -98,
    hipY: -54,
    torsoAngle: -48,
    headTilt: 48,
    leftUpperArm: 148,
    leftForearm: 112,
    rightUpperArm: 112,
    rightForearm: 18,
    leftThigh: 148,
    leftShin: 120,
    leftFoot: 0,
    rightThigh: 28,
    rightShin: 112,
    rightFoot: 0,
    groundClamp: true,
  },
  {
    t: 0.24,
    label: 'Impulso',
    hipX: -62,
    hipY: -108,
    torsoAngle: -72,
    headTilt: 68,
    leftUpperArm: 158,
    leftForearm: -140,
    rightUpperArm: 18,
    rightForearm: -55,
    leftThigh: 120,
    leftShin: 132,
    leftFoot: 115,
    rightThigh: 12,
    rightShin: 96,
    rightFoot: 28,
    groundClamp: false,
  },
  {
    t: 0.34,
    label: 'Salto',
    hipX: -12,
    hipY: -158,
    torsoAngle: -124,
    headTilt: 118,
    leftUpperArm: 154,
    leftForearm: 108,
    rightUpperArm: 18,
    rightForearm: -62,
    leftThigh: 124,
    leftShin: 174,
    leftFoot: 142,
    rightThigh: -22,
    rightShin: 112,
    rightFoot: 80,
    groundClamp: false,
  },
  {
    t: 0.43,
    label: 'Chute voador',
    hipX: 34,
    hipY: -172,
    torsoAngle: -156,
    headTilt: 150,
    leftUpperArm: 146,
    leftForearm: 118,
    rightUpperArm: -6,
    rightForearm: 32,
    leftThigh: 112,
    leftShin: 184,
    leftFoot: 154,
    rightThigh: -7,
    rightShin: -4,
    rightFoot: -82,
    groundClamp: false,
  },
  {
    t: 0.56,
    label: 'Chute voador',
    hipX: 74,
    hipY: -166,
    torsoAngle: -154,
    headTilt: 148,
    leftUpperArm: 144,
    leftForearm: 116,
    rightUpperArm: -4,
    rightForearm: 36,
    leftThigh: 110,
    leftShin: 186,
    leftFoot: 156,
    rightThigh: -4,
    rightShin: -1,
    rightFoot: -78,
    groundClamp: false,
  },
  {
    t: 0.68,
    label: 'Recolhimento',
    hipX: 106,
    hipY: -124,
    torsoAngle: -116,
    headTilt: 112,
    leftUpperArm: 138,
    leftForearm: 88,
    rightUpperArm: 22,
    rightForearm: -44,
    leftThigh: 108,
    leftShin: 134,
    leftFoot: 75,
    rightThigh: 18,
    rightShin: 94,
    rightFoot: 25,
    groundClamp: false,
  },
  {
    t: 0.78,
    label: 'Aterrissagem',
    hipX: 122,
    hipY: -56,
    torsoAngle: -54,
    headTilt: 54,
    leftUpperArm: 144,
    leftForearm: 102,
    rightUpperArm: 46,
    rightForearm: -26,
    leftThigh: 148,
    leftShin: 104,
    leftFoot: 0,
    rightThigh: 28,
    rightShin: 96,
    rightFoot: 0,
    groundClamp: true,
  },
  {
    t: 0.85,
    label: 'Recuperação',
    hipX: 112,
    hipY: -78,
    torsoAngle: -82,
    headTilt: 80,
    leftUpperArm: 64,
    leftForearm: -36,
    rightUpperArm: 62,
    rightForearm: -28,
    leftThigh: 112,
    leftShin: 92,
    leftFoot: 4,
    rightThigh: 68,
    rightShin: 92,
    rightFoot: 4,
    groundClamp: true,
  },
  {
    t: 0.91,
    label: 'Retorno',
    hipX: -2,
    hipY: -108,
    torsoAngle: -96,
    headTilt: 94,
    leftUpperArm: 126,
    leftForearm: 24,
    rightUpperArm: 48,
    rightForearm: -42,
    leftThigh: 118,
    leftShin: 138,
    leftFoot: 115,
    rightThigh: 58,
    rightShin: 118,
    rightFoot: 75,
    groundClamp: false,
  },
  {
    t: 0.97,
    label: 'Guarda',
    hipX: -115,
    hipY: -78,
    torsoAngle: -80,
    headTilt: 78,
    leftUpperArm: 54,
    leftForearm: -40,
    rightUpperArm: 68,
    rightForearm: -28,
    leftThigh: 112,
    leftShin: 90,
    leftFoot: 4,
    rightThigh: 66,
    rightShin: 92,
    rightFoot: 4,
    groundClamp: true,
  },
  {
    t: 1.0,
    label: 'Guarda',
    hipX: -115,
    hipY: -78,
    torsoAngle: -80,
    headTilt: 78,
    leftUpperArm: 52,
    leftForearm: -42,
    rightUpperArm: 68,
    rightForearm: -28,
    leftThigh: 112,
    leftShin: 90,
    leftFoot: 4,
    rightThigh: 66,
    rightShin: 92,
    rightFoot: 4,
    groundClamp: true,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return a + diff * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function stepPoint(origin: Vec2, angleDeg: number, length: number): Vec2 {
  const rad = degToRad(angleDeg);
  return {
    x: origin.x + Math.cos(rad) * length,
    y: origin.y + Math.sin(rad) * length,
  };
}

export function getPhaseLabel(tNorm: number): string {
  const t = ((tNorm % 1) + 1) % 1;
  if (t < 0.08) return 'Guarda';
  if (t < 0.19) return 'Preparação';
  if (t < 0.29) return 'Impulso';
  if (t < 0.4) return 'Salto';
  if (t < 0.61) return 'Chute voador';
  if (t < 0.74) return 'Recolhimento';
  if (t < 0.83) return 'Aterrissagem';
  if (t < 0.89) return 'Recuperação';
  if (t < 0.96) return 'Retorno';
  return 'Guarda';
}

export function samplePose(tNorm: number): KeyframePose {
  const t = ((tNorm % 1) + 1) % 1;

  let i = 0;
  while (i < KEYFRAMES.length - 1 && KEYFRAMES[i + 1].t <= t) {
    i++;
  }
  const a = KEYFRAMES[i];
  const b = KEYFRAMES[Math.min(i + 1, KEYFRAMES.length - 1)];

  const span = b.t - a.t;
  const rawU = span > 0 ? Math.max(0, Math.min(1, (t - a.t) / span)) : 0;

  let u: number;
  if (a.label === 'Salto' && b.label === 'Chute voador') {
    u = easeOutQuart(rawU);
  } else if (a.label === 'Preparação' && b.label === 'Impulso') {
    u = easeOutQuart(rawU);
  } else if (a.label === 'Recuperação' && b.label === 'Retorno') {
    u = easeOutQuart(rawU);
  } else if (a.label === 'Retorno' && b.label === 'Guarda') {
    u = easeInOutCubic(rawU);
  } else {
    u = easeInOutQuad(rawU);
  }

  const idleBob = t < 0.08 || t > 0.94 ? Math.sin(t * Math.PI * 16) * 2.2 : 0;

  return {
    t,
    label: getPhaseLabel(t),
    hipX: lerp(a.hipX, b.hipX, u),
    hipY: lerp(a.hipY, b.hipY, u) + idleBob,
    torsoAngle: lerpAngle(a.torsoAngle, b.torsoAngle, u),
    headTilt: lerpAngle(a.headTilt, b.headTilt, u),
    leftUpperArm: lerpAngle(a.leftUpperArm, b.leftUpperArm, u),
    leftForearm: lerpAngle(a.leftForearm, b.leftForearm, u),
    rightUpperArm: lerpAngle(a.rightUpperArm, b.rightUpperArm, u),
    rightForearm: lerpAngle(a.rightForearm, b.rightForearm, u),
    leftThigh: lerpAngle(a.leftThigh, b.leftThigh, u),
    leftShin: lerpAngle(a.leftShin, b.leftShin, u),
    leftFoot: lerpAngle(a.leftFoot, b.leftFoot, u),
    rightThigh: lerpAngle(a.rightThigh, b.rightThigh, u),
    rightShin: lerpAngle(a.rightShin, b.rightShin, u),
    rightFoot: lerpAngle(a.rightFoot, b.rightFoot, u),
    groundClamp: rawU < 0.5 ? a.groundClamp : b.groundClamp,
  };
}

export function buildSkeleton(pose: KeyframePose): SkeletonJoints {
  const hip: Vec2 = { x: pose.hipX, y: pose.hipY };

  const leftKnee = stepPoint(hip, pose.leftThigh, BONES.thigh);
  const leftAnkle = stepPoint(leftKnee, pose.leftShin, BONES.shin);
  const rightKnee = stepPoint(hip, pose.rightThigh, BONES.thigh);
  const rightAnkle = stepPoint(rightKnee, pose.rightShin, BONES.shin);

  let yOffset = 0;
  const maxAnkleY = Math.max(leftAnkle.y, rightAnkle.y);
  if (pose.groundClamp || maxAnkleY > 0) {
    yOffset = -maxAnkleY;
  }

  const shiftedHip: Vec2 = { x: hip.x, y: hip.y + yOffset };
  const shoulder = stepPoint(shiftedHip, pose.torsoAngle, BONES.torso);
  const neck = stepPoint(shoulder, pose.torsoAngle, BONES.neck);
  const head = stepPoint(neck, pose.torsoAngle, BONES.headRadius - 2);

  const leftElbow = stepPoint(shoulder, pose.leftUpperArm, BONES.upperArm);
  const leftHand = stepPoint(leftElbow, pose.leftForearm, BONES.forearm);

  const rightElbow = stepPoint(shoulder, pose.rightUpperArm, BONES.upperArm);
  const rightHand = stepPoint(rightElbow, pose.rightForearm, BONES.forearm);

  const lKnee = { x: leftKnee.x, y: leftKnee.y + yOffset };
  const lAnkle = { x: leftAnkle.x, y: leftAnkle.y + yOffset };
  const lToe = stepPoint(lAnkle, pose.leftFoot, BONES.foot);

  const rKnee = { x: rightKnee.x, y: rightKnee.y + yOffset };
  const rAnkle = { x: rightAnkle.x, y: rightAnkle.y + yOffset };
  const rToe = stepPoint(rAnkle, pose.rightFoot, BONES.foot);

  return {
    hip: shiftedHip,
    shoulder,
    neck,
    head,
    leftElbow,
    leftHand,
    rightElbow,
    rightHand,
    leftKnee: lKnee,
    leftAnkle: lAnkle,
    leftToe: lToe,
    rightKnee: rKnee,
    rightAnkle: rAnkle,
    rightToe: rToe,
    torsoAngleRad: degToRad(pose.torsoAngle),
    headAngleRad: degToRad(pose.torsoAngle + pose.headTilt),
  };
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  c: Vec2,
  width: number,
  color: string,
  footTip?: Vec2
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  if (footTip) {
    ctx.lineTo(footTip.x, footTip.y);
  }
  ctx.stroke();
}

function drawStickFigure(
  ctx: CanvasRenderingContext2D,
  skel: SkeletonJoints,
  options: {
    color: string;
    backLimbColor: string;
    alpha: number;
    lineWidth: number;
  }
) {
  ctx.save();
  ctx.globalAlpha = options.alpha;

  const { lineWidth, color, backLimbColor } = options;

  drawLimb(ctx, skel.hip, skel.leftKnee, skel.leftAnkle, lineWidth * 0.94, backLimbColor, skel.leftToe);
  drawLimb(ctx, skel.shoulder, skel.leftElbow, skel.leftHand, lineWidth * 0.88, backLimbColor);

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth * 1.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(skel.hip.x, skel.hip.y);
  ctx.lineTo(skel.neck.x, skel.neck.y);
  ctx.stroke();

  ctx.fillStyle = options.alpha < 1 ? color : '#111827';
  ctx.beginPath();
  ctx.arc(skel.head.x, skel.head.y, BONES.headRadius, 0, Math.PI * 2);
  ctx.fill();

  drawLimb(ctx, skel.shoulder, skel.rightElbow, skel.rightHand, lineWidth * 0.92, color);
  drawLimb(ctx, skel.hip, skel.rightKnee, skel.rightAnkle, lineWidth * 1.0, color, skel.rightToe);

  ctx.restore();
}

function drawHeadbandMotion(
  ctx: CanvasRenderingContext2D,
  skel: SkeletonJoints,
  tNorm: number
) {
  const speed = Math.sin(Math.min(1, Math.max(0, (tNorm - 0.14) / 0.65)) * Math.PI);
  const wave = Math.sin(tNorm * Math.PI * 18) * (4 + speed * 5);
  const trailLen = 18 + speed * 32;

  ctx.save();
  ctx.strokeStyle = '#dc2626';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const yBand = skel.head.y - 5;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(skel.head.x - BONES.headRadius * 0.9, yBand);
  ctx.lineTo(skel.head.x + BONES.headRadius * 0.9, yBand);
  ctx.stroke();

  const anchorX = skel.head.x - BONES.headRadius * 0.88;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(anchorX, yBand);
  ctx.quadraticCurveTo(
    anchorX - trailLen * 0.45,
    yBand - 6 + wave * 0.6,
    anchorX - trailLen,
    yBand + 2 - wave
  );
  ctx.moveTo(anchorX, yBand + 2);
  ctx.quadraticCurveTo(
    anchorX - trailLen * 0.4,
    yBand + 7 - wave * 0.5,
    anchorX - trailLen * 0.82,
    yBand + 11 + wave * 0.7
  );
  ctx.stroke();

  ctx.restore();
}

function drawDustPuffs(ctx: CanvasRenderingContext2D, tNorm: number) {
  if (tNorm >= 0.19 && tNorm <= 0.38) {
    const p = (tNorm - 0.19) / 0.19;
    const alpha = Math.sin(p * Math.PI) * 0.32;
    ctx.save();
    ctx.fillStyle = `rgba(100, 116, 139, ${alpha.toFixed(3)})`;
    const base = -92;
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dx = side * (16 + i * 11 + p * 34);
      const dy = -(4 + p * (10 + i * 3));
      const r = (4 + (i % 2) * 3) * (1 - p * 0.45);
      ctx.beginPath();
      ctx.arc(base + dx, dy, Math.max(0.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (tNorm >= 0.76 && tNorm <= 0.94) {
    const p = (tNorm - 0.76) / 0.18;
    const alpha = Math.sin(p * Math.PI) * 0.34;
    ctx.save();
    ctx.fillStyle = `rgba(100, 116, 139, ${alpha.toFixed(3)})`;
    const base = 124;
    for (let i = 0; i < 5; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dx = side * (14 + i * 10 + p * 38);
      const dy = -(3 + p * (12 + (i % 3) * 4));
      const r = (4.5 + (i % 2) * 3.5) * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(base + dx, dy, Math.max(0.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawActionLines(ctx: CanvasRenderingContext2D, skel: SkeletonJoints, tNorm: number) {
  if (tNorm >= 0.28 && tNorm <= 0.65) {
    const intensity = Math.sin(((tNorm - 0.28) / 0.37) * Math.PI);
    const alpha = intensity * 0.48;

    ctx.save();
    ctx.strokeStyle = `rgba(17, 24, 39, ${alpha.toFixed(3)})`;
    ctx.lineCap = 'round';

    const streaks = [
      { ox: -135, oy: -18, len: 74, w: 2.0 },
      { ox: -165, oy: 6, len: 96, w: 2.6 },
      { ox: -120, oy: 28, len: 58, w: 1.6 },
      { ox: -145, oy: -40, len: 52, w: 1.5 },
    ];

    for (const s of streaks) {
      ctx.lineWidth = s.w;
      const sx = skel.hip.x + s.ox;
      const sy = skel.hip.y + s.oy;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + s.len * (0.65 + intensity * 0.45), sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (tNorm >= 0.41 && tNorm <= 0.58) {
    const p = (tNorm - 0.41) / 0.17;
    const alpha = Math.sin(p * Math.PI);
    const impactX = skel.rightAnkle.x + 22;
    const impactY = skel.rightAnkle.y - 4;

    ctx.save();
    ctx.strokeStyle = `rgba(220, 38, 38, ${(alpha * 0.65).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(impactX, impactY, 16 + p * 34, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();

    ctx.strokeStyle = `rgba(17, 24, 39, ${(alpha * 0.85).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    const rays = 8;
    const innerR = 10 + p * 14;
    const outerR = 26 + p * 36;
    for (let i = 0; i < rays; i++) {
      const ang = -Math.PI * 0.55 + (i / (rays - 1)) * Math.PI * 1.1;
      const lenScale = i % 2 === 0 ? 1 : 0.68;
      ctx.beginPath();
      ctx.moveTo(impactX + Math.cos(ang) * innerR, impactY + Math.sin(ang) * innerR);
      ctx.lineTo(
        impactX + Math.cos(ang) * (outerR * lenScale),
        impactY + Math.sin(ang) * (outerR * lenScale)
      );
      ctx.stroke();
    }
    ctx.restore();
  }
}

export interface RenderOptions {
  width: number;
  height: number;
  tNorm: number;
  showActionLines: boolean;
  showOnionSkin: boolean;
}

export function renderFlyingKickScene(ctx: CanvasRenderingContext2D, opts: RenderOptions) {
  const { width, height, tNorm, showActionLines, showOnionSkin } = opts;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  const scale = Math.min(width / 640, height / 380) * 0.94;
  const clampedScale = Math.max(0.55, Math.min(1.55, scale));

  const groundY = height * 0.78;
  const centerX = width * 0.48;

  let shakeX = 0;
  let shakeY = 0;
  if (showActionLines && tNorm >= 0.42 && tNorm <= 0.53) {
    const p = (tNorm - 0.42) / 0.11;
    const amp = Math.sin(p * Math.PI) * 3.8;
    shakeX = Math.sin(tNorm * 310) * amp;
    shakeY = Math.cos(tNorm * 270) * amp * 0.7;
  }

  ctx.translate(centerX + shakeX, groundY + shakeY);
  ctx.scale(clampedScale, clampedScale);

  const floorHalfWidth = Math.max(width / clampedScale, 600);
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-floorHalfWidth, 0);
  ctx.lineTo(floorHalfWidth, 0);
  ctx.stroke();

  const pose = samplePose(tNorm);
  const skel = buildSkeleton(pose);

  const altitude = Math.max(0, -skel.hip.y - 78);
  const shadowFactor = Math.max(0.32, 1 - altitude / 195);
  ctx.fillStyle = `rgba(17, 24, 39, ${(0.12 * shadowFactor).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(skel.hip.x, 3, 46 * shadowFactor, 6.5 * shadowFactor, 0, 0, Math.PI * 2);
  ctx.fill();

  if (showOnionSkin) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const sPose = samplePose(i / steps);
      const sSkel = buildSkeleton(sPose);
      if (i === 0) ctx.moveTo(sSkel.hip.x, sSkel.hip.y);
      else ctx.lineTo(sSkel.hip.x, sSkel.hip.y);
    }
    ctx.stroke();
    ctx.restore();

    const ghosts = [
      { dt: -0.11, alpha: 0.08 },
      { dt: -0.07, alpha: 0.14 },
      { dt: -0.035, alpha: 0.22 },
    ];
    for (const g of ghosts) {
      const gPose = samplePose(tNorm + g.dt);
      const gSkel = buildSkeleton(gPose);
      drawStickFigure(ctx, gSkel, {
        color: '#64748b',
        backLimbColor: '#94a3b8',
        alpha: g.alpha,
        lineWidth: 7.5,
      });
    }
  }

  drawDustPuffs(ctx, tNorm);

  if (showActionLines) {
    drawActionLines(ctx, skel, tNorm);
  }

  drawStickFigure(ctx, skel, {
    color: '#111827',
    backLimbColor: '#374151',
    alpha: 1,
    lineWidth: 8.5,
  });

  drawHeadbandMotion(ctx, skel, tNorm);

  ctx.restore();
}
