import {
  POSES,
  StickPose,
  blendPose,
  clamp01,
  drawGroundShadow,
  drawStickman,
  easeInOutCubic,
  easeOutBack,
  easeOutQuart,
  lerp,
  segProgress,
  walkCyclePose,
} from './stickmanRig';

function drawTears(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  intensity = 1
) {
  ctx.save();
  ctx.fillStyle = `rgba(56, 189, 248, ${(0.85 * intensity).toFixed(3)})`;
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 10;
  for (let i = 0; i < 4; i++) {
    const p = (time * 2.2 + i * 0.27) % 1;
    const dx = (i % 2 === 0 ? -1 : 1) * (10 + p * 18) + (i > 1 ? 6 : 0);
    const dy = p * p * 44;
    const r = (3.4 - p * 1.4) * intensity;
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, Math.max(0.8, r * 0.8), Math.max(1, r * 1.3), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawImpactBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  p: number,
  color = '#fbbf24'
) {
  if (p <= 0 || p >= 1) return;
  const alpha = Math.sin(p * Math.PI);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.globalAlpha = alpha * 0.9;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, 16 + p * 48, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  const rays = 12;
  for (let i = 0; i < rays; i++) {
    const ang = -Math.PI * 0.7 + (i / (rays - 1)) * Math.PI * 1.4;
    const r1 = 12 + p * 20;
    const r2 = (i % 2 === 0 ? 54 : 38) + p * 54;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1);
    ctx.lineTo(x + Math.cos(ang) * r2, y + Math.sin(ang) * r2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDust(
  ctx: CanvasRenderingContext2D,
  x: number,
  p: number,
  spread = 46,
  count = 5
) {
  if (p <= 0 || p >= 1) return;
  const alpha = Math.sin(p * Math.PI) * 0.45;
  ctx.save();
  ctx.fillStyle = `rgba(251, 191, 36, ${alpha.toFixed(3)})`;
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 8;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const dx = side * (12 + i * 9 + p * spread);
    const dy = -(4 + p * (14 + (i % 3) * 5));
    const r = (4.5 + (i % 2) * 3.5) * (1 - p * 0.45);
    ctx.beginPath();
    ctx.arc(x + dx, dy, Math.max(0.5, r), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawInkLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: { size?: number; color?: string; align?: CanvasTextAlign; weight?: number; alpha?: number } = {}
) {
  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;
  ctx.font = `${opts.weight ?? 700} ${opts.size ?? 14}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = opts.color ?? '#f8fafc';
  ctx.shadowColor = opts.color ?? '#f8fafc';
  ctx.shadowBlur = 10;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

// -----------------------------------------------------------------------------
// SCENE 1 (0.0s – 3.0s): "Para de chorar, já deu."
// -----------------------------------------------------------------------------
function renderSceneCry(ctx: CanvasRenderingContext2D, t: number) {
  const shake = t < 1.7 ? Math.sin(t * 36) * 2.2 : 0;
  const rise = easeInOutCubic(segProgress(t, 1.75, 2.75));
  const wipe = segProgress(t, 1.45, 2.15);

  const standPose: StickPose = {
    hipX: 0,
    hipY: -80,
    torsoAngle: -84,
    leftUpperArm: 68,
    leftForearm: -45,
    rightUpperArm: lerp(-22, 65, easeInOutCubic(segProgress(t, 1.85, 2.65))),
    rightForearm: lerp(-95, -24, easeInOutCubic(segProgress(t, 1.85, 2.65))),
    leftThigh: 108,
    leftShin: 90,
    rightThigh: 72,
    rightShin: 92,
    groundClamp: true,
  };

  const cloudAlpha = 1 - easeOutQuart(segProgress(t, 1.65, 2.45));
  if (cloudAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = cloudAlpha * 0.35;
    ctx.fillStyle = '#334155';
    const cy = -215 - (1 - cloudAlpha) * 28;
    ctx.beginPath();
    ctx.arc(-28, cy, 24, 0, Math.PI * 2);
    ctx.arc(0, cy - 10, 30, 0, Math.PI * 2);
    ctx.arc(30, cy, 23, 0, Math.PI * 2);
    ctx.fillRect(-30, cy, 62, 24);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      const rx = -34 + i * 14;
      const ry = ((t * 140 + i * 28) % 105) + cy + 28;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (t >= 1.62 && t <= 2.25) {
    const p = segProgress(t, 1.62, 2.25);
    const len = easeOutQuart(Math.min(1, p * 2)) * 220;
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    ctx.globalAlpha = (1 - p) * 0.95;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, -142);
    ctx.lineTo(len * 0.5, -142);
    ctx.stroke();
    ctx.restore();
  }

  const cryPose = POSES.kneelCry(0, shake);
  const pose = blendPose(cryPose, standPose, rise);

  drawGroundShadow(ctx, pose.hipX, lerp(42, 34, rise), lerp(0.18, 0.14, rise), '#fbbf24');
  const joints = drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 9,
    headbandEnergy: rise > 0.3 ? 0.35 : 0.1,
    glowColor: '#fbbf24',
  });

  if (t < 1.85) {
    drawTears(ctx, joints.head.x + 12, joints.head.y + 4, t, 1 - wipe * 0.85);
  }
  drawDust(ctx, 0, segProgress(t, 1.75, 2.35), 32, 4);
}

// -----------------------------------------------------------------------------
// SCENE 2 (3.0s – 8.4s): "Você não é vítima de nada..."
// -----------------------------------------------------------------------------
function renderSceneAccountability(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 3.0;
  const isCausador = lt >= 2.2;

  const arrowPush = easeOutQuart(segProgress(lt, 0.75, 1.85));
  if (lt < 2.5) {
    const fadeOut = 1 - segProgress(lt, 1.8, 2.5);
    ctx.save();
    ctx.globalAlpha = fadeOut;
    const ax = 128 + arrowPush * 130;
    const ay = -112 - arrowPush * 40;
    ctx.translate(ax, ay);
    ctx.rotate(arrowPush * 0.45);
    drawRoundedRect(ctx, -46, -20, 92, 40, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawInkLabel(ctx, 'VÍTIMA', 0, 0, { size: 13, color: '#94a3b8', weight: 700 });

    if (lt > 0.65) {
      const xp = easeOutQuart(segProgress(lt, 0.65, 1.05));
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-36, -14);
      ctx.lineTo(lerp(-36, 36, xp), lerp(-14, 14, xp));
      ctx.moveTo(36, -14);
      ctx.lineTo(lerp(36, -36, xp), lerp(-14, 14, xp));
      ctx.stroke();
    }
    ctx.restore();
  }

  if (isCausador) {
    const cp = segProgress(lt, 2.2, 5.4);
    const pulse = (lt * 1.6) % 1;
    const mirrorAlpha = easeOutQuart(segProgress(lt, 2.5, 3.3)) * 0.35;
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.globalAlpha = mirrorAlpha;
    drawRoundedRect(ctx, 96, -196, 86, 186, 10);
    ctx.stroke();
    ctx.restore();

    drawStickman(ctx, POSES.standNeutral(138), {
      alpha: mirrorAlpha * 0.85,
      facing: -1,
      headband: true,
      headbandDir: 1,
      headbandWavePhase: t * 5,
      headbandEnergy: 0.15,
      glowColor: '#38bdf8',
    });

    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    ctx.globalAlpha = (1 - pulse) * 0.65;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-8, -118, 12 + pulse * 44 * Math.min(1, cp * 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawInkLabel(ctx, 'EU SOU O CAUSADOR', 0, -214, {
      size: 13,
      color: '#fbbf24',
      weight: 700,
      alpha: easeOutQuart(segProgress(lt, 2.4, 2.9)),
    });
  }

  const pushPose: StickPose = {
    hipX: -22,
    hipY: -80,
    torsoAngle: -72,
    leftUpperArm: 22,
    leftForearm: -4,
    rightUpperArm: 10,
    rightForearm: -6,
    leftThigh: 122,
    leftShin: 94,
    rightThigh: 60,
    rightShin: 94,
    groundClamp: true,
  };
  const pointSelfPose: StickPose = {
    hipX: -22,
    hipY: -83,
    torsoAngle: -90,
    leftUpperArm: 102,
    leftForearm: 88,
    rightUpperArm: 62,
    rightForearm: -148,
    leftThigh: 104,
    leftShin: 90,
    rightThigh: 76,
    rightShin: 90,
    groundClamp: true,
  };

  let pose: StickPose;
  if (lt < 0.75) {
    pose = blendPose(POSES.standGuard(-22), pushPose, easeOutQuart(segProgress(lt, 0.3, 0.75)));
  } else if (lt < 2.2) {
    pose = blendPose(pushPose, POSES.standNeutral(-22), easeInOutCubic(segProgress(lt, 1.4, 2.2)));
  } else {
    pose = blendPose(
      POSES.standNeutral(-22),
      pointSelfPose,
      easeOutBack(segProgress(lt, 2.2, 2.85))
    );
  }

  drawGroundShadow(ctx, pose.hipX, 38, 0.15, '#fbbf24');
  drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 8,
    headbandEnergy: isCausador ? 0.3 : 0.4,
    glowColor: '#fbbf24',
  });
}

// -----------------------------------------------------------------------------
// SCENE 3 (8.4s – 14.5s): "Tu não passou na prova..."
// -----------------------------------------------------------------------------
function renderSceneExam(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 8.4;

  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.fillStyle = '#0f172a';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';

  drawRoundedRect(ctx, 28, -78, 128, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(42, -68);
  ctx.lineTo(42, 0);
  ctx.moveTo(142, -68);
  ctx.lineTo(142, 0);
  ctx.stroke();

  if (lt >= 2.2) {
    const ca = easeOutQuart(segProgress(lt, 2.2, 2.8));
    ctx.save();
    ctx.globalAlpha = ca;
    ctx.strokeStyle = '#475569';
    ctx.fillStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(100, -172, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const fastAngle = (lt - 2.2) * 7.5;
    ctx.beginPath();
    ctx.moveTo(100, -172);
    ctx.lineTo(100 + Math.cos(fastAngle) * 18, -172 + Math.sin(fastAngle) * 18);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const drop = easeOutBack(segProgress(lt, 0.15, 0.85));
  const examX = 68;
  const examY = lerp(-240, -138, drop);
  const examAlpha = lt < 3.4 ? 1 : 1 - segProgress(lt, 3.4, 4.1);
  if (examAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = examAlpha;
    ctx.translate(examX, examY);
    ctx.rotate(lerp(-0.18, 0.05, drop));
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -38, -48, 76, 96, 4);
    ctx.fill();
    ctx.stroke();
    drawInkLabel(ctx, 'PROVA', 0, -35, { size: 9, color: '#94a3b8', weight: 700 });

    if (lt >= 0.85) {
      const sp = easeOutQuart(segProgress(lt, 0.85, 1.1));
      ctx.save();
      ctx.scale(lerp(2.2, 1, sp), lerp(2.2, 1, sp));
      ctx.rotate(-0.18);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -28, -14, 56, 28, 4);
      ctx.stroke();
      drawInkLabel(ctx, 'ZERO', 0, 1, { size: 12, color: '#ef4444', weight: 700 });
      ctx.restore();
    }
    ctx.restore();
  }

  const shockPose: StickPose = {
    hipX: -72,
    hipY: -80,
    torsoAngle: -98,
    leftUpperArm: -115,
    leftForearm: -45,
    rightUpperArm: -65,
    rightForearm: -120,
    leftThigh: 112,
    leftShin: 92,
    rightThigh: 72,
    rightShin: 94,
    groundClamp: true,
  };
  const phonePose: StickPose = {
    hipX: -72,
    hipY: -78,
    torsoAngle: -78,
    leftUpperArm: 86,
    leftForearm: 38,
    rightUpperArm: 42,
    rightForearm: -14,
    leftThigh: 108,
    leftShin: 90,
    rightThigh: 76,
    rightShin: 90,
    groundClamp: true,
  };
  const leanDeskPose: StickPose = {
    hipX: -12,
    hipY: -76,
    torsoAngle: -62,
    leftUpperArm: 30,
    leftForearm: 22,
    rightUpperArm: 22,
    rightForearm: 28,
    leftThigh: 118,
    leftShin: 94,
    rightThigh: 64,
    rightShin: 96,
    groundClamp: true,
  };

  let pose: StickPose;
  if (lt < 1.9) {
    pose = blendPose(POSES.standNeutral(-72), shockPose, easeOutQuart(segProgress(lt, 0.75, 1.15)));
  } else if (lt < 4.35) {
    pose = blendPose(shockPose, phonePose, easeInOutCubic(segProgress(lt, 1.9, 2.55)));
  } else {
    pose = blendPose(phonePose, leanDeskPose, easeOutQuart(segProgress(lt, 4.35, 5.1)));
  }

  drawGroundShadow(ctx, pose.hipX, 38, 0.15, '#a855f7');
  const joints = drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 6,
    headbandEnergy: lt > 4.35 ? 0.35 : 0.12,
    glowColor: '#a855f7', // Electric neon purple
  });

  if (lt >= 2.25 && lt <= 4.7) {
    const dropP = segProgress(lt, 4.35, 4.7);
    ctx.save();
    ctx.translate(joints.rightHand.x + 6, joints.rightHand.y - 6 + dropP * 60);
    ctx.rotate(dropP * 1.4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-5, -9, 10, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3.5, -7, 7, 13);
    ctx.restore();
  }
}

// -----------------------------------------------------------------------------
// SCENE 4 (14.5s – 18.4s): "Teu negócio quebrou..."
// -----------------------------------------------------------------------------
function renderSceneBusiness(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 14.5;
  const crash = easeOutQuart(segProgress(lt, 0.3, 1.35));

  ctx.save();
  ctx.translate(10, 0);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-40, -185);
  ctx.lineTo(-40, -18);
  ctx.lineTo(175, -18);
  ctx.stroke();

  ctx.strokeStyle = crash > 0.45 ? '#ef4444' : '#38bdf8';
  ctx.shadowColor = crash > 0.45 ? '#ef4444' : '#38bdf8';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, -125);
  ctx.lineTo(18, -148);
  ctx.lineTo(54, -122);
  ctx.lineTo(lerp(54, 148, crash), lerp(-122, -26, crash));
  ctx.stroke();

  if (lt >= 0.85) {
    const sp = easeOutBack(segProgress(lt, 0.85, 1.4));
    ctx.save();
    ctx.translate(78, lerp(-225, -172, sp));
    ctx.rotate(lerp(-0.28, -0.14, sp));
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -46, -16, 92, 32, 5);
    ctx.fill();
    ctx.stroke();
    drawInkLabel(ctx, 'FECHADO', 0, 1, { size: 12, color: '#ef4444', weight: 700 });
    ctx.restore();
  }
  ctx.restore();

  const despairPose: StickPose = {
    hipX: -102,
    hipY: -78,
    torsoAngle: -78,
    leftUpperArm: -52,
    leftForearm: -145,
    rightUpperArm: -38,
    rightForearm: -142,
    leftThigh: 112,
    leftShin: 92,
    rightThigh: 72,
    rightShin: 94,
    groundClamp: true,
  };
  const resolvedPose: StickPose = {
    hipX: -94,
    hipY: -80,
    torsoAngle: -84,
    leftUpperArm: 84,
    leftForearm: 38,
    rightUpperArm: 74,
    rightForearm: -18,
    leftThigh: 110,
    leftShin: 92,
    rightThigh: 70,
    rightShin: 92,
    groundClamp: true,
  };

  let pose: StickPose;
  if (lt < 2.2) {
    pose = blendPose(POSES.standNeutral(-102), despairPose, easeOutQuart(segProgress(lt, 0.4, 1.0)));
  } else {
    pose = blendPose(despairPose, resolvedPose, easeInOutCubic(segProgress(lt, 2.2, 3.2)));
  }

  drawGroundShadow(ctx, pose.hipX, 38, 0.15, '#38bdf8');
  drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 8,
    headbandEnergy: lt > 2.4 ? 0.36 : 0.15,
    glowColor: '#38bdf8', // Neon cyan
  });

  if (crash > 0.7 && crash < 0.99) {
    drawDust(ctx, 158, segProgress(lt, 1.15, 1.75), 34, 4);
  }
}

// -----------------------------------------------------------------------------
// SCENE 5 (18.4s – 28.5s): "Sua mulher foi escolher..."
// -----------------------------------------------------------------------------
function renderSceneFamily(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 18.4;
  const walkP = easeInOutCubic(segProgress(lt, 0.2, 4.8));

  const doorAlpha = clamp01(segProgress(lt, 0.4, 2.2)) * 0.5;
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = '#0f172a';
  ctx.globalAlpha = doorAlpha;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 185, -182, 74, 182, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const womanX = lerp(18, 174, walkP);
  const kid1X = womanX + 38;
  const kid2X = womanX + 68;
  const walkPhase = lt * 4.5;
  const isWalking = lt < 4.9;

  const womanPose = isWalking ? walkCyclePose(womanX, walkPhase) : POSES.standNeutral(womanX);
  const kid1Pose = isWalking ? walkCyclePose(kid1X, walkPhase + 1.1) : POSES.standNeutral(kid1X);
  const kid2Pose = isWalking ? walkCyclePose(kid2X, walkPhase + 2.1) : POSES.standNeutral(kid2X);

  const familyAlpha = lt < 7.8 ? 1 : lerp(1, 0.45, segProgress(lt, 7.8, 9.8));
  ctx.save();
  ctx.globalAlpha = familyAlpha;

  drawGroundShadow(ctx, womanX, 26, 0.08, '#a855f7');
  drawStickman(ctx, womanPose, {
    scale: 0.94,
    skirt: true,
    facing: lt > 6.3 && lt < 8.4 ? -1 : 1,
    glowColor: '#a855f7',
  });
  drawStickman(ctx, kid1Pose, { scale: 0.56, glowColor: '#a855f7' });
  drawStickman(ctx, kid2Pose, { scale: 0.46, glowColor: '#a855f7' });
  ctx.restore();

  if (lt >= 3.4 && lt <= 7.2) {
    const qa = easeOutQuart(segProgress(lt, 3.4, 4.0)) * (1 - segProgress(lt, 6.4, 7.2));
    drawInkLabel(ctx, '?', -112, -214 + Math.sin(lt * 3) * 4, {
      size: 32,
      color: '#38bdf8',
      weight: 600,
      alpha: qa * 0.85,
    });
  }

  const watchPose: StickPose = {
    hipX: -124,
    hipY: -83,
    torsoAngle: -92,
    leftUpperArm: 102,
    leftForearm: 88,
    rightUpperArm: 80,
    rightForearm: 90,
    leftThigh: 102,
    leftShin: 92,
    rightThigh: 78,
    rightShin: 90,
    groundClamp: true,
  };
  const reflectPose: StickPose = {
    hipX: -124,
    hipY: -80,
    torsoAngle: -78,
    leftUpperArm: 96,
    leftForearm: 84,
    rightUpperArm: -28,
    rightForearm: -135,
    leftThigh: 108,
    leftShin: 92,
    rightThigh: 74,
    rightShin: 92,
    groundClamp: true,
  };

  const mainPose = blendPose(watchPose, reflectPose, easeInOutCubic(segProgress(lt, 6.4, 7.4)));
  drawGroundShadow(ctx, mainPose.hipX, 34, 0.15, '#38bdf8');
  drawStickman(ctx, mainPose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 4,
    headbandEnergy: 0.12,
    glowColor: '#38bdf8',
  });
}

// -----------------------------------------------------------------------------
// SCENE 6 (28.5s – 30.4s): "Você tá choramingando."
// -----------------------------------------------------------------------------
function renderSceneWhine(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 28.5;
  const shake = lt < 1.25 ? Math.sin(t * 48) * 3.5 : 0;
  const cutP = segProgress(lt, 1.25, 1.75);

  const pose = blendPose(
    POSES.kneelCry(0, shake),
    POSES.standGuard(0),
    easeOutQuart(segProgress(lt, 1.25, 1.85))
  );

  drawGroundShadow(ctx, pose.hipX, 42, 0.15, '#38bdf8');
  const joints = drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 14,
    headbandEnergy: 0.25 + cutP * 0.25,
    glowColor: '#38bdf8',
  });

  if (lt < 1.3) {
    drawTears(ctx, joints.head.x + 12, joints.head.y + 4, t, 1.15);
  }

  if (lt >= 1.18 && lt <= 1.85) {
    const p = segProgress(lt, 1.18, 1.85);
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 12;
    ctx.globalAlpha = (1 - p) * 0.95;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-140, -195);
    ctx.lineTo(lerp(-140, 140, easeOutQuart(Math.min(1, p * 2.4))), lerp(-195, -52, easeOutQuart(Math.min(1, p * 2.4))));
    ctx.stroke();
    ctx.restore();
  }
}

// -----------------------------------------------------------------------------
// SCENE 7 (30.4s – 34.8s): "Cara, a sua mãe morreu."
// -----------------------------------------------------------------------------
function renderSceneMother(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 30.4;
  const fadeIn = easeInOutCubic(segProgress(lt, 0.1, 1.1));
  const fadeOut = lt > 3.0 ? 1 - easeInOutCubic(segProgress(lt, 3.0, 4.35)) : 1;
  const spiritAlpha = fadeIn * fadeOut;

  ctx.save();
  const haloGrad = ctx.createRadialGradient(54, -128, 12, 54, -128, 145);
  haloGrad.addColorStop(0, `rgba(251, 191, 36, ${(0.25 * spiritAlpha).toFixed(3)})`);
  haloGrad.addColorStop(0.55, `rgba(56, 189, 248, ${(0.15 * spiritAlpha).toFixed(3)})`);
  haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(54, -128, 145, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 12; i++) {
    const p = (lt * 0.35 + i * 0.09) % 1;
    const px = 12 + Math.sin(i * 2.4 + lt * 1.4) * 58 + 38;
    const py = -12 - p * 210;
    const r = 2 + (i % 3) * 1.2;
    ctx.fillStyle = `rgba(251, 191, 36, ${(Math.sin(p * Math.PI) * 0.6 * spiritAlpha).toFixed(3)})`;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const motherPose: StickPose = {
    hipX: 54,
    hipY: -84 - (1 - fadeOut) * 44,
    torsoAngle: -96,
    leftUpperArm: 138,
    leftForearm: 158,
    rightUpperArm: 86,
    rightForearm: 96,
    leftThigh: 98,
    leftShin: 90,
    rightThigh: 82,
    rightShin: 90,
    groundClamp: fadeOut > 0.9,
  };

  drawStickman(ctx, motherPose, {
    alpha: spiritAlpha * 0.85,
    scale: 0.96,
    skirt: true,
    facing: 1,
    glowColor: '#fbbf24',
  });

  if (lt >= 1.5) {
    const hp = easeOutQuart(segProgress(lt, 1.5, 2.2));
    const ha = hp * fadeOut;
    ctx.save();
    ctx.translate(4, -142 - (1 - fadeOut) * 28);
    ctx.scale(0.85 + Math.sin(lt * 5) * 0.08, 0.85 + Math.sin(lt * 5) * 0.08);
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 12;
    ctx.globalAlpha = ha * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-12, -4, -12, -16, 0, -7);
    ctx.bezierCurveTo(12, -16, 12, -4, 0, 6);
    ctx.fill();
    ctx.restore();
  }

  const sonPose: StickPose = {
    hipX: -48,
    hipY: -83,
    torsoAngle: -92,
    leftUpperArm: 100,
    leftForearm: 88,
    rightUpperArm: 64,
    rightForearm: -142,
    leftThigh: 100,
    leftShin: 92,
    rightThigh: 80,
    rightShin: 90,
    groundClamp: true,
  };

  drawGroundShadow(ctx, sonPose.hipX, 34, 0.15, '#fbbf24');
  drawStickman(ctx, sonPose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 3.5,
    headbandEnergy: 0.12,
    glowColor: '#fbbf24',
  });
}

// -----------------------------------------------------------------------------
// SCENE 8 (34.8s – 39.8s): "E ela com certeza não quer..."
// -----------------------------------------------------------------------------
function renderSceneCycle(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 34.8;
  const arcP = segProgress(lt, 0.0, 5.0);

  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, 178, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.setLineDash([]);

  const ang = lerp(Math.PI * 1.16, Math.PI * 1.84, arcP);
  const ox = Math.cos(ang) * 178;
  const oy = Math.sin(ang) * 178;
  ctx.fillStyle = '#fbbf24';
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(ox, oy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const leafP = (lt * 0.28) % 1;
  const lx = 90 + Math.sin(lt * 2.5) * 32;
  const ly = -180 + leafP * 170;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(Math.sin(lt * 3) * 0.6);
  ctx.fillStyle = '#38bdf8';
  ctx.globalAlpha = Math.sin(leafP * Math.PI) * 0.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const bowPose: StickPose = {
    hipX: -24,
    hipY: -82,
    torsoAngle: -78,
    leftUpperArm: 96,
    leftForearm: 88,
    rightUpperArm: 84,
    rightForearm: 90,
    leftThigh: 102,
    leftShin: 92,
    rightThigh: 78,
    rightShin: 90,
    groundClamp: true,
  };
  const readyPose = POSES.standGuard(-96);

  let pose: StickPose;
  if (lt < 3.0) {
    pose = blendPose(bowPose, POSES.standNeutral(-24), easeInOutCubic(segProgress(lt, 1.4, 2.8)));
  } else {
    pose = blendPose(
      POSES.standNeutral(-24),
      readyPose,
      easeInOutCubic(segProgress(lt, 3.0, 4.9))
    );
  }

  drawGroundShadow(ctx, pose.hipX, 34, 0.15, '#fbbf24');
  drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * (4 + arcP * 6),
    headbandEnergy: lerp(0.15, 0.45, segProgress(lt, 3.0, 5.0)),
    glowColor: '#fbbf24',
  });
}

// -----------------------------------------------------------------------------
// SCENE 9 (39.8s – 43.2s): "...o filho dela se entregue." -> FLYING KICK!
// -----------------------------------------------------------------------------
function renderSceneClimaxKick(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 39.8;
  const impactTime = 1.65;
  const wallX = 96;
  const hitP = segProgress(lt, impactTime, impactTime + 1.4);

  if (lt < impactTime) {
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, wallX - 24, -222, 48, 222, 4);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(wallX, -112);
    ctx.rotate(-Math.PI / 2);
    drawInkLabel(ctx, 'DESISTIR', 0, 1, { size: 16, color: '#38bdf8', weight: 700, alpha: 0.95 });
    ctx.restore();
    ctx.restore();
  } else {
    const shardSeeds = [
      { vx: 210, vy: -190, rot: 4.5, w: 28, h: 24, y0: -200 },
      { vx: 320, vy: -90, rot: -6.2, w: 34, h: 28, y0: -165 },
      { vx: 160, vy: -260, rot: 7.0, w: 20, h: 18, y0: -190 },
      { vx: 280, vy: 20, rot: 3.4, w: 32, h: 26, y0: -120 },
      { vx: 380, vy: -150, rot: -5.1, w: 24, h: 22, y0: -140 },
      { vx: 190, vy: -30, rot: 5.8, w: 26, h: 30, y0: -78 },
      { vx: 250, vy: -110, rot: -4.2, w: 18, h: 16, y0: -92 },
      { vx: 340, vy: -40, rot: 6.4, w: 22, h: 20, y0: -48 },
      { vx: 145, vy: -80, rot: -7.5, w: 16, h: 16, y0: -145 },
    ];
    ctx.save();
    for (const s of shardSeeds) {
      const sx = wallX + s.vx * hitP;
      const sy = Math.min(-6, s.y0 + s.vy * hitP + 360 * hitP * hitP);
      const fade = 1 - segProgress(lt, impactTime + 0.85, impactTime + 1.55);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(sx, sy);
      ctx.rotate(s.rot * hitP);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.restore();
    }
    ctx.restore();
  }

  let pose: StickPose;
  if (lt < 0.72) {
    pose = blendPose(
      POSES.standGuard(-115),
      POSES.crouchLaunch(-102),
      easeInOutCubic(segProgress(lt, 0, 0.72))
    );
  } else if (lt < 1.25) {
    pose = blendPose(
      POSES.crouchLaunch(-102),
      {
        hipX: -48,
        hipY: -136,
        torsoAngle: -108,
        leftUpperArm: 156,
        leftForearm: 112,
        rightUpperArm: 16,
        rightForearm: -56,
        leftThigh: 122,
        leftShin: 162,
        rightThigh: -18,
        rightShin: 108,
        groundClamp: false,
      },
      easeOutQuart(segProgress(lt, 0.72, 1.25))
    );
  } else if (lt < 1.88) {
    const kp = segProgress(lt, 1.25, 1.88);
    pose = blendPose(
      POSES.flyingKick(-16, -158),
      POSES.flyingKick(28, -152),
      easeOutQuart(kp)
    );
  } else if (lt < 2.38) {
    pose = blendPose(
      POSES.flyingKick(28, -152),
      POSES.crouchLaunch(88),
      easeInOutCubic(segProgress(lt, 1.88, 2.38))
    );
  } else {
    pose = blendPose(
      POSES.crouchLaunch(88),
      POSES.standGuard(92),
      easeOutQuart(segProgress(lt, 2.38, 2.95))
    );
  }

  if (lt >= 1.1 && lt <= 1.98) {
    const inten = Math.sin(segProgress(lt, 1.1, 1.98) * Math.PI);
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(inten * 0.75).toFixed(3)})`;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.lineCap = 'round';
    const streaks = [
      { ox: -145, oy: -20, len: 88, w: 2.2 },
      { ox: -175, oy: 6, len: 112, w: 2.8 },
      { ox: -125, oy: 28, len: 68, w: 1.8 },
      { ox: -155, oy: -42, len: 58, w: 1.6 },
    ];
    for (const s of streaks) {
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(pose.hipX + s.ox, pose.hipY + s.oy);
      ctx.lineTo(pose.hipX + s.ox + s.len, pose.hipY + s.oy);
      ctx.stroke();
    }
    ctx.restore();
  }

  const altitude = Math.max(0, -pose.hipY - 78);
  const sf = Math.max(0.32, 1 - altitude / 190);
  drawGroundShadow(ctx, pose.hipX, 44 * sf, 0.15 * sf, '#38bdf8');

  drawDust(ctx, -98, segProgress(lt, 0.72, 1.25), 42, 5);
  drawDust(ctx, 90, segProgress(lt, 2.25, 2.85), 48, 6);

  drawStickman(ctx, pose, {
    headband: true,
    headbandDir: -1,
    headbandWavePhase: t * 18,
    headbandEnergy: lt < 2.2 ? 0.95 : 0.45,
    glowColor: '#38bdf8',
  });

  drawImpactBurst(ctx, wallX + 16, -158, segProgress(lt, impactTime - 0.04, impactTime + 0.55), '#38bdf8');
}

// -----------------------------------------------------------------------------
// MASTER STORY RENDERER
// -----------------------------------------------------------------------------
export interface StoryRenderOptions {
  width: number;
  height: number;
  timeSec: number;
}

export function renderStoryScene(ctx: CanvasRenderingContext2D, opts: StoryRenderOptions) {
  const { width, height, timeSec } = opts;

  ctx.save();
  // Pure deep black background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const scale = Math.min(width / 640, height / 400) * 0.95;
  const clampedScale = Math.max(0.5, Math.min(1.5, scale));
  const groundY = height * 0.73;
  const centerX = width * 0.5;

  let shakeX = 0;
  let shakeY = 0;
  if (timeSec >= 41.4 && timeSec <= 41.88) {
    const p = segProgress(timeSec, 41.4, 41.88);
    const amp = (1 - p) * 9;
    shakeX = Math.sin(timeSec * 145) * amp;
    shakeY = Math.cos(timeSec * 120) * amp * 0.75;
  }

  ctx.translate(centerX + shakeX, groundY + shakeY);
  ctx.scale(clampedScale, clampedScale);

  // Glowing floor horizon line on black background
  const floorHalfW = Math.max(width / clampedScale, 680);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-floorHalfW, 0);
  ctx.lineTo(floorHalfW, 0);
  ctx.stroke();

  if (timeSec < 3.0) {
    renderSceneCry(ctx, timeSec);
  } else if (timeSec < 8.4) {
    renderSceneAccountability(ctx, timeSec);
  } else if (timeSec < 14.5) {
    renderSceneExam(ctx, timeSec);
  } else if (timeSec < 18.4) {
    renderSceneBusiness(ctx, timeSec);
  } else if (timeSec < 28.5) {
    renderSceneFamily(ctx, timeSec);
  } else if (timeSec < 30.4) {
    renderSceneWhine(ctx, timeSec);
  } else if (timeSec < 34.8) {
    renderSceneMother(ctx, timeSec);
  } else if (timeSec < 39.8) {
    renderSceneCycle(ctx, timeSec);
  } else {
    renderSceneClimaxKick(ctx, timeSec);
  }

  ctx.restore();
}
