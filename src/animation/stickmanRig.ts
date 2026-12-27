export interface Vec2 {
  x: number;
  y: number;
}

export interface StickPose {
  hipX: number;
  hipY: number;
  torsoAngle: number; // -90 up, 0 right, -180 left
  headTilt?: number;
  leftUpperArm: number;
  leftForearm: number;
  rightUpperArm: number;
  rightForearm: number;
  leftThigh: number;
  leftShin: number;
  leftFoot?: number;
  rightThigh: number;
  rightShin: number;
  rightFoot?: number;
  groundClamp?: boolean;
}

export interface DrawStickOptions {
  scale?: number;
  alpha?: number;
  lineWidth?: number;
  headband?: boolean;
  headbandDir?: number;
  headbandWavePhase?: number;
  headbandEnergy?: number;
  skirt?: boolean;
  facing?: 1 | -1;
  glowColor?: string; // Custom glowing neon color (e.g. #fbbf24 gold, #00f2fe cyan, #a855f7 purple)
}

export interface StickJoints {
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

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return a + diff * t;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function segProgress(time: number, start: number, end: number): number {
  return clamp01((time - start) / Math.max(0.0001, end - start));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function blendPose(a: StickPose, b: StickPose, t: number): StickPose {
  const u = clamp01(t);
  return {
    hipX: lerp(a.hipX, b.hipX, u),
    hipY: lerp(a.hipY, b.hipY, u),
    torsoAngle: lerpAngle(a.torsoAngle, b.torsoAngle, u),
    headTilt: lerpAngle(a.headTilt ?? 0, b.headTilt ?? 0, u),
    leftUpperArm: lerpAngle(a.leftUpperArm, b.leftUpperArm, u),
    leftForearm: lerpAngle(a.leftForearm, b.leftForearm, u),
    rightUpperArm: lerpAngle(a.rightUpperArm, b.rightUpperArm, u),
    rightForearm: lerpAngle(a.rightForearm, b.rightForearm, u),
    leftThigh: lerpAngle(a.leftThigh, b.leftThigh, u),
    leftShin: lerpAngle(a.leftShin, b.leftShin, u),
    leftFoot: lerpAngle(a.leftFoot ?? 4, b.leftFoot ?? 4, u),
    rightThigh: lerpAngle(a.rightThigh, b.rightThigh, u),
    rightShin: lerpAngle(a.rightShin, b.rightShin, u),
    rightFoot: lerpAngle(a.rightFoot ?? 4, b.rightFoot ?? 4, u),
    groundClamp: u < 0.5 ? a.groundClamp : b.groundClamp,
  };
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function stepPt(origin: Vec2, angleDeg: number, length: number): Vec2 {
  const r = degToRad(angleDeg);
  return { x: origin.x + Math.cos(r) * length, y: origin.y + Math.sin(r) * length };
}

export function solveStickJoints(pose: StickPose, scale = 1): StickJoints {
  const s = scale;
  const hip: Vec2 = { x: pose.hipX, y: pose.hipY };

  const leftKnee = stepPt(hip, pose.leftThigh, BONES.thigh * s);
  const leftAnkle = stepPt(leftKnee, pose.leftShin, BONES.shin * s);
  const rightKnee = stepPt(hip, pose.rightThigh, BONES.thigh * s);
  const rightAnkle = stepPt(rightKnee, pose.rightShin, BONES.shin * s);

  let yOff = 0;
  const maxY = Math.max(leftAnkle.y, rightAnkle.y);
  if (pose.groundClamp || maxY > 0) {
    yOff = -maxY;
  }

  const shiftedHip: Vec2 = { x: hip.x, y: hip.y + yOff };
  const shoulder = stepPt(shiftedHip, pose.torsoAngle, BONES.torso * s);
  const neck = stepPt(shoulder, pose.torsoAngle, BONES.neck * s);
  const head = stepPt(neck, pose.torsoAngle, (BONES.headRadius - 2) * s);

  const leftElbow = stepPt(shoulder, pose.leftUpperArm, BONES.upperArm * s);
  const leftHand = stepPt(leftElbow, pose.leftForearm, BONES.forearm * s);
  const rightElbow = stepPt(shoulder, pose.rightUpperArm, BONES.upperArm * s);
  const rightHand = stepPt(rightElbow, pose.rightForearm, BONES.forearm * s);

  const lKnee = { x: leftKnee.x, y: leftKnee.y + yOff };
  const lAnkle = { x: leftAnkle.x, y: leftAnkle.y + yOff };
  const lToe = stepPt(lAnkle, pose.leftFoot ?? 4, BONES.foot * s);

  const rKnee = { x: rightKnee.x, y: rightKnee.y + yOff };
  const rAnkle = { x: rightAnkle.x, y: rightAnkle.y + yOff };
  const rToe = stepPt(rAnkle, pose.rightFoot ?? 4, BONES.foot * s);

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
  };
}

function strokeGlowingLimb(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  c: Vec2,
  width: number,
  baseColor: string,
  glowColor: string,
  toe?: Vec2
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const grad = ctx.createLinearGradient(a.x, a.y, toe ? toe.x : c.x, toe ? toe.y : c.y);
  grad.addColorStop(0, baseColor);
  grad.addColorStop(0.35, baseColor);
  grad.addColorStop(0.85, glowColor);
  grad.addColorStop(1, '#ffffff');

  ctx.strokeStyle = grad;
  ctx.lineWidth = width;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  if (toe) {
    ctx.lineTo(toe.x, toe.y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawStickman(
  ctx: CanvasRenderingContext2D,
  pose: StickPose,
  opts: DrawStickOptions = {}
): StickJoints {
  const {
    scale = 1,
    alpha = 1,
    lineWidth = 8.2 * scale,
    headband = false,
    headbandDir = -1,
    headbandWavePhase = 0,
    headbandEnergy = 0.25,
    skirt = false,
    facing = 1,
    glowColor = '#fbbf24', // Radiant neon gold / fire default
  } = opts;

  ctx.save();
  ctx.globalAlpha *= alpha;

  if (facing === -1) {
    ctx.translate(pose.hipX, 0);
    ctx.scale(-1, 1);
    ctx.translate(-pose.hipX, 0);
  }

  const j = solveStickJoints(pose, scale);

  const baseColor = '#1e293b';

  // Back limbs
  strokeGlowingLimb(ctx, j.hip, j.leftKnee, j.leftAnkle, lineWidth * 0.94, '#0f172a', glowColor, j.leftToe);
  strokeGlowingLimb(ctx, j.shoulder, j.leftElbow, j.leftHand, lineWidth * 0.88, '#0f172a', glowColor);

  if (skirt) {
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.moveTo(j.shoulder.x - 4 * scale, j.shoulder.y + 12 * scale);
    ctx.lineTo(j.shoulder.x + 4 * scale, j.shoulder.y + 12 * scale);
    ctx.lineTo(j.hip.x + 21 * scale, j.hip.y + 22 * scale);
    ctx.lineTo(j.hip.x - 21 * scale, j.hip.y + 22 * scale);
    ctx.closePath();
    ctx.fill();
  }

  // Torso
  ctx.strokeStyle = baseColor;
  ctx.lineWidth = lineWidth * 1.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(j.hip.x, j.hip.y);
  ctx.lineTo(j.neck.x, j.neck.y);
  ctx.stroke();

  // Head
  const headR = BONES.headRadius * scale;
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.arc(j.head.x, j.head.y, headR, 0, Math.PI * 2);
  ctx.fill();

  // Radiant glowing eyes matching glowColor
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 15 * scale;

  ctx.beginPath();
  ctx.ellipse(j.head.x - 5.5 * scale, j.head.y - 2 * scale, 4.5 * scale, 2.5 * scale, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(j.head.x + 5.5 * scale, j.head.y - 2 * scale, 4.5 * scale, 2.5 * scale, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Front limbs
  strokeGlowingLimb(ctx, j.shoulder, j.rightElbow, j.rightHand, lineWidth * 0.92, baseColor, glowColor);
  strokeGlowingLimb(ctx, j.hip, j.rightKnee, j.rightAnkle, lineWidth * 1.0, baseColor, glowColor, j.rightToe);

  if (headband) {
    const dir = headbandDir;
    const bandY = j.head.y - 5 * scale;
    ctx.strokeStyle = '#dc2626';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4.8 * scale;
    ctx.beginPath();
    ctx.moveTo(j.head.x - headR * 0.92, bandY);
    ctx.lineTo(j.head.x + headR * 0.92, bandY);
    ctx.stroke();

    const anchorX = j.head.x + dir * headR * 0.88;
    const len = (17 + headbandEnergy * 30) * scale;
    const wave = Math.sin(headbandWavePhase) * (3.5 + headbandEnergy * 6) * scale;
    ctx.lineWidth = 3.3 * scale;
    ctx.beginPath();
    ctx.moveTo(anchorX, bandY);
    ctx.quadraticCurveTo(
      anchorX + dir * len * 0.45,
      bandY - 4 * scale + wave * 0.5,
      anchorX + dir * len,
      bandY + 2 * scale - wave
    );
    ctx.moveTo(anchorX, bandY + 1.5 * scale);
    ctx.quadraticCurveTo(
      anchorX + dir * len * 0.4,
      bandY + 6 * scale - wave * 0.45,
      anchorX + dir * len * 0.8,
      bandY + 10 * scale + wave * 0.7
    );
    ctx.stroke();
  }

  ctx.restore();

  if (facing === -1) {
    const flip = (p: Vec2): Vec2 => ({ x: 2 * pose.hipX - p.x, y: p.y });
    return {
      hip: flip(j.hip),
      shoulder: flip(j.shoulder),
      neck: flip(j.neck),
      head: flip(j.head),
      leftElbow: flip(j.leftElbow),
      leftHand: flip(j.leftHand),
      rightElbow: flip(j.rightElbow),
      rightHand: flip(j.rightHand),
      leftKnee: flip(j.leftKnee),
      leftAnkle: flip(j.leftAnkle),
      leftToe: flip(j.leftToe),
      rightKnee: flip(j.rightKnee),
      rightAnkle: flip(j.rightAnkle),
      rightToe: flip(j.rightToe),
    };
  }
  return j;
}

export function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  radiusX: number,
  alpha = 0.12,
  glowColor = '#fbbf24'
) {
  ctx.save();
  ctx.fillStyle = glowColor;
  ctx.globalAlpha = alpha * 0.8;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.ellipse(x, 3, Math.max(8, radiusX), Math.max(2.2, radiusX * 0.14), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const POSES = {
  standGuard: (x = 0): StickPose => ({
    hipX: x,
    hipY: -80,
    torsoAngle: -84,
    leftUpperArm: 56,
    leftForearm: -42,
    rightUpperArm: 72,
    rightForearm: -28,
    leftThigh: 108,
    leftShin: 90,
    leftFoot: 2,
    rightThigh: 72,
    rightShin: 92,
    rightFoot: 2,
    groundClamp: true,
  }),
  standNeutral: (x = 0): StickPose => ({
    hipX: x,
    hipY: -84,
    torsoAngle: -90,
    leftUpperArm: 102,
    leftForearm: 88,
    rightUpperArm: 78,
    rightForearm: 92,
    leftThigh: 102,
    leftShin: 92,
    leftFoot: 2,
    rightThigh: 78,
    rightShin: 88,
    rightFoot: 2,
    groundClamp: true,
  }),
  kneelCry: (x = 0, shake = 0): StickPose => ({
    hipX: x + shake,
    hipY: -40,
    torsoAngle: -32,
    leftUpperArm: -28,
    leftForearm: -120,
    rightUpperArm: -18,
    rightForearm: -115,
    leftThigh: 14,
    leftShin: 162,
    leftFoot: 170,
    rightThigh: 22,
    rightShin: 158,
    rightFoot: 166,
    groundClamp: true,
  }),
  crouchLaunch: (x = 0): StickPose => ({
    hipX: x,
    hipY: -54,
    torsoAngle: -48,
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
  }),
  flyingKick: (x = 0, y = -168): StickPose => ({
    hipX: x,
    hipY: y,
    torsoAngle: -156,
    leftUpperArm: 146,
    leftForearm: 118,
    rightUpperArm: -6,
    rightForearm: 32,
    leftThigh: 112,
    leftShin: 184,
    leftFoot: 154,
    rightThigh: -6,
    rightShin: -3,
    rightFoot: -82,
    groundClamp: false,
  }),
};

export function walkCyclePose(x: number, phase: number, facing: 1 | -1 = 1): StickPose {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const lift = Math.abs(c) * 4;
  return {
    hipX: x,
    hipY: -82 - lift,
    torsoAngle: facing === 1 ? -84 : -84,
    leftUpperArm: 90 - s * 28,
    leftForearm: 68 - s * 32,
    rightUpperArm: 90 + s * 28,
    rightForearm: 68 + s * 32,
    leftThigh: 90 - s * 26,
    leftShin: 96 + Math.max(0, s) * 28,
    leftFoot: 6,
    rightThigh: 90 + s * 26,
    rightShin: 96 + Math.max(0, -s) * 28,
    rightFoot: 6,
    groundClamp: true,
  };
}
