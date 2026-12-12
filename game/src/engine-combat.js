import { keepsakeValue, hasKeepsakeEffect } from './data-keepsakes.js';
import { STATUS_CARDS, freshCardInstance } from './data-cards.js';
export const STATUS_NAMES = ['burn', 'soaked', 'weak', 'vulnerable', 'strength', 'glow'];
export function emptyStatuses() {
  return { burn: 0, soaked: 0, weak: 0, vulnerable: 0, strength: 0, glow: 0 };
}
// Lantern Light zones: BLAZE (top third) Burn/koi +25%, GLOW +10%, DIM none.
export function lightZone(light, maxLight) {
  const blazeMin = Math.ceil((maxLight * 2) / 3);
  const glowMin = Math.ceil(maxLight / 3);
  if (light >= blazeMin) return { id: 'blaze', label: 'BLAZE', mult: 1.25, blazeMin, glowMin, forecast: `Glow at ≤${blazeMin - 1}` };
  if (light >= glowMin) return { id: 'glow', label: 'GLOW', mult: 1.1, blazeMin, glowMin, forecast: `Blaze at ≥${blazeMin}` };
  return { id: 'dim', label: 'DIM', mult: 1, blazeMin, glowMin, forecast: `Glow at ≥${glowMin}` };
}
export function createCombatantState(definition, pressure) {
  const hpScale = 1 + (pressure - 1) * 0.12;
  const maxHp = Math.round(definition.maxHp * hpScale);
  return {
    definition,
    name: definition.name,
    shape: definition.shape,
    tier: definition.tier,
    maxHp,
    hp: maxHp,
    ward: 0,
    statuses: emptyStatuses(),
    intent: null,
    nextIntent: null,
    phase: 1,
    alive: true,
  };
}
function rollOneIntent(combat, enemy) {
  const table = enemy.phase === 2 && enemy.definition.phaseMoves
    ? enemy.definition.phaseMoves
    : enemy.definition.moves;
  const entries = table.map((m) => ({ weight: m.weight, value: m }));
  const chosen = combat.rng.weightedPick(entries);
  const damageBonus = (combat.pressure - 1) + (hasKeepsakeEffect(combat.keepsakes, 'maxOil') && combat.keepsakes.some((k) => k.name === 'Serpent Heart') ? 1 : 0);
  return {
    kind: chosen.kind,
    value: chosen.kind === 'attack' ? chosen.value + damageBonus : chosen.value,
    label: chosen.label,
  };
}
// Intents are pre-rolled one turn ahead: enemy.nextIntent is the exact move
// the foe will show next turn, so the forecast UI never guesses.
export function rollIntent(combat, enemy) {
  enemy.intent = enemy.nextIntent || rollOneIntent(combat, enemy);
  enemy.nextIntent = rollOneIntent(combat, enemy);
  return enemy.intent;
}
export function createCombat(options) {
  const combat = {
    rng: options.rng,
    keepsakes: options.keepsakes || [],
    pressure: options.pressure || 1,
    turn: 0,
    over: false,
    victory: false,
    player: {
      light: options.light,
      maxLight: options.maxLight,
      ward: 0,
      oil: 0,
      maxOil: 3 + keepsakeValue(options.keepsakes || [], 'maxOil') + keepsakeValue(options.keepsakes || [], 'maxOilDraw'),
      statuses: emptyStatuses(),
      powers: [],
      firstAttackUsed: false,
    },
    enemies: options.enemies.map((def) => createCombatantState(def, options.pressure || 1)),
    drawPile: [],
    hand: [],
    discardPile: [],
    exhaustPile: [],
    log: [],
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, kills: 0, turns: 0 },
    reviveUsed: false,
    coinsEarned: 0,
  };
  combat.drawPile = combat.rng.shuffle(options.deck.slice());
  applyCombatStartKeepsakes(combat);
  for (const enemy of combat.enemies) rollIntent(combat, enemy);
  startPlayerTurn(combat);
  return combat;
}
function applyCombatStartKeepsakes(combat) {
  const player = combat.player;
  player.ward += keepsakeValue(combat.keepsakes, 'startWard');
  player.statuses.strength += keepsakeValue(combat.keepsakes, 'strength') + keepsakeValue(combat.keepsakes, 'startStrength');
  const burn = keepsakeValue(combat.keepsakes, 'startBurn');
  const soaked = keepsakeValue(combat.keepsakes, 'startSoaked');
  for (const enemy of combat.enemies) {
    enemy.statuses.burn += burn;
    enemy.statuses.soaked += soaked;
  }
}
export function totalCardsInCombat(combat) {
  return combat.drawPile.length + combat.hand.length + combat.discardPile.length + combat.exhaustPile.length;
}
export function drawCards(combat, count) {
  let drawn = 0;
  while (drawn < count) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.log.push('Discard reshuffled into the deck.');
    }
    if (combat.hand.length >= 10) break;
    combat.hand.push(combat.drawPile.pop());
    drawn += 1;
  }
  return drawn;
}
function powerValue(combat, key) {
  return combat.player.powers.filter((p) => p.key === key).reduce((s, p) => s + p.value, 0);
}
function wardCarries(combat) {
  return hasKeepsakeEffect(combat.keepsakes, 'wardCarry') || powerValue(combat, 'wardCarry') > 0;
}
export function startPlayerTurn(combat) {
  const player = combat.player;
  combat.turn += 1;
  combat.stats.turns = combat.turn;
  if (combat.turn > 1 && !wardCarries(combat)) player.ward = 0;
  player.oil = player.maxOil;
  if (player.statuses.glow > 0) {
    player.ward += player.statuses.glow;
    player.statuses.glow -= 1;
  }
  tickBurn(combat, null);
  if (combat.over) return;
  player.oil += powerValue(combat, 'oilPower');
  player.statuses.strength += powerValue(combat, 'strengthPower');
  healPlayer(combat, powerValue(combat, 'healPower'));
  healPlayer(combat, keepsakeValue(combat.keepsakes, 'turnHeal'));
  player.ward += keepsakeValue(combat.keepsakes, 'turnWard');
  player.statuses.strength += keepsakeValue(combat.keepsakes, 'turnStrength');
  const koiBite = powerValue(combat, 'koiHelper') + keepsakeValue(combat.keepsakes, 'turnKoi');
  if (koiBite > 0) {
    const target = combat.enemies.find((e) => e.alive);
    if (target) dealDamageToEnemy(combat, target, koiBite, { koi: true, source: 'koi' });
  }
  if (combat.turn === 1) {
    player.oil += keepsakeValue(combat.keepsakes, 'turnOilFirst');
  }
  let drawCount = 5 + powerValue(combat, 'drawPower') + keepsakeValue(combat.keepsakes, 'turnDraw') + keepsakeValue(combat.keepsakes, 'maxOilDraw');
  if (combat.turn === 1) drawCount += keepsakeValue(combat.keepsakes, 'startDraw');
  if (combat.turn % 3 === 0) drawCount += keepsakeValue(combat.keepsakes, 'turnDrawEvery3');
  drawCards(combat, drawCount);
  combat.log.push(`Turn ${combat.turn} begins. Oil ${player.oil}.`);
}
function tickBurn(combat, enemy) {
  const burnBonus = keepsakeValue(combat.keepsakes, 'burnBonus') + powerValue(combat, 'burnPower');
  if (enemy) {
    if (enemy.statuses.burn > 0 && enemy.alive) {
      const zone = lightZone(combat.player.light, combat.player.maxLight);
      const amount = Math.floor((enemy.statuses.burn + burnBonus) * zone.mult);
      enemy.hp -= amount;
      combat.stats.damageDealt += amount;
      combat.log.push(`${enemy.name} burns for ${amount}.`);
      enemy.statuses.burn -= 1;
      checkEnemyDeath(combat, enemy);
    }
  } else if (combat.player.statuses.burn > 0) {
    const amount = combat.player.statuses.burn;
    damagePlayer(combat, amount, 'burn');
    combat.player.statuses.burn -= 1;
  }
}
export function computeDamage(combat, base, target, options) {
  const opts = options || {};
  let amount = base;
  if (opts.fromPlayer !== false) amount += combat.player.statuses.strength;
  if (opts.fromPlayer !== false && combat.player.statuses.weak > 0) amount = Math.floor(amount * 0.75);
  if (opts.attackerWeak) amount = Math.floor(amount * 0.75);
  if (target && target.statuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
  if (target && opts.koi && target.statuses.soaked > 0) amount = Math.floor(amount * 1.5);
  if (opts.koi) amount = Math.floor(amount * lightZone(combat.player.light, combat.player.maxLight).mult);
  return Math.max(0, amount);
}
export function dealDamageToEnemy(combat, enemy, base, options) {
  if (!enemy || !enemy.alive) return 0;
  const opts = options || {};
  const amount = opts.raw ? base : computeDamage(combat, base, enemy, opts);
  const absorbed = Math.min(enemy.ward, amount);
  enemy.ward -= absorbed;
  const dealt = amount - absorbed;
  enemy.hp -= dealt;
  combat.stats.damageDealt += dealt;
  combat.log.push(`${enemy.name} takes ${dealt} damage${absorbed ? ` (${absorbed} warded)` : ''}.`);
  checkBossPhase(combat, enemy);
  checkEnemyDeath(combat, enemy);
  return dealt;
}
export function checkBossPhase(combat, enemy) {
  if (enemy.definition.phaseMoves && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase = 2;
    combat.log.push(`${enemy.name} enters its second phase!`);
    enemy.nextIntent = null;
    rollIntent(combat, enemy);
    return true;
  }
  return false;
}
function checkEnemyDeath(combat, enemy) {
  if (enemy.alive && enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    combat.stats.kills += 1;
    combat.log.push(`${enemy.name} dissolves into lantern light.`);
    combat.player.oil += keepsakeValue(combat.keepsakes, 'killOil');
    healPlayer(combat, keepsakeValue(combat.keepsakes, 'killHeal'));
    combat.coinsEarned += keepsakeValue(combat.keepsakes, 'killCoins');
    const killDraw = keepsakeValue(combat.keepsakes, 'killDraw');
    if (killDraw > 0) drawCards(combat, killDraw);
    if (combat.enemies.every((e) => !e.alive)) {
      combat.over = true;
      combat.victory = true;
      combat.log.push('The river is calm. Victory!');
    }
  }
}
export function healPlayer(combat, amount) {
  if (amount <= 0) return 0;
  const bonus = keepsakeValue(combat.keepsakes, 'healBonus');
  const before = combat.player.light;
  combat.player.light = Math.min(combat.player.maxLight, combat.player.light + amount + bonus);
  return combat.player.light - before;
}
export function damagePlayer(combat, amount, source) {
  const player = combat.player;
  let remaining = amount;
  if (source !== 'burn') remaining = Math.max(0, remaining - keepsakeValue(combat.keepsakes, 'damageReduce'));
  const absorbed = Math.min(player.ward, remaining);
  player.ward -= absorbed;
  const dealt = remaining - absorbed;
  player.light -= dealt;
  combat.stats.damageTaken += dealt;
  combat.log.push(`You take ${dealt} damage${absorbed ? ` (${absorbed} warded)` : ''}.`);
  if (player.light <= 0) {
    if (hasKeepsakeEffect(combat.keepsakes, 'revive') && !combat.reviveUsed) {
      combat.reviveUsed = true;
      player.light = Math.floor(player.maxLight * 0.5);
      combat.log.push('The Phoenix Ember flares — you rise at half Light!');
    } else {
      player.light = 0;
      combat.over = true;
      combat.victory = false;
      combat.log.push('Your lantern goes dark. The run ends.');
    }
  }
  return dealt;
}
export function applyEffect(combat, effect, target, card) {
  const player = combat.player;
  switch (effect.kind) {
    case 'damage': {
      const koi = card && card.effects.some((e) => e.kind === 'koiTag');
      for (let hit = 0; hit < (effect.hits || 1); hit++) {
        dealDamageToEnemy(combat, target, effect.value, { koi });
        if (card && card.type === 'Attack' && !player.firstAttackUsed && hasKeepsakeEffect(combat.keepsakes, 'doubleFirst')) {
          dealDamageToEnemy(combat, target, effect.value, { koi });
        }
      }
      if (card && card.type === 'Attack') player.firstAttackUsed = true;
      break;
    }
    case 'damageAll': {
      const koi = card && card.effects.some((e) => e.kind === 'koiTag');
      for (const enemy of combat.enemies.filter((e) => e.alive)) {
        dealDamageToEnemy(combat, enemy, effect.value, { koi });
      }
      if (card && card.type === 'Attack') player.firstAttackUsed = true;
      break;
    }
    case 'damageFromWard':
      dealDamageToEnemy(combat, target, player.ward, { raw: true });
      break;
    case 'ward': player.ward += effect.value; combat.log.push(`Gain ${effect.value} Ward.`); break;
    case 'draw': drawCards(combat, effect.value); break;
    case 'oil': player.oil += effect.value; combat.log.push(`Gain ${effect.value} Oil.`); break;
    case 'heal': healPlayer(combat, effect.value); break;
    case 'burn': if (target) target.statuses.burn += effect.value; break;
    case 'soaked': if (target) target.statuses.soaked += effect.value; break;
    case 'weak': if (target) target.statuses.weak += effect.value; break;
    case 'vulnerable': if (target) target.statuses.vulnerable += effect.value; break;
    case 'strength': player.statuses.strength += effect.value; break;
    case 'glow': player.statuses.glow += effect.value; break;
    case 'coins': combat.coinsEarned += effect.value; break;
    case 'power': player.powers.push({ key: effect.key, value: effect.value }); combat.log.push(`Power awakened: ${effect.key}.`); break;
    default: break;
  }
}
export function canPlayCard(combat, handIndex) {
  const card = combat.hand[handIndex];
  if (!card || combat.over) return false;
  if (card.unplayable) return false;
  return combat.player.oil >= card.cost;
}
export function cardNeedsTarget(card) {
  return card.effects.some((e) => ['damage', 'damageFromWard', 'burn', 'soaked', 'weak', 'vulnerable'].includes(e.kind));
}
export function playCard(combat, handIndex, targetIndex) {
  if (!canPlayCard(combat, handIndex)) return false;
  const card = combat.hand[handIndex];
  const target = targetIndex != null ? combat.enemies[targetIndex] : combat.enemies.find((e) => e.alive);
  combat.player.oil -= card.cost;
  combat.hand.splice(handIndex, 1);
  combat.stats.cardsPlayed += 1;
  combat.log.push(`Played ${card.name}.`);
  for (const effect of card.effects) applyEffect(combat, effect, target, card);
  if (card.effects.some((e) => e.kind === 'exhaust') || card.type === 'Power') {
    combat.exhaustPile.push(card);
  } else {
    combat.discardPile.push(card);
  }
  return true;
}
export function executeIntent(combat, enemy) {
  if (!enemy.alive || combat.over) return;
  const intent = enemy.intent;
  const weak = enemy.statuses.weak > 0;
  switch (intent.kind) {
    case 'attack': {
      let amount = intent.value + enemy.statuses.strength;
      if (weak) amount = Math.floor(amount * 0.75);
      if (combat.player.statuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
      damagePlayer(combat, amount, 'attack');
      const thorns = powerValue(combat, 'thornsPower') + keepsakeValue(combat.keepsakes, 'thorns');
      if (thorns > 0 && !combat.over) dealDamageToEnemy(combat, enemy, thorns, { raw: true, fromPlayer: false });
      break;
    }
    case 'defend':
      enemy.ward += intent.value;
      combat.log.push(`${enemy.name} gains ${intent.value} Ward.`);
      break;
    case 'buff':
      enemy.statuses.strength += intent.value;
      combat.log.push(`${enemy.name} gains ${intent.value} Strength.`);
      break;
    case 'heal':
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.value);
      combat.log.push(`${enemy.name} restores ${intent.value} HP.`);
      break;
    case 'debuff': {
      const statusCard = freshCardInstance(combat.rng.pick(STATUS_CARDS));
      combat.discardPile.push(statusCard);
      combat.log.push(`${enemy.name} adds ${statusCard.name} to your discard.`);
      break;
    }
    case 'summon': {
      const summonDef = enemy.definition.name === 'Paper Dragon'
        ? { name: 'Paper Imp', shape: 'imp', tier: 'normal', maxHp: 20, moves: [{ kind: 'attack', value: 5, weight: 2, label: 'Paper Cut' }, { kind: 'attack', value: 7, weight: 1, label: 'Fold Slash' }] }
        : { name: 'Drowned Mask', shape: 'mask', tier: 'normal', maxHp: 28, moves: [{ kind: 'attack', value: 7, weight: 3, label: 'Lunge' }, { kind: 'attack', value: 10, weight: 1, label: 'Grasp' }] };
      const summoned = createCombatantState(summonDef, combat.pressure);
      combat.enemies.push(summoned);
      rollIntent(combat, summoned);
      combat.log.push(`${enemy.name} summons a ${summonDef.name}!`);
      break;
    }
    default: break;
  }
}
function decayTurnStatuses(combat) {
  for (const enemy of combat.enemies) {
    if (enemy.statuses.weak > 0) enemy.statuses.weak -= 1;
    if (enemy.statuses.vulnerable > 0) enemy.statuses.vulnerable -= 1;
    if (enemy.statuses.soaked > 0) enemy.statuses.soaked -= 1;
  }
  if (combat.player.statuses.weak > 0) combat.player.statuses.weak -= 1;
  if (combat.player.statuses.vulnerable > 0) combat.player.statuses.vulnerable -= 1;
  if (combat.player.statuses.soaked > 0) combat.player.statuses.soaked -= 1;
}
export function endPlayerTurn(combat) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies.filter((e) => e.alive)) tickBurn(combat, enemy);
  for (const enemy of combat.enemies.filter((e) => e.alive)) {
    if (combat.over) break;
    executeIntent(combat, enemy);
  }
  decayTurnStatuses(combat);
  for (const enemy of combat.enemies.filter((e) => e.alive)) rollIntent(combat, enemy);
  if (!combat.over) startPlayerTurn(combat);
}
export function useElixir(combat, elixir) {
  const player = combat.player;
  switch (elixir.kind) {
    case 'heal': healPlayer(combat, elixir.value); break;
    case 'oil': player.oil += elixir.value; break;
    case 'ward': player.ward += elixir.value; break;
    case 'draw': drawCards(combat, elixir.value); break;
    case 'damageAll': for (const e of combat.enemies.filter((x) => x.alive)) dealDamageToEnemy(combat, e, elixir.value, {}); break;
    case 'burnAll': for (const e of combat.enemies.filter((x) => x.alive)) e.statuses.burn += elixir.value; break;
    case 'soakedAll': for (const e of combat.enemies.filter((x) => x.alive)) e.statuses.soaked += elixir.value; break;
    case 'strength': player.statuses.strength += elixir.value; break;
    case 'wardDraw': player.ward += elixir.value; drawCards(combat, 1); break;
    case 'oilDraw': player.oil += elixir.value; drawCards(combat, 2); break;
    case 'healWard': healPlayer(combat, elixir.value); player.ward += elixir.value; break;
    case 'reviveLight': healPlayer(combat, elixir.value); break;
    default: break;
  }
  combat.log.push(`Used ${elixir.name}.`);
  return true;
}
