// Handcrafted HTML5 Canvas artwork for Solarium: Clockwork Conservatory dome backdrop,
// animated hero & enemy sprites, crisp floating intent badges, targeting spline,
// procedural card emblems, and horizontal branching conservatory atlas.

import { computeEnemyIntentDamage } from './enemies.js';
import { NODE_META, WINGS } from './map.js';

export function getHeroAnchor(width, height) {
  return { x: width * 0.23, y: height * 0.43 };
}

export function getEnemyAnchors(enemies, width, height) {
  const count = enemies.length;
  if (count <= 1) {
    const isBoss = Boolean(enemies[0]?.isBoss);
    return [{ x: width * 0.72, y: height * (isBoss ? 0.38 : 0.41) }];
  }
  if (count === 2) {
    return [
      { x: width * 0.59, y: height * 0.41 },
      { x: width * 0.82, y: height * 0.40 },
    ];
  }
  return enemies.map((_, idx) => ({
    x: width * (0.56 + idx * 0.16),
    y: height * (0.41 + (idx % 2 === 0 ? 0.02 : -0.02)),
  }));
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawConservatoryBackdrop(ctx, width, height, time, wingIndex = 1, bossPhase2 = false, motes = []) {
  // Deep botanical glasshouse sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  if (bossPhase2) {
    sky.addColorStop(0, '#1a0f24');
    sky.addColorStop(0.42, '#34193a');
    sky.addColorStop(0.72, '#1f2b33');
    sky.addColorStop(1, '#0d191c');
  } else if (wingIndex === 2) {
    sky.addColorStop(0, '#102026');
    sky.addColorStop(0.45, '#1b383c');
    sky.addColorStop(0.75, '#193230');
    sky.addColorStop(1, '#0b191b');
  } else if (wingIndex === 3) {
    sky.addColorStop(0, '#11162b');
    sky.addColorStop(0.45, '#1e2c44');
    sky.addColorStop(0.75, '#172b35');
    sky.addColorStop(1, '#0b161c');
  } else {
    sky.addColorStop(0, '#0c1f24');
    sky.addColorStop(0.45, '#16393e');
    sky.addColorStop(0.76, '#143331');
    sky.addColorStop(1, '#0a191b');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Luminous upper conservatory dome glass vault & brass ribs
  const domeCx = width * 0.5;
  const domeCy = height * 0.54;
  const domeR = Math.max(width, height) * 0.58;

  const glow = ctx.createRadialGradient(domeCx, height * 0.12, 20, domeCx, height * 0.25, domeR * 0.9);
  glow.addColorStop(0, bossPhase2 ? 'rgba(255, 168, 92, 0.28)' : 'rgba(247, 214, 128, 0.20)');
  glow.addColorStop(0.48, bossPhase2 ? 'rgba(196, 86, 178, 0.11)' : 'rgba(72, 184, 166, 0.08)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Brass dome arch ribs
  ctx.save();
  ctx.strokeStyle = bossPhase2 ? 'rgba(235, 178, 102, 0.22)' : 'rgba(202, 170, 106, 0.16)';
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i += 1) {
    const spread = i * width * 0.135;
    ctx.beginPath();
    ctx.moveTo(domeCx + spread * 0.22, 0);
    ctx.quadraticCurveTo(domeCx + spread * 0.92, height * 0.26, domeCx + spread * 1.2, height * 0.62);
    ctx.stroke();
  }
  for (let r = 1; r <= 4; r += 1) {
    ctx.beginPath();
    ctx.ellipse(domeCx, height * 0.52, width * (0.22 * r), height * (0.14 * r), 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Diagonal golden sunbeam shafts
  ctx.save();
  for (let i = 0; i < 3; i += 1) {
    const bx = width * (0.24 + i * 0.26);
    const beamGrad = ctx.createLinearGradient(bx, 0, bx - 120, height * 0.66);
    beamGrad.addColorStop(0, bossPhase2 ? 'rgba(255, 196, 120, 0.14)' : 'rgba(250, 224, 152, 0.11)');
    beamGrad.addColorStop(1, 'rgba(250, 224, 152, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 36, 0);
    ctx.lineTo(bx + 64, 0);
    ctx.lineTo(bx - 60, height * 0.68);
    ctx.lineTo(bx - 185, height * 0.68);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Framing conservatory palms & glass terrarium lanterns at far edges
  drawBotanicalFrame(ctx, width, height, time);

  // Perspective marble-and-jade floor terrace
  const floorY = height * 0.50;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
  floorGrad.addColorStop(0, '#132b2d');
  floorGrad.addColorStop(0.32, '#0f2326');
  floorGrad.addColorStop(1, '#081316');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, width, height - floorY);

  // Brass balustrade horizon bar
  ctx.strokeStyle = 'rgba(218, 179, 102, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(width, floorY);
  ctx.stroke();

  // Inlaid astrolabe brass floor rings under combat stage
  ctx.save();
  ctx.strokeStyle = 'rgba(218, 180, 104, 0.18)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.55, width * 0.42, height * 0.085, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(width * 0.23, height * 0.545, 92, 22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(width * 0.72, height * 0.545, 165, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Floating sunlit pollen motes
  ctx.save();
  for (const m of motes) {
    const mx = m.x * width;
    const my = m.y * height * 0.68;
    const pulse = 0.45 + 0.45 * Math.sin(time * 2.2 + m.phase);
    ctx.fillStyle = bossPhase2
      ? `rgba(255, 198, 130, ${0.42 * pulse})`
      : `rgba(250, 228, 158, ${0.38 * pulse})`;
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBotanicalFrame(ctx, width, height, time) {
  ctx.save();
  // Soft silhouette fronds on far left & far right
  ctx.fillStyle = 'rgba(8, 27, 27, 0.65)';
  for (let side = -1; side <= 1; side += 2) {
    const baseX = side < 0 ? 0 : width;
    for (let i = 0; i < 5; i += 1) {
      const sway = Math.sin(time * 1.1 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(baseX, height * (0.18 + i * 0.09));
      ctx.quadraticCurveTo(
        baseX - side * (55 + i * 16),
        height * (0.14 + i * 0.08) + sway,
        baseX - side * (110 + (i % 2) * 32),
        height * (0.23 + i * 0.09) + sway
      );
      ctx.quadraticCurveTo(
        baseX - side * (45 + i * 12),
        height * (0.24 + i * 0.08),
        baseX,
        height * (0.23 + i * 0.09)
      );
      ctx.fill();
    }
  }

  // Hanging brass glasshouse lanterns
  const lanternXs = [width * 0.14, width * 0.86];
  lanternXs.forEach((lx, idx) => {
    const sway = Math.sin(time * 1.4 + idx * 2) * 3;
    const ly = 112;
    ctx.strokeStyle = 'rgba(218, 180, 102, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, 48);
    ctx.lineTo(lx + sway, ly - 16);
    ctx.stroke();

    const lg = ctx.createRadialGradient(lx + sway, ly, 3, lx + sway, ly, 42);
    lg.addColorStop(0, 'rgba(255, 224, 138, 0.42)');
    lg.addColorStop(1, 'rgba(255, 224, 138, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx + sway, ly, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8d77a';
    ctx.strokeStyle = '#c49642';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx + sway, ly - 15);
    ctx.lineTo(lx + sway + 10, ly);
    ctx.lineTo(lx + sway, ly + 15);
    ctx.lineTo(lx + sway - 10, ly);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

export function drawHeroSprite(ctx, hero, anchor, time) {
  const bob = Math.sin(time * 2.6) * 4;
  const lungeX = (hero.lunge || 0) * 38;
  const x = anchor.x + lungeX;
  const y = anchor.y + bob;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(4, 12, 14, 0.55)';
  ctx.beginPath();
  ctx.ellipse(anchor.x, anchor.y + 84, 58, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotating golden astrolabe halo behind Keeper
  ctx.save();
  ctx.translate(x - 4, y - 6);
  ctx.rotate(time * 0.45);
  ctx.strokeStyle = 'rgba(232, 188, 96, 0.58)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.fillStyle = '#f6d67a';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 56, Math.sin(a) * 56, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Flowing botanical emerald cloak
  const cloakGrad = ctx.createLinearGradient(x - 36, y - 40, x + 32, y + 78);
  cloakGrad.addColorStop(0, '#2a7b6f');
  cloakGrad.addColorStop(0.6, '#174d4a');
  cloakGrad.addColorStop(1, '#0e2f30');
  ctx.fillStyle = hero.hitFlash > 0.2 ? '#ff8b7d' : cloakGrad;
  ctx.strokeStyle = '#d9b162';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 44);
  ctx.quadraticCurveTo(x - 48, y + 8, x - 42, y + 76);
  ctx.lineTo(x + 30, y + 76);
  ctx.quadraticCurveTo(x + 38, y + 10, x + 14, y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pressed-leaf mantle trim
  ctx.fillStyle = '#3da57e';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 16);
  ctx.quadraticCurveTo(x, y + 8, x + 22, y - 16);
  ctx.lineTo(x + 14, y - 34);
  ctx.lineTo(x - 16, y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hooded head & brass goggles
  ctx.fillStyle = '#183f3d';
  ctx.beginPath();
  ctx.arc(x + 2, y - 46, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face shadow & luminous amber brass goggles
  ctx.fillStyle = '#0c1f21';
  ctx.beginPath();
  ctx.arc(x + 6, y - 44, 14, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.fill();
  ctx.fillStyle = '#ffd66b';
  ctx.strokeStyle = '#c89238';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 7, y - 46, 5.5, 0, Math.PI * 2);
  ctx.arc(x + 17, y - 45, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass Conservatory Staff with glowing sun prism
  ctx.strokeStyle = '#d7aa55';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 78);
  ctx.lineTo(x + 48, y - 56);
  ctx.stroke();

  const orbGrad = ctx.createRadialGradient(x + 49, y - 62, 2, x + 49, y - 62, 18);
  orbGrad.addColorStop(0, '#fff7cf');
  orbGrad.addColorStop(0.5, '#f7be4b');
  orbGrad.addColorStop(1, 'rgba(247, 190, 75, 0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(x + 49, y - 62, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f0c66c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 49, y - 62, 11, 0, Math.PI * 2);
  ctx.stroke();

  // Active Aegis crystalline ward shell around hero
  if (hero.aegis > 0) {
    ctx.strokeStyle = 'rgba(92, 214, 238, 0.72)';
    ctx.fillStyle = 'rgba(92, 214, 238, 0.08)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 10, 62, 76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Hero HP, Aegis, and status bar cleanly below character
  drawVitalBar(ctx, anchor.x, anchor.y + 110, 152, hero.hp, hero.maxHp, hero.aegis, hero.statuses, '#44c788', 'Keeper');
}

export function drawEnemySprite(ctx, enemy, hero, anchor, time, isSelected = false, isHoveredTarget = false) {
  if (enemy.hp <= 0) return;
  const bob = Math.sin(time * 2.8 + anchor.x * 0.02) * 5;
  const shakeX = enemy.shake > 0 ? Math.sin(time * 70) * 8 * enemy.shake : 0;
  const lungeX = -(enemy.lunge || 0) * 42;
  const x = anchor.x + shakeX + lungeX;
  const y = anchor.y + bob;
  const scale = enemy.isBoss ? 1.28 : enemy.isElite ? 1.12 : 1.0;

  ctx.save();
  // Ground shadow & selection ring
  ctx.fillStyle = 'rgba(4, 12, 14, 0.56)';
  ctx.beginPath();
  ctx.ellipse(anchor.x, anchor.y + 84, 58 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isSelected || isHoveredTarget) {
    ctx.strokeStyle = isHoveredTarget ? '#ff7d66' : 'rgba(246, 206, 108, 0.78)';
    ctx.lineWidth = isHoveredTarget ? 3.5 : 2.2;
    ctx.setLineDash(isHoveredTarget ? [] : [8, 6]);
    ctx.beginPath();
    ctx.ellipse(anchor.x, anchor.y + 84, 68 * scale, 19 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const flash = enemy.hitFlash > 0.2;
  switch (enemy.sprite) {
    case 'orrery_boss':
      drawGrandOrreryBody(ctx, time, enemy.phase === 2, flash);
      break;
    case 'stag':
      drawVitrifiedStagBody(ctx, time, flash);
      break;
    case 'orchid':
      drawOrchidSentinelBody(ctx, time, flash);
      break;
    case 'mantis':
      drawBrassMantisBody(ctx, time, flash);
      break;
    case 'golem':
      drawThornGolemBody(ctx, time, flash);
      break;
    case 'automaton':
      drawSporeAutomatonBody(ctx, time, flash);
      break;
    case 'wasp':
    case 'hornet':
      drawWaspHornetBody(ctx, time, enemy.sprite === 'hornet', flash);
      break;
    case 'warden':
      drawAstrolabeWardenBody(ctx, time, flash);
      break;
    default:
      drawBrassScarabBody(ctx, time, flash);
      break;
  }

  if (enemy.aegis > 0) {
    ctx.strokeStyle = 'rgba(104, 214, 240, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 4, 62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Enemy HP / Name / Status bar below sprite
  const barW = enemy.isBoss ? 204 : 150;
  const barY = anchor.y + (enemy.isBoss ? 122 : 102);
  const barColor = enemy.isBoss ? (enemy.phase === 2 ? '#ff6a8b' : '#eb624e') : '#e0584f';
  const titleLabel = enemy.isBoss
    ? `${enemy.name}${enemy.phase === 2 ? ' · PHASE II' : ' · PHASE I'}`
    : enemy.name;
  drawVitalBar(ctx, anchor.x, barY, barW, enemy.hp, enemy.maxHp, enemy.aegis, enemy.statuses, barColor, titleLabel);

  // BIG readable floating intent callout cleanly above enemy!
  drawIntentBadge(ctx, enemy, hero, anchor.x, anchor.y - (enemy.isBoss ? 128 : 102));
}

function disc(ctx, x, y, r, fill, stroke = null, lw = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function drawBrassScarabBody(ctx, time, flash) {
  ctx.strokeStyle = '#e2b659'; ctx.lineWidth = 2.4;
  for (let i = -1; i <= 1; i += 1) {
    const w = Math.sin(time * 5 + i) * 4;
    ctx.beginPath(); ctx.moveTo(-26, 20 + i * 10); ctx.lineTo(-50, 32 + i * 12 + w); ctx.moveTo(26, 20 + i * 10); ctx.lineTo(50, 32 + i * 12 - w); ctx.stroke();
  }
  const g = ctx.createRadialGradient(-8, -10, 6, 0, 8, 52);
  g.addColorStop(0, flash ? '#ffb6a8' : '#3fb58b'); g.addColorStop(0.55, flash ? '#e8685a' : '#1b5f58'); g.addColorStop(1, '#102d30');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 12, 42, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d49d42'; ctx.beginPath(); ctx.moveTo(-24, -14); ctx.quadraticCurveTo(-48, -36, -16, -42); ctx.quadraticCurveTo(-28, -26, -14, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  disc(ctx, -18, 2, 8, '#ffcf56');
}

function drawSporeAutomatonBody(ctx, time, flash) {
  ctx.fillStyle = flash ? '#ff9988' : '#7b5a34'; ctx.strokeStyle = '#e5be69'; ctx.lineWidth = 2.4;
  roundRectPath(ctx, -28, 6, 56, 56, 12); ctx.fill(); ctx.stroke();
  const dome = ctx.createRadialGradient(0, -24, 5, 0, -22, 34);
  dome.addColorStop(0, 'rgba(182, 245, 140, 0.85)'); dome.addColorStop(0.65, 'rgba(66, 178, 128, 0.42)'); dome.addColorStop(1, 'rgba(26, 72, 68, 0.82)');
  ctx.fillStyle = dome; ctx.beginPath(); ctx.arc(0, -16, 30, Math.PI, 0); ctx.lineTo(30, 8); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i += 1) disc(ctx, Math.sin(time * 2 + i * 1.7) * 14, -18 + Math.cos(time * 2.4 + i) * 9, 3.6, '#e6ff8c');
  ctx.strokeStyle = '#d9aa52'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-30, 22); ctx.lineTo(-50, 38); ctx.moveTo(30, 22); ctx.lineTo(48, 34); ctx.stroke();
}

function drawBrassMantisBody(ctx, time, flash) {
  const wing = Math.sin(time * 7) * 5;
  ctx.fillStyle = 'rgba(98, 226, 206, 0.3)'; ctx.strokeStyle = '#8ef0dd'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(22, -14 + wing, 34, 14, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = flash ? '#ff9d8a' : '#b78436'; ctx.strokeStyle = '#f2cc72'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(6, 14, 22, 38, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-18, -38); ctx.lineTo(4, -46); ctx.lineTo(8, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  disc(ctx, -10, -35, 5, '#ff5a52');
  ctx.fillStyle = '#e5544d'; ctx.strokeStyle = '#ffdf92';
  ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-54, -22); ctx.quadraticCurveTo(-56, 8, -24, 16); ctx.lineTo(-34, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawWaspHornetBody(ctx, time, isPrism, flash) {
  const flap = Math.sin(time * 24) * 10;
  ctx.fillStyle = isPrism ? 'rgba(220, 152, 255, 0.36)' : 'rgba(160, 238, 255, 0.32)'; ctx.strokeStyle = isPrism ? '#e4b2ff' : '#9ee8ff'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(8, -28 + flap * 0.4, 32, 12, -0.4, 0, Math.PI * 2); ctx.ellipse(18, -20 - flap * 0.4, 26, 10, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = flash ? '#ffa294' : (isPrism ? '#7b43a8' : '#c98e2c'); ctx.strokeStyle = '#f8d778'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(14, 12, 30, 18, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  disc(ctx, -20, -4, 15, ctx.fillStyle, '#f8d778', 2.4);
  disc(ctx, -26, -6, 5.5, isPrism ? '#80f8ff' : '#ffef78');
}

function drawThornGolemBody(ctx, time, flash) {
  ctx.fillStyle = flash ? '#ff9d8c' : '#3a4b44'; ctx.strokeStyle = '#d4a654'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(-42, -26); ctx.lineTo(0, -44); ctx.lineTo(42, -26); ctx.lineTo(36, 48); ctx.lineTo(-36, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5ae29b'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(14, 4); ctx.lineTo(0, 26); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8ef08d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-46, -12); ctx.lineTo(-22, -32); ctx.lineTo(18, -14); ctx.lineTo(46, -24); ctx.stroke();
}

function drawAstrolabeWardenBody(ctx, time, flash) {
  ctx.save(); ctx.rotate(time * 0.7); ctx.strokeStyle = '#f0c467'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 48, 20, 0.7, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  ctx.fillStyle = flash ? '#ff9c8a' : '#25425e'; ctx.strokeStyle = '#f4cf7a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(28, 6); ctx.lineTo(0, 46); ctx.lineTo(-28, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  disc(ctx, 0, -4, 11, '#7bf0ff');
}

function drawVitrifiedStagBody(ctx, time, flash) {
  ctx.strokeStyle = '#f7d678'; ctx.lineWidth = 3.2;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 10, -32); ctx.lineTo(d * 26, -62); ctx.lineTo(d * 42, -74); ctx.moveTo(d * 22, -52); ctx.lineTo(d * 14, -72); ctx.stroke(); }
  const g = ctx.createLinearGradient(-32, -40, 32, 54);
  g.addColorStop(0, flash ? '#ffab9b' : '#4ee0b0'); g.addColorStop(0.6, '#1c786a'); g.addColorStop(1, '#103b3b');
  ctx.fillStyle = g; ctx.strokeStyle = '#e8c26d'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-26, -18); ctx.lineTo(0, -38); ctx.lineTo(24, -18); ctx.lineTo(36, 48); ctx.lineTo(-34, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
  disc(ctx, -8, -18, 5, '#fff1a6'); disc(ctx, 8, -18, 5, '#fff1a6');
}

function drawOrchidSentinelBody(ctx, time, flash) {
  const pulse = 1 + Math.sin(time * 3.2) * 0.05;
  ctx.save(); ctx.scale(pulse, pulse);
  for (let i = 0; i < 5; i += 1) {
    ctx.save(); ctx.rotate((i * Math.PI * 2) / 5 - Math.PI / 2);
    ctx.fillStyle = flash ? '#ffaa99' : (i % 2 === 0 ? '#a83c88' : '#7a2b76'); ctx.strokeStyle = '#f5ca70'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -30, 17, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  disc(ctx, 0, 0, 16, '#f8cb56'); disc(ctx, 0, 0, 7, '#231326'); ctx.restore();
}

function drawGrandOrreryBody(ctx, time, phase2, flash) {
  // Solar corona backdrop
  const corona = ctx.createRadialGradient(0, -4, 12, 0, -4, 86);
  corona.addColorStop(0, phase2 ? 'rgba(255, 118, 168, 0.65)' : 'rgba(255, 212, 112, 0.45)');
  corona.addColorStop(0.55, phase2 ? 'rgba(255, 176, 86, 0.25)' : 'rgba(92, 206, 186, 0.16)');
  corona.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(0, -4, 86, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating brass meridian rings
  ctx.save();
  ctx.rotate(time * (phase2 ? 1.1 : 0.45));
  ctx.strokeStyle = phase2 ? '#ff9d6b' : '#f1c76a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -4, 62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI * 2) / 6;
    ctx.fillStyle = phase2 ? '#ff6ea8' : '#75e4d4';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 62, -4 + Math.sin(a) * 62, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Counter-rotating inner orbital ring
  ctx.save();
  ctx.rotate(-time * (phase2 ? 1.5 : 0.7));
  ctx.strokeStyle = phase2 ? '#ffdf8c' : '#d5a34e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -4, 48, 22, 0.5, 0, Math.PI * 2);
  ctx.ellipse(0, -4, 48, 22, -0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Phase 2 solar petals bursting outward
  if (phase2) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4 + time * 0.4;
      ctx.save();
      ctx.translate(0, -4);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(255, 118, 92, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(9, -48);
      ctx.lineTo(0, -58);
      ctx.lineTo(-9, -48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Central celestial sphere
  const core = ctx.createRadialGradient(-8, -12, 4, 0, -4, 30);
  core.addColorStop(0, flash ? '#ffffff' : (phase2 ? '#fff4be' : '#ffe89c'));
  core.addColorStop(0.55, flash ? '#ff7d6e' : (phase2 ? '#f04b7c' : '#c98834'));
  core.addColorStop(1, '#321a20');
  ctx.fillStyle = core;
  ctx.strokeStyle = '#fae08c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -4, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sovereign eye slit
  ctx.fillStyle = phase2 ? '#ffffff' : '#1b1414';
  ctx.beginPath();
  ctx.ellipse(0, -4, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = phase2 ? '#ff3f6c' : '#7ef6ff';
  ctx.beginPath();
  ctx.arc(0, -4, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawVitalBar(ctx, cx, y, width, hp, maxHp, aegis, statuses, fillColor, title) {
  ctx.save();
  // Character name
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3ebd8';
  ctx.fillText(title, cx, y - 16);

  const bx = cx - width * 0.5;
  const bh = 18;
  // Background trough
  roundRectPath(ctx, bx, y - 6, width, bh, 9);
  ctx.fillStyle = 'rgba(7, 17, 19, 0.88)';
  ctx.fill();
  ctx.strokeStyle = aegis > 0 ? '#68ddf0' : 'rgba(218, 180, 106, 0.65)';
  ctx.lineWidth = aegis > 0 ? 2.4 : 1.6;
  ctx.stroke();

  // Fill bar
  const frac = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (frac > 0) {
    roundRectPath(ctx, bx + 2, y - 4, Math.max(8, (width - 4) * frac), bh - 4, 7);
    ctx.fillStyle = fillColor;
    ctx.fill();
  }

  // Crisp HP text
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${hp} / ${maxHp}`, cx, y + 3);

  // Prominent Aegis Shield gem on left of HP bar
  if (aegis > 0) {
    const sx = bx - 16;
    const sy = y + 3;
    ctx.fillStyle = '#1b6d85';
    ctx.strokeStyle = '#8ef0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 14);
    ctx.lineTo(sx + 13, sy - 7);
    ctx.lineTo(sx + 10, sy + 9);
    ctx.lineTo(sx, sy + 15);
    ctx.lineTo(sx - 10, sy + 9);
    ctx.lineTo(sx - 13, sy - 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(String(aegis), sx, sy + 1);
  }

  // Status badges row directly under HP bar
  const tags = [];
  if (statuses.shatter > 0) tags.push({ label: `Shatter ${statuses.shatter}`, bg: '#a8344c' });
  if (statuses.wilt > 0) tags.push({ label: `Wilt ${statuses.wilt}`, bg: '#73459e' });
  if (statuses.burn > 0) tags.push({ label: `Burn ${statuses.burn}`, bg: '#c96c22' });
  if (statuses.briar > 0) tags.push({ label: `Briar ${statuses.briar}`, bg: '#2c8256' });
  if (statuses.vigor > 0) tags.push({ label: `Vigor +${statuses.vigor}`, bg: '#bf8b24' });
  if (statuses.echo > 0) tags.push({ label: `Echo ×2`, bg: '#2b86b8' });

  if (tags.length > 0) {
    ctx.font = '700 11px system-ui, sans-serif';
    const gap = 5;
    const widths = tags.map((t) => ctx.measureText(t.label).width + 14);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1);
    let tx = cx - totalW * 0.5;
    const ty = y + 20;
    tags.forEach((t, idx) => {
      const tw = widths[idx];
      roundRectPath(ctx, tx, ty, tw, 18, 9);
      ctx.fillStyle = t.bg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff9ec';
      ctx.fillText(t.label, tx + tw * 0.5, ty + 9.5);
      tx += tw + gap;
    });
  }
  ctx.restore();
}

function drawIntentBadge(ctx, enemy, hero, cx, cy) {
  const intent = enemy.intent;
  if (!intent) return;
  const dmg = computeEnemyIntentDamage(enemy, hero);
  let headline = '';
  let accent = '#ff6b5c';
  if (intent.kind === 'charge_attack') {
    headline = `☀ ${dmg}!`;
    accent = '#ff9838';
  } else if (intent.kind === 'multi') {
    headline = `⚔ ${dmg}×${intent.hits}`;
    accent = '#ff6558';
  } else if (intent.kind === 'guard_attack') {
    headline = `⚔ ${dmg}  🛡 +${intent.aegis}`;
    accent = '#ff8559';
  } else if (intent.kind === 'attack_debuff') {
    headline = `⚔ ${dmg}  ✦ ${intent.shatter ? 'Shatter' : 'Wilt'}`;
    accent = '#e067b8';
  } else if (intent.kind === 'attack') {
    headline = `⚔ ${dmg}`;
    accent = '#ff6358';
  } else if (intent.kind === 'guard_buff') {
    headline = `🛡 +${intent.aegis}  ▲ +${intent.vigor}`;
    accent = '#59c7e8';
  } else if (intent.kind === 'debuff_guard') {
    headline = `🛡 +${intent.aegis}  ✦ Shatter`;
    accent = '#c580f5';
  } else if (intent.kind === 'guard') {
    headline = `🛡 +${intent.aegis}`;
    accent = '#59c7e8';
  } else {
    headline = `▲ Vigor +${intent.vigor || 1}`;
    accent = '#f4c24d';
  }

  ctx.save();
  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  const mainW = ctx.measureText(headline).width;
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  const subW = ctx.measureText(intent.label || '').width;
  const pw = Math.max(mainW, subW) + 32;
  const ph = 42;
  const px = cx - pw * 0.5;
  const py = cy - ph * 0.5;

  // Pill background with glowing border
  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.fillStyle = 'rgba(12, 24, 28, 0.92)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Pointer triangle toward enemy
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx - 6, py + ph);
  ctx.lineTo(cx + 6, py + ph);
  ctx.lineTo(cx, py + ph + 7);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(headline, cx, py + 15);

  ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ddd3be';
  ctx.fillText(intent.label || '', cx, py + 32);
  ctx.restore();
}

export function drawTargetingArc(ctx, startX, startY, endX, endY, previewLabel = '', time = 0) {
  ctx.save();
  const midX = (startX + endX) * 0.5;
  const midY = Math.min(startY, endY) - 115;

  // Outer glow curve
  ctx.strokeStyle = 'rgba(255, 198, 92, 0.35)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();

  // Animated dashed brass-crimson core arc
  ctx.strokeStyle = '#ffd569';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -time * 65;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Target crosshair reticle on enemy
  ctx.strokeStyle = '#ff725c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(endX, endY, 28 + Math.sin(time * 7) * 3, 0, Math.PI * 2);
  ctx.stroke();

  if (previewLabel) {
    ctx.font = '800 14px system-ui, sans-serif';
    const tw = ctx.measureText(previewLabel).width + 20;
    const bx = endX - tw - 36;
    const by = endY - 12;
    roundRectPath(ctx, bx, by, tw, 26, 11);
    ctx.fillStyle = 'rgba(18, 12, 16, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#ffd569';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ffe27d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(previewLabel, bx + tw * 0.5, by + 13);
  }
  ctx.restore();
}

// Draws crisp bespoke botanical-clockwork emblem art into each card's miniature artwork canvas.
export function drawCardEmblem(canvas, artKey, cardType, upgraded = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Rich jewel-toned miniature backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (cardType === 'attack') {
    bg.addColorStop(0, '#4f1b24');
    bg.addColorStop(1, '#261117');
  } else if (cardType === 'skill') {
    bg.addColorStop(0, '#164452');
    bg.addColorStop(1, '#0e242c');
  } else {
    bg.addColorStop(0, '#1c4d3a');
    bg.addColorStop(1, '#2e3a1a');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle brass sunburst rays
  const cx = w * 0.5;
  const cy = h * 0.52;
  ctx.save();
  ctx.strokeStyle = upgraded ? 'rgba(255, 224, 122, 0.30)' : 'rgba(232, 198, 126, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const gold = upgraded ? '#ffe68c' : '#e8be66';

  if (artKey === 'shears' || artKey === 'goldshears' || artKey === 'blades') {
    ctx.strokeStyle = artKey === 'goldshears' ? '#ffe078' : '#f4e6cf';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, 18);
    ctx.lineTo(24, -18);
    ctx.moveTo(26, 18);
    ctx.lineTo(-24, -18);
    ctx.stroke();
    ctx.fillStyle = '#ff725c';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (artKey === 'pane' || artKey === 'dome' || artKey === 'thorn' || artKey === 'pulse') {
    ctx.fillStyle = 'rgba(92, 220, 240, 0.28)';
    ctx.strokeStyle = '#7de8f8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(22, -12);
    ctx.lineTo(18, 12);
    ctx.lineTo(0, 24);
    ctx.lineTo(-18, 12);
    ctx.lineTo(-22, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (artKey === 'thorn') {
      ctx.strokeStyle = '#7bf09b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.lineTo(0, -6);
      ctx.lineTo(26, 8);
      ctx.stroke();
    }
  } else if (artKey === 'spore' || artKey === 'flask' || artKey === 'drop' || artKey === 'sunflask' || artKey === 'mist') {
    ctx.fillStyle = artKey === 'mist' ? '#b37cf0' : '#f29e38';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5bd';
    ctx.beginPath();
    ctx.arc(-14, -12, 4, 0, Math.PI * 2);
    ctx.arc(14, -14, 5, 0, Math.PI * 2);
    ctx.arc(4, -20, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (artKey === 'cog' || artKey === 'gear' || artKey === 'astrolabe' || artKey === 'sun' || artKey === 'sunburst') {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff0a4';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (artKey === 'lens' || artKey === 'prism' || artKey === 'ray' || artKey === 'lance') {
    ctx.fillStyle = 'rgba(136, 236, 255, 0.35)';
    ctx.strokeStyle = '#ffdf78';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(22, 16);
    ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ff7b66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -2);
    ctx.lineTo(28, -2);
    ctx.stroke();
  } else {
    // Botanical vine / leaf / fang / crown fallback
    ctx.fillStyle = cardType === 'attack' ? '#e85b52' : '#4ad695';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.quadraticCurveTo(-8, -24, 24, -18);
    ctx.quadraticCurveTo(12, 22, -22, 16);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 13);
    ctx.lineTo(18, -13);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMapCanvas(ctx, width, height, map, reachableIds, time) {
  // Deep architectural blueprint backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0c2024');
  bg.addColorStop(0.5, '#132d32');
  bg.addColorStop(1, '#1a1a2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const padX = 76;
  const topY = 96;
  const botY = height - 88;
  const usableW = width - padX * 2;
  const usableH = botY - topY;

  // 3 Wing zone dividers + subtle header banners
  const wingStarts = [0, 3.5 / 11, 7.5 / 11, 1];
  WINGS.forEach((wing, idx) => {
    const x0 = padX + wingStarts[idx] * usableW - (idx === 0 ? 44 : 0);
    const x1 = padX + wingStarts[idx + 1] * usableW + (idx === 2 ? 44 : 0);
    ctx.save();
    ctx.fillStyle = idx === 0
      ? 'rgba(54, 164, 126, 0.06)'
      : idx === 1
        ? 'rgba(218, 152, 62, 0.06)'
        : 'rgba(176, 102, 232, 0.07)';
    ctx.fillRect(x0, 56, x1 - x0, height - 116);

    if (idx > 0) {
      ctx.strokeStyle = 'rgba(220, 184, 108, 0.24)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, 62);
      ctx.lineTo(x0, height - 62);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = '800 13px Georgia, serif';
    ctx.fillStyle = wing.accent;
    ctx.textAlign = 'center';
    ctx.fillText(wing.name.toUpperCase(), (x0 + x1) * 0.5, 78);
    ctx.restore();
  });

  // Subtle brass grid astrolabe arcs in background
  ctx.save();
  ctx.strokeStyle = 'rgba(218, 180, 104, 0.09)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.52, height * 0.44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width * 0.92, height * 0.52, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const posOf = (node) => ({
    x: padX + node.nx * usableW,
    y: topY + node.ny * usableH,
  });

  // Draw curved brass route edges
  for (const node of map.nodes) {
    const a = posOf(node);
    for (const nextId of node.next) {
      const target = map.byId[nextId];
      if (!target) continue;
      const b = posOf(target);

      const isTraveled = node.visited && target.visited;
      const isCurrentReach = node.id === map.currentNodeId && reachableIds.includes(target.id);
      const isStartReach = !map.currentNodeId && node.floor === 1;

      ctx.save();
      ctx.beginPath();
      const ctrlX = (a.x + b.x) * 0.5;
      ctx.moveTo(a.x, a.y);
      ctx.bezierCurveTo(ctrlX, a.y, ctrlX, b.y, b.x, b.y);

      if (isTraveled) {
        ctx.strokeStyle = '#f6cc68';
        ctx.lineWidth = 4;
      } else if (isCurrentReach) {
        ctx.strokeStyle = `rgba(98, 232, 174, ${0.65 + 0.3 * Math.sin(time * 5)})`;
        ctx.lineWidth = 3.5;
      } else if (isStartReach) {
        ctx.strokeStyle = 'rgba(218, 186, 118, 0.34)';
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = 'rgba(182, 198, 192, 0.19)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 6]);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // Return computed screen coordinates so DOM node buttons align pixel-perfectly
  return map.nodes.map((node) => {
    const p = posOf(node);
    const meta = NODE_META[node.type];
    return { node, x: p.x, y: p.y, meta };
  });
}
