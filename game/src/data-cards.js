// data-cards.js — 124 playable cards, each with a "+" upgrade, plus 6
// status/curse cards. Effect codes: d damage, da all, w Ward, dr draw,
// o Oil, h heal, b Burn, sk Soaked, wk Weak, vu Vulnerable, st Strength,
// gl Glow, pw:key:value Power, x Exhaust, koi koi-tagged, c coins.

function parseEffectCode(code) {
  return code.trim().split(/\s+/).filter(Boolean).map((token) => {
    if (token === 'x') return { kind: 'exhaust' };
    if (token === 'koi') return { kind: 'koiTag' };
    if (token.startsWith('pw:')) {
      const parts = token.split(':');
      return { kind: 'power', key: parts[1], value: Number(parts[2] || 1) };
    }
    const match = token.match(/^([a-z]+)(\d+)(?:\*(\d+))?$/);
    if (!match) throw new Error('bad effect token ' + token);
    const kinds = {
      d: 'damage', da: 'damageAll', w: 'ward', dr: 'draw', o: 'oil', h: 'heal',
      b: 'burn', sk: 'soaked', wk: 'weak', vu: 'vulnerable', st: 'strength',
      gl: 'glow', c: 'coins', dw: 'damageFromWard',
    };
    return { kind: kinds[match[1]], value: Number(match[2]), hits: Number(match[3] || 1) };
  });
}

function describeEffect(effect) {
  switch (effect.kind) {
    case 'damage': return `Deal ${effect.value}${effect.hits > 1 ? ' x' + effect.hits : ''} damage`;
    case 'damageAll': return `Deal ${effect.value} damage to ALL spirits`;
    case 'damageFromWard': return `Deal damage equal to your Ward`;
    case 'ward': return `Gain ${effect.value} Ward`;
    case 'draw': return `Draw ${effect.value} card${effect.value > 1 ? 's' : ''}`;
    case 'oil': return `Gain ${effect.value} Oil`;
    case 'heal': return `Restore ${effect.value} Light`;
    case 'burn': return `Apply ${effect.value} Burn`;
    case 'soaked': return `Apply ${effect.value} Soaked`;
    case 'weak': return `Apply ${effect.value} Weak`;
    case 'vulnerable': return `Apply ${effect.value} Vulnerable`;
    case 'strength': return `Gain ${effect.value} Strength`;
    case 'glow': return `Gain ${effect.value} Lantern Glow`;
    case 'coins': return `Gain ${effect.value} Paper Coins`;
    case 'power': return powerText(effect.key, effect.value);
    case 'exhaust': return 'Exhaust';
    case 'koiTag': return 'Koi strike';
    default: return '';
  }
}

function powerText(key, value) {
  const texts = {
    koiHelper: `Power: a koi bites for ${value} each turn`,
    wardCarry: `Power: Ward no longer fades`,
    drawPower: `Power: draw ${value} extra card each turn`,
    strengthPower: `Power: gain ${value} Strength each turn`,
    burnPower: `Power: Burn deals ${value} extra damage`,
    oilPower: `Power: gain ${value} Oil each turn`,
    thornsPower: `Power: attackers take ${value} damage`,
    healPower: `Power: restore ${value} Light each turn`,
  };
  return texts[key] || 'Power';
}

function describeEffects(effects) {
  const parts = effects.map(describeEffect).filter(Boolean);
  return parts.join('. ') + '.';
}

function makeCard(row, index) {
  const [name, cost, type, rarity, icon, fx, upFx] = row;
  const effects = parseEffectCode(fx);
  const upEffects = parseEffectCode(upFx);
  return {
    id: 'card-' + index,
    name,
    cost,
    type,
    rarity,
    icon,
    effects,
    text: describeEffects(effects),
    upEffects,
    upText: describeEffects(upEffects),
    upgraded: false,
  };
}

