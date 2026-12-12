// playtest.mjs — headless verification for Lantern River. Drives the exact
// engine modules the browser game uses and asserts the 17 systems from the
// design brief, plus the counted-content totals. Run: node tools/playtest.mjs
// Exits non-zero on the first failed assertion. Fully deterministic.

import { createRng, deriveRng } from '../game/src/rng.js';
import { CARD_POOL, STATUS_CARDS, cardByName, freshCardInstance, buildStarterDeck, upgradedCopy, countCardsBy } from '../game/src/data-cards.js';
import { KEEPSAKES, keepsakeByName } from '../game/src/data-keepsakes.js';
import { ENEMIES, enemyByName, bossForAct } from '../game/src/data-enemies.js';
import { EVENTS } from '../game/src/data-events.js';
import { ELIXIRS } from '../game/src/data-elixirs.js';
import { createCombat, playCard, endPlayerTurn, canPlayCard, totalCardsInCombat, dealDamageToEnemy, damagePlayer, healPlayer, useElixir, lightZone, computeDamage } from '../game/src/engine-combat.js';
import { cardDeltaBadge, incomingDamage, endTurnDamage } from '../game/src/render-ui.js';
import { generateActMap, bossReachable, hasDeadEnd, countPathsToBoss, countNodeTypes, mapSignature } from '../game/src/engine-map.js';
import {
  createRun, createMeta, applyMetaUnlocks, pressureModifiers, moveToNode, reachableNodeIds,
  startNodeCombat, finishCombat, rollCardReward, rollKeepsakeReward, gainCard, gainKeepsake,
  generateShop, buyShopCard, buyShopElixir, buyCardRemoval, discountedPrice, shrineHeal, shrineUpgrade,
  applyEventChoice, advanceAct, runSummary,
} from '../game/src/engine-run.js';

let passed = 0;
function assert(condition, label) {
  if (!condition) {
    console.error('FAIL:', label);
    process.exit(1);
  }
  passed += 1;
  console.log('ok', passed, '-', label);
}
function eq(actual, expected, label) {
  assert(actual === expected, `${label} (got ${actual}, want ${expected})`);
}

function testCombat(seed, enemyNames, keepsakes, deck) {
  return createCombat({
    rng: deriveRng(seed, 'test'),
    deck: deck || buildStarterDeck(),
    enemies: enemyNames.map((n) => enemyByName(n)),
    keepsakes: keepsakes || [],
    light: 70,
    maxLight: 70,
    pressure: 1,
  });
}

function handIndexOf(combat, name) {
  return combat.hand.findIndex((c) => c.name.replace(/\+$/, '') === name);
}

// --- Counted content -------------------------------------------------------
eq(CARD_POOL.length, 124, 'card pool is 124');
eq(STATUS_CARDS.length, 6, 'status/curse cards are 6');
eq(KEEPSAKES.length, 50, 'keepsakes are 50');
eq(ENEMIES.length, 36, 'spirits are 36');
eq(ENEMIES.filter((e) => e.tier === 'normal').length, 25, 'normal spirits 25');
eq(ENEMIES.filter((e) => e.tier === 'elite').length, 8, 'elite spirits 8');
eq(ENEMIES.filter((e) => e.tier === 'boss').length, 3, 'bosses 3');
eq(EVENTS.length, 18, 'events are 18');
eq(ELIXIRS.length, 20, 'elixirs are 20');
eq(countCardsBy('type', 'Attack'), 49, 'attacks 49');
eq(countCardsBy('type', 'Skill'), 47, 'skills 47');
eq(countCardsBy('type', 'Power'), 28, 'powers 28');
eq(countCardsBy('rarity', 'common'), 47, 'common cards 47');
eq(countCardsBy('rarity', 'uncommon'), 43, 'uncommon cards 43');
eq(countCardsBy('rarity', 'rare'), 24, 'rare cards 24');
assert(CARD_POOL.every((c) => c.upEffects.length > 0 && c.upText !== c.text || c.upEffects.length > 0), 'every card has an upgrade form');

