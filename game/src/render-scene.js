export const PALETTE = {
  deep: '#0B2A3C',
  water: '#12455E',
  waterLight: '#1B5F7E',
  amber: '#FFB347',
  glow: '#FFD98A',
  coral: '#E4573D',
  cream: '#FFF6E5',
  jade: '#3EC6B8',
  gold: '#F2C14E',
  ink: '#1E2A33',
  wood: '#6B4226',
  woodDark: '#4A2C17',
};
export function drawSkyAndWater(ctx, w, h, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#071E2E');
  sky.addColorStop(0.55, PALETTE.deep);
  sky.addColorStop(1, PALETTE.water);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.62);
  const water = ctx.createLinearGradient(0, h * 0.55, 0, h);
  water.addColorStop(0, PALETTE.waterLight);
  water.addColorStop(0.35, PALETTE.water);
  water.addColorStop(1, '#08222F');
  ctx.fillStyle = water;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);
  drawMoon(ctx, w * 0.8, h * 0.16, 46);
  drawTempleSilhouettes(ctx, w, h);
  drawDistantLanterns(ctx, w, h, t);
  drawWaterRipples(ctx, w, h, t);
  ctx.fillStyle = 'rgba(255,246,229,0.16)';
  for (let i = 0; i < 9; i++) {
    const ry = h * 0.6 + i * 26;
    const rw = 26 + i * 9 + Math.sin(t * 1.6 + i * 2.1) * 8;
    ctx.beginPath();
    ctx.ellipse(w * 0.8 + Math.sin(t + i * 1.7) * 6, ry, rw, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawMoon(ctx, x, y, r) {
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2);
  halo.addColorStop(0, 'rgba(255,246,229,0.35)');
  halo.addColorStop(1, 'rgba(255,246,229,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(18,69,94,0.18)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.16, 0, Math.PI * 2);
  ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
}
function drawTempleSilhouettes(ctx, w, h) {
  ctx.fillStyle = 'rgba(6,24,36,0.9)';
  const baseY = h * 0.56;
  drawPagoda(ctx, w * 0.08, baseY, 90, 150);
  drawPagoda(ctx, w * 0.9, baseY, 70, 110);
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(w * 0.3, baseY - 26);
  ctx.lineTo(w * 0.55, baseY - 10);
  ctx.lineTo(w * 0.75, baseY - 30);
  ctx.lineTo(w, baseY - 6);
  ctx.lineTo(w, baseY + 4);
  ctx.lineTo(0, baseY + 4);
  ctx.closePath();
  ctx.fill();
}
function drawPagoda(ctx, x, baseY, width, height) {
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const tierW = width * (1 - i * 0.2);
    const tierY = baseY - (height / tiers) * (i + 1);
    ctx.fillRect(x - tierW * 0.32, tierY + 8, tierW * 0.64, height / tiers);
    ctx.beginPath();
    ctx.moveTo(x - tierW / 2, tierY + 10);
    ctx.lineTo(x, tierY - 6);
    ctx.lineTo(x + tierW / 2, tierY + 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(x - 2, baseY - height - 16, 4, 16);
}
function drawDistantLanterns(ctx, w, h, t) {
  for (let i = 0; i < 26; i++) {
    const seedX = ((i * 173) % 100) / 100;
    const seedY = ((i * 97) % 100) / 100;
    const x = ((seedX * w + t * (4 + (i % 5))) % (w + 40)) - 20;
    const y = h * 0.12 + seedY * h * 0.34 + Math.sin(t * 0.7 + i) * 3;
    const r = 3 + (i % 3);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    glow.addColorStop(0, 'rgba(255,179,71,0.8)');
    glow.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawWaterRipples(ctx, w, h, t) {
  ctx.strokeStyle = 'rgba(255,246,229,0.13)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const y = h * 0.6 + ((i * 53) % 100) / 100 * h * 0.36;
    const x = ((i * 211) % 100) / 100 * w + Math.sin(t * 0.9 + i * 1.7) * 8;
    const len = 26 + (i % 5) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
}
export function drawReflection(ctx, x, y, width, color) {
  const grad = ctx.createLinearGradient(0, y, 0, y + 90);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.ellipse(x, y + 40, width, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
export function drawLantern(ctx, x, y, size, t, flickerSeed) {
  const flicker = 0.9 + 0.1 * Math.sin(t * 6 + (flickerSeed || 0));
  const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 3.4 * flicker);
  halo.addColorStop(0, 'rgba(255,217,138,0.55)');
  halo.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, size * 3.4 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.72, size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.72, size, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.72, y);
  ctx.lineTo(x + size * 0.72, y);
  ctx.stroke();
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.3, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}
export function drawBoat(ctx, x, y, scale, t, ward) { const bob = Math.sin(t * 1.4) * 3;
  const by = y + bob; drawReflection(ctx, x, by + 26 * scale, 120 * scale, 'rgba(255,179,71,0.8)');
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
  ctx.ellipse(x, by + 30 * scale, 130 * scale, 14 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.woodDark; ctx.beginPath();
  ctx.moveTo(x - 130 * scale, by); ctx.lineTo(x + 130 * scale, by);
  ctx.lineTo(x + 96 * scale, by + 34 * scale); ctx.lineTo(x - 96 * scale, by + 34 * scale);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wood; ctx.beginPath();
  ctx.moveTo(x - 130 * scale, by); ctx.lineTo(x + 130 * scale, by);
  ctx.lineTo(x + 118 * scale, by + 14 * scale); ctx.lineTo(x - 118 * scale, by + 14 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath();
    ctx.moveTo(x + i * 44 * scale, by + 2); ctx.lineTo(x + i * 38 * scale, by + 30 * scale);
    ctx.stroke();
  } ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 5 * scale; ctx.beginPath();
  ctx.moveTo(x + 10 * scale, by); ctx.lineTo(x + 10 * scale, by - 120 * scale);
  ctx.stroke(); ctx.beginPath();
  ctx.moveTo(x - 46 * scale, by - 108 * scale); ctx.lineTo(x + 66 * scale, by - 108 * scale);
  ctx.stroke(); drawLantern(ctx, x - 40 * scale, by - 88 * scale, 13 * scale, t, 1);
  drawLantern(ctx, x + 10 * scale, by - 94 * scale, 15 * scale, t, 2); drawLantern(ctx, x + 60 * scale, by - 88 * scale, 13 * scale, t, 3);
  ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 7 * scale;
  ctx.beginPath(); ctx.moveTo(x - 40 * scale, by - 58 * scale);
  ctx.lineTo(x - 96 * scale, by + 26 * scale); ctx.stroke();
  ctx.fillStyle = '#17506E'; ctx.beginPath();
  ctx.moveTo(x - 70 * scale, by + 2 * scale); ctx.lineTo(x - 64 * scale, by - 56 * scale);
  ctx.lineTo(x - 38 * scale, by - 56 * scale); ctx.lineTo(x - 34 * scale, by + 2 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.glow; ctx.lineWidth = 5 * scale;
  ctx.beginPath(); ctx.moveTo(x - 66 * scale, by - 34 * scale);
  ctx.lineTo(x - 36 * scale, by - 22 * scale); ctx.stroke();
  ctx.strokeStyle = '#17506E'; ctx.lineWidth = 7 * scale;
  ctx.beginPath(); ctx.moveTo(x - 56 * scale, by - 48 * scale);
  ctx.lineTo(x - 76 * scale, by - 30 * scale); ctx.stroke();
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 7 * scale;
  ctx.beginPath(); ctx.moveTo(x - 62 * scale, by - 52 * scale);
  ctx.quadraticCurveTo(x - 88 * scale, by - 44 * scale, x - 96 * scale, by - 26 * scale); ctx.stroke();
  ctx.fillStyle = '#F2C9A0'; ctx.beginPath();
  ctx.arc(x - 52 * scale, by - 68 * scale, 14 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(74,44,23,0.85)'; ctx.beginPath();
  ctx.ellipse(x - 46 * scale, by - 60 * scale, 8 * scale, 10 * scale, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.beginPath();
  ctx.arc(x - 44 * scale, by - 70 * scale, 2.2 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.coral; ctx.beginPath();
  ctx.ellipse(x - 52 * scale, by - 80 * scale, 27 * scale, 6.5 * scale, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x - 52 * scale, by - 84 * scale, 13 * scale, 8 * scale, 0, Math.PI, Math.PI * 2);
  ctx.fill(); ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3 * scale; ctx.beginPath();
  ctx.moveTo(x - 78 * scale, by - 79 * scale); ctx.lineTo(x - 26 * scale, by - 82 * scale);
  ctx.stroke(); drawLantern(ctx, x + 122 * scale, by - 26 * scale, 17 * scale, t, 7);
  if (ward > 0) { ctx.strokeStyle = 'rgba(62,198,184,0.85)';
    ctx.lineWidth = 4; ctx.beginPath();
    ctx.ellipse(x, by - 40 * scale, 150 * scale, 105 * scale, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
}
export function drawSpirit(ctx, x, y, scale, shape, t, hitFlash) {
  const bob = Math.sin(t * 1.8 + x * 0.01) * 4;
  const sy = y + bob;
  drawReflection(ctx, x, sy + 60 * scale, 70 * scale, 'rgba(228,87,61,0.7)');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, sy + 66 * scale, 80 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  if (hitFlash) ctx.globalAlpha = 0.75;
  const body = hitFlash ? '#FFFFFF' : spiritColor(shape);
  switch (shape) {
    case 'serpent': drawSerpent(ctx, x, sy, scale, body); break;
    case 'dragon': drawDragon(ctx, x, sy, scale, body); break;
    case 'mask': drawMaskSpirit(ctx, x, sy, scale, body); break;
    case 'kite': drawKiteSpirit(ctx, x, sy, scale, body); break;
    case 'koi': drawKoiSpirit(ctx, x, sy, scale, body); break;
    case 'warden': case 'colossus': case 'sentinel': drawWardenSpirit(ctx, x, sy, scale, body); break;
    case 'moon': drawMoonSpirit(ctx, x, sy, scale, body); break;
    default: drawWraithSpirit(ctx, x, sy, scale, body, shape); break;
  }
  ctx.restore();
}
function spiritColor(shape) {
  const colors = {
    serpent: '#2E8B7A', dragon: '#C94F38', mask: '#E8DCC3', kite: '#7A5FBF',
    koi: '#E8833A', warden: '#B8862B', colossus: '#8A6D3B', sentinel: '#5B7C99',
    moon: '#C9CFE8', moth: '#D9B36A', reed: '#4E7A4E', imp: '#B45A7A',
    monk: '#8C7A5B', drum: '#A0522D', mirror: '#9FB8C8', swarm: '#E8A33D',
    scribe: '#6B7FA3', herald: '#D9C26A', ferryman: '#5B5B66', pyre: '#D96A2B',
    inquisitor: '#7A3B4F',
  };
  return colors[shape] || '#7A8CA3';
}
function drawMaskSpirit(ctx, x, y, s, color) { ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, 52 * s, 66 * s, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 5 * s; ctx.stroke();
  ctx.fillStyle = PALETTE.coral; ctx.beginPath();
  ctx.ellipse(x - 20 * s, y - 14 * s, 9 * s, 13 * s, 0.2, 0, Math.PI * 2); ctx.ellipse(x + 20 * s, y - 14 * s, 9 * s, 13 * s, -0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4 * s; ctx.beginPath();
  ctx.arc(x, y + 26 * s, 20 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = PALETTE.coral; ctx.beginPath();
  ctx.moveTo(x - 30 * s, y - 58 * s); ctx.lineTo(x - 12 * s, y - 84 * s);
  ctx.lineTo(x - 4 * s, y - 56 * s); ctx.closePath();
  ctx.moveTo(x + 30 * s, y - 58 * s); ctx.lineTo(x + 12 * s, y - 84 * s);
  ctx.lineTo(x + 4 * s, y - 56 * s); ctx.closePath();
  ctx.fill(); ctx.strokeStyle = 'rgba(30,42,51,0.55)';
  ctx.lineWidth = 2.5 * s; ctx.beginPath();
  ctx.moveTo(x + 6 * s, y - 62 * s); ctx.lineTo(x - 2 * s, y - 34 * s);
  ctx.lineTo(x + 8 * s, y - 12 * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(91,200,232,0.85)'; ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round'; for (const dx of [-20, 20]) {
    ctx.beginPath(); ctx.moveTo(x + dx * s, y + 2 * s);
    ctx.quadraticCurveTo(x + (dx + 3) * s, y + 22 * s, x + dx * s, y + 40 * s); ctx.stroke();
  } ctx.strokeStyle = 'rgba(232,220,195,0.8)';
  ctx.lineWidth = 3 * s; for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * 12 * s, y + 60 * s);
    ctx.quadraticCurveTo(x + (i * 12 + 4) * s, y + 66 * s, x + i * 10 * s, y + 74 * s); ctx.stroke();
  } const eyeGlow = ctx.createRadialGradient(x, y - 14 * s, 2, x, y - 14 * s, 34 * s);
  eyeGlow.addColorStop(0, 'rgba(255,122,77,0.5)'); eyeGlow.addColorStop(1, 'rgba(255,122,77,0)');
  ctx.fillStyle = eyeGlow; ctx.beginPath();
  ctx.arc(x, y - 14 * s, 34 * s, 0, Math.PI * 2); ctx.fill();
}
function drawSerpent(ctx, x, y, s, color) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = 22 * s;
  ctx.beginPath();
  ctx.moveTo(x - 108 * s, y + 58 * s);
  ctx.quadraticCurveTo(x - 84 * s, y + 22 * s, x - 52 * s, y + 44 * s);
  ctx.stroke();
  ctx.lineWidth = 36 * s;
  ctx.beginPath();
  ctx.moveTo(x - 70 * s, y + 56 * s);
  ctx.quadraticCurveTo(x - 28 * s, y + 6 * s, x - 4 * s, y - 34 * s);
  ctx.quadraticCurveTo(x + 18 * s, y - 74 * s, x + 44 * s, y - 94 * s);
  ctx.stroke();
  ctx.strokeStyle = '#CDE8D8';
  ctx.lineWidth = 15 * s;
  ctx.beginPath();
  ctx.moveTo(x - 56 * s, y + 50 * s);
  ctx.quadraticCurveTo(x - 18 * s, y + 4 * s, x + 4 * s, y - 32 * s);
  ctx.quadraticCurveTo(x + 22 * s, y - 64 * s, x + 42 * s, y - 84 * s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(11,42,60,0.35)';
  ctx.lineWidth = 3 * s;
  for (let i = 0; i < 5; i++) {
    const bx = x + (-38 + i * 16) * s;
    const by = y + (30 - i * 24) * s;
    ctx.beginPath();
    ctx.arc(bx, by, 13 * s, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.fillStyle = '#F2C14E';
  for (let i = 0; i < 5; i++) {
    const fx = x + (-34 + i * 17) * s;
    const fy = y + (6 - i * 22) * s;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx - 13 * s, fy - 16 * s);
    ctx.lineTo(fx + 9 * s, fy - 8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x + 58 * s, y - 98 * s, 36 * s, 25 * s, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 74 * s, y - 82 * s, 24 * s, 11 * s, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (66 + i * 9) * s, y - 84 * s);
    ctx.lineTo(x + (70 + i * 9) * s, y - 70 * s);
    ctx.lineTo(x + (74 + i * 9) * s, y - 84 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(x + 92 * s, y - 86 * s);
  ctx.lineTo(x + 110 * s, y - 82 * s);
  ctx.moveTo(x + 110 * s, y - 82 * s);
  ctx.lineTo(x + 118 * s, y - 88 * s);
  ctx.moveTo(x + 110 * s, y - 82 * s);
  ctx.lineTo(x + 118 * s, y - 76 * s);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.glow;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x + 84 * s, y - 96 * s);
  ctx.quadraticCurveTo(x + 106 * s, y - 104 * s, x + 112 * s, y - 92 * s);
  ctx.moveTo(x + 80 * s, y - 90 * s);
  ctx.quadraticCurveTo(x + 100 * s, y - 86 * s, x + 108 * s, y - 78 * s);
  ctx.stroke();
  const eyeGlow = ctx.createRadialGradient(x + 68 * s, y - 104 * s, 0, x + 68 * s, y - 104 * s, 16 * s);
  eyeGlow.addColorStop(0, 'rgba(255,217,138,0.85)');
  eyeGlow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(x + 68 * s, y - 104 * s, 16 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x + 68 * s, y - 104 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(x + 70 * s, y - 104 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(191,232,248,0.9)';
  [[98, -102], [106, -108], [102, -96], [112, -100]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = 'rgba(255,246,229,0.35)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.ellipse(x - 44 * s, y + 60 * s, 58 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - 44 * s, y + 60 * s, 84 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
}
function drawDragon(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y + 6 * s, 58 * s, 44 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y - 20 * s);
  ctx.lineTo(x - 96 * s, y - 78 * s);
  ctx.lineTo(x - 62 * s, y - 6 * s);
  ctx.closePath();
  ctx.moveTo(x + 20 * s, y - 20 * s);
  ctx.lineTo(x + 96 * s, y - 78 * s);
  ctx.lineTo(x + 62 * s, y - 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 52 * s, 30 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x - 11 * s, y - 56 * s, 5 * s, 0, Math.PI * 2);
  ctx.arc(x + 11 * s, y - 56 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 18 * s, y - 72 * s);
  ctx.lineTo(x - 30 * s, y - 96 * s);
  ctx.moveTo(x + 18 * s, y - 72 * s);
  ctx.lineTo(x + 30 * s, y - 96 * s);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(x, y + 14 * s, 34 * s, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}
function drawKiteSpirit(ctx, x, y, s, color) { ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - 70 * s);
  ctx.lineTo(x + 48 * s, y - 6 * s); ctx.lineTo(x, y + 44 * s);
  ctx.lineTo(x - 48 * s, y - 6 * s); ctx.closePath();
  ctx.fill(); ctx.strokeStyle = 'rgba(255,246,229,0.75)';
  ctx.lineWidth = 3 * s; ctx.beginPath();
  ctx.moveTo(x, y - 54 * s); ctx.lineTo(x + 34 * s, y - 6 * s);
  ctx.lineTo(x, y + 30 * s); ctx.lineTo(x - 34 * s, y - 6 * s);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 70 * s);
  ctx.lineTo(x, y + 44 * s); ctx.moveTo(x - 48 * s, y - 6 * s);
  ctx.lineTo(x + 48 * s, y - 6 * s); ctx.stroke();
  ctx.fillStyle = PALETTE.gold; ctx.beginPath();
  ctx.arc(x, y - 6 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.beginPath();
  ctx.arc(x - 15 * s, y - 24 * s, 6.5 * s, 0, Math.PI * 2); ctx.arc(x + 15 * s, y - 24 * s, 6.5 * s, 0, Math.PI * 2);
  ctx.fill(); ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(x - 15 * s, y - 24 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.arc(x + 15 * s, y - 24 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(x, y + 44 * s);
  ctx.quadraticCurveTo(x - 16 * s, y + 58 * s, x + 8 * s, y + 74 * s); ctx.stroke();
  for (const [bx, by, bc] of [[-6, 52, PALETTE.coral], [0, 63, PALETTE.jade], [7, 72, PALETTE.gold]]) { ctx.fillStyle = bc;
    ctx.beginPath(); ctx.moveTo(x + bx * s, y + (by - 9) * s);
    ctx.lineTo(x + (bx + 8) * s, y + by * s); ctx.lineTo(x + bx * s, y + (by + 9) * s);
    ctx.lineTo(x + (bx - 8) * s, y + by * s); ctx.closePath();
    ctx.fill();
  }
}
function drawKoiSpirit(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 62 * s, 30 * s, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 56 * s, y + 8 * s);
  ctx.lineTo(x - 96 * s, y - 22 * s);
  ctx.lineTo(x - 92 * s, y + 34 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.ellipse(x + 14 * s, y - 8 * s, 16 * s, 9 * s, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(x + 42 * s, y - 10 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
}
function drawWardenSpirit(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y + 60 * s);
  ctx.lineTo(x - 34 * s, y - 40 * s);
  ctx.lineTo(x + 34 * s, y - 40 * s);
  ctx.lineTo(x + 44 * s, y + 60 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 62 * s, 24 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - 80 * s);
  ctx.lineTo(x - 8 * s, y - 104 * s);
  ctx.lineTo(x + 2 * s, y - 82 * s);
  ctx.lineTo(x + 14 * s, y - 104 * s);
  ctx.lineTo(x + 26 * s, y - 80 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.arc(x - 9 * s, y - 64 * s, 4 * s, 0, Math.PI * 2);
  ctx.arc(x + 9 * s, y - 64 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(x + 46 * s, y - 90 * s);
  ctx.lineTo(x + 46 * s, y + 40 * s);
  ctx.stroke();
}
function drawMoonSpirit(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 52 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.deep;
  ctx.beginPath();
  ctx.arc(x + 26 * s, y - 12 * s, 44 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.arc(x - 22 * s, y - 8 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
}
function drawWraithSpirit(ctx, x, y, s, color, shape) { ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x - 42 * s, y + 58 * s);
  ctx.quadraticCurveTo(x - 52 * s, y - 30 * s, x, y - 58 * s); ctx.quadraticCurveTo(x + 52 * s, y - 30 * s, x + 42 * s, y + 58 * s);
  ctx.quadraticCurveTo(x + 24 * s, y + 40 * s, x + 10 * s, y + 58 * s); ctx.quadraticCurveTo(x - 6 * s, y + 40 * s, x - 20 * s, y + 58 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFF3C4'; ctx.beginPath();
  ctx.ellipse(x - 14 * s, y - 24 * s, 6 * s, 9 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 14 * s, y - 24 * s, 6 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.strokeStyle = 'rgba(30,42,51,0.7)';
  ctx.lineWidth = 3 * s; ctx.beginPath();
  ctx.arc(x, y + 2 * s, 12 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  if (shape === 'moth') { ctx.fillStyle = 'rgba(255,217,138,0.85)';
    ctx.beginPath(); ctx.ellipse(x - 54 * s, y - 28 * s, 32 * s, 15 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 54 * s, y - 28 * s, 32 * s, 15 * s, 0.5, 0, Math.PI * 2); ctx.ellipse(x - 46 * s, y + 6 * s, 24 * s, 11 * s, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 46 * s, y + 6 * s, 24 * s, 11 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.coral; ctx.beginPath();
    ctx.arc(x - 58 * s, y - 34 * s, 5 * s, 0, Math.PI * 2); ctx.arc(x + 58 * s, y - 34 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill(); ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3 * s; ctx.beginPath();
    ctx.moveTo(x - 8 * s, y - 52 * s); ctx.quadraticCurveTo(x - 26 * s, y - 76 * s, x - 38 * s, y - 80 * s);
    ctx.moveTo(x + 8 * s, y - 52 * s); ctx.quadraticCurveTo(x + 26 * s, y - 76 * s, x + 38 * s, y - 80 * s);
    ctx.stroke();
  } if (shape === 'monk') {
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(x, y + 6 * s, 26 * s, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke(); ctx.fillStyle = PALETTE.gold;
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.2 + i * 0.1);
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 26 * s, y + 6 * s + Math.sin(a) * 26 * s, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
    } ctx.fillStyle = '#C9A227';
    ctx.beginPath(); ctx.moveTo(x - 16 * s, y + 44 * s);
    ctx.quadraticCurveTo(x - 18 * s, y + 18 * s, x, y + 14 * s); ctx.quadraticCurveTo(x + 18 * s, y + 18 * s, x + 16 * s, y + 44 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.coral; ctx.beginPath();
    ctx.arc(x, y + 48 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  } if (shape === 'pyre' || shape === 'swarm') {
    ctx.fillStyle = PALETTE.amber; ctx.beginPath();
    ctx.moveTo(x, y - 96 * s); ctx.quadraticCurveTo(x + 18 * s, y - 66 * s, x + 8 * s, y - 52 * s);
    ctx.quadraticCurveTo(x - 8 * s, y - 52 * s, x - 18 * s, y - 66 * s); ctx.closePath();
    ctx.fill();
  }
}
export function drawSceneDepth(ctx, w, h, t) {
  for (const [lx, ly, s] of [[512, 486, 1], [1018, 496, 0.85]]) {
    drawReflection(ctx, lx, ly + 18 * s, 30 * s, 'rgba(255,179,71,0.7)');
    ctx.fillStyle = '#1B3A4E';
    for (const [rx, ry, rw, rh] of [[-5, -34, 10, 40], [-14, -52, 28, 6], [-12, 4, 24, 6]]) ctx.fillRect(lx + rx * s, ly + ry * s, rw * s, rh * s);
    drawLantern(ctx, lx, ly - 42 * s, 10 * s, t, lx);
  }
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(255,225,150,${0.34 + 0.41 * Math.abs(Math.sin(t * 1.3 + i * 2.9))})`;
    ctx.beginPath(); ctx.arc(((i * 173) % w) + Math.sin(t * 0.7 + i * 1.7) * 14, 210 + ((i * 97) % 300) + Math.cos(t * 0.9 + i * 2.3) * 9, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
export function drawForegroundReeds(ctx, w, h, t) {
  ctx.strokeStyle = 'rgba(10,40,38,0.95)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const reedXs = [18, 42, 66, 92, 118, w - 24, w - 52, w - 82, w - 112, w - 146, 152, w - 184];
  reedXs.forEach((x, i) => {
    const sway = Math.sin(t * 1.1 + i * 1.3) * 5;
    const height = 120 + (i % 4) * 34;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.quadraticCurveTo(x + sway * 0.4, h - height * 0.6, x + sway, h - height);
    ctx.stroke();
    ctx.fillStyle = '#2E5E4E';
    ctx.beginPath();
    ctx.ellipse(x + sway, h - height, 6, 16, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(20,70,60,0.9)';
  [[210, h - 26], [w - 240, h - 20], [w * 0.45, h - 14]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}
export function drawKoiCompanion(ctx, x, y, t) {
  const swim = Math.sin(t * 2.2) * 6;
  ctx.fillStyle = '#E8833A';
  ctx.beginPath();
  ctx.ellipse(x + swim, y, 26, 11, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 22 + swim, y + 2);
  ctx.lineTo(x - 40 + swim, y - 9);
  ctx.lineTo(x - 38 + swim, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.ellipse(x + 6 + swim, y - 3, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}