// [name, cost, type, rarity, icon, effects, upgraded effects]
const CARD_ROWS = [
  // Starter pool (10) — the ferryman's first lanterns.
  ['Pole Jab', 1, 'Attack', 'starter', 'pole', 'd6', 'd9'],
  ['Raise Lantern', 1, 'Skill', 'starter', 'lantern', 'w5', 'w8'],
  ['Koi Splash', 1, 'Attack', 'starter', 'koi', 'd4 sk2 koi', 'd6 sk3 koi'],
  ['Festival Bell', 1, 'Power', 'starter', 'bell', 'pw:drawPower:1', 'pw:drawPower:1 o1'],
  ['River Reed Guard', 1, 'Skill', 'starter', 'reed', 'w4 dr1', 'w6 dr1'],
  ['Quick Paddle', 0, 'Attack', 'starter', 'pole', 'd3', 'd5'],
  ['Paper Charm', 0, 'Skill', 'starter', 'charm', 'dr1', 'dr2 x'],
  ['Ember Flick', 1, 'Power', 'starter', 'ember', 'pw:burnPower:1', 'pw:burnPower:2'],
  ['Calm Current', 1, 'Skill', 'starter', 'wave', 'w3 h3', 'w5 h5'],
  ['Moonlit Push', 2, 'Attack', 'starter', 'moon', 'd11', 'd15'],
  // Common (47): 20 Attack, 18 Skill, 9 Power.
  ['Lantern Swing', 1, 'Attack', 'common', 'lantern', 'd7', 'd10'],
  ['Double Paddle', 1, 'Attack', 'common', 'pole', 'd4*2', 'd5*2'],
  ['Koi Nip', 0, 'Attack', 'common', 'koi', 'd3 koi', 'd5 koi'],
  ['Splash Guard', 1, 'Skill', 'common', 'wave', 'w6', 'w9'],
  ['Reed Snare', 1, 'Skill', 'common', 'reed', 'wk2 w3', 'wk3 w4'],
  ['Cinder Toss', 1, 'Attack', 'common', 'ember', 'd6 b1', 'd8 b2'],
  ['Soaking Wave', 1, 'Skill', 'common', 'wave', 'sk3', 'sk4 dr1'],
  ['Fan Gust', 1, 'Attack', 'common', 'fan', 'd5 wk1', 'd7 wk2'],
  ['Mended Sail', 1, 'Skill', 'common', 'sail', 'w4 h2', 'w6 h4'],
  ['Bright Wick', 1, 'Power', 'common', 'lantern', 'pw:strengthPower:1', 'pw:strengthPower:1 w4'],
  ['Koi Circle', 2, 'Attack', 'common', 'koi', 'da4 koi', 'da6 koi'],
  ['Paper Shield', 0, 'Skill', 'common', 'charm', 'w3', 'w5'],
  ['Drum Beat', 1, 'Skill', 'common', 'drum', 'st1', 'st2'],
  ['Hooked Net', 1, 'Attack', 'common', 'net', 'd6 vu1', 'd8 vu2'],
  ['Oil Flask', 0, 'Skill', 'common', 'lantern', 'o1 x', 'o2 x'],
  ['Gong Echo', 2, 'Attack', 'common', 'gong', 'd9 vu1', 'd12 vu2'],
  ['Tide Step', 0, 'Skill', 'common', 'tide', 'dr1 w2', 'dr1 w4'],
  ['Spark Koi', 1, 'Attack', 'common', 'spark', 'd5 koi dr1', 'd7 koi dr1'],
  ['Ward Knot', 1, 'Skill', 'common', 'charm', 'w7 x', 'w10 x'],
  ['Ember Veil', 1, 'Power', 'common', 'ember', 'pw:burnPower:1 gl2', 'pw:burnPower:1 gl3'],
  ['Moon Glare', 1, 'Attack', 'common', 'moon', 'd7', 'd9 dr1'],
  ['Kite Slash', 1, 'Attack', 'common', 'kite', 'd6 dr1', 'd8 dr1'],
  ['Mirror Calm', 1, 'Skill', 'common', 'mirror', 'w5 gl1', 'w7 gl2'],
  ['Pearl Glow', 1, 'Power', 'common', 'pearl', 'pw:healPower:1', 'pw:healPower:2'],
  ['Reed Thorns', 1, 'Power', 'common', 'reed', 'pw:thornsPower:2', 'pw:thornsPower:3'],
  ['Festival Snack', 1, 'Skill', 'common', 'charm', 'h6 x', 'h9 x'],
  ['Coin Toss', 0, 'Attack', 'common', 'pearl', 'd4 c3', 'd6 c5'],
  ['Wave Slam', 2, 'Attack', 'common', 'wave', 'd12', 'd16'],
  ['Lantern Oil', 1, 'Skill', 'common', 'lantern', 'o1 w3', 'o1 w5'],
  ['Koi School', 2, 'Power', 'common', 'koi', 'pw:koiHelper:3', 'pw:koiHelper:5'],
  ['Bell Toll', 1, 'Attack', 'common', 'bell', 'd6 wk1', 'd8 wk2'],
  ['Guarded Crossing', 2, 'Skill', 'common', 'sail', 'w11', 'w15'],
  ['Koi Dart', 1, 'Attack', 'common', 'koi', 'd5 sk2 koi', 'd7 sk3 koi'],
  ['Lantern Guard', 1, 'Skill', 'common', 'lantern', 'w6 gl1', 'w8 gl2'],
  ['Ember Dart', 0, 'Attack', 'common', 'ember', 'd4 b1 x', 'd6 b2 x'],
  ['Reed Charm', 1, 'Power', 'common', 'reed', 'pw:thornsPower:1 w3', 'pw:thornsPower:2 w4'],
  ['Koi Flicker', 1, 'Attack', 'common', 'koi', 'd6 koi', 'd8 koi'],
  ['Lantern Mend', 1, 'Skill', 'common', 'lantern', 'h4 w3', 'h6 w4'],
  ['Fan Sweep', 1, 'Attack', 'common', 'fan', 'da3 wk1', 'da5 wk1'],
  ['Tide Charm', 0, 'Skill', 'common', 'tide', 'w2 dr1 x', 'w3 dr1 x'],
  ['Ember Glow', 1, 'Power', 'common', 'ember', 'pw:healPower:1 gl1', 'pw:healPower:1 gl2'],
  ['Koi Zip', 0, 'Attack', 'common', 'koi', 'd3 koi dr1', 'd4 koi dr1'],
  ['Ward Bell', 1, 'Skill', 'common', 'bell', 'w5 dr1', 'w7 dr1'],
  ['Ember Poke', 1, 'Attack', 'common', 'ember', 'd5 b1', 'd7 b1'],
  ['Reed Mend', 1, 'Skill', 'common', 'reed', 'h5 w2', 'h7 w3'],
  ['Glow Charm', 1, 'Power', 'common', 'charm', 'pw:healPower:1', 'pw:healPower:2'],
  ['Tide Guard', 1, 'Power', 'common', 'tide', 'pw:thornsPower:1 w2', 'pw:thornsPower:2 w3'],
  // Uncommon (43): 17 Attack, 16 Skill, 10 Power.
  ['Serpent Coil', 2, 'Attack', 'uncommon', 'wave', 'd8 vu2', 'd11 vu3'],
  ['Blazing Lantern', 2, 'Attack', 'uncommon', 'lantern', 'd10 b3', 'd13 b4'],
  ['Koi Torpedo', 2, 'Attack', 'uncommon', 'koi', 'd13 koi', 'd17 koi'],
  ['Twin Fan Dance', 1, 'Attack', 'uncommon', 'fan', 'd4*2 wk1', 'd5*2 wk1'],
  ['Dawnward Stance', 2, 'Skill', 'uncommon', 'sail', 'w12 gl2', 'w16 gl3'],
  ['Spirit Snare', 1, 'Skill', 'uncommon', 'net', 'vu2 wk1', 'vu3 wk2'],
  ['Oil Surge', 1, 'Skill', 'uncommon', 'lantern', 'o2 x', 'o3 x'],
  ['Deep Breath', 1, 'Skill', 'uncommon', 'tide', 'dr3 x', 'dr3 w4 x'],
  ['Ember Storm', 2, 'Attack', 'uncommon', 'ember', 'da6 b2', 'da8 b3'],
  ['Mirror Ward', 2, 'Skill', 'uncommon', 'mirror', 'dw0 w6', 'dw0 w9'],
  ['Kite Barrage', 2, 'Attack', 'uncommon', 'kite', 'd5*3', 'd6*3'],
  ['Steady Flame', 1, 'Power', 'uncommon', 'ember', 'pw:burnPower:1', 'pw:burnPower:2'],
  ['Lantern Keeper', 2, 'Power', 'uncommon', 'lantern', 'pw:oilPower:1', 'pw:oilPower:1 w6'],
  ['Pearl Tide', 2, 'Skill', 'uncommon', 'pearl', 'w8 dr2', 'w10 dr2'],
  ['Moon Mirror', 1, 'Skill', 'uncommon', 'moon', 'gl3', 'gl4 dr1'],
  ['Gong Resonance', 2, 'Attack', 'uncommon', 'gong', 'da7 vu1', 'da9 vu2'],
  ['Drum Fury', 2, 'Skill', 'uncommon', 'drum', 'st3', 'st4'],
  ['Koi Guardian', 2, 'Power', 'uncommon', 'koi', 'pw:koiHelper:4 pw:thornsPower:1', 'pw:koiHelper:6 pw:thornsPower:2'],
  ['Paper Armor', 1, 'Skill', 'uncommon', 'charm', 'w8 gl1', 'w11 gl2'],
  ['Tidal Pull', 1, 'Attack', 'uncommon', 'tide', 'd7 sk3', 'd9 sk4'],
  ['Spark Cascade', 2, 'Attack', 'uncommon', 'spark', 'd6 koi dr2', 'd8 koi dr2'],
  ['Reed Bastion', 2, 'Power', 'uncommon', 'reed', 'pw:wardCarry:1', 'pw:wardCarry:1 w8'],
  ['Festival Feast', 2, 'Skill', 'uncommon', 'charm', 'h10 dr1 x', 'h14 dr1 x'],
  ['Mask Breaker', 2, 'Attack', 'uncommon', 'mask', 'd14 vu1', 'd18 vu2'],
  ['Lantern Chain', 1, 'Skill', 'uncommon', 'lantern', 'o1 dr1 w2', 'o1 dr2 w3'],
  ['Wave Dancer', 1, 'Power', 'uncommon', 'wave', 'pw:koiHelper:3', 'pw:koiHelper:4 w4'],
  ['Moonlit Ambush', 0, 'Attack', 'uncommon', 'moon', 'd8 x', 'd11 x'],
  ['Bell of Tides', 2, 'Power', 'uncommon', 'bell', 'pw:drawPower:1 pw:healPower:1', 'pw:drawPower:1 pw:healPower:2'],
  ['Serpent Fang', 2, 'Attack', 'uncommon', 'wave', 'd9 b2 vu1', 'd12 b3 vu2'],
  ['Moonlit Ward', 1, 'Skill', 'uncommon', 'moon', 'w9 dr1', 'w12 dr1'],
  ['Koi Tempest', 2, 'Attack', 'uncommon', 'koi', 'da5 sk2 koi', 'da7 sk3 koi'],
  ['Bell Resonance', 1, 'Skill', 'uncommon', 'bell', 'st1 w5', 'st2 w7'],
  ['Lantern Choir', 2, 'Power', 'uncommon', 'lantern', 'pw:healPower:1 pw:burnPower:1', 'pw:healPower:2 pw:burnPower:1'],
  ['Serpent Coilback', 2, 'Attack', 'uncommon', 'wave', 'd8 w6', 'd11 w8'],
  ['Koi Mirage', 1, 'Attack', 'uncommon', 'koi', 'd7 koi w3', 'd9 koi w4'],
  ['Moonlit Mend', 1, 'Skill', 'uncommon', 'moon', 'h7 dr1', 'h10 dr1'],
  ['Drum of Tides', 2, 'Power', 'uncommon', 'drum', 'pw:strengthPower:1 pw:thornsPower:1', 'pw:strengthPower:1 pw:thornsPower:2'],
  ['Serpent Snap', 2, 'Attack', 'uncommon', 'wave', 'd11 sk2', 'd14 sk3'],
  ['Koi Rush', 1, 'Attack', 'uncommon', 'koi', 'd8 koi x', 'd11 koi x'],
  ['Moon Mend', 1, 'Skill', 'uncommon', 'moon', 'h8 w3', 'h11 w4'],
  ['Bell Guard', 2, 'Skill', 'uncommon', 'bell', 'w13 gl1', 'w16 gl2'],
  ['Ember Choir', 2, 'Power', 'uncommon', 'ember', 'pw:burnPower:1 pw:healPower:1', 'pw:burnPower:2 pw:healPower:1'],
  ['Tide Power', 2, 'Power', 'uncommon', 'tide', 'pw:koiHelper:3 w4', 'pw:koiHelper:5 w5'],
  // Rare (24): 8 Attack, 9 Skill, 7 Power.
  ['Dawn Gate Slam', 3, 'Attack', 'rare', 'gong', 'd24', 'd32'],
  ['Thousand Lanterns', 3, 'Attack', 'rare', 'lantern', 'da12 b3', 'da16 b4'],
  ['River Serpent Strike', 2, 'Attack', 'rare', 'wave', 'd10*2 vu2', 'd13*2 vu2'],
  ['Koi Leviathan', 3, 'Attack', 'rare', 'koi', 'd28 koi', 'd36 koi'],
  ['Paper Dragon Dance', 3, 'Attack', 'rare', 'kite', 'd7*4', 'd9*4'],
  ['Eternal Flame', 2, 'Power', 'rare', 'ember', 'pw:burnPower:2 pw:strengthPower:1', 'pw:burnPower:3 pw:strengthPower:1'],
  ['Moon Palace Ward', 3, 'Skill', 'rare', 'moon', 'w22 gl3', 'w30 gl4'],
  ['Ferryman Resolve', 2, 'Skill', 'rare', 'pole', 'h12 st2 x', 'h16 st3 x'],
  ['Golden Current', 2, 'Skill', 'rare', 'tide', 'o2 dr2 c10', 'o2 dr3 c15'],
  ['Spirit Chorus', 3, 'Power', 'rare', 'bell', 'pw:koiHelper:5 pw:drawPower:1', 'pw:koiHelper:7 pw:drawPower:1'],
  ['Dawn Bell Toll', 3, 'Power', 'rare', 'bell', 'pw:oilPower:1 pw:strengthPower:1', 'pw:oilPower:1 pw:strengthPower:2'],
  ['Mirror of Still Water', 2, 'Skill', 'rare', 'mirror', 'dw0 w10 gl2', 'dw0 w14 gl3'],
  ['Festival of Embers', 2, 'Skill', 'rare', 'ember', 'b4 sk2 vu2', 'b5 sk3 vu3'],
  ['The Last Lantern', 3, 'Power', 'rare', 'lantern', 'pw:wardCarry:1 pw:healPower:2 pw:thornsPower:2', 'pw:wardCarry:1 pw:healPower:3 pw:thornsPower:3'],
  ['Dawn Serpent', 3, 'Attack', 'rare', 'wave', 'd16 vu2 b2', 'd21 vu3 b3'],
  ['Moonlit Tide', 2, 'Skill', 'rare', 'tide', 'o1 dr2 w6', 'o2 dr2 w8'],
  ['Eternal Koi', 3, 'Power', 'rare', 'koi', 'pw:koiHelper:4 pw:oilPower:1', 'pw:koiHelper:6 pw:oilPower:1'],
  ['Dawn Dragon Wake', 3, 'Attack', 'rare', 'kite', 'da10 vu2', 'da14 vu3'],
  ['Ferryman Mercy', 2, 'Skill', 'rare', 'pole', 'h14 w8 x', 'h18 w11 x'],
  ['Lantern Sovereign', 3, 'Power', 'rare', 'lantern', 'pw:drawPower:1 pw:wardCarry:1', 'pw:drawPower:1 pw:wardCarry:1 w8'],
  ['Dawn Koi King', 3, 'Attack', 'rare', 'koi', 'd22 koi vu1', 'd28 koi vu2'],
  ['Moonlit Mercy', 2, 'Skill', 'rare', 'moon', 'h12 dr2 x', 'h16 dr2 x'],
  ['Serpent Ward', 3, 'Skill', 'rare', 'wave', 'w20 st1', 'w26 st2'],
  ['Eternal Bell', 3, 'Power', 'rare', 'bell', 'pw:drawPower:1 pw:oilPower:1', 'pw:drawPower:1 pw:oilPower:1 w6'],
];