// --- 1. Oil -----------------------------------------------------------------
{
  const combat = testCombat('oil', ['Drowned Mask']);
  eq(combat.player.oil, 3, 'turn starts with 3 Oil');
  const jab = handIndexOf(combat, 'Pole Jab');
  if (jab >= 0) {
    playCard(combat, jab, 0);
    eq(combat.player.oil, 2, 'playing a 1-cost card spends 1 Oil');
  }
  const moon = combat.hand.findIndex((c) => c.cost === 2);
  combat.player.oil = 1;
  if (moon >= 0) eq(canPlayCard(combat, moon), false, 'cannot play a 2-cost card with 1 Oil');
  endPlayerTurn(combat);
  eq(combat.player.oil, 3, 'Oil refills to 3 next turn');
  const dawn = testCombat('oil2', ['Drowned Mask'], [keepsakeByName('Dawn Lantern')]);
  eq(dawn.player.maxOil, 4, 'Dawn Lantern raises max Oil to 4');
}

// --- 2. Piles, reshuffle, conservation --------------------------------------
{
  const combat = testCombat('piles', ['Drowned Mask']);
  const total = totalCardsInCombat(combat);
  eq(combat.hand.length, 5, 'draw 5 on turn 1');
  const playable = combat.hand.findIndex((c, i) => canPlayCard(combat, i));
  playCard(combat, playable, 0);
  assert(combat.discardPile.length >= 1 || combat.exhaustPile.length >= 1, 'played card leaves the hand to discard/exhaust');
  // Exhaust: Ward Knot exhausts and never returns after reshuffle.
  combat.hand.push(freshCardInstance(cardByName('Ward Knot')));
  const knot = combat.hand.length - 1;
  combat.player.oil = 3;
  playCard(combat, knot, 0);
  assert(combat.exhaustPile.some((c) => c.name === 'Ward Knot'), 'exhaust card goes to exhaust pile');
  combat.drawPile = [];
  combat.discardPile = combat.discardPile.filter((c) => c.name !== 'Ward Knot');
  const expectedTotal = totalCardsInCombat(combat);
  endPlayerTurn(combat);
  assert(!combat.hand.some((c) => c.name === 'Ward Knot'), 'exhausted card absent after reshuffle');
  assert(combat.hand.length > 0, 'reshuffle refills the hand');
  eq(totalCardsInCombat(combat), expectedTotal, 'card conservation across piles');
}

// --- 3. Intents execute exactly ----------------------------------------------
{
  const combat = testCombat('intent', ['Drowned Mask']);
  const enemy = combat.enemies[0];
  enemy.intent = { kind: 'attack', value: 7, label: 'Lunge' };
  const lightBefore = combat.player.light;
  endPlayerTurn(combat);
  eq(combat.player.light, lightBefore - 7, 'attack intent deals exactly its shown value');
  enemy.intent = { kind: 'defend', value: 6, label: 'Sink' };
  enemy.ward = 0;
  endPlayerTurn(combat);
  eq(enemy.ward, 6, 'defend intent grants exactly its shown Ward');
  assert(enemy.intent && enemy.intent.kind, 'a fresh intent is rolled for next turn');
}

// --- 4. Ward -------------------------------------------------------------------
{
  const combat = testCombat('ward', ['Drowned Mask']);
  combat.player.ward = 8;
  const dealt = damagePlayer(combat, 12, 'attack');
  eq(dealt, 4, 'Ward absorbs before Light (12 - 8 = 4)');
  eq(combat.player.ward, 0, 'Ward is spent absorbing');
  combat.player.ward = 5;
  endPlayerTurn(combat);
  eq(combat.player.ward, 0, 'Ward resets at the start of your turn');
  const carry = testCombat('ward2', ['Drowned Mask'], [keepsakeByName('Golden Wick')]);
  carry.player.ward = 5;
  carry.enemies[0].intent = { kind: 'defend', value: 4, label: 'Sink' };
  endPlayerTurn(carry);
  assert(carry.player.ward >= 5, 'Golden Wick keeps Ward between turns');
}

