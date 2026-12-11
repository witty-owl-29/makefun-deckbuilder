// data-keepsakes.js — 50 keepsakes. Triggers: combatStart, turnStart,
// onKill, passive.

function makeKeepsake(row, index) {
  const [name, rarity, trigger, icon, effectKey, value, text] = row;
  return { id: 'keep-' + index, name, rarity, trigger, icon, effectKey, value, text };
}

const KEEPSAKE_ROWS = [
  // Common (21)
  ['Brass Bell', 'common', 'combatStart', 'bell', 'startWard', 6, 'Start each combat with 6 Ward.'],
  ['Paper Koi', 'common', 'combatStart', 'koi', 'startDraw', 1, 'Draw 1 extra card on turn 1.'],
  ['Warm Scarf', 'common', 'onKill', 'charm', 'killHeal', 2, 'Restore 2 Light when a spirit falls.'],
  ['Copper Coin', 'common', 'passive', 'pearl', 'coinBonus', 8, 'Gain 8 extra Paper Coins after combat.'],
  ['Reed Basket', 'common', 'passive', 'reed', 'maxLight', 6, 'Max Light +6.'],
  ['Ember Jar', 'common', 'combatStart', 'ember', 'startBurn', 2, 'All spirits start with 2 Burn.'],
  ['Oil Skin', 'common', 'turnStart', 'lantern', 'turnOilFirst', 1, 'Gain 1 Oil on turn 1.'],
  ['Moon Bead', 'common', 'passive', 'moon', 'healBonus', 1, 'Healing restores 1 extra Light.'],
  ['Fan Charm', 'common', 'onKill', 'fan', 'killDraw', 1, 'Draw 1 card when a spirit falls.'],
  ['Sturdy Pole', 'common', 'passive', 'pole', 'strength', 1, 'Start combat with 1 Strength.'],
  ['Drum Skin', 'common', 'combatStart', 'drum', 'startStrength', 1, 'Start each combat with 1 Strength.'],
  ['Tide Shell', 'common', 'turnStart', 'tide', 'turnWard', 2, 'Gain 2 Ward at the start of your turn.'],
  ['Spark Stone', 'common', 'onKill', 'spark', 'killOil', 1, 'Gain 1 Oil when a spirit falls.'],
  ['Sail Patch', 'common', 'passive', 'sail', 'shopDiscount', 10, 'Shop prices are 10% lower.'],
  ['River Stone', 'common', 'combatStart', 'pearl', 'startWard', 5, 'Start each combat with 5 Ward.'],
  ['Ember Kite', 'common', 'onKill', 'kite', 'killCoins', 4, 'Gain 4 Paper Coins when a spirit falls.'],
  ['Jade Bead', 'common', 'passive', 'pearl', 'maxLight', 4, 'Max Light +4.'],
  ['Bell Ribbon', 'common', 'turnStart', 'bell', 'turnHeal', 1, 'Restore 1 Light at the start of your turn.'],
  ['Copper Bell', 'common', 'combatStart', 'bell', 'startWard', 4, 'Start each combat with 4 Ward.'],
  ['Koi Ribbon', 'common', 'onKill', 'koi', 'killHeal', 3, 'Restore 3 Light when a spirit falls.'],
  ['Ember Bead', 'common', 'passive', 'ember', 'burnBonus', 1, 'Burn deals 1 extra damage.'],
  // Uncommon (16)
  ['Koi Whistle', 'uncommon', 'turnStart', 'koi', 'turnKoi', 3, 'A koi bites the first spirit for 3 each turn.'],
  ['Golden Wick', 'uncommon', 'passive', 'lantern', 'wardCarry', 1, 'Ward no longer fades between turns.'],
  ['Festival Drum', 'uncommon', 'combatStart', 'drum', 'startDraw', 2, 'Draw 2 extra cards on turn 1.'],
  ['Mirror Charm', 'uncommon', 'passive', 'mirror', 'thorns', 2, 'Attackers take 2 damage.'],
  ['Pearl Net', 'uncommon', 'onKill', 'net', 'killCoins', 6, 'Gain 6 Paper Coins when a spirit falls.'],
  ['Bell Rope', 'uncommon', 'turnStart', 'bell', 'turnDrawEvery3', 1, 'Draw 1 extra card every 3rd turn.'],
  ['Ember Crown', 'uncommon', 'passive', 'ember', 'burnBonus', 1, 'Burn deals 1 extra damage.'],
  ['Moon Lantern', 'uncommon', 'turnStart', 'moon', 'turnHeal', 1, 'Restore 1 Light at the start of your turn.'],
  ['Paper Dragon Kite', 'uncommon', 'passive', 'kite', 'strength', 2, 'Start combat with 2 Strength.'],
  ['Shrine Token', 'uncommon', 'passive', 'charm', 'shrineBoth', 1, 'Shrines also restore 8 Light when you upgrade.'],
  ['Oil Merchant Seal', 'uncommon', 'passive', 'pearl', 'shopDiscount', 20, 'Shop prices are 20% lower.'],
  ['Wave Drum', 'uncommon', 'combatStart', 'wave', 'startSoaked', 2, 'All spirits start with 2 Soaked.'],
  ['Moonlit Fan', 'uncommon', 'turnStart', 'fan', 'turnWard', 3, 'Gain 3 Ward at the start of your turn.'],
  ['Koi Lantern', 'uncommon', 'combatStart', 'koi', 'startDraw', 1, 'Draw 1 extra card on turn 1.'],
  ['Moon Kite', 'uncommon', 'turnStart', 'kite', 'turnDrawEvery3', 1, 'Draw 1 extra card every 3rd turn.'],
  ['Jade Lantern', 'uncommon', 'passive', 'lantern', 'healBonus', 2, 'Healing restores 2 extra Light.'],
  // Rare (10)
  ['Dawn Lantern', 'rare', 'passive', 'lantern', 'maxOil', 1, 'Gain 1 extra Oil every turn.'],
  ['Twin Koi', 'rare', 'passive', 'koi', 'doubleFirst', 1, 'Your first Attack each combat strikes twice.'],
  ['Phoenix Ember', 'rare', 'passive', 'ember', 'revive', 50, 'Once per run, revive at 50% Light instead of sinking.'],
  ['Grand Festival Bell', 'rare', 'turnStart', 'bell', 'turnDraw', 1, 'Draw 1 extra card every turn.'],
  ['Serpent Scale', 'rare', 'passive', 'wave', 'damageReduce', 1, 'Take 1 less damage from every hit.'],
  ['Golden Abacus', 'rare', 'passive', 'pearl', 'coinBonus', 20, 'Gain 20 extra Paper Coins after combat.'],
  ['Warden Mirror', 'rare', 'combatStart', 'mirror', 'startWard', 14, 'Start each combat with 14 Ward.'],
  ['Serpent Pearl', 'rare', 'passive', 'pearl', 'coinBonus', 14, 'Gain 14 extra Paper Coins after combat.'],
  ['Dawn Kite', 'rare', 'turnStart', 'kite', 'turnStrength', 1, 'Gain 1 Strength each turn.'],
  ['Dawn Mirror', 'rare', 'combatStart', 'mirror', 'startWard', 12, 'Start each combat with 12 Ward.'],
  // Boss (3) — one offered after each act boss.
  ['Serpent Heart', 'boss', 'passive', 'wave', 'maxOil', 1, 'Gain 1 extra Oil every turn. Spirits hit 1 harder.'],
  ['Dragon Pearl', 'boss', 'turnStart', 'pearl', 'turnStrength', 1, 'Gain 1 Strength each turn. Spirits gain 10% Light.'],
  ['Dawn Bell', 'boss', 'passive', 'bell', 'maxOilDraw', 1, 'Gain 1 Oil and draw 1 extra card each turn.'],
];

export const KEEPSAKES = KEEPSAKE_ROWS.map((row, i) => makeKeepsake(row, i));

export function keepsakeByName(name) {
  return KEEPSAKES.find((k) => k.name === name);
}

export function keepsakesByRarity(rarity) {
  return KEEPSAKES.filter((k) => k.rarity === rarity);
}

export function keepsakeValue(owned, effectKey) {
  return owned.filter((k) => k.effectKey === effectKey).reduce((sum, k) => sum + k.value, 0);
}

export function hasKeepsakeEffect(owned, effectKey) {
  return owned.some((k) => k.effectKey === effectKey);
}