export const CARD_POOL = CARD_ROWS.map((row, i) => makeCard(row, i));

export const STATUS_CARD_ROWS = [
  ['Soaked Boots', 'status', 'wave', 'Unplayable. Soggy and slow.'],
  ['Dimmed Wick', 'status', 'lantern', 'Unplayable. Your light sputters.'],
  ['Tangled Reeds', 'status', 'reed', 'Unplayable. The river holds you.'],
  ['Cursed Charm', 'curse', 'charm', 'Unplayable. A spirit marked you.'],
  ['Paper Ash', 'status', 'ember', 'Unplayable. Cold ash in the boat.'],
  ['Heavy Silt', 'curse', 'tide', 'Unplayable. The riverbed drags.'],
];

export const STATUS_CARDS = STATUS_CARD_ROWS.map((row, i) => ({
  id: 'status-' + i,
  name: row[0],
  cost: 99,
  type: row[1] === 'curse' ? 'Curse' : 'Status',
  rarity: row[1],
  icon: row[2],
  effects: [],
  text: row[3],
  upEffects: [],
  upText: row[3],
  upgraded: false,
  unplayable: true,
}));

export function cardByName(name) {
  return CARD_POOL.find((c) => c.name === name);
}

let instanceCounter = 0;

export function freshCardInstance(definition) {
  instanceCounter += 1;
  return { ...definition, upgraded: false, uid: definition.id + '#' + instanceCounter };
}

export function upgradedCopy(card) {
  return { ...card, name: card.name.replace(/\+$/, '') + '+', upgraded: true, effects: card.upEffects, text: card.upText };
}

export function starterDeckNames() {
  return [
    'Pole Jab', 'Pole Jab', 'Pole Jab', 'Pole Jab',
    'Raise Lantern', 'Raise Lantern', 'Raise Lantern', 'Raise Lantern',
    'Koi Splash', 'Festival Bell',
  ];
}

export function buildStarterDeck() {
  return starterDeckNames().map((name) => freshCardInstance(cardByName(name)));
}

export function rarityWeight(rarity) {
  return { starter: 6, common: 55, uncommon: 30, rare: 9 }[rarity] || 1;
}

export function countCardsBy(field, value) {
  return CARD_POOL.filter((c) => c[field] === value).length;
}
