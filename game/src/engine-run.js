// engine-run.js — one night's voyage: run state, rewards, the shop, shrines,
// events, boss rewards, the run summary, and meta unlocks (ferryman loadouts
// and Dawn Pressure 1-5). Pure logic shared by the game and the playtest.

import { deriveRng } from './rng.js';
import { CARD_POOL, STATUS_CARDS, cardByName, freshCardInstance, upgradedCopy, buildStarterDeck, rarityWeight } from './data-cards.js';
import { KEEPSAKES, keepsakesByRarity, keepsakeValue } from './data-keepsakes.js';
import { ELIXIRS } from './data-elixirs.js';
import { EVENTS } from './data-events.js';
import { enemiesForAct, bossForAct } from './data-enemies.js';
import { generateActMap } from './engine-map.js';
import { createCombat } from './engine-combat.js';

export const LOADOUTS = [
  { id: 'amber', name: 'Amber Ferryman', startKeepsake: 'Brass Bell', signatureCards: ['Koi Splash', 'Festival Bell'], unlockHint: 'Ready to sail' },
  { id: 'jade', name: 'Jade Ferryman', startKeepsake: 'Golden Wick', signatureCards: ['Mirror Calm', 'Wave Dancer'], unlockHint: 'Win Act 1 to unlock' },
  { id: 'dawn', name: 'Dawn Ferryman', startKeepsake: 'Dawn Lantern', signatureCards: ['Moonlit Ambush', 'Lantern Chain'], unlockHint: 'Win a full run to unlock' },
];

export const PRESSURE_LEVELS = [1, 2, 3, 4, 5];

export function createMeta() {
  return { unlockedLoadouts: ['amber'], act1Wins: 0, runWins: 0, runsPlayed: 0 };
}

export function pressureModifiers(pressure) {
  return {
    enemyHpScale: 1 + (pressure - 1) * 0.12,
    enemyDamageBonus: pressure - 1,
    label: 'Dawn Pressure ' + pressure,
  };
}

export function createRun(seed, loadoutId, pressure) {
  const loadout = LOADOUTS.find((l) => l.id === loadoutId) || LOADOUTS[0];
  const run = {
    seed: String(seed),
    loadout,
    pressure: pressure || 1,
    act: 1,
    map: generateActMap(seed, 1),
    currentNodeId: null,
    deck: buildStarterDeck(),
    keepsakes: [],
    elixirs: [],
    coins: 99,
    light: 70,
    maxLight: 70,
    floorReached: 0,
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, kills: 0, combatsWon: 0, coinsEarned: 0, cardsGained: 0 },
    over: false,
    victory: false,
    shrineUsed: false,
    removalCount: 0,
  };
  const startKeepsake = KEEPSAKES.find((k) => k.name === loadout.startKeepsake);
  if (startKeepsake) run.keepsakes.push(startKeepsake);
  run.maxLight += keepsakeValue(run.keepsakes, 'maxLight');
  run.light = run.maxLight;
  return run;
}

export function reachableNodeIds(run) {
  if (!run.currentNodeId) return run.map.startIds.slice();
  const current = run.map.nodes.find((n) => n.id === run.currentNodeId);
  return current ? current.next.slice() : [];
}

export function moveToNode(run, nodeId) {
  const node = run.map.nodes.find((n) => n.id === nodeId);
  if (!node) return null;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floorReached = Math.max(run.floorReached, (run.act - 1) * run.map.floors + node.floor + 1);
  run.shrineUsed = false;
  return node;
}

export function encounterForNode(run, node) {
  const rng = deriveRng(run.seed + ':' + node.id, 'encounter');
  if (node.type === 'boss') return [bossForAct(run.act)];
  if (node.type === 'elite') return [rng.pick(enemiesForAct(run.act, 'elite'))];
  const normals = enemiesForAct(run.act, 'normal');
  const count = node.floor >= 3 && rng.chance(0.6) ? 2 : 1;
  const picks = [];
  for (let i = 0; i < count; i++) picks.push(rng.pick(normals));
  return picks;
}

export function startNodeCombat(run, node) {
  const rng = deriveRng(run.seed + ':' + node.id, 'combat');
  return createCombat({
    rng,
    deck: run.deck,
    enemies: encounterForNode(run, node),
    keepsakes: run.keepsakes,
    light: run.light,
    maxLight: run.maxLight,
    pressure: run.pressure,
  });
}

export function finishCombat(run, combat, node) {
  run.light = combat.player.light;
  run.stats.cardsPlayed += combat.stats.cardsPlayed;
  run.stats.damageDealt += combat.stats.damageDealt;
  run.stats.damageTaken += combat.stats.damageTaken;
  run.stats.kills += combat.stats.kills;
  run.coins += combat.coinsEarned;
  run.stats.coinsEarned += combat.coinsEarned;
  if (combat.victory) run.stats.combatsWon += 1;
  if (!combat.victory) {
    run.over = true;
    run.victory = false;
  }
}