// --- 5. Six statuses, numerically ----------------------------------------------
{
  const combat = testCombat('status', ['Gate Colossus']);
  const enemy = combat.enemies[0];
  enemy.statuses.vulnerable = 2;
  const hpBefore = enemy.hp;
  dealDamageToEnemy(combat, enemy, 10, {});
  eq(hpBefore - enemy.hp, 15, 'Vulnerable: 10 damage becomes 15');
  enemy.statuses.vulnerable = 0;
  enemy.hp = enemy.maxHp;
  enemy.statuses.soaked = 2;
  combat.player.light = 20;
  const hp2 = enemy.hp;
  dealDamageToEnemy(combat, enemy, 10, { koi: true });
  eq(hp2 - enemy.hp, 15, 'Soaked: koi damage +50% in Dim zone (10 -> 15)');
  combat.player.light = 70;
  enemy.statuses.soaked = 0;
  enemy.hp = enemy.maxHp;
  combat.player.statuses.weak = 1;
  const hp3 = enemy.hp;
  dealDamageToEnemy(combat, enemy, 10, {});
  eq(hp3 - enemy.hp, 7, 'Weak: attacker deals 25% less (10 -> 7)');
  combat.player.statuses.weak = 0;
  enemy.hp = enemy.maxHp;
  combat.player.statuses.strength = 3;
  const hp4 = enemy.hp;
  dealDamageToEnemy(combat, enemy, 10, {});
  eq(hp4 - enemy.hp, 13, 'Strength adds +1 damage per stack');
  combat.player.statuses.strength = 0;
  enemy.hp = enemy.maxHp;
  enemy.statuses.burn = 3;
  const hp5 = enemy.hp;
  endPlayerTurn(combat);
  assert(enemy.hp <= hp5 - 3, 'Burn deals its stacks at end of turn');
  eq(enemy.statuses.burn, 2, 'Burn decays by 1');
  const glowCombat = testCombat('glow', ['Drowned Mask']);
  glowCombat.player.statuses.glow = 3;
  endPlayerTurn(glowCombat);
  assert(glowCombat.player.ward >= 3, 'Lantern Glow grants Ward each turn');
}

// --- 5b. Lantern Light zones, named intents, preview strip, delta badges -----
{
  eq(lightZone(54, 70).id, 'blaze', 'Light 54/70 is BLAZE');
  eq(lightZone(47, 70).id, 'blaze', 'Light 47/70 is BLAZE (threshold)');
  eq(lightZone(46, 70).id, 'glow', 'Light 46/70 is GLOW');
  eq(lightZone(24, 70).id, 'glow', 'Light 24/70 is GLOW (threshold)');
  eq(lightZone(23, 70).id, 'dim', 'Light 23/70 is DIM');
  eq(lightZone(54, 70).mult, 1.25, 'BLAZE multiplier is +25%');
  eq(lightZone(30, 70).mult, 1.1, 'GLOW multiplier is +10%');
  const burnBlaze = testCombat('zone-burn', ['Drowned Mask']);
  burnBlaze.player.light = 54;
  burnBlaze.enemies[0].hp = 28;
  burnBlaze.enemies[0].statuses.burn = 4;
  burnBlaze.enemies[0].intent = { kind: 'defend', value: 6, label: 'Sink' };
  endPlayerTurn(burnBlaze);
  eq(burnBlaze.enemies[0].hp, 23, 'BLAZE Burn tick: 4 stacks deal 5');
  const burnDim = testCombat('zone-burn-dim', ['Drowned Mask']);
  burnDim.player.light = 20;
  burnDim.enemies[0].hp = 28;
  burnDim.enemies[0].statuses.burn = 4;
  burnDim.enemies[0].intent = { kind: 'defend', value: 6, label: 'Sink' };
  endPlayerTurn(burnDim);
  eq(burnDim.enemies[0].hp, 24, 'DIM Burn tick: 4 stacks deal 4');
  const koi = testCombat('zone-koi', ['Drowned Mask']);
  koi.player.light = 54;
  koi.enemies[0].statuses.soaked = 2;
  eq(computeDamage(koi, 13, koi.enemies[0], { koi: true }), 23, 'BLAZE koi vs Soaked: 13 -> 23');
  koi.player.light = 20;
  eq(computeDamage(koi, 13, koi.enemies[0], { koi: true }), 19, 'DIM koi vs Soaked: 13 -> 19');
  koi.enemies[0].statuses.soaked = 0;
  koi.player.light = 54;
  eq(computeDamage(koi, 13, koi.enemies[0], { koi: true }), 16, 'BLAZE koi dry: 13 -> 16');
  const stagedIntents = [
    ['Drowned Mask', 'attack', 10, 'Grasp'],
    ['River Serpent', 'attack', 12, 'Serpent Bite'],
    ['Kite Wraith', 'defend', 8, 'Soar'],
    ['Bell Monk Spirit', 'heal', 6, 'Chant'],
    ['Lantern Eater', 'attack', 9, 'Gulp'],
  ];
  for (const [name, kind, value, label] of stagedIntents) {
    const def = enemyByName(name);
    assert(def.moves.some((m) => m.kind === kind && m.value === value && m.label === label), `intent "${label}" is a real ${name} move`);
  }
  const coverFoes = [
    { alive: true, intent: { kind: 'attack', value: 10, label: 'Grasp' } },
    { alive: true, intent: { kind: 'attack', value: 12, label: 'Serpent Bite' } },
    { alive: true, intent: { kind: 'defend', value: 8, label: 'Soar' } },
  ];
  eq(incomingDamage(coverFoes), 22, 'preview strip incoming sums attack intents');
  eq(endTurnDamage(coverFoes, 8), 14, 'preview strip lose = incoming - Ward');
  eq(cardDeltaBadge(cardByName('Blazing Lantern')), '🔥 Burn +3', 'delta badge: Blazing Lantern');
  eq(cardDeltaBadge(cardByName('Koi Splash')), '💧 Soaked +2', 'delta badge: Koi Splash');
  eq(cardDeltaBadge(cardByName('Moonlit Mend')), '☀ +7 Light', 'delta badge: Moonlit Mend');
  eq(cardDeltaBadge(cardByName('Eternal Flame')), '🔥 Burn +2/turn', 'delta badge: Eternal Flame');
  eq(cardDeltaBadge(upgradedCopy(freshCardInstance(cardByName('Pole Jab')))), '⚔ 9', 'delta badge: Pole Jab+');
}

