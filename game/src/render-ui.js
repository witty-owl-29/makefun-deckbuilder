import { PALETTE, drawLantern } from './render-scene.js';
export const FONT_DISPLAY = '800 %spx "Trebuchet MS", "Segoe UI", sans-serif';
export const FONT_BODY = '700 %spx "Trebuchet MS", "Segoe UI", sans-serif';
export function setFont(ctx, template, size) {
  ctx.font = template.replace('%s', String(size));
}
export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
export function drawPanel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRectPath(ctx, x + 4, y + 6, w, h, 14);
  ctx.fill();
  ctx.fillStyle = fill || 'rgba(8,30,44,0.92)';
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}
export function drawText(ctx, text, x, y, size, color, align, template) {
  setFont(ctx, template || FONT_BODY, size);
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color || PALETTE.cream;
  ctx.fillText(text, x, y);
}
export function drawButton(ctx, x, y, w, h, label, options) {
  const opts = options || {};
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRectPath(ctx, x + 3, y + 5, w, h, 12);
  ctx.fill();
  ctx.fillStyle = opts.primary ? PALETTE.coral : (opts.disabled ? '#3A4A55' : '#17506E');
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = opts.primary ? PALETTE.glow : 'rgba(255,246,229,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 22, PALETTE.cream, 'center', FONT_DISPLAY);
  return { x, y, w, h, label, action: opts.action, data: opts.data, disabled: opts.disabled };
}
export function drawHpBar(ctx, x, y, w, hp, maxHp, ward) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRectPath(ctx, x - 2, y - 2, w + 4, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#3A1410';
  roundRectPath(ctx, x, y, w, 18, 6);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.35 ? PALETTE.coral : '#FF7A4D';
  if (frac > 0) {
    roundRectPath(ctx, x, y, Math.max(10, w * frac), 18, 6);
    ctx.fill();
  }
  drawText(ctx, `${hp} / ${maxHp}`, x + w / 2 + (ward > 0 ? 26 : 0), y + 10, 16, PALETTE.cream, 'center', FONT_DISPLAY);
  if (ward > 0) {
    ctx.fillStyle = '#0E5A6E';
    roundRectPath(ctx, x + 3, y + 2, 56, 15, 7);
    ctx.fill();
    drawPlainText(ctx, `🛡 ${ward}`, x + 31, y + 10, 13, PALETTE.jade, 'center', FONT_DISPLAY);
  }
}
export function intentIcon(intent) {
  return { attack: '⚔', defend: '🛡', buff: '▲', debuff: '✦', heal: '✚', summon: '◎' }[intent.kind] || '?';
}
export function drawIntentBubble(ctx, x, y, intent, nextIntent, tier) {
  const label = `${intentIcon(intent)} ${intent.value} ${intent.label}`;
  setFont(ctx, FONT_DISPLAY, 25);
  const mainW = ctx.measureText(label).width + 40;
  const nextLabel = nextIntent ? `NEXT: ${nextIntent.label} ${intentIcon(nextIntent)}${nextIntent.value}` : '';
  setFont(ctx, FONT_DISPLAY, 16);
  const nextW = nextLabel ? ctx.measureText(nextLabel).width + 26 : 0;
  const w = Math.max(mainW, nextW, 168);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRectPath(ctx, x - w / 2 + 3, y + 5, w, 52, 14);
  ctx.fill();
  ctx.fillStyle = intent.kind === 'attack' ? PALETTE.coral : '#146B7E';
  roundRectPath(ctx, x - w / 2, y, w, 52, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  drawText(ctx, label, x, y + 27, 25, PALETTE.cream, 'center', FONT_DISPLAY);
  if (tier === 'boss' || tier === 'elite') {
    const chip = tier === 'boss' ? '★ BOSS' : '♛ ELITE';
    setFont(ctx, FONT_DISPLAY, 15);
    const cw = ctx.measureText(chip).width + 18;
    ctx.fillStyle = PALETTE.gold;
    roundRectPath(ctx, x + w / 2 - cw + 6, y - 13, cw, 24, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawPlainText(ctx, chip, x + w / 2 - cw / 2 + 6, y, 15, PALETTE.ink, 'center', FONT_DISPLAY);
  }
  if (nextLabel) {
    ctx.fillStyle = 'rgba(6,22,34,0.95)';
    roundRectPath(ctx, x - w / 2 + 8, y + 56, w - 16, 27, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.75)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    drawText(ctx, nextLabel, x, y + 70, 16, PALETTE.glow, 'center', FONT_DISPLAY);
    ctx.fillStyle = 'rgba(6,22,34,0.95)';
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 81);
    ctx.lineTo(x + 9, y + 81);
    ctx.lineTo(x, y + 94);
    ctx.closePath();
    ctx.fill();
  }
} export function drawStatusPips(ctx, x, y, statuses) {
  const entries = []; if (statuses.burn > 0) entries.push([`Burn ${statuses.burn}`, '#FF8C42']);
  if (statuses.soaked > 0) entries.push([`Soaked ${statuses.soaked}`, '#5BC8E8']); if (statuses.weak > 0) entries.push([`Weak ${statuses.weak}`, '#B8A6D9']);
  if (statuses.vulnerable > 0) entries.push([`Vuln ${statuses.vulnerable}`, '#FF6B81']);
  if (statuses.strength > 0) entries.push([`Str ${statuses.strength}`, PALETTE.gold]);
  if (statuses.glow > 0) entries.push([`Glow ${statuses.glow}`, PALETTE.glow]); let cx = x;
  for (const [text, color] of entries) { setFont(ctx, FONT_BODY, 15);
    const w = ctx.measureText(text).width + 16; ctx.fillStyle = 'rgba(8,30,44,0.92)';
    roundRectPath(ctx, cx, y, w, 24, 12); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.stroke(); drawText(ctx, text, cx + w / 2, y + 13, 15, color, 'center');
    cx += w + 6;
  } return cx - x;
} // The mechanic delta a card advertises on its art, from its real effects.
export function cardDeltaBadge(card) { const fx = card.effects || [];
  const find = (kind) => fx.find((e) => e.kind === kind); const power = (key) => fx.find((e) => e.kind === 'power' && e.key === key);
  let e; if ((e = find('burn'))) return `🔥 Burn +${e.value}`;
  if ((e = power('burnPower'))) return `🔥 Burn +${e.value}/turn`; if ((e = find('soaked'))) return `💧 Soaked +${e.value}`;
  if ((e = find('heal'))) return `☀ +${e.value} Light`; if ((e = power('healPower'))) return `☀ +${e.value} Light/turn`;
  if ((e = find('glow'))) return `☀ Glow +${e.value}`; if ((e = find('oil'))) return `⚡ +${e.value} Oil`;
  if ((e = power('oilPower'))) return `⚡ +${e.value} Oil/turn`; if ((e = power('koiHelper'))) return `🐟 Koi ${e.value}/turn`;
  if ((e = power('drawPower'))) return `Draw +${e.value}/turn`; if ((e = find('ward'))) return `🛡 +${e.value} Ward`;
  if ((e = find('draw'))) return `Draw ${e.value}`; if ((e = find('damageAll'))) return `⚔ ${e.value} ALL`;
  if ((e = find('damage'))) return `⚔ ${e.value}${e.hits > 1 ? '×' + e.hits : ''}`; if ((e = find('strength'))) return `▲ Str +${e.value}`;
  return card.type === 'Power' ? 'POWER' : '';
}
export function incomingDamage(enemies) {
  let total = 0;
  for (const e of enemies) if (e.alive && e.intent && e.intent.kind === 'attack') total += e.intent.value;
  return total;
}
export function endTurnDamage(enemies, ward) {
  return Math.max(0, incomingDamage(enemies) - ward);
}
// Lantern Light meter: value, Dim/Glow/Blaze zone bar, bonus, forecast.
export function drawLightMeter(ctx, x, y, w, player, zone) { drawPanel(ctx, x, y, w, 88, 'rgba(8,30,44,0.96)');
  const zoneColor = zone.id === 'blaze' ? '#FF7A2E' : zone.id === 'glow' ? PALETTE.amber : '#7A8CA3'; drawLantern(ctx, x + 30, y + 34, 17, 1.7, 3);
  drawText(ctx, 'LANTERN LIGHT', x + 56, y + 18, 15, PALETTE.glow, 'left', FONT_DISPLAY);
  drawText(ctx, `${player.light}/${player.maxLight}`, x + 56, y + 47, 34, PALETTE.cream, 'left', FONT_DISPLAY); setFont(ctx, FONT_DISPLAY, 17);
  const zw = ctx.measureText(zone.label).width + 22; ctx.fillStyle = zoneColor;
  roundRectPath(ctx, x + 152, y + 33, zw, 28, 14); ctx.fill();
  drawPlainText(ctx, zone.label, x + 152 + zw / 2, y + 48, 17, '#1E1408', 'center', FONT_DISPLAY); const pct = Math.round((zone.mult - 1) * 100);
  drawText(ctx, pct > 0 ? `🔥 Burn/Koi +${pct}%` : 'No bonus — heal up!', x + w - 16, y + 24, 17, zoneColor, 'right', FONT_DISPLAY);
  drawText(ctx, zone.forecast, x + w - 16, y + 48, 15, PALETTE.cream, 'right'); const barX = x + 16;
  const barW = w - 32;
  const zones = [[zone.glowMin, '#3A4A55'], [zone.blazeMin - zone.glowMin, '#B87A2E'], [player.maxLight - zone.blazeMin + 1, '#FF7A2E']]; let zx = barX;
  for (const [span, color] of zones) { const segW = (span / (player.maxLight + 1)) * barW;
    ctx.fillStyle = color; roundRectPath(ctx, zx, y + 70, Math.max(6, segW - 3), 10, 5); ctx.fill();
    zx += segW;
  } const markerX = barX + (player.light / player.maxLight) * barW;
  ctx.fillStyle = PALETTE.cream; ctx.beginPath();
  ctx.moveTo(markerX, y + 64); ctx.lineTo(markerX - 7, y + 54); ctx.lineTo(markerX + 7, y + 54); ctx.closePath(); ctx.fill();
} // Plan strip: the exact card order the hand can play this turn, its total
// damage, which foes fall, what you take, and next turn's incoming forecast.
export function drawPlanStrip(ctx, x, y, w, combat, plan) {
  const h = 44;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRectPath(ctx, x + 3, y + 4, w, h, 12);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#0B3548');
  grad.addColorStop(0.62, '#0E4A5E');
  grad.addColorStop(1, plan.take === 0 ? '#14532D' : '#5E1A10');
  ctx.fillStyle = grad;
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  roundRectPath(ctx, x + 8, y + 7, 118, h - 14, 9);
  ctx.fill();
  drawPlainText(ctx, `PLAN · T${combat.turn}`, x + 67, y + h / 2 + 1, 19, PALETTE.ink, 'center', FONT_DISPLAY);
  const steps = plan.steps.map((s, i) => `${'①②③④⑤'[i] || i + 1} ${s.card} ▸ ${s.target} ${s.dmg}`).join('  →  ');
  const fell = plan.fells.length ? ` · FELLS ${plan.fells.join(' + ')}` : '';
  const main = plan.steps.length
    ? `${steps}   = ${plan.total} DMG${fell} · TAKE ${plan.take}`
    : `INCOMING ${plan.incoming} · WARD ${combat.player.ward} · LOSE ${plan.take} LIGHT IF END TURN`;
  const tail = `NEXT TURN ${plan.nextIncoming} INCOMING`;
  let size = 21;
  setFont(ctx, FONT_DISPLAY, size);
  while (ctx.measureText(main).width + ctx.measureText(tail).width + 190 > w && size > 14) {
    size -= 1;
    setFont(ctx, FONT_DISPLAY, size);
  }
  drawText(ctx, main, x + 142, y + h / 2 + 1, size, PALETTE.cream, 'left', FONT_DISPLAY);
  setFont(ctx, FONT_DISPLAY, 17);
  const tailW = ctx.measureText(tail).width + 24;
  ctx.fillStyle = 'rgba(6,22,34,0.92)';
  roundRectPath(ctx, x + w - tailW - 8, y + 7, tailW, h - 14, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  drawText(ctx, tail, x + w - tailW / 2 - 8, y + h / 2 + 1, 17, PALETTE.glow, 'center', FONT_DISPLAY);
}
// Foes' turn forecast panel: incoming now, your ward, verdict, next turn.
export function drawForecastPanel(ctx, x, y, w, combat, plan) {
  const h = 104;
  drawPanel(ctx, x, y, w, h, 'rgba(8,30,44,0.96)');
  drawText(ctx, "FOES' TURN FORECAST", x + 14, y + 19, 16, PALETTE.glow, 'left', FONT_DISPLAY);
  drawText(ctx, `Incoming ${plan.incoming}`, x + 14, y + 43, 17, PALETTE.cream, 'left', FONT_DISPLAY);
  drawText(ctx, `Your Ward ${combat.player.ward}`, x + w - 14, y + 43, 17, PALETTE.jade, 'right', FONT_DISPLAY);
  const verdict = plan.take === 0 ? 'SAFE · TAKE 0' : `TAKE ${plan.take} LIGHT`;
  drawText(ctx, verdict, x + w / 2, y + 70, 24, plan.take === 0 ? '#4ADE80' : '#FF7A4D', 'center', FONT_DISPLAY);
  drawText(ctx, `Next turn: ${plan.nextIncoming} incoming`, x + w / 2, y + 92, 15, PALETTE.cream, 'center', FONT_DISPLAY);
}
const RARITY_FRAMES = {
  starter: '#8FA6B3',
  common: '#7E93A6',
  uncommon: PALETTE.jade,
  rare: PALETTE.gold,
  status: '#6B7A85',
  curse: '#8E5EA6',
};
export function drawCardIcon(ctx, icon, x, y, size, t) { ctx.save();
  ctx.translate(x, y); ctx.lineWidth = Math.max(3, size * 0.09);
  ctx.strokeStyle = PALETTE.ink; ctx.fillStyle = PALETTE.amber;
  switch (icon) {
    case 'lantern': drawLantern(ctx, 0, 0, size * 0.55, t || 0, 5); break;
    case 'koi':
      ctx.fillStyle = '#E8833A'; ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.62, size * 0.3, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-size * 0.5, size * 0.08);
      ctx.lineTo(-size * 0.85, -size * 0.25); ctx.lineTo(-size * 0.8, size * 0.35);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.ink; ctx.beginPath();
      ctx.arc(size * 0.36, -size * 0.08, size * 0.07, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bell':
      ctx.fillStyle = PALETTE.gold; ctx.beginPath();
      ctx.moveTo(-size * 0.4, size * 0.35); ctx.quadraticCurveTo(-size * 0.42, -size * 0.3, 0, -size * 0.45);
      ctx.quadraticCurveTo(size * 0.42, -size * 0.3, size * 0.4, size * 0.35); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.coral; ctx.beginPath();
      ctx.arc(0, size * 0.45, size * 0.11, 0, Math.PI * 2); ctx.fill();
      break;
    case 'wave': case 'tide':
      ctx.strokeStyle = '#2E8FB8'; ctx.beginPath();
      ctx.arc(-size * 0.2, size * 0.1, size * 0.32, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(size * 0.25, size * 0.25, size * 0.26, Math.PI, Math.PI * 2);
      ctx.stroke(); break;
    case 'pole':
      ctx.strokeStyle = PALETTE.wood; ctx.beginPath();
      ctx.moveTo(-size * 0.4, size * 0.5); ctx.lineTo(size * 0.35, -size * 0.5);
      ctx.stroke(); break;
    case 'ember': case 'spark':
      ctx.fillStyle = '#FF8C42'; ctx.beginPath();
      ctx.moveTo(0, -size * 0.55); ctx.quadraticCurveTo(size * 0.4, -size * 0.05, size * 0.2, size * 0.3);
      ctx.quadraticCurveTo(0, size * 0.5, -size * 0.2, size * 0.3); ctx.quadraticCurveTo(-size * 0.4, -size * 0.05, 0, -size * 0.55);
      ctx.fill(); ctx.fillStyle = PALETTE.glow;
      ctx.beginPath(); ctx.arc(0, size * 0.15, size * 0.14, 0, Math.PI * 2);
      ctx.fill(); break;
    case 'moon':
      ctx.fillStyle = PALETTE.gold; ctx.beginPath();
      ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.cream; ctx.beginPath();
      ctx.arc(size * 0.22, -size * 0.12, size * 0.38, 0, Math.PI * 2); ctx.fill();
      break;
    case 'fan':
      ctx.fillStyle = PALETTE.coral; ctx.beginPath();
      ctx.moveTo(0, size * 0.4); ctx.lineTo(-size * 0.5, -size * 0.3);
      ctx.quadraticCurveTo(0, -size * 0.6, size * 0.5, -size * 0.3); ctx.closePath();
      ctx.fill(); break;
    case 'charm':
      ctx.fillStyle = PALETTE.cream; roundRectPath(ctx, -size * 0.26, -size * 0.5, size * 0.52, size, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.coral; ctx.beginPath();
      ctx.arc(0, -size * 0.2, size * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    case 'reed':
      ctx.strokeStyle = '#2E7A4E'; ctx.beginPath();
      ctx.moveTo(-size * 0.2, size * 0.5); ctx.quadraticCurveTo(-size * 0.3, 0, -size * 0.15, -size * 0.45);
      ctx.stroke(); ctx.beginPath();
      ctx.moveTo(size * 0.15, size * 0.5); ctx.quadraticCurveTo(size * 0.25, 0, size * 0.1, -size * 0.4);
      ctx.stroke(); break;
    case 'drum': case 'gong':
      ctx.fillStyle = PALETTE.coral; ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.5, size * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.cream; ctx.beginPath();
      ctx.ellipse(0, -size * 0.08, size * 0.42, size * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'sail':
      ctx.fillStyle = PALETTE.cream; ctx.beginPath();
      ctx.moveTo(-size * 0.1, -size * 0.5); ctx.lineTo(size * 0.45, size * 0.35);
      ctx.lineTo(-size * 0.1, size * 0.35); ctx.closePath();
      ctx.fill(); ctx.stroke();
      break;
    case 'mirror':
      ctx.fillStyle = '#BFD9E8'; ctx.beginPath();
      ctx.ellipse(0, -size * 0.08, size * 0.34, size * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.stroke(); ctx.strokeStyle = PALETTE.wood;
      ctx.beginPath(); ctx.moveTo(0, size * 0.32);
      ctx.lineTo(0, size * 0.55); ctx.stroke();
      break;
    case 'kite':
      ctx.fillStyle = '#7A5FBF'; ctx.beginPath();
      ctx.moveTo(0, -size * 0.5); ctx.lineTo(size * 0.36, 0);
      ctx.lineTo(0, size * 0.34); ctx.lineTo(-size * 0.36, 0);
      ctx.closePath(); ctx.fill();
      break;
    case 'mask':
      ctx.fillStyle = '#E8DCC3'; ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.36, size * 0.48, 0, 0, Math.PI * 2); ctx.fill();
      ctx.stroke(); ctx.fillStyle = PALETTE.coral;
      ctx.beginPath(); ctx.arc(-size * 0.13, -size * 0.1, size * 0.06, 0, Math.PI * 2);
      ctx.arc(size * 0.13, -size * 0.1, size * 0.06, 0, Math.PI * 2); ctx.fill();
      break;
    case 'pearl':
      ctx.fillStyle = '#F3E9D2'; ctx.beginPath();
      ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(-size * 0.12, -size * 0.12, size * 0.1, 0, Math.PI * 2);
      ctx.fill(); break;
    case 'net':
      ctx.strokeStyle = '#8A6D3B'; for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * size * 0.24 - size * 0.2, -size * 0.45);
        ctx.lineTo(i * size * 0.24 + size * 0.2, size * 0.45); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i * size * 0.24 + size * 0.2, -size * 0.45);
        ctx.lineTo(i * size * 0.24 - size * 0.2, size * 0.45); ctx.stroke();
      } break;
    default:
      ctx.fillStyle = PALETTE.jade; ctx.beginPath();
      ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2); ctx.fill();
      break;
  } ctx.restore();
}
function wrapText(ctx, text, maxWidth, size) {
  setFont(ctx, FONT_BODY, size);
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}
function drawPlainText(ctx, text, x, y, size, color, align, template) {
  setFont(ctx, template || FONT_BODY, size);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function fitNameSize(ctx, name, maxWidth, start) {
  let size = start || 19;
  setFont(ctx, FONT_DISPLAY, size);
  while (ctx.measureText(name).width > maxWidth && size > 10) {
    size -= 1;
    setFont(ctx, FONT_DISPLAY, size);
  }
  return size;
}
function nameLines(ctx, name, maxWidth, size) {
  setFont(ctx, FONT_DISPLAY, size);
  if (ctx.measureText(name).width <= maxWidth) return [name];
  const words = name.split(' ');
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const wide = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
    if (!best || wide < best.wide) best = { wide, lines: [a, b] };
  }
  return best ? best.lines : [name];
}
// The giant numeral a card advertises: its headline effect, from real data.
export function cardPrimary(card) {
  const fx = card.effects || [];
  const find = (kind) => fx.find((e) => e.kind === kind);
  const power = (key) => fx.find((e) => e.kind === 'power' && e.key === key);
  let e;
  if ((e = find('damage'))) return e.hits > 1 ? `${e.value}×${e.hits} DMG` : `${e.value} DMG`;
  if ((e = find('damageAll'))) return `${e.value} ALL`;
  if (find('damageFromWard')) return 'WARD DMG';
  if ((e = find('ward'))) return `+${e.value} WARD`;
  if ((e = find('heal'))) return `+${e.value} LIGHT`;
  if ((e = power('burnPower'))) return `BURN +${e.value}`;
  if ((e = power('koiHelper'))) return `KOI ${e.value}`;
  if ((e = power('strengthPower'))) return `STR +${e.value}`;
  if ((e = power('oilPower'))) return `OIL +${e.value}`;
  if ((e = power('drawPower'))) return `DRAW +${e.value}`;
  if ((e = power('healPower'))) return `+${e.value} LIGHT`;
  if ((e = power('thornsPower'))) return `THORN ${e.value}`;
  if (power('wardCarry')) return 'WARD KEEPS';
  if ((e = find('oil'))) return `+${e.value} OIL`;
  if ((e = find('draw'))) return `DRAW ${e.value}`;
  if ((e = find('strength'))) return `STR +${e.value}`;
  if ((e = find('glow'))) return `GLOW +${e.value}`;
  if ((e = find('burn'))) return `BURN ${e.value}`;
  if ((e = find('soaked'))) return `SOAK ${e.value}`;
  if ((e = find('weak'))) return `WEAK ${e.value}`;
  if ((e = find('vulnerable'))) return `VULN ${e.value}`;
  if ((e = find('coins'))) return `+${e.value} COINS`;
  return card.type.toUpperCase();
}
const SECONDARY_LABELS = {
  burn: (v) => `Burn +${v}`,
  soaked: (v) => `Soaked +${v}`,
  weak: (v) => `Weak +${v}`,
  vulnerable: (v) => `Vuln +${v}`,
  ward: (v) => `Ward +${v}`,
  draw: (v) => `Draw ${v}`,
  oil: (v) => `Oil +${v}`,
  heal: (v) => `Light +${v}`,
  strength: (v) => `Str +${v}`,
  glow: (v) => `Glow +${v}`,
  coins: (v) => `Coins +${v}`,
  exhaust: () => 'Exhaust',
};
export function cardSecondary(card) {
  const fx = card.effects || [];
  const priority = ['damage', 'damageAll', 'damageFromWard', 'ward', 'heal', 'oil', 'draw', 'strength', 'glow', 'burn', 'soaked', 'weak', 'vulnerable', 'coins'];
  const primary = priority.map((k) => fx.find((e) => e.kind === k)).find(Boolean);
  const parts = [];
  for (const e of fx) {
    if (e === primary) continue;
    if (e.kind === 'koiTag') { parts.push('Koi +50%'); continue; }
    if (e.kind === 'power') {
      if (e.key === 'burnPower' && fx.length > 1) parts.push(`Burn +${e.value}/turn`);
      else if (e.key === 'strengthPower') parts.push(`Str +${e.value}/turn`);
      else if (e.key === 'koiHelper') parts.push(`Koi bites ${e.value}/turn`);
      continue;
    }
    const label = SECONDARY_LABELS[e.kind];
    if (label) parts.push(label(e.value));
  }
  if (card.type === 'Power' && parts.length === 0) return 'Lasts the whole fight';
  return parts.slice(0, 2).join(' · ');
}
export function drawCard(ctx, card, x, y, w, h, options) {
  const opts = options || {};
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(opts.rotation || 0);
  ctx.scale(opts.scale || 1, opts.scale || 1);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRectPath(ctx, 5, 8, w, h, 14);
  ctx.fill();
  if (card.rarity === 'rare') { ctx.shadowColor = PALETTE.gold; ctx.shadowBlur = 22; }
  ctx.fillStyle = PALETTE.cream;
  roundRectPath(ctx, 0, 0, w, h, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = RARITY_FRAMES[card.rarity] || '#888';
  ctx.lineWidth = opts.highlight ? 7 : card.rarity === 'rare' ? 6 : 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(22,34,43,0.85)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 3, 3, w - 6, h - 6, 12);
  ctx.stroke();
  if (opts.dim) {
    ctx.fillStyle = 'rgba(20,30,40,0.45)';
    roundRectPath(ctx, 0, 0, w, h, 14);
    ctx.fill();
  }
  const compact = h < 170;
  const bandH = compact ? 40 : 46;
  ctx.fillStyle = card.type === 'Attack' ? '#A83A24' : card.type === 'Power' ? '#5B439E' : card.unplayable ? '#5B6B76' : '#146B7E';
  roundRectPath(ctx, 6, 6, w - 12, bandH, 9);
  ctx.fill();
  const nameMax = w - (compact ? 44 : 52);
  let nameSize = compact ? 15 : 19;
  let lines = nameLines(ctx, card.name, nameMax, nameSize);
  const widest = Math.max(...lines.map((l) => { setFont(ctx, FONT_DISPLAY, nameSize); return ctx.measureText(l).width; }));
  if (widest > nameMax) {
    nameSize = fitNameSize(ctx, lines.reduce((a, b) => (a.length > b.length ? a : b)), nameMax, nameSize);
    lines = nameLines(ctx, card.name, nameMax, nameSize);
  }
  const nameX = w / 2 + (compact ? 13 : 16);
  if (lines.length === 1) {
    drawPlainText(ctx, lines[0], nameX, 6 + bandH / 2, nameSize, PALETTE.cream, 'center', FONT_DISPLAY);
  } else {
    drawPlainText(ctx, lines[0], nameX, 6 + bandH / 2 - 11, nameSize, PALETTE.cream, 'center', FONT_DISPLAY);
    drawPlainText(ctx, lines[1], nameX, 6 + bandH / 2 + 12, nameSize, PALETTE.cream, 'center', FONT_DISPLAY);
  }
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(compact ? 20 : 23, 6 + bandH / 2, compact ? 14 : 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawPlainText(ctx, card.unplayable ? '—' : String(card.cost), compact ? 20 : 23, 7 + bandH / 2, compact ? 16 : 18, PALETTE.ink, 'center', FONT_DISPLAY);
  const artY = 6 + bandH + 6;
  const artH = compact ? h - artY - 46 : Math.round(h * 0.3);
  const artGrad = ctx.createLinearGradient(0, artY, 0, artY + artH);
  const stops = card.type === 'Attack' ? ['#8A2A14', '#E4573D'] : card.type === 'Power' ? ['#33245E', '#7A5FBF'] : card.unplayable ? ['#5B6B76', '#8FA3B0'] : ['#0B3B4D', '#1B8FA6'];
  artGrad.addColorStop(0, stops[0]); artGrad.addColorStop(1, stops[1]);
  ctx.fillStyle = artGrad;
  roundRectPath(ctx, 8, artY, w - 16, artH, 10); ctx.fill();
  ctx.save();
  roundRectPath(ctx, 8, artY, w - 16, artH, 10); ctx.clip();
  ctx.fillStyle = 'rgba(255,246,229,0.9)';
  ctx.beginPath(); ctx.arc(w - 30, artY + 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,229,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(26 + i * (w / 3), artY + artH - 4, 20, Math.PI, Math.PI * 2); ctx.stroke(); }
  const halo = ctx.createRadialGradient(w / 2, artY + artH / 2, 4, w / 2, artY + artH / 2, artH * 0.62);
  halo.addColorStop(0, 'rgba(255,243,196,0.85)'); halo.addColorStop(1, 'rgba(255,243,196,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(w / 2, artY + artH / 2, artH * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawCardIcon(ctx, card.icon, w / 2, artY + artH / 2, Math.min(artH * 0.88, w * 0.44), opts.t || 0);
  const pillLabel = compact ? card.rarity.toUpperCase() : `${card.rarity.toUpperCase()} · ${card.type.toUpperCase()}`;
  setFont(ctx, FONT_DISPLAY, 11);
  const pillW = ctx.measureText(pillLabel).width + 14;
  ctx.fillStyle = RARITY_FRAMES[card.rarity] || '#888';
  roundRectPath(ctx, 14, artY + 5, pillW, 18, 9);
  ctx.fill();
  drawPlainText(ctx, pillLabel, 14 + pillW / 2, artY + 15, 11, PALETTE.ink, 'center', FONT_DISPLAY);
  let delta = card.unplayable || !compact ? '' : cardDeltaBadge(card);
  if (compact) delta = delta.replace('/turn', '').replace(' Light', '').replace(' Soaked', '').replace(' Burn', '').replace(' Ward', '').replace(' Oil', '');
  if (delta) {
    const dSize = compact ? 11 : 13;
    setFont(ctx, FONT_DISPLAY, dSize);
    const dw = ctx.measureText(delta).width + 14;
    const dx = Math.max(4, w - 12 - dw);
    ctx.fillStyle = 'rgba(20,16,8,0.92)';
    roundRectPath(ctx, dx, artY + artH - 25, dw, 21, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.5; ctx.stroke();
    drawPlainText(ctx, delta, dx + dw / 2, artY + artH - 14, dSize, PALETTE.glow, 'center', FONT_DISPLAY);
  }
  const primary = cardPrimary(card);
  const numColor = card.type === 'Attack' ? '#B3271A' : card.type === 'Power' ? '#5B439E' : '#0E6B7E';
  if (compact) {
    let compactSize = 25;
    setFont(ctx, FONT_DISPLAY, compactSize);
    while (ctx.measureText(primary).width > w - 12 && compactSize > 13) {
      compactSize -= 1;
      setFont(ctx, FONT_DISPLAY, compactSize);
    }
    drawPlainText(ctx, primary, w / 2, h - 24, compactSize, numColor, 'center', FONT_DISPLAY);
    ctx.restore();
    return { x, y, w, h, card };
  }
  const numY = artY + artH + Math.round(h * 0.13);
  let numSize = Math.round(h * 0.2);
  setFont(ctx, FONT_DISPLAY, numSize);
  while (ctx.measureText(primary).width > w - 18 && numSize > 20) {
    numSize -= 2;
    setFont(ctx, FONT_DISPLAY, numSize);
  }
  drawPlainText(ctx, primary, w / 2, numY, numSize, numColor, 'center', FONT_DISPLAY);
  const secondary = cardSecondary(card);
  if (secondary) {
    let secSize = 15;
    setFont(ctx, FONT_BODY, secSize);
    while (ctx.measureText(secondary).width > w - 20 && secSize > 11) {
      secSize -= 1;
      setFont(ctx, FONT_BODY, secSize);
    }
    drawPlainText(ctx, secondary, w / 2, numY + Math.round(h * 0.11), secSize, '#41505C', 'center');
  }
  if (opts.keyHint) {
    ctx.fillStyle = 'rgba(22,34,43,0.92)';
    roundRectPath(ctx, 8, h - 28, 34, 22, 7);
    ctx.fill();
    drawPlainText(ctx, `[${opts.keyHint}]`, 25, h - 16, 15, PALETTE.glow, 'center', FONT_DISPLAY);
  }

  if (card.upgraded) {
    ctx.fillStyle = PALETTE.gold;
    roundRectPath(ctx, w - 44, h - 30, 36, 22, 11);
    ctx.fill();
    drawText(ctx, '+', w - 26, h - 18, 18, PALETTE.ink, 'center', FONT_DISPLAY);
  }
  ctx.restore();
  return { x, y, w, h, card };
}
export function drawKeepsakeIcon(ctx, keepsake, x, y, size, t) {
  ctx.fillStyle = 'rgba(8,30,44,0.92)';
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = keepsake.rarity === 'rare' || keepsake.rarity === 'boss' ? PALETTE.gold : keepsake.rarity === 'uncommon' ? PALETTE.jade : '#8FA6B3';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawCardIcon(ctx, keepsake.icon, x, y, size * 0.95, t || 0);
}
export function drawDamageNumber(ctx, x, y, text, color, size, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  setFont(ctx, FONT_DISPLAY, size || 30);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color || '#FFD166';
  ctx.fillText(text, x, y);
  ctx.restore();
}
export function drawOilGauge(ctx, x, y, oil, maxOil) {
  const halo = ctx.createRadialGradient(x, y, 10, x, y, 86);
  halo.addColorStop(0, 'rgba(255,176,32,0.4)');
  halo.addColorStop(1, 'rgba(255,176,32,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, 86, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.arc(x + 4, y + 5, 56, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(x - 16, y - 18, 8, x, y, 58);
  body.addColorStop(0, '#FFD166');
  body.addColorStop(0.55, '#F59E0B');
  body.addColorStop(1, '#B45309');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, 56, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,40,0,0.45)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(x, y, 47, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#FFF3C4'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, 47, -Math.PI / 2, -Math.PI / 2 + (oil / maxOil) * Math.PI * 2); ctx.stroke();
  drawText(ctx, `${oil}/${maxOil}`, x, y - 8, 42, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, 'OIL', x, y + 24, 19, PALETTE.cream, 'center', FONT_DISPLAY);
}
export function drawEnemyPlate(ctx, x, y, enemy) {
  const w = 216;
  const h = 62;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRectPath(ctx, x - w / 2 + 3, y + 4, w, h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(6,22,34,0.94)';
  roundRectPath(ctx, x - w / 2, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = enemy.tier === 'boss' ? PALETTE.gold : 'rgba(255,209,102,0.65)';
  ctx.lineWidth = enemy.tier === 'boss' ? 3.5 : 2.2;
  ctx.stroke();
  const name = enemy.phase === 2 ? `${enemy.name} · PHASE 2` : enemy.name;
  drawText(ctx, name, x, y + 17, 20, PALETTE.cream, 'center', FONT_DISPLAY);
  drawHpBar(ctx, x - 92, y + 32, 184, enemy.hp, enemy.maxHp, enemy.ward);
}
export function drawPileStack(ctx, x, y, count, label, faceColor) {
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = i === 0 ? faceColor : 'rgba(8,30,44,0.9)';
    roundRectPath(ctx, x + i * 3, y - i * 3, 52, 70, 7); ctx.fill();
    ctx.strokeStyle = PALETTE.glow; ctx.lineWidth = 2; ctx.stroke();
  }
  drawLantern(ctx, x + 26, y + 30, 11, 0, 1);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.arc(x + 52, y - 4, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2; ctx.stroke();
  drawText(ctx, String(count), x + 52, y - 3, 17, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, label, x + 26, y + 84, 14, PALETTE.cream, 'center', FONT_DISPLAY);
}
export function drawReticle(ctx, x, y, r) {
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 5;
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * (r + 2), y + dy * (r + 2));
    ctx.lineTo(x + dx * (r + 14), y + dy * (r + 14));
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
}
export function drawBurst(ctx, x, y, text, color, size) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(228,87,61,0.92)';
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rad = i % 2 === 0 ? 1 : 0.72;
    const px = Math.cos(a) * size * 2.1 * rad; const py = Math.sin(a) * size * 0.95 * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 3; ctx.stroke();
  drawDamageNumber(ctx, 0, 2, text, color || '#FFE9A8', size, 1);
  ctx.restore();
}
export function drawTargetArrow(ctx, fromX, fromY, toX, toY, bend) {
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo((fromX + toX) / 2 + (bend || 0), Math.min(fromY, toY) - 70, toX, toY);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.moveTo(toX, toY); ctx.lineTo(toX - 12, toY - 20); ctx.lineTo(toX + 12, toY - 20); ctx.closePath(); ctx.fill();
}