export function rollCardReward(run, nodeType) {
  const rng = deriveRng(run.seed + ':' + (run.currentNodeId || 'reward') + ':' + run.stats.combatsWon, 'reward');
  const pool = CARD_POOL.filter((c) => c.rarity !== 'starter' || rng.chance(0.3));
  const offers = [];
  const seen = new Set();
  while (offers.length < 3) {
    const entries = pool.map((c) => ({ weight: rarityWeight(c.rarity) * (nodeType === 'elite' && c.rarity === 'rare' ? 2.2 : 1), value: c }));
    const chosen = rng.weightedPick(entries);
    if (!seen.has(chosen.id)) {
      seen.add(chosen.id);
      offers.push(freshCardInstance(chosen));
    }
  }
  const baseCoins = nodeType === 'boss' ? 90 : nodeType === 'elite' ? 55 : 28;
  const coins = baseCoins + rng.nextInt(0, 18) + keepsakeValue(run.keepsakes, 'coinBonus');
  return { cards: offers, coins, elixir: rng.chance(0.35) ? rng.pick(ELIXIRS) : null };
}

export function rollKeepsakeReward(run, rarity) {
  const rng = deriveRng(run.seed + ':' + run.currentNodeId + ':' + run.keepsakes.length, 'keepsake');
  const owned = new Set(run.keepsakes.map((k) => k.id));
  const pool = keepsakesByRarity(rarity).filter((k) => !owned.has(k.id));
  if (pool.length === 0) return [];
  const shuffled = rng.shuffle(pool);
  return rarity === 'boss' ? shuffled.slice(0, 3) : shuffled.slice(0, 1);
}

export function gainCard(run, card) {
  run.deck.push(card);
  run.stats.cardsGained += 1;
}

export function gainKeepsake(run, keepsake) {
  run.keepsakes.push(keepsake);
  if (keepsake.effectKey === 'maxLight') {
    run.maxLight += keepsake.value;
    run.light += keepsake.value;
  }
}

export function gainElixir(run, elixir) {
  if (run.elixirs.length >= 3) return false;
  run.elixirs.push(elixir);
  return true;
}

// --- Shop -----------------------------------------------------------------

export function cardPrice(card) {
  return { starter: 45, common: 50, uncommon: 75, rare: 130 }[card.rarity] || 50;
}

export function shopDiscount(run) {
  return Math.min(40, keepsakeValue(run.keepsakes, 'shopDiscount'));
}

export function discountedPrice(run, price) {
  return Math.round(price * (1 - shopDiscount(run) / 100));
}

export function removalPrice(run) {
  return 75 + run.removalCount * 25;
}

export function generateShop(run) {
  const rng = deriveRng(run.seed + ':' + run.currentNodeId, 'shop');
  const pool = CARD_POOL.filter((c) => c.rarity !== 'starter');
  const cards = rng.shuffle(pool).slice(0, 5).map((def) => ({ card: freshCardInstance(def), price: cardPrice(def), sold: false }));
  const elixirs = rng.shuffle(ELIXIRS).slice(0, 3).map((e) => ({ elixir: e, price: e.price, sold: false }));
  const keepsakePool = KEEPSAKES.filter((k) => k.rarity !== 'boss' && !run.keepsakes.some((o) => o.id === k.id));
  const keepsakeOffer = keepsakePool.length ? { keepsake: rng.pick(keepsakePool), price: 150, sold: false } : null;
  return { cards, elixirs, keepsake: keepsakeOffer, removal: { price: removalPrice(run), sold: false } };
}

export function buyShopCard(run, shop, index) {
  const offer = shop.cards[index];
  if (!offer || offer.sold) return false;
  const price = discountedPrice(run, offer.price);
  if (run.coins < price) return false;
  run.coins -= price;
  offer.sold = true;
  gainCard(run, offer.card);
  return true;
}

export function buyShopElixir(run, shop, index) {
  const offer = shop.elixirs[index];
  if (!offer || offer.sold || run.elixirs.length >= 3) return false;
  const price = discountedPrice(run, offer.price);
  if (run.coins < price) return false;
  run.coins -= price;
  offer.sold = true;
  gainElixir(run, offer.elixir);
  return true;
}

export function buyShopKeepsake(run, shop) {
  const offer = shop.keepsake;
  if (!offer || offer.sold) return false;
  const price = discountedPrice(run, offer.price);
  if (run.coins < price) return false;
  run.coins -= price;
  offer.sold = true;
  gainKeepsake(run, offer.keepsake);
  return true;
}

export function buyCardRemoval(run, shop, deckIndex) {
  const price = discountedPrice(run, shop.removal.price);
  if (shop.removal.sold || run.coins < price || deckIndex < 0 || deckIndex >= run.deck.length) return false;
  run.coins -= price;
  shop.removal.sold = true;
  run.removalCount += 1;
  run.deck.splice(deckIndex, 1);
  return true;
}