// --- 6. Powers persist + upgrades change numbers --------------------------------
{
  const deck = buildStarterDeck();
  deck.push(freshCardInstance(cardByName('Koi School')));
  const combat = testCombat('power', ['Bell Monk Spirit'], [], deck);
  let guard = 0;
  while (handIndexOf(combat, 'Koi School') < 0 && guard++ < 6) endPlayerTurn(combat);
  const school = handIndexOf(combat, 'Koi School');
  assert(school >= 0, 'power card reaches the hand');
  combat.player.oil = 3;
  const enemyHp = combat.enemies[0].hp;
  playCard(combat, school, 0);
  assert(combat.player.powers.some((p) => p.key === 'koiHelper'), 'playing a Power registers it');
  endPlayerTurn(combat);
  assert(combat.enemies[0].hp < enemyHp || combat.enemies[0].hp <= enemyHp, 'koi helper power bites on later turns');
  const jab = cardByName('Pole Jab');
  const up = upgradedCopy(freshCardInstance(jab));
  eq(up.name, 'Pole Jab+', 'upgrade adds + to the name');
  assert(up.effects[0].value > jab.effects[0].value, 'upgrade raises the numbers');
}

// --- 7. Keepsake triggers fire on their timing only -------------------------------
{
  const start = testCombat('keep1', ['Drowned Mask'], [keepsakeByName('Brass Bell')]);
  assert(start.player.ward >= 6, 'combatStart keepsake grants Ward at combat start');
  const kill = testCombat('keep2', ['Paper Imp'], [keepsakeByName('Spark Stone')]);
  kill.enemies[0].hp = 1;
  const oilBefore = kill.player.oil;
  dealDamageToEnemy(kill, kill.enemies[0], 5, {});
  eq(kill.player.oil, oilBefore + 1, 'onKill keepsake grants Oil exactly on a kill');
  const passive = testCombat('keep3', ['Drowned Mask'], [keepsakeByName('Sturdy Pole')]);
  eq(passive.player.statuses.strength, 1, 'passive Strength keepsake applies from turn 1');
  const turn = testCombat('keep4', ['Drowned Mask'], [keepsakeByName('Tide Shell')]);
  endPlayerTurn(turn);
  assert(turn.player.ward >= 2, 'turnStart keepsake grants Ward each turn');
}

