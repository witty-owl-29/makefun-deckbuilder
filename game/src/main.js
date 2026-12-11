import { createRng, deriveRng } from './rng.js';
import { CARD_POOL, STATUS_CARDS, cardByName, freshCardInstance, buildStarterDeck } from './data-cards.js';
import { KEEPSAKES, keepsakeByName } from './data-keepsakes.js';
import { ENEMIES, enemyByName } from './data-enemies.js';
import { EVENTS } from './data-events.js';
import { ELIXIRS } from './data-elixirs.js';
import { createCombat, playCard, endPlayerTurn, canPlayCard, cardNeedsTarget, useElixir } from './engine-combat.js';
import { NODE_LABELS, nodeById, generateActMap } from './engine-map.js';
import {
  LOADOUTS, createMeta, createRun, reachableNodeIds, moveToNode, startNodeCombat,
  finishCombat, rollCardReward, rollKeepsakeReward, gainCard, gainKeepsake, gainElixir,
  generateShop, buyShopCard, buyShopElixir, buyShopKeepsake, buyCardRemoval,
  discountedPrice, shrineHeal, shrineUpgrade, pickEvent, applyEventChoice,
  advanceAct, runSummary, applyMetaUnlocks,
} from './engine-run.js';
import { PALETTE, drawSkyAndWater, drawBoat, drawSpirit, drawForegroundReeds, drawKoiCompanion, drawLantern, drawSceneDepth, drawReflection } from './render-scene.js';
import {
  drawPanel, drawText, drawChip, drawBadge, drawButton, drawHpBar, drawIntentBubble,
  drawStatusPips, drawCard, drawKeepsakeIcon, drawDamageNumber,
  drawTargetArrow, drawCardIcon, roundRectPath, setFont, FONT_DISPLAY,
  drawOilGauge, drawPileStack, drawReticle, drawBurst, drawFoeStrip,
} from './render-ui.js';
const W = 1280;
const H = 800;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const SHOT_TIME = 1.7;
const app = {
  screen: 'menu',
  meta: loadMeta(),
  selectedLoadout: 'amber',
  selectedPressure: 1,
  run: null,
  combat: null,
  combatNode: null,
  selectedCard: -1,
  hoverCard: -1,
  reward: null,
  keepsakeOffer: null,
  shop: null,
  event: null,
  eventResult: null,
  summary: null,
  buttons: [],
  cardRegions: [],
  enemyRegions: [],
  nodeRegions: [],
  floaters: [],
  particles: [],
  message: '',
  showDeck: false,
  showCollection: false,
  removalMode: false,
  seedText: 'lantern-' + Math.floor(Math.random() * 90000 + 10000),
};
function loadMeta() {
  try {
    const raw = localStorage.getItem('lantern-river-meta');
    if (raw) return { ...createMeta(), ...JSON.parse(raw) };
  } catch (err) { /* storage unavailable: play with fresh meta */ }
  return createMeta();
}
function saveMeta() {
  try { localStorage.setItem('lantern-river-meta', JSON.stringify(app.meta)); } catch (err) { /* ignore */ }
}
function startRun(seed) {
  app.run = createRun(seed || app.seedText, app.selectedLoadout, app.selectedPressure);
  app.screen = 'map';
  app.message = 'Choose your first stretch of river.';
}
function enterNode(node) {
  moveToNode(app.run, node.id);
  app.combatNode = node;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    app.combat = startNodeCombat(app.run, node);
    app.selectedCard = -1;
    app.floaters = [];
    app.screen = 'combat';
    app.message = node.type === 'boss' ? `${app.combat.enemies[0].name} blocks the Dawn Gate!` : 'Spirits rise from the water!';
  } else if (node.type === 'shop') {
    app.shop = generateShop(app.run);
    app.removalMode = false;
    app.screen = 'shop';
    app.message = 'The festival stall keeper bows.';
  } else if (node.type === 'shrine') {
    app.screen = 'shrine';
    app.message = 'A quiet shrine. Heal, or upgrade one card.';
  } else if (node.type === 'treasure') {
    app.keepsakeOffer = rollKeepsakeReward(app.run, 'uncommon');
    app.screen = 'keepsake';
    app.message = 'A paper chest bobs against the boat.';
  } else if (node.type === 'event') {
    app.event = pickEvent(app.run, node);
    app.eventResult = null;
    app.screen = 'event';
  }
}
function snapshotCombat() {
  if (!app.combat) return null;
  return {
    light: app.combat.player.light,
    ward: app.combat.player.ward,
    enemies: app.combat.enemies.map((e) => ({ hp: e.hp, alive: e.alive })),
  };
}
function spawnFloaters(before) {
  if (!before || !app.combat) return;
  const after = app.combat;
  after.enemies.forEach((enemy, i) => {
    const prev = before.enemies[i];
    if (prev && enemy.hp < prev.hp) {
      const pos = enemyPosition(i, after.enemies.length);
      app.floaters.push({ x: pos.x, y: pos.y - 90, text: `-${prev.hp - enemy.hp}`, color: '#FFD166', size: 32, born: performance.now() });
      for (let p = 0; p < 10; p++) {
        app.particles.push({ x: pos.x, y: pos.y - 30, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.4, born: performance.now(), color: p % 2 ? '#FFD98A' : '#8FD8E8' });
      }
    }
  });
  if (after.player.light < before.light) {
    app.floaters.push({ x: 300, y: 300, text: `-${before.light - after.player.light}`, color: '#FF7A4D', size: 30, born: performance.now() });
  }
  if (after.player.ward > before.ward) {
    app.floaters.push({ x: 300, y: 340, text: `+${after.player.ward - before.ward} Ward`, color: PALETTE.jade, size: 24, born: performance.now() });
  }
}
function afterCombatAction(before) {
  spawnFloaters(before);
  app.selectedCard = -1;
  if (app.combat && app.combat.over) {
    const node = app.combatNode;
    const victory = app.combat.victory;
    finishCombat(app.run, app.combat, node);
    if (!victory) {
      endRun(false);
      return;
    }
    app.reward = rollCardReward(app.run, node.type);
    app.run.coins += app.reward.coins;
    app.run.stats.coinsEarned += app.reward.coins;
    if (node.type === 'elite') app.keepsakeOffer = rollKeepsakeReward(app.run, 'uncommon');
    if (node.type === 'boss') app.keepsakeOffer = rollKeepsakeReward(app.run, 'boss');
    app.screen = 'reward';
    app.message = `Victory! +${app.reward.coins} Paper Coins. Choose a card.`;
  }
}
function endRun(victory) {
  app.run.over = true;
  app.run.victory = victory;
  app.summary = runSummary(app.run);
  applyMetaUnlocks(app.meta, app.run);
  saveMeta();
  app.screen = 'summary';
}
function leaveReward() {
  if (app.keepsakeOffer && app.keepsakeOffer.length > 0) {
    app.screen = 'keepsake';
    app.message = 'Choose a keepsake for the mast.';
    return;
  }
  continueAfterNode();
}
function continueAfterNode() {
  app.keepsakeOffer = null;
  if (app.combatNode && app.combatNode.type === 'boss') {
    const result = advanceAct(app.run);
    if (result === 'victory') {
      endRun(true);
      return;
    }
    app.message = `Act ${app.run.act} — ${app.run.map.name}. The river darkens.`;
  } else {
    app.message = 'Choose the next stretch of river.';
  }
  app.screen = 'map';
}
function enemyPosition(index, total) {
  const baseX = total === 1 ? 900 : total === 2 ? 800 + index * 230 : 680 + index * 215;
  return { x: baseX, y: total === 3 ? 352 : 398 };
}
function handLayout(count) {
  const cardW = 146;
  const cardH = 214;
  const centerX = W / 2;
  const spread = Math.min(cardW + 10, 880 / Math.max(1, count));
  const startX = centerX - ((count - 1) * spread) / 2 - cardW / 2;
  return { cardW, cardH, startX, spread, baseY: H - cardH - 20 };
}
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (W / rect.width);
  const my = (event.clientY - rect.top) * (H / rect.height);
  app.hoverCard = -1;
  for (const region of app.cardRegions) {
    if (mx >= region.x && mx <= region.x + region.w && my >= region.y && my <= region.y + region.h) {
      app.hoverCard = region.index;
    }
  }
});
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (W / rect.width);
  const my = (event.clientY - rect.top) * (H / rect.height);
  handleClick(mx, my);
});
function handleClick(mx, my) {
  for (const button of app.buttons) {
    if (!button.disabled && mx >= button.x && mx <= button.x + button.w && my >= button.y && my <= button.y + button.h) {
      handleAction(button.action, button.data);
      return;
    }
  }
  if (app.screen === 'combat' && app.combat) {
    for (const region of app.enemyRegions) {
      if (mx >= region.x && mx <= region.x + region.w && my >= region.y && my <= region.y + region.h) {
        if (app.selectedCard >= 0) {
          const before = snapshotCombat();
          if (playCard(app.combat, app.selectedCard, region.index)) afterCombatAction(before);
        }
        return;
      }
    }
    for (const region of app.cardRegions) {
      if (mx >= region.x && mx <= region.x + region.w && my >= region.y && my <= region.y + region.h) {
        chooseHandCard(region.index);
        return;
      }
    }
  }
  if (app.screen === 'map') {
    for (const region of app.nodeRegions) {
      const dx = mx - region.x;
      const dy = my - region.y;
      if (dx * dx + dy * dy <= region.r * region.r) {
        enterNode(region.node);
        return;
      }
    }
  }
}
function chooseHandCard(index) {
  const combat = app.combat;
  if (!combat || !canPlayCard(combat, index)) {
    app.message = 'Not enough Oil for that card.';
    return;
  }
  const card = combat.hand[index];
  if (cardNeedsTarget(card) && combat.enemies.filter((e) => e.alive).length > 1) {
    app.selectedCard = index;
    app.message = `Choose a spirit for ${card.name}.`;
    return;
  }
  const before = snapshotCombat();
  if (playCard(combat, index, null)) afterCombatAction(before);
}
function handleAction(action, data) {
  const run = app.run;
  switch (action) {
    case 'start-run': startRun(); break;
    case 'loadout': app.selectedLoadout = data; break;
    case 'pressure': app.selectedPressure = data; break;
    case 'collection': app.showCollection = !app.showCollection; break;
    case 'deck': app.showDeck = !app.showDeck; break;
    case 'end-turn': {
      const before = snapshotCombat();
      endPlayerTurn(app.combat);
      afterCombatAction(before);
      break;
    }
    case 'elixir': {
      const elixir = run.elixirs[data];
      if (elixir && app.combat) {
        const before = snapshotCombat();
        useElixir(app.combat, elixir);
        run.elixirs.splice(data, 1);
        afterCombatAction(before);
      }
      break;
    }
    case 'reward-card':
      gainCard(run, app.reward.cards[data]);
      app.message = `Added ${app.reward.cards[data].name} to your deck.`;
      leaveReward();
      break;
    case 'reward-skip': leaveReward(); break;
    case 'keepsake-pick':
      gainKeepsake(run, app.keepsakeOffer[data]);
      app.message = `${app.keepsakeOffer[data].name} hangs on the mast.`;
      continueAfterNode();
      break;
    case 'keepsake-skip': continueAfterNode(); break;
    case 'shop-card':
      if (buyShopCard(run, app.shop, data)) app.message = 'Card added to your deck.';
      else app.message = 'Not enough Paper Coins.';
      break;
    case 'shop-elixir':
      if (buyShopElixir(run, app.shop, data)) app.message = 'Elixir added to your belt.';
      else app.message = 'Cannot buy that elixir.';
      break;
    case 'shop-keepsake':
      if (buyShopKeepsake(run, app.shop)) app.message = 'Keepsake added to the mast.';
      else app.message = 'Not enough Paper Coins.';
      break;
    case 'shop-remove-mode':
      app.removalMode = true;
      app.message = 'Choose a card to remove from your deck.';
      break;
    case 'shop-remove-card':
      if (buyCardRemoval(run, app.shop, data)) {
        app.removalMode = false;
        app.message = 'Card removed. The boat rides lighter.';
      } else app.message = 'Removal failed.';
      break;
    case 'leave-shop': app.screen = 'map'; app.message = 'Choose the next stretch of river.'; break;
    case 'shrine-heal':
      if (shrineHeal(run)) app.message = 'The shrine restores your Light.';
      app.screen = 'map';
      break;
    case 'shrine-upgrade-card':
      if (shrineUpgrade(run, data)) {
        app.message = 'Your card glows brighter.';
        app.screen = 'map';
      }
      break;
    case 'leave-shrine': app.screen = 'map'; break;
    case 'event-choice': {
      const result = applyEventChoice(run, app.event, data);
      app.eventResult = result;
      app.message = 'The river decides.';
      break;
    }
    case 'leave-event': app.screen = 'map'; app.message = 'Choose the next stretch of river.'; break;
    case 'play-again': app.screen = 'menu'; app.run = null; app.combat = null; break;
    default: break;
  }
}
document.addEventListener('keydown', (event) => {
  if (app.screen === 'combat' && app.combat) {
    if (event.key >= '1' && event.key <= '9') chooseHandCard(Number(event.key) - 1);
    if (event.key === 'Enter' || event.key === ' ') {
      const before = snapshotCombat();
      endPlayerTurn(app.combat);
      afterCombatAction(before);
    }
    if (event.key === 'Escape') app.selectedCard = -1;
  }
  if (event.key === 'd' || event.key === 'D') app.showDeck = !app.showDeck;
});
function drawHud(t, options) {
  const run = app.run;
  if (!run) return;
  let x = 16;
  x += drawChip(ctx, x, 12, 'Light', `${run.light}/${run.maxLight}`, PALETTE.amber) + 10;
  x += drawChip(ctx, x, 12, 'Coins', run.coins, PALETTE.gold) + 10;
  x += drawChip(ctx, x, 12, 'Act', `${run.act} · ${run.map.name}`, PALETTE.jade) + 10;
  drawChip(ctx, x, 12, 'Deck', run.deck.length, PALETTE.cream);
  const keeps = run.keepsakes;
  const panelW = Math.max(150, keeps.length * 44 + 24);
  const panelX = W - 14 - panelW;
  drawPanel(ctx, panelX, 8, panelW, 66);
  const startX = panelX + panelW / 2 - ((keeps.length - 1) * 44) / 2;
  keeps.forEach((k, i) => drawKeepsakeIcon(ctx, k, startX + i * 44, 30, 18, t));
  drawText(ctx, `Keepsakes ${keeps.length}`, panelX + panelW / 2, 60, 15, PALETTE.glow, 'center');
  if (app.message) {
    setFont(ctx, FONT_DISPLAY, 19);
    const w = ctx.measureText(app.message).width + 36;
    ctx.fillStyle = 'rgba(8,30,44,0.88)';
    roundRectPath(ctx, W / 2 - w / 2, 86, w, 34, 17);
    ctx.fill();
    drawText(ctx, app.message, W / 2, 104, 19, PALETTE.cream, 'center');
  }
}
function drawMenu(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawBoat(ctx, 330, 470, 1.25, t, 0);
  drawSpirit(ctx, 940, 450, 1.5, 'serpent', t, false);
  drawForegroundReeds(ctx, W, H, t);
  drawText(ctx, 'LANTERN RIVER', W / 2, 96, 74, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, 'A Spirit Ferryman Deckbuilder', W / 2, 142, 26, PALETTE.glow, 'center', FONT_DISPLAY);
  drawText(ctx, 'Ferry lost spirits to the Dawn Gate before sunrise.', W / 2, 172, 19, PALETTE.cream, 'center');
  let bx = 150;
  bx += drawBadge(ctx, bx, 196, '124 CARDS', PALETTE.gold, 21) + 12;
  bx += drawBadge(ctx, bx, 196, '50 KEEPSAKES', PALETTE.gold, 21) + 12;
  bx += drawBadge(ctx, bx, 196, '36 SPIRITS', PALETTE.gold, 21) + 12;
  bx += drawBadge(ctx, bx, 196, '3 ACTS', PALETTE.gold, 21) + 12;
  drawBadge(ctx, bx, 196, '18 EVENTS · 20 ELIXIRS', PALETTE.gold, 21);
  drawText(ctx, 'Choose your ferryman', W / 2, 286, 24, PALETTE.cream, 'center', FONT_DISPLAY);
  LOADOUTS.forEach((loadout, i) => {
    const unlocked = app.meta.unlockedLoadouts.includes(loadout.id);
    const x = 250 + i * 270;
    drawPanel(ctx, x, 308, 250, 128, app.selectedLoadout === loadout.id ? 'rgba(23,80,110,0.95)' : 'rgba(8,30,44,0.92)');
    drawText(ctx, loadout.name, x + 125, 336, 21, unlocked ? PALETTE.cream : '#7A8CA3', 'center', FONT_DISPLAY);
    drawText(ctx, unlocked ? `Keepsake: ${loadout.startKeepsake}` : loadout.unlockHint, x + 125, 366, 16, PALETTE.glow, 'center');
    drawText(ctx, loadout.signatureCards.join(' · '), x + 125, 392, 15, PALETTE.cream, 'center');
    if (unlocked) app.buttons.push(drawButton(ctx, x + 55, 402, 140, 28, app.selectedLoadout === loadout.id ? 'Selected' : 'Select', { action: 'loadout', data: loadout.id, size: 16 }));
  });
  drawText(ctx, 'Dawn Pressure', W / 2, 472, 22, PALETTE.cream, 'center', FONT_DISPLAY);
  for (let p = 1; p <= 5; p++) {
    app.buttons.push(drawButton(ctx, 470 + (p - 1) * 70, 492, 60, 36, String(p), { action: 'pressure', data: p, primary: app.selectedPressure === p, size: 19 }));
  }
  app.buttons.push(drawButton(ctx, W / 2 - 130, 548, 260, 56, 'SET SAIL', { action: 'start-run', primary: true, size: 26 }));
  app.buttons.push(drawButton(ctx, W / 2 - 130, 616, 260, 40, app.showCollection ? 'Hide Collection' : 'View Collection', { action: 'collection', size: 18 }));
  drawText(ctx, 'Click cards to play them · 1-9 select · Enter ends turn · D views deck', W / 2, 686, 17, PALETTE.cream, 'center');
  drawText(ctx, `Runs played: ${app.meta.runsPlayed} · Victories: ${app.meta.runWins}`, W / 2, 712, 16, PALETTE.glow, 'center');
  if (app.showCollection) drawCollectionOverlay();
}
function drawCollectionOverlay() {
  drawPanel(ctx, 90, 70, W - 180, H - 140);
  drawText(ctx, 'COLLECTION', W / 2, 104, 30, PALETTE.cream, 'center', FONT_DISPLAY);
  const counts = `Cards ${CARD_POOL.length} · Upgraded ${CARD_POOL.length} · Keepsakes ${KEEPSAKES.length} · Spirits ${ENEMIES.length} · Events ${EVENTS.length} · Elixirs ${ELIXIRS.length}`;
  drawText(ctx, counts, W / 2, 136, 19, PALETTE.glow, 'center');
  const columns = 4;
  CARD_POOL.forEach((card, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    drawText(ctx, card.name, 130 + col * 280, 168 + row * 22, 14, PALETTE.cream, 'left');
  });
  drawText(ctx, 'Keepsakes: ' + KEEPSAKES.slice(0, 6).map((k) => k.name).join(' · ') + ' …', W / 2, 668, 15, PALETTE.cream, 'center');
  drawText(ctx, 'Spirits: ' + ENEMIES.slice(0, 5).map((e) => e.name).join(' · ') + ' …', W / 2, 692, 15, PALETTE.cream, 'center');
}
function nodePosition(map, node) {
  const x0 = 110;
  const x1 = 800;
  const y0 = 640;
  const y1 = 150;
  const x = x0 + (x1 - x0) * (node.floor / (map.floors - 1));
  const spread = 300;
  const y = (y0 + y1) / 2 + (node.column - (node.columns - 1) / 2) * (spread / Math.max(1, node.columns));
  return { x, y };
}
function drawNodeIcon(node, x, y, r, reachable, current) {
  const colors = { battle: PALETTE.coral, elite: PALETTE.gold, event: PALETTE.amber, shop: PALETTE.jade, shrine: '#E88BB0', treasure: '#C9A227', boss: '#FF3B30' };
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.7, r * 1.1, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1B5F7E';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.35, r * 1.25, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors[node.type];
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = current ? PALETTE.cream : reachable ? PALETTE.glow : 'rgba(255,246,229,0.5)';
  ctx.lineWidth = current ? 5 : 3;
  ctx.stroke();
  const glyphs = { battle: '⚔', elite: '♛', event: '✦', shop: '⚖', shrine: '✚', treasure: '▣', boss: '☀' };
  drawText(ctx, glyphs[node.type], x, y + 2, r * 0.95, PALETTE.cream, 'center', FONT_DISPLAY);
}
function drawMap(t, staged) {
  drawSkyAndWater(ctx, W, H, t);
  const run = app.run;
  const map = run.map;
  drawText(ctx, `ACT ${run.act} — ${map.name.toUpperCase()}`, 460, 92, 30, PALETTE.cream, 'center', FONT_DISPLAY);
  const currentNode = run.currentNodeId ? nodeById(map, run.currentNodeId) : null;
  drawText(ctx, currentNode ? `Floor ${currentNode.floor + 1} / ${map.floors}` : 'Choose your first node', 460, 122, 19, PALETTE.glow, 'center');
  const reachable = reachableNodeIds(run);
  for (const node of map.nodes) {
    const from = nodePosition(map, node);
    for (const nextId of node.next) {
      const to = nodePosition(map, nodeById(map, nextId));
      const lit = node.visited;
      ctx.strokeStyle = lit ? 'rgba(255,179,71,0.9)' : 'rgba(143,216,232,0.45)';
      ctx.lineWidth = lit ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - 18, to.x, to.y);
      ctx.stroke();
    }
  }
  app.nodeRegions = [];
  for (const node of map.nodes) {
    const pos = nodePosition(map, node);
    const isReachable = reachable.includes(node.id);
    const isCurrent = node.id === run.currentNodeId;
    drawNodeIcon(node, pos.x, pos.y, node.type === 'boss' ? 34 : 25, isReachable, isCurrent);
    if (node.visited && !isCurrent) {
      ctx.fillStyle = 'rgba(8,30,44,0.45)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 25, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isReachable) app.nodeRegions.push({ x: pos.x, y: pos.y, r: 34, node });
    if (isCurrent) {
      const pulse = 40 + Math.sin(t * 3) * 3;
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,217,138,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pulse + 9, 0, Math.PI * 2);
      ctx.stroke();
      drawBoat(ctx, pos.x, pos.y - 20, 0.5, t, 0);
      drawNodeIcon(node, pos.x, pos.y + 2, 20, false, true);
      drawText(ctx, 'YOU', pos.x, pos.y + 52, 15, PALETTE.glow, 'center', FONT_DISPLAY);
    }
  }
  drawPanel(ctx, 880, 120, 370, 470);
  drawText(ctx, 'RIVER MAP LEGEND', 1065, 150, 21, PALETTE.cream, 'center', FONT_DISPLAY);
  const legend = [['battle', 'Battle — spirits block the way'], ['elite', 'Elite — richer rewards'], ['event', 'Event — a strange meeting'], ['shop', 'Shop — festival stall'], ['shrine', 'Shrine — heal or upgrade'], ['treasure', 'Treasure — a keepsake'], ['boss', 'Boss — the Dawn Gate']];
  legend.forEach(([type, label], i) => {
    drawNodeIcon({ type }, 920, 192 + i * 44, 15, false, false);
    drawText(ctx, label, 948, 193 + i * 44, 16, PALETTE.cream, 'left');
  });
  drawText(ctx, `Deck ${run.deck.length} cards · Keepsakes ${run.keepsakes.length}`, 1065, 516, 17, PALETTE.glow, 'center');
  drawText(ctx, `Light ${run.light}/${run.maxLight} · Coins ${run.coins}`, 1065, 542, 17, PALETTE.cream, 'center');
  app.buttons.push(drawButton(ctx, 965, 556, 200, 34, 'View Deck (D)', { action: 'deck', size: 16 }));
  if (staged) drawEventPreview();
  drawForegroundReeds(ctx, W, H, t);
}
function drawEventPreview() {
  const event = EVENTS[0];
  drawPanel(ctx, 120, 560, 430, 150);
  drawText(ctx, `EVENT — ${event.title}`, 335, 588, 19, PALETTE.glow, 'center', FONT_DISPLAY);
  drawText(ctx, 'A small spirit clings to a reed, begging a ride.', 335, 614, 15, PALETTE.cream, 'center');
  drawButton(ctx, 140, 634, 190, 32, 'Ferry it (+45 coins)', { size: 14 });
  drawButton(ctx, 342, 634, 190, 32, 'Take its charm', { size: 14 });
  drawText(ctx, 'Pole on by', 335, 688, 14, PALETTE.cream, 'center');
}
function drawCombat(t, staged) {
  drawSkyAndWater(ctx, W, H, t); drawSceneDepth(ctx, W, H, t); drawForegroundReeds(ctx, W, H, t);
  const combat = app.combat;
  const player = combat.player;
  drawBoat(ctx, 300, 440, 1.15, t, player.ward);
  drawFoeStrip(ctx, 330, 126, 620, combat.enemies, player.ward);
  if (combat.player.powers.some((p) => p.key === 'koiHelper')) drawKoiCompanion(ctx, 420, 500, t);
  app.enemyRegions = [];
  const enemyDraws = [];
  combat.enemies.forEach((enemy, i) => {
    const pos = enemyPosition(i, combat.enemies.length);
    if (!enemy.alive) return;
    const scale = enemy.tier === 'boss' ? 1.45 : enemy.tier === 'elite' ? 1.2 : 1.0;
    drawSpirit(ctx, pos.x, pos.y, scale, enemy.shape, t, false);
    const headTop = (enemy.shape === 'serpent' ? 126 : enemy.shape === 'dragon' ? 104 : enemy.shape === 'mask' ? 92 : 102) * scale;
    drawIntentBubble(ctx, pos.x, pos.y - headTop - 62, enemy.intent);
    enemyDraws.push({ enemy, pos, scale }); app.enemyRegions.push({ x: pos.x - 90, y: pos.y - 110, w: 180, h: 220, index: i });
  });
  const layout0 = handLayout(combat.hand.length);
  const aimIndex = staged ? 2 : app.selectedCard;
  if (aimIndex >= 0 && combat.hand[aimIndex]) {
    const target = enemyPosition(0, combat.enemies.length);
    drawTargetArrow(ctx, layout0.startX + aimIndex * layout0.spread + layout0.cardW / 2, layout0.baseY - 22, target.x - 65, target.y - 60, -120);
    drawReticle(ctx, target.x - 40, target.y - 30, 30);
  }
  for (const { enemy, pos, scale } of enemyDraws) {
    drawText(ctx, enemy.phase === 2 ? `${enemy.name} · PHASE 2` : enemy.name, pos.x, pos.y + 84 * scale, 20, PALETTE.cream, 'center', FONT_DISPLAY);
    drawHpBar(ctx, pos.x - 85, pos.y + 98 * scale, 170, enemy.hp, enemy.maxHp, enemy.ward);
    drawStatusPips(ctx, pos.x - 80, pos.y + 120 * scale, enemy.statuses);
  }
  drawText(ctx, `Turn ${combat.turn}`, 64, 466, 19, PALETTE.glow, 'center', FONT_DISPLAY);
  drawStatusPips(ctx, 40, 482, player.statuses);
  drawOilGauge(ctx, 64, 586, player.oil, player.maxOil);
  drawPileStack(ctx, 138, 540, combat.drawPile.length, 'DRAW', '#17506E'); drawPileStack(ctx, 138, 648, combat.discardPile.length, 'DISCARD', '#4A2C17');
  drawText(ctx, `Exhaust ${combat.exhaustPile.length}`, 64, 668, 16, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, 'ELIXIRS', 118, 158, 16, PALETTE.glow, 'center', FONT_DISPLAY);
  for (let i = 0; i < 3; i++) {
    const ey = 172 + i * 50;
    const elixir = app.run.elixirs[i];
    drawPanel(ctx, 16, ey, 204, 42);
    if (elixir) {
      drawCardIcon(ctx, elixir.icon, 42, ey + 21, 24, t);
      drawText(ctx, elixir.name, 62, ey + 21, 14, PALETTE.cream, 'left', FONT_DISPLAY);
      app.buttons.push({ x: 16, y: ey, w: 204, h: 42, label: elixir.name, action: 'elixir', data: i });
    } else {
      drawText(ctx, 'Empty slot', 118, ey + 21, 14, '#7A8CA3', 'center');
    }
  }
  const layout = handLayout(combat.hand.length);
  app.cardRegions = [];
  combat.hand.forEach((card, i) => {
    const lifted = i === app.selectedCard || i === app.hoverCard || (staged && i === 2);
    const rotation = (i - (combat.hand.length - 1) / 2) * 0.016;
    const x = layout.startX + i * layout.spread;
    const y = layout.baseY - (lifted ? 16 : Math.abs(i - (combat.hand.length - 1) / 2) * 5);
    const playable = canPlayCard(combat, i);
    drawCard(ctx, card, x, y, layout.cardW, layout.cardH, { rotation: lifted ? 0 : rotation, scale: lifted ? 1.05 : 1, dim: !playable, highlight: i === app.selectedCard, t });
    app.cardRegions.push({ x, y, w: layout.cardW, h: layout.cardH, index: i });
  });
  app.buttons.push(drawButton(ctx, 1052, 552, 212, 62, 'END TURN', { action: 'end-turn', primary: true, size: 24 }));
  const now = performance.now();
  app.floaters = app.floaters.filter((f) => now - f.born < 1300);
  for (const f of app.floaters) {
    const age = (now - f.born) / 1300;
    if (f.burst) drawBurst(ctx, f.x, f.y - age * 30, f.text, f.color, f.size);
    else drawDamageNumber(ctx, f.x, f.y - age * 46, f.text, f.color, f.size, 1 - age * 0.6);
  }
  app.particles = app.particles.filter((p) => now - p.born < 700);
  for (const p of app.particles) {
    const age = (now - p.born) / 700;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age * 40, p.y + p.vy * age * 40, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
function drawReward(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawBoat(ctx, 250, 520, 0.9, t, 0);
  drawText(ctx, 'VICTORY — CHOOSE 1 CARD', W / 2, 110, 34, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, `+${app.reward.coins} Paper Coins claimed`, W / 2, 146, 20, PALETTE.gold, 'center');
  app.reward.cards.forEach((card, i) => {
    const x = 330 + i * 230;
    drawCard(ctx, card, x, 190, 200, 275, { t });
    app.buttons.push(drawButton(ctx, x + 30, 482, 140, 40, 'Take', { action: 'reward-card', data: i, primary: true, size: 18 }));
  });
  app.buttons.push(drawButton(ctx, W / 2 - 90, 548, 180, 42, 'Skip', { action: 'reward-skip', size: 18 }));
  drawForegroundReeds(ctx, W, H, t);
}
function drawKeepsakeChoice(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawText(ctx, 'CHOOSE A KEEPSAKE', W / 2, 110, 32, PALETTE.cream, 'center', FONT_DISPLAY);
  const offers = app.keepsakeOffer || [];
  offers.forEach((k, i) => {
    const x = W / 2 - offers.length * 150 + i * 300;
    drawPanel(ctx, x, 190, 280, 260);
    drawKeepsakeIcon(ctx, k, x + 140, 260, 34, t);
    drawText(ctx, k.name, x + 140, 322, 21, PALETTE.cream, 'center', FONT_DISPLAY);
    drawText(ctx, `${k.rarity} · ${k.trigger}`, x + 140, 348, 15, PALETTE.glow, 'center');
    const words = k.text.split(' ');
    let line = '';
    let ly = 376;
    for (const word of words) {
      if ((line + ' ' + word).length > 30) { drawText(ctx, line, x + 140, ly, 15, PALETTE.cream, 'center'); ly += 20; line = word; }
      else line = line ? line + ' ' + word : word;
    }
    if (line) drawText(ctx, line, x + 140, ly, 15, PALETTE.cream, 'center');
    app.buttons.push(drawButton(ctx, x + 70, 492, 140, 38, 'Hang it', { action: 'keepsake-pick', data: i, primary: true, size: 17 }));
  });
  app.buttons.push(drawButton(ctx, W / 2 - 90, 560, 180, 40, 'Skip', { action: 'keepsake-skip', size: 17 }));
  drawForegroundReeds(ctx, W, H, t);
}
function drawShop(t, staged) {
  drawSkyAndWater(ctx, W, H, t);
  const run = app.run;
  const shop = app.shop;
  drawText(ctx, 'FESTIVAL STALL — SHOP', W / 2, 92, 32, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, `Your Paper Coins: ${run.coins}`, W / 2, 124, 20, PALETTE.gold, 'center');
  if (app.removalMode) {
    drawText(ctx, 'Choose a card to remove', W / 2, 160, 22, PALETTE.coral, 'center', FONT_DISPLAY);
    run.deck.slice(0, 14).forEach((card, i) => {
      const x = 70 + (i % 7) * 168;
      const y = 190 + Math.floor(i / 7) * 250;
      drawCard(ctx, card, x, y, 150, 205, { t });
      app.buttons.push(drawButton(ctx, x + 15, y + 212, 120, 32, 'Remove', { action: 'shop-remove-card', data: i, primary: true, size: 15 }));
    });
    return;
  }
  shop.cards.forEach((offer, i) => {
    const x = 60 + i * 196;
    drawCard(ctx, offer.card, x, 150, 175, 240, { t, dim: offer.sold });
    const price = discountedPrice(run, offer.price);
    drawText(ctx, offer.sold ? 'SOLD' : `${price} coins`, x + 87, 410, 19, PALETTE.gold, 'center', FONT_DISPLAY);
    if (!offer.sold) app.buttons.push(drawButton(ctx, x + 27, 428, 120, 36, 'Buy', { action: 'shop-card', data: i, size: 16 }));
  });
  shop.elixirs.forEach((offer, i) => {
    const x = 120 + i * 240;
    drawPanel(ctx, x, 492, 220, 96);
    drawCardIcon(ctx, offer.elixir.icon, x + 34, 530, 30, t);
    drawText(ctx, offer.elixir.name, x + 62, 522, 16, PALETTE.cream, 'left', FONT_DISPLAY);
    drawText(ctx, offer.sold ? 'SOLD' : `${discountedPrice(run, offer.price)} coins`, x + 62, 548, 16, PALETTE.gold, 'left');
    if (!offer.sold) app.buttons.push(drawButton(ctx, x + 130, 540, 76, 32, 'Buy', { action: 'shop-elixir', data: i, size: 14 }));
  });
  if (shop.keepsake) {
    drawPanel(ctx, 880, 492, 340, 96);
    drawKeepsakeIcon(ctx, shop.keepsake.keepsake, 922, 540, 26, t);
    drawText(ctx, shop.keepsake.keepsake.name, 958, 522, 17, PALETTE.cream, 'left', FONT_DISPLAY);
    drawText(ctx, shop.keepsake.sold ? 'SOLD' : `${discountedPrice(run, shop.keepsake.price)} coins`, 958, 548, 16, PALETTE.gold, 'left');
    if (!shop.keepsake.sold) app.buttons.push(drawButton(ctx, 1120, 540, 76, 32, 'Buy', { action: 'shop-keepsake', size: 14 }));
  }
  app.buttons.push(drawButton(ctx, 120, 620, 300, 44, `Remove a card — ${discountedPrice(run, shop.removal.price)} coins`, { action: 'shop-remove-mode', size: 16, disabled: shop.removal.sold }));
  app.buttons.push(drawButton(ctx, 880, 620, 280, 44, 'Leave Shop', { action: 'leave-shop', primary: true, size: 18 }));
  if (staged) drawCollectionStrip();
  drawForegroundReeds(ctx, W, H, t);
}
function drawCollectionStrip() {
  const labels = [`Cards ${CARD_POOL.length}`, `Keepsakes ${KEEPSAKES.length}`, `Spirits ${ENEMIES.length}`, `Events ${EVENTS.length}`, `Elixirs ${ELIXIRS.length}`];
  let x = 150;
  for (const label of labels) {
    setFont(ctx, FONT_DISPLAY, 20);
    const w = ctx.measureText(label).width + 28;
    ctx.fillStyle = 'rgba(8,30,44,0.95)';
    roundRectPath(ctx, x, 700, w, 40, 20);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, label, x + w / 2, 721, 20, PALETTE.cream, 'center', FONT_DISPLAY);
    x += w + 14;
  }
}
function drawShrine(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawBoat(ctx, 300, 500, 1.0, t, 0);
  drawText(ctx, 'RIVER SHRINE', W / 2, 104, 32, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, 'Choose one: restore 30% Light, or upgrade a card.', W / 2, 138, 19, PALETTE.glow, 'center');
  app.buttons.push(drawButton(ctx, 330, 170, 280, 48, `Heal (${Math.floor(app.run.maxLight * 0.3)} Light)`, { action: 'shrine-heal', primary: true, size: 18 }));
  app.buttons.push(drawButton(ctx, 670, 170, 280, 48, 'Leave', { action: 'leave-shrine', size: 18 }));
  drawText(ctx, 'Or upgrade one card below:', W / 2, 248, 19, PALETTE.cream, 'center');
  app.run.deck.slice(0, 12).forEach((card, i) => {
    const x = 60 + (i % 6) * 196;
    const y = 272 + Math.floor(i / 6) * 238;
    drawCard(ctx, card, x, y, 170, 232, { t, dim: card.upgraded || card.unplayable });
    if (!card.upgraded && !card.unplayable) {
      app.buttons.push(drawButton(ctx, x + 25, y + 196, 120, 30, 'Upgrade +', { action: 'shrine-upgrade-card', data: i, size: 14 }));
    }
  });
  drawForegroundReeds(ctx, W, H, t);
}
function drawEvent(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawBoat(ctx, 280, 520, 1.0, t, 0);
  drawPanel(ctx, 420, 130, 700, 470);
  drawText(ctx, app.event.title.toUpperCase(), 770, 172, 28, PALETTE.cream, 'center', FONT_DISPLAY);
  const words = app.event.text.split(' ');
  let line = '';
  let ly = 212;
  for (const word of words) {
    if ((line + ' ' + word).length > 52) { drawText(ctx, line, 770, ly, 18, PALETTE.cream, 'center'); ly += 24; line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) drawText(ctx, line, 770, ly, 18, PALETTE.cream, 'center');
  if (!app.eventResult) {
    app.event.choices.forEach((choice, i) => {
      app.buttons.push(drawButton(ctx, 500, 300 + i * 74, 540, 56, choice.label, { action: 'event-choice', data: i, size: 17 }));
    });
  } else {
    drawText(ctx, 'The river carries you onward.', 770, 330, 20, PALETTE.glow, 'center');
    app.buttons.push(drawButton(ctx, 660, 380, 220, 48, 'Continue', { action: 'leave-event', primary: true, size: 19 }));
  }
  drawForegroundReeds(ctx, W, H, t);
}
function drawSummary(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawBoat(ctx, 320, 500, 1.1, t, 0);
  const s = app.summary;
  drawText(ctx, s.victory ? 'DAWN GATE REACHED!' : 'THE LANTERN GOES DARK', W / 2, 110, 38, s.victory ? PALETTE.gold : PALETTE.coral, 'center', FONT_DISPLAY);
  drawPanel(ctx, 440, 150, 400, 380);
  const rows = [
    ['Seed', s.seed], ['Act reached', s.actReached], ['Floor reached', s.floorReached],
    ['Cards played', s.cardsPlayed], ['Damage dealt', s.damageDealt], ['Spirits ferried', s.kills],
    ['Combats won', s.combatsWon], ['Coins earned', s.coinsEarned], ['Deck size', s.deckSize],
    ['Keepsakes', s.keepsakes], ['Score', s.score],
  ];
  rows.forEach(([label, value], i) => {
    drawText(ctx, label, 480, 186 + i * 32, 18, PALETTE.cream, 'left');
    drawText(ctx, String(value), 800, 186 + i * 32, 18, PALETTE.gold, 'right', FONT_DISPLAY);
  });
  app.buttons.push(drawButton(ctx, W / 2 - 130, 562, 260, 52, 'SAIL AGAIN', { action: 'play-again', primary: true, size: 22 }));
  drawForegroundReeds(ctx, W, H, t);
}
function drawDeckOverlay() {
  drawPanel(ctx, 60, 60, W - 120, H - 120);
  drawText(ctx, `YOUR DECK — ${app.run.deck.length} CARDS`, W / 2, 96, 26, PALETTE.cream, 'center', FONT_DISPLAY);
  app.run.deck.slice(0, 24).forEach((card, i) => {
    const x = 90 + (i % 8) * 142;
    const y = 122 + Math.floor(i / 8) * 196;
    drawCard(ctx, card, x, y, 128, 176, {});
  });
  app.buttons.push(drawButton(ctx, W / 2 - 90, H - 116, 180, 36, 'Close (D)', { action: 'deck', size: 16 }));
}
function drawCover(t) {
  drawSkyAndWater(ctx, W, H, t); drawSceneDepth(ctx, W, H, t); drawForegroundReeds(ctx, W, H, t);
  const combat = app.combat;
  const player = combat.player;
  drawText(ctx, 'LANTERN RIVER', 372, 88, 56, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, 'A Spirit Ferryman Deckbuilder', 372, 122, 21, PALETTE.glow, 'center', FONT_DISPLAY);
  for (const [rowY, labels] of [[138, ['124 CARDS', '50 KEEPSAKES', '36 SPIRITS']], [180, ['3 ACTS', '18 EVENTS', '20 ELIXIRS']]]) {
    let bx = 40;
    for (const label of labels) bx += drawBadge(ctx, bx, rowY, label, PALETTE.gold, 19) + 8;
  }
  drawMiniMap(16, 232, 204, 132);
  drawBoat(ctx, 330, 458, 1.32, t, player.ward);
  drawKoiCompanion(ctx, 478, 528, t);
  drawDamageNumber(ctx, 330, 252, '+8 Ward', PALETTE.jade, 28, 1);
  const spots = [{ x: 648, y: 336, scale: 1.02 }, { x: 890, y: 322, scale: 1.38 }, { x: 1124, y: 312, scale: 0.98 }];
  combat.enemies.forEach((enemy, i) => {
    const s = spots[i];
    drawReflection(ctx, s.x, s.y + 96 * s.scale, 84 * s.scale, 'rgba(143,216,232,0.55)');
    drawSpirit(ctx, s.x, s.y, s.scale, enemy.shape, t, false);
    drawIntentBubble(ctx, s.x, s.y - (enemy.shape === 'serpent' ? 126 : enemy.shape === 'mask' ? 92 : 102) * s.scale - 62, enemy.intent);
  });
  drawTargetArrow(ctx, handLayout(5).startX + 2 * handLayout(5).spread + 73, handLayout(5).baseY - 22, spots[0].x - 58, spots[0].y - 60, -140);
  drawReticle(ctx, spots[0].x - 38, spots[0].y - 30, 30);
  combat.enemies.forEach((enemy, i) => {
    const s = spots[i];
    drawText(ctx, enemy.name, s.x, s.y + 86 * s.scale, 20, PALETTE.cream, 'center', FONT_DISPLAY);
    drawHpBar(ctx, s.x - 85, s.y + 100 * s.scale, 170, enemy.hp, enemy.maxHp, enemy.ward);
    drawStatusPips(ctx, s.x - 80, s.y + 124 * s.scale, enemy.statuses);
  });
  drawBurst(ctx, 916, 224, '-18 CRIT!', '#FFE9A8', 34);
  drawDamageNumber(ctx, 1184, 246, '-7', '#FFD166', 30, 1);
  drawPanel(ctx, 1044, 462, 222, 90, 'rgba(8,30,44,0.95)');
  for (const [txt, yy, sz, col] of [['FOE INTENTS', 480, 16, PALETTE.glow], ['Mask ⚔7 · Serpent ⚔12', 500, 15, PALETTE.cream], ['Wraith 🛡 Soar', 519, 15, PALETTE.cream], ['END TURN → TAKE 11', 538, 16, PALETTE.coral]]) drawText(ctx, txt, 1155, yy, sz, col, 'center', FONT_DISPLAY);
  drawButton(ctx, 1052, 558, 212, 60, 'END TURN', { primary: true, size: 24 });
  drawStatusPips(ctx, 40, 478, player.statuses);
  drawOilGauge(ctx, 64, 586, player.oil, player.maxOil);
  drawPileStack(ctx, 138, 540, combat.drawPile.length, 'DRAW', '#17506E'); drawPileStack(ctx, 138, 648, combat.discardPile.length, 'DISCARD', '#4A2C17');
  drawText(ctx, `Exhaust ${combat.exhaustPile.length}`, 64, 668, 16, PALETTE.cream, 'center', FONT_DISPLAY);
  const layout = handLayout(combat.hand.length);
  combat.hand.forEach((card, i) => {
    const lifted = i === 2;
    const x = layout.startX + i * layout.spread;
    const y = layout.baseY - (lifted ? 16 : Math.abs(i - (combat.hand.length - 1) / 2) * 5);
    drawCard(ctx, card, x, y, layout.cardW, layout.cardH, { rotation: lifted ? 0 : (i - (combat.hand.length - 1) / 2) * 0.016, scale: lifted ? 1.05 : 1, t });
  });
}
function drawMiniMap(px, py, pw, ph) {
  const map = app.run.map;
  drawPanel(ctx, px, py, pw, ph, 'rgba(8,30,44,0.97)');
  drawText(ctx, `ACT ${app.run.act} MAP · 7 NODE TYPES`, px + pw / 2, py + 20, 14, PALETTE.cream, 'center', FONT_DISPLAY);
  const positions = new Map();
  for (const node of map.nodes) {
    const x = px + 16 + (node.floor / (map.floors - 1)) * (pw - 32);
    const y = py + ph / 2 + 8 + (node.column - (node.columns - 1) / 2) * 30;
    positions.set(node.id, { x, y });
  }
  for (const node of map.nodes) {
    const from = positions.get(node.id);
    for (const nextId of node.next) {
      const to = positions.get(nextId);
      ctx.strokeStyle = 'rgba(143,216,232,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }
  for (const node of map.nodes) {
    const pos = positions.get(node.id);
    drawNodeIcon(node, pos.x, pos.y, node.type === 'boss' ? 11 : 8, node.id === app.run.currentNodeId, node.id === app.run.currentNodeId);
  }
  drawText(ctx, 'Boss at the Dawn Gate', px + pw / 2, py + ph - 12, 12, PALETTE.glow, 'center');
}
function stagedRun(seed) {
  const run = createRun(seed, 'amber', 1);
  run.light = 54;
  run.coins = 128;
  const extraKeepsakes = ['Paper Koi', 'Ember Jar', 'Tide Shell', 'Spark Stone', 'Koi Whistle', 'Golden Wick'];
  for (const name of extraKeepsakes) gainKeepsake(run, keepsakeByName(name));
  run.elixirs = [ELIXIRS[0], ELIXIRS[2]];
  return run;
}
function stagedCombat(run, enemyNames, handNames, piles) {
  const rng = deriveRng(run.seed, 'shot-combat');
  const combat = createCombat({
    rng,
    deck: buildStarterDeck(),
    enemies: enemyNames.map((n) => enemyByName(n)),
    keepsakes: run.keepsakes,
    light: run.light,
    maxLight: run.maxLight,
    pressure: 1,
  });
  const pool = CARD_POOL.filter((c) => c.rarity !== 'starter');
  combat.hand = handNames.map((n) => freshCardInstance(cardByName(n)));
  combat.drawPile = pool.slice(0, piles.draw).map((c) => freshCardInstance(c));
  combat.discardPile = pool.slice(20, 20 + piles.discard).map((c) => freshCardInstance(c));
  combat.exhaustPile = pool.slice(30, 30 + piles.exhaust).map((c) => freshCardInstance(c));
  combat.turn = 3;
  combat.player.oil = 2;
  combat.player.ward = 8;
  run.deck = [...combat.hand, ...combat.drawPile, ...combat.discardPile, ...combat.exhaustPile];
  return combat;
}
function stageShot(mode) {
  if (mode === 'cover') {
    app.run = stagedRun('lantern-cover');
    app.combat = stagedCombat(app.run, ['Drowned Mask', 'River Serpent', 'Kite Wraith'], ['Pole Jab', 'Koi Splash', 'Blazing Lantern', 'Raise Lantern', 'Festival Bell'], { draw: 14, discard: 6, exhaust: 2 });
    const coverFoes = [[14, 'attack', 7, 'Lunge', { burn: 3, soaked: 2 }], [86, 'attack', 12, 'Serpent Bite', { burn: 2, vulnerable: 2, weak: 1 }], [18, 'defend', 8, 'Soar', { soaked: 1, strength: 1 }]];
    coverFoes.forEach(([hp, kind, value, label, st], i) => {
      const e = app.combat.enemies[i];
      e.hp = hp; e.intent = { kind, value, label }; Object.assign(e.statuses, st);
    });
    app.screen = 'cover';
  } else if (mode === 'combat') {
    app.run = stagedRun('lantern-combat');
    app.combat = stagedCombat(app.run, ['Drowned Mask', 'Bell Monk Spirit', 'Lantern Eater'], ['Pole Jab', 'Ember Flick', 'Koi Torpedo', 'Splash Guard', 'Festival Bell'], { draw: 14, discard: 6, exhaust: 2 });
    app.combat.enemies[0].hp = 14;
    app.combat.enemies[0].intent = { kind: 'attack', value: 12, label: 'Grasp' };
    app.combat.enemies[0].statuses.burn = 3;
    app.combat.enemies[0].statuses.soaked = 2;
    app.combat.enemies[1].intent = { kind: 'buff', value: 2, label: 'Chant' };
    app.combat.enemies[2].hp = 19;
    app.combat.enemies[2].intent = { kind: 'attack', value: 9, label: 'Gulp' };
    app.combat.enemies[2].statuses.vulnerable = 2;
    const bornAt = performance.now() - 200;
    app.floaters = [{ x: 800, y: 306, text: '-18 CRIT!', color: '#FFE9A8', size: 28, burst: true, born: bornAt }, { x: 330, y: 252, text: '+8 Ward', color: PALETTE.jade, size: 28, born: bornAt }, { x: 1165, y: 275, text: '-9', color: '#FFD166', size: 30, born: bornAt }];
    for (let p = 0; p < 16; p++) {
      app.particles.push({ x: 680 + (p % 4) * 16 - 24, y: 330 - Math.floor(p / 4) * 18, vx: 0, vy: 0, born: performance.now() - 100, color: p % 2 ? '#FFD98A' : '#8FD8E8' });
    }
    app.screen = 'combat-staged';
  } else if (mode === 'map') {
    app.run = stagedRun('lantern-map');
    app.run.act = 2;
    app.run.map = stagedMap();
    const path = app.run.map.startIds[1];
    moveToNode(app.run, path);
    const next = reachableNodeIds(app.run)[0];
    moveToNode(app.run, next);
    const next2 = reachableNodeIds(app.run)[0];
    moveToNode(app.run, next2);
    app.run.deck = [...buildStarterDeck(), ...CARD_POOL.slice(10, 16).map((c) => freshCardInstance(c))];
    app.screen = 'map-staged';
  } else if (mode === 'shop') {
    app.run = stagedRun('lantern-shop');
    app.run.currentNodeId = app.run.map.startIds[0];
    app.shop = generateShop(app.run);
    app.reward = {
      coins: 42,
      cards: [freshCardInstance(cardByName('Lantern Swing')), freshCardInstance(cardByName('Koi Torpedo')), freshCardInstance(cardByName('Dawn Gate Slam'))],
      elixir: null,
    };
    app.screen = 'shop-staged';
  }
}
function stagedMap() {
  return generateActMap('lantern-map', 2);
}
function drawShopStaged(t) {
  drawSkyAndWater(ctx, W, H, t);
  drawText(ctx, 'CHOOSE 1 CARD', 300, 84, 26, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, '+42 Paper Coins', 300, 112, 18, PALETTE.gold, 'center');
  app.reward.cards.forEach((card, i) => {
    drawCard(ctx, card, 60 + i * 196, 132, 178, 244, { t });
  });
  drawButton(ctx, 220, 392, 160, 38, 'Skip', { size: 16 });
  drawPanel(ctx, 660, 86, 600, 444, 'rgba(8,30,44,0.97)');
  drawText(ctx, 'FESTIVAL STALL', 960, 116, 24, PALETTE.cream, 'center', FONT_DISPLAY);
  drawText(ctx, `Coins ${app.run.coins}`, 960, 142, 18, PALETTE.gold, 'center');
  app.shop.cards.forEach((offer, i) => {
    const x = 676 + i * 116;
    drawCard(ctx, offer.card, x, 160, 108, 152, { t });
    drawText(ctx, `${discountedPrice(app.run, offer.price)}c`, x + 54, 328, 17, PALETTE.gold, 'center', FONT_DISPLAY);
  });
  app.shop.elixirs.slice(0, 2).forEach((offer, i) => {
    const x = 700 + i * 210;
    drawCardIcon(ctx, offer.elixir.icon, x + 24, 372, 34, t);
    drawText(ctx, offer.elixir.name, x + 50, 364, 15, PALETTE.cream, 'left', FONT_DISPLAY);
    drawText(ctx, `${discountedPrice(app.run, offer.price)} coins`, x + 50, 386, 15, PALETTE.gold, 'left');
  });
  if (app.shop.keepsake) {
    drawKeepsakeIcon(ctx, app.shop.keepsake.keepsake, 724, 440, 24, t);
    drawText(ctx, app.shop.keepsake.keepsake.name, 758, 432, 16, PALETTE.cream, 'left', FONT_DISPLAY);
    drawText(ctx, `${discountedPrice(app.run, app.shop.keepsake.price)} coins`, 758, 454, 15, PALETTE.gold, 'left');
  }
  drawButton(ctx, 980, 420, 250, 40, `Remove card — ${discountedPrice(app.run, app.shop.removal.price)}c`, { size: 15 });
  drawText(ctx, 'Relic row, elixirs and card removal: build your run your way.', 960, 500, 16, PALETTE.glow, 'center');
  drawPanel(ctx, 60, 560, 1160, 120);
  drawText(ctx, 'FULL COLLECTION IN EVERY RUN', 640, 592, 20, PALETTE.cream, 'center', FONT_DISPLAY);
  const labels = [`Cards ${CARD_POOL.length}`, `Keepsakes ${KEEPSAKES.length}`, `Spirits ${ENEMIES.length}`, `Events ${EVENTS.length}`, `Elixirs ${ELIXIRS.length}`];
  let x = 170;
  for (const label of labels) {
    setFont(ctx, FONT_DISPLAY, 21);
    const w = ctx.measureText(label).width + 30;
    ctx.fillStyle = 'rgba(23,80,110,0.95)';
    roundRectPath(ctx, x, 616, w, 42, 21);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, label, x + w / 2, 638, 21, PALETTE.cream, 'center', FONT_DISPLAY);
    x += w + 16;
  }
  drawForegroundReeds(ctx, W, H, t);
}
function draw(t) {
  app.buttons = [];
  if (app.screen === 'menu') drawMenu(t);
  else if (app.screen === 'cover') { drawCover(t); drawHud(t, { belt: false }); }
  else if (app.screen === 'map') { drawMap(t, false); drawHud(t, { belt: false }); }
  else if (app.screen === 'map-staged') { drawMap(t, true); drawHud(t, { belt: false }); }
  else if (app.screen === 'combat') { drawCombat(t, false); drawHud(t); }
  else if (app.screen === 'combat-staged') { drawCombat(t, true); drawHud(t); }
  else if (app.screen === 'reward') { drawReward(t); drawHud(t, { belt: false }); }
  else if (app.screen === 'keepsake') { drawKeepsakeChoice(t); drawHud(t, { belt: false }); }
  else if (app.screen === 'shop') { drawShop(t, false); drawHud(t, { belt: false }); }
  else if (app.screen === 'shop-staged') { drawShopStaged(t); drawHud(t, { belt: false }); }
  else if (app.screen === 'shrine') { drawShrine(t); drawHud(t, { belt: false }); }
  else if (app.screen === 'event') { drawEvent(t); drawHud(t, { belt: false }); }
  else if (app.screen === 'summary') { drawSummary(t); drawHud(t, { belt: false }); }
  if (app.showDeck && app.run) drawDeckOverlay();
}
function frame(now) {
  draw(shotMode ? SHOT_TIME : now / 1000);
  if (!shotMode) requestAnimationFrame(frame);
}
if (shotMode) {
  stageShot(shotMode);
  draw(SHOT_TIME);
  document.title = 'shot-ready';
} else {
  requestAnimationFrame(frame);
}