// --- Shrine ---------------------------------------------------------------

export function shrineHeal(run) {
  if (run.shrineUsed) return false;
  run.shrineUsed = true;
  const amount = Math.floor(run.maxLight * 0.3);
  run.light = Math.min(run.maxLight, run.light + amount);
  return true;
}

export function shrineUpgrade(run, deckIndex) {
  if (run.shrineUsed) return false;
  const card = run.deck[deckIndex];
  if (!card || card.upgraded || card.unplayable) return false;
  run.shrineUsed = true;
  run.deck[deckIndex] = upgradedCopy(card);
  if (run.keepsakes.some((k) => k.effectKey === 'shrineBoth')) {
    run.light = Math.min(run.maxLight, run.light + 8);
  }
  return true;
}

// --- Events ---------------------------------------------------------------

export function pickEvent(run, node) {
  const rng = deriveRng(run.seed + ':' + node.id, 'event');
  return rng.pick(EVENTS);
}

export function applyEventChoice(run, event, choiceIndex) {
  const choice = event.choices[choiceIndex];
  if (!choice) return false;
  const outcome = choice.outcome || {};
  const rng = deriveRng(run.seed + ':' + run.currentNodeId + ':' + choiceIndex, 'event-outcome');
  const before = { coins: run.coins, light: run.light, deck: run.deck.length, keepsakes: run.keepsakes.length };
  if (outcome.coins) {
    run.coins = Math.max(0, run.coins + outcome.coins);
    if (outcome.coins > 0) run.stats.coinsEarned += outcome.coins;
  }
  if (outcome.light) run.light = Math.max(1, Math.min(run.maxLight, run.light + outcome.light));
  if (outcome.cardName) gainCard(run, freshCardInstance(cardByName(outcome.cardName)));
  if (outcome.card) for (let i = 0; i < outcome.card; i++) gainCard(run, freshCardInstance(rng.pick(CARD_POOL.filter((c) => c.rarity !== 'starter'))));
  if (outcome.cardRarity) gainCard(run, freshCardInstance(rng.pick(CARD_POOL.filter((c) => c.rarity === outcome.cardRarity))));
  if (outcome.curse) gainCard(run, freshCardInstance(rng.pick(STATUS_CARDS)));
  if (outcome.keepsake) {
    const offers = rollKeepsakeReward(run, rng.chance(0.3) ? 'uncommon' : 'common');
    if (offers[0]) gainKeepsake(run, offers[0]);
  }
  if (outcome.elixir) gainElixir(run, rng.pick(ELIXIRS));
  if (outcome.upgrade) {
    const index = run.deck.findIndex((c) => !c.upgraded && !c.unplayable);
    if (index >= 0) run.deck[index] = upgradedCopy(run.deck[index]);
  }
  if (outcome.remove && run.deck.length > 5) {
    const index = run.deck.findIndex((c) => c.unplayable) >= 0
      ? run.deck.findIndex((c) => c.unplayable)
      : run.deck.length - 1;
    run.deck.splice(index, 1);
  }
  return { before, after: { coins: run.coins, light: run.light, deck: run.deck.length, keepsakes: run.keepsakes.length } };
}

// --- Act flow, summary, meta ----------------------------------------------

export function advanceAct(run) {
  if (run.act >= 3) {
    run.over = true;
    run.victory = true;
    return 'victory';
  }
  run.act += 1;
  run.map = generateActMap(run.seed, run.act);
  run.currentNodeId = null;
  run.light = Math.min(run.maxLight, run.light + Math.floor(run.maxLight * 0.25));
  return 'next-act';
}

export function runSummary(run) {
  const score = run.stats.kills * 25 + run.stats.combatsWon * 60 + run.floorReached * 40 + (run.victory ? 500 : 0);
  return {
    seed: run.seed,
    victory: run.victory,
    actReached: run.act,
    floorReached: run.floorReached,
    cardsPlayed: run.stats.cardsPlayed,
    damageDealt: run.stats.damageDealt,
    damageTaken: run.stats.damageTaken,
    kills: run.stats.kills,
    combatsWon: run.stats.combatsWon,
    coinsEarned: run.stats.coinsEarned,
    deckSize: run.deck.length,
    keepsakes: run.keepsakes.length,
    score,
  };
}

export function applyMetaUnlocks(meta, run) {
  meta.runsPlayed += 1;
  if (run.act >= 2 || run.victory) {
    meta.act1Wins += 1;
    if (!meta.unlockedLoadouts.includes('jade')) meta.unlockedLoadouts.push('jade');
  }
  if (run.victory) {
    meta.runWins += 1;
    if (!meta.unlockedLoadouts.includes('dawn')) meta.unlockedLoadouts.push('dawn');
  }
  return meta;
}