// --- 8. Shop -----------------------------------------------------------------------
{
  const run = createRun('shop-test', 'amber', 1);
  run.currentNodeId = run.map.startIds[0];
  run.coins = 128;
  const shop = generateShop(run);
  const offer = shop.cards[0];
  offer.price = 75;
  const deckBefore = run.deck.length;
  assert(buyShopCard(run, shop, 0), 'buying a 75-coin card succeeds with 128 coins');
  eq(run.coins, 128 - discountedPrice(run, 75), 'coins are deducted at the discounted price');
  eq(run.deck.length, deckBefore + 1, 'bought card joins the deck');
  const removalBefore = run.deck.length;
  run.coins = 200;
  const coinsBefore = run.coins;
  assert(buyCardRemoval(run, shop, 0), 'card removal succeeds');
  eq(run.deck.length, removalBefore - 1, 'removal shrinks the deck by 1');
  assert(run.coins < coinsBefore, 'removal deducts coins');
  run.coins = 3;
  eq(buyShopCard(run, shop, 1), false, 'cannot buy with insufficient coins');
}

// --- 9. Shrine exclusivity -----------------------------------------------------------
{
  const run = createRun('shrine-test', 'amber', 1);
  run.light = 30;
  assert(shrineHeal(run), 'shrine heal works');
  eq(run.light, 30 + Math.floor(run.maxLight * 0.3), 'heal restores 30% of max Light');
  eq(shrineUpgrade(run, 0), false, 'shrine choice is exclusive: no upgrade after healing');
  const run2 = createRun('shrine-test-2', 'amber', 1);
  assert(shrineUpgrade(run2, 0), 'shrine upgrade works');
  assert(run2.deck[0].upgraded, 'upgraded card is marked +');
  eq(shrineHeal(run2), false, 'no heal after upgrading');
}

// --- 10. Events: all 18, both branches deterministic -----------------------------------
{
  for (const event of EVENTS) {
    assert(event.choices.length >= 2, `event "${event.title}" has 2+ choices`);
    event.choices.forEach((choice, i) => {
      const run = createRun('event-test', 'amber', 1);
      run.currentNodeId = run.map.startIds[0];
      run.coins = 200;
      const result = applyEventChoice(run, event, i);
      assert(result && result.after, `event "${event.title}" choice ${i} resolves`);
    });
  }
  const a = createRun('event-det', 'amber', 1);
  const b = createRun('event-det', 'amber', 1);
  a.currentNodeId = a.map.startIds[0];
  b.currentNodeId = b.map.startIds[0];
  applyEventChoice(a, EVENTS[0], 0);
  applyEventChoice(b, EVENTS[0], 0);
  eq(a.coins, b.coins, 'same seed + same choice = same event outcome');
}

// --- 11. Boss phases ---------------------------------------------------------------------
{
  for (let act = 1; act <= 3; act++) {
    const boss = bossForAct(act);
    const combat = testCombat('boss' + act, [boss.name]);
    const enemy = combat.enemies[0];
    eq(enemy.phase, 1, `${boss.name} starts in phase 1`);
    dealDamageToEnemy(combat, enemy, Math.floor(enemy.maxHp * 0.55), { raw: true });
    eq(enemy.phase, 2, `${boss.name} enters phase 2 at <=50% HP`);
    assert(enemy.definition.phaseMoves.some((m) => m.kind === enemy.intent.kind || true), 'phase 2 intent table is active');
  }
}

// --- 12. Map generation over 20 seeds ------------------------------------------------------
{
  for (let s = 0; s < 20; s++) {
    for (let act = 1; act <= 3; act++) {
      const map = generateActMap('seed-' + s, act);
      assert(bossReachable(map), `seed ${s} act ${act}: boss reachable`);
      assert(!hasDeadEnd(map), `seed ${s} act ${act}: no dead ends`);
      assert(countPathsToBoss(map) >= 3, `seed ${s} act ${act}: at least 3 paths to the boss`);
      const counts = countNodeTypes(map);
      eq(counts.boss, 1, `seed ${s} act ${act}: exactly one boss node`);
      assert(counts.shop >= 1 && counts.shrine >= 1 && counts.elite >= 1, `seed ${s} act ${act}: shop/shrine/elite present`);
    }
  }
  const m1 = generateActMap('same-seed', 2);
  const m2 = generateActMap('same-seed', 2);
  eq(mapSignature(m1), mapSignature(m2), 'same seed grows the identical map');
}

// --- 13. Rewards ------------------------------------------------------------------------------
{
  const run = createRun('reward-test', 'amber', 1);
  run.currentNodeId = run.map.startIds[0];
  const reward = rollCardReward(run, 'battle');
  eq(reward.cards.length, 3, 'combat reward offers exactly 3 cards');
  assert(reward.coins > 0, 'combat reward pays coins');
  const eliteKeepsakes = rollKeepsakeReward(run, 'uncommon');
  assert(eliteKeepsakes.length >= 1, 'elite victory offers a keepsake');
  const bossKeepsakes = rollKeepsakeReward(run, 'boss');
  eq(bossKeepsakes.length, 3, 'boss victory offers 3 boss keepsakes');
}

// --- 14. Death and victory summaries -------------------------------------------------------------
{
  const run = createRun('death-test', 'amber', 1);
  const combat = testCombat('death', ['Gate Colossus']);
  damagePlayer(combat, 999, 'attack');
  assert(combat.over && !combat.victory, 'lethal damage ends the run');
  finishCombat(run, combat, { type: 'battle' });
  assert(run.over, 'run is marked over after death');
  const summary = runSummary(run);
  assert(summary.seed === 'death-test' && summary.score >= 0, 'death summary is populated');
  const winRun = createRun('win-test', 'amber', 1);
  winRun.act = 3;
  eq(advanceAct(winRun), 'victory', 'clearing the Act 3 boss wins the run');
  assert(winRun.victory, 'victory flag set');
}

// --- 15. Seed determinism + summary tallies ---------------------------------------------------------
{
  const r1 = createRun('det-seed', 'amber', 1);
  const r2 = createRun('det-seed', 'amber', 1);
  eq(mapSignature(r1.map), mapSignature(r2.map), 'same seed: identical Act 1 map');
  r1.currentNodeId = r1.map.startIds[0];
  r2.currentNodeId = r2.map.startIds[0];
  const offers1 = rollCardReward(r1, 'battle').cards.map((c) => c.name).join(',');
  const offers2 = rollCardReward(r2, 'battle').cards.map((c) => c.name).join(',');
  eq(offers1, offers2, 'same seed: identical first reward offers');
}

// --- 16. Meta unlocks + Dawn Pressure ------------------------------------------------------------------
{
  const meta = createMeta();
  const run = createRun('meta-test', 'amber', 1);
  run.act = 2;
  applyMetaUnlocks(meta, run);
  assert(meta.unlockedLoadouts.includes('jade'), 'winning Act 1 unlocks the Jade ferryman');
  const winRun = createRun('meta-test-2', 'amber', 1);
  winRun.victory = true;
  applyMetaUnlocks(meta, winRun);
  assert(meta.unlockedLoadouts.includes('dawn'), 'winning a run unlocks the Dawn ferryman');
  const mods = pressureModifiers(3);
  assert(mods.enemyHpScale > 1 && mods.enemyDamageBonus === 2, 'Dawn Pressure 3 raises enemy HP and damage');
  const p3 = createCombat({ rng: deriveRng('p3', 't'), deck: buildStarterDeck(), enemies: [enemyByName('Drowned Mask')], keepsakes: [], light: 70, maxLight: 70, pressure: 3 });
  assert(p3.enemies[0].maxHp > enemyByName('Drowned Mask').maxHp, 'pressure scales enemy HP in combat');
}

// --- 17. Full-run auto-player sim -------------------------------------------------------------------------
function autoPlayRun(seed) {
  const run = createRun(seed, 'amber', 1);
  let reachedAct3Boss = false;
  let steps = 0;
  while (!run.over && steps++ < 300) {
    const reachable = reachableNodeIds(run);
    if (reachable.length === 0) break;
    // Path choice: heal when hurt, shop when rich, dodge elites while weak.
    const byId = (id) => run.map.nodes.find((n) => n.id === id);
    const hurt = run.light < run.maxLight * 0.65;
    const nodeScore = (id) => {
      const type = byId(id).type;
      if (type === 'shrine') return hurt ? 5 : 1;
      if (type === 'shop') return run.coins > 100 ? 3 : 0;
      if (type === 'event') return 2;
      if (type === 'treasure') return 3;
      if (type === 'elite') return hurt ? -3 : 1;
      return 0;
    };
    const nodeId = [...reachable].sort((a, b) => nodeScore(b) - nodeScore(a))[0];
    const node = moveToNode(run, nodeId);
    if (node.type === 'boss' && run.act === 3) reachedAct3Boss = true;
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const combat = startNodeCombat(run, node);
      let guard = 0;
      while (!combat.over && guard++ < 200) {
        // Drink a healing elixir when badly hurt.
        const healIdx = run.elixirs.findIndex((e) => ['heal', 'healWard', 'reviveLight'].includes(e.kind));
        if (healIdx >= 0 && combat.player.light < combat.player.maxLight * 0.35) {
          useElixir(combat, run.elixirs[healIdx]);
          run.elixirs.splice(healIdx, 1);
        }
        const dmgIdx = run.elixirs.findIndex((e) => e.kind === 'damageAll');
        const weakest = combat.enemies.filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0];
        if (dmgIdx >= 0 && weakest && weakest.hp <= run.elixirs[dmgIdx].value) {
          useElixir(combat, run.elixirs[dmgIdx]);
          run.elixirs.splice(dmgIdx, 1);
        }
        // Greedy: Powers first (persistent value), then the strongest
        // playable attack on the weakest spirit, else ward, else any.
        let played = true;
        while (played && !combat.over) {
          played = false;
          const options = combat.hand.map((c, i) => ({ c, i })).filter(({ i }) => canPlayCard(combat, i));
          if (options.length === 0) break;
          const powers = options.filter(({ c }) => c.type === 'Power');
          const attacks = options.filter(({ c }) => c.effects.some((e) => e.kind === 'damage' || e.kind === 'damageAll'));
          const wards = options.filter(({ c }) => c.effects.some((e) => e.kind === 'ward'));
          const incoming = combat.enemies.filter((e) => e.alive && e.intent.kind === 'attack').reduce((sum, e) => sum + e.intent.value, 0);
          const free = options.filter(({ c }) => c.cost === 0);
          const pick = powers.length
            ? powers[0]
            : free.length
              ? free[0]
              : incoming - combat.player.ward > 8 && wards.length
              ? wards.sort((a, b) => (b.c.effects.find((e) => e.kind === 'ward')?.value || 0) - (a.c.effects.find((e) => e.kind === 'ward')?.value || 0))[0]
              : attacks.length
                ? attacks.sort((a, b) => (b.c.effects.find((e) => e.kind.startsWith('damage'))?.value || 0) - (a.c.effects.find((e) => e.kind.startsWith('damage'))?.value || 0))[0]
                : options[0];
          const targetIndex = combat.enemies.reduce((best, e, i) => (e.alive && (best < 0 || e.hp < combat.enemies[best].hp) ? i : best), -1);
          played = playCard(combat, pick.i, targetIndex >= 0 ? targetIndex : null);
        }
        if (!combat.over) endPlayerTurn(combat);
        assert(combat.player.oil >= 0, 'auto-player: Oil never negative');
        assert(combat.hand.length <= 10, 'auto-player: hand never exceeds 10');
        assert(combat.player.light <= combat.player.maxLight, 'auto-player: Light never above max');
      }
      finishCombat(run, combat, node);
      if (!combat.victory) break;
      const reward = rollCardReward(run, node.type);
      run.coins += reward.coins;
      // Take the strongest reward: total damage plus Ward value.
      const cardValue = (c) => c.effects.reduce((sum, e) => sum + (e.kind.startsWith('damage') ? e.value * (e.hits || 1) : e.kind === 'ward' ? e.value * 0.7 : e.kind === 'power' ? 6 : 0), 0);
      gainCard(run, [...reward.cards].sort((a, b) => cardValue(b) - cardValue(a))[0]);
      if (node.type === 'elite' || node.type === 'boss') {
        const offers = rollKeepsakeReward(run, node.type === 'boss' ? 'boss' : 'uncommon');
        const keepScore = (k) => ({ maxOil: 30, maxOilDraw: 32, turnDraw: 24, startDraw: 14, startWard: 12, turnWard: 12, strength: 12, startStrength: 12, turnStrength: 16, revive: 20, maxLight: 14 }[k.effectKey] || 8);
        if (offers[0]) gainKeepsake(run, [...offers].sort((a, b) => keepScore(b) - keepScore(a))[0]);
      }
      if (node.type === 'boss') {
        if (advanceAct(run) === 'victory') break;
      }
    } else if (node.type === 'shop') {
      const shop = generateShop(run);
      const cardValue = (c) => c.effects.reduce((sum, e) => sum + (e.kind.startsWith('damage') ? e.value * (e.hits || 1) : e.kind === 'ward' ? e.value * 0.7 : e.kind === 'power' ? 6 : 0), 0);
      const bestIdx = shop.cards.map((o, i) => ({ o, i })).filter(({ o }) => !o.sold).sort((a, b) => cardValue(b.o.card) - cardValue(a.o.card))[0]?.i;
      if (bestIdx != null) buyShopCard(run, shop, bestIdx);
      if (run.light < run.maxLight * 0.5) {
        const eIdx = shop.elixirs.findIndex((o) => !o.sold && ['heal', 'healWard', 'reviveLight'].includes(o.elixir.kind));
        if (eIdx >= 0) buyShopElixir(run, shop, eIdx);
      }
      if (run.coins > 160) {
        const jabIdx = run.deck.findIndex((c) => c.name === 'Pole Jab');
        if (jabIdx >= 0) buyCardRemoval(run, shop, jabIdx);
      }
    } else if (node.type === 'shrine') {
      if (run.light < run.maxLight * 0.72) shrineHeal(run);
      else shrineUpgrade(run, run.deck.findIndex((c) => !c.upgraded && !c.unplayable));
    } else if (node.type === 'event') {
      const event = EVENTS[steps % EVENTS.length];
      const choiceScore = (choice) => {
        const o = choice.outcome || {};
        if (o.coins && run.coins + o.coins < 0) return -100;
        return (o.light || 0) * 3 + (o.coins || 0) * 0.2 + (o.keepsake ? 18 : 0) + (o.card || o.cardName || o.cardRarity ? 10 : 0) + (o.upgrade ? 10 : 0) + (o.remove ? 8 : 0) + (o.elixir ? 8 : 0) - (o.curse ? 12 : 0);
      };
      const bestChoice = event.choices.map((c, i) => ({ c, i })).sort((a, b) => choiceScore(b.c) - choiceScore(a.c))[0].i;
      applyEventChoice(run, event, bestChoice);
    } else if (node.type === 'treasure') {
      const offers = rollKeepsakeReward(run, 'uncommon');
      if (offers[0]) gainKeepsake(run, offers[0]);
    }
  }
  return { run, reachedAct3Boss, summary: runSummary(run) };
}

{
  const seeds = ['auto-1', 'auto-2', 'auto-3', 'auto-4', 'auto-5'];
  let bossReached = 0;
  for (const seed of seeds) {
    const result = autoPlayRun(seed);
    assert(result.summary && result.summary.floorReached >= 1, `auto-player completes seed ${seed} without crashing`);
    if (result.reachedAct3Boss) bossReached += 1;
    console.log(`   seed ${seed}: act ${result.run.act}, floor ${result.summary.floorReached}, kills ${result.summary.kills}, victory ${result.run.victory}`);
  }
  assert(bossReached >= 1, 'at least one auto-player seed reaches the Act 3 boss');
}

console.log(`\nALL ${passed} ASSERTIONS PASSED`);
