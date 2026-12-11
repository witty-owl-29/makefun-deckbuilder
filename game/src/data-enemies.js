// data-enemies.js — 36 river spirits: 25 normal, 8 elite, 3 bosses.
// Move tables roll one intent per turn, shown before the player acts.

function move(kind, value, weight, label) {
  return { kind, value, weight, label };
}

function makeEnemy(row, index) {
  const [name, act, tier, hp, shape, moves, phaseMoves] = row;
  return {
    id: 'enemy-' + index,
    name,
    act,
    tier,
    maxHp: hp,
    shape,
    moves,
    phaseMoves: phaseMoves || null,
    phaseName: phaseMoves ? name + ' — Enraged' : null,
  };
}

const ENEMY_ROWS = [
  // Act 1 normals (6)
  ['Drowned Mask', 1, 'normal', 28, 'mask', [move('attack', 7, 3, 'Lunge'), move('defend', 6, 1, 'Sink'), move('attack', 10, 1, 'Grasp')]],
  ['Lantern Eater', 1, 'normal', 24, 'moth', [move('attack', 6, 2, 'Nibble Light'), move('debuff', 1, 1, 'Dim Wick'), move('attack', 9, 1, 'Gulp')]],
  ['Reed Stalker', 1, 'normal', 26, 'reed', [move('attack', 5, 2, 'Reed Jab'), move('buff', 2, 1, 'Grow Tall'), move('attack', 8, 2, 'Stalk Strike')]],
  ['Kite Wraith', 1, 'normal', 22, 'kite', [move('attack', 8, 2, 'Swoop'), move('attack', 4, 1, 'Tail Flick'), move('defend', 8, 1, 'Soar')]],
  ['Paper Imp', 1, 'normal', 20, 'imp', [move('attack', 5, 2, 'Paper Cut'), move('debuff', 1, 1, 'Scatter Ash'), move('attack', 7, 1, 'Fold Slash')]],
  ['Bell Monk Spirit', 1, 'normal', 34, 'monk', [move('attack', 8, 2, 'Bell Strike'), move('heal', 6, 1, 'Chant'), move('defend', 10, 1, 'Meditate')]],
  ['Silt Sprite', 1, 'normal', 18, 'imp', [move('attack', 4, 2, 'Silt Splash'), move('attack', 6, 1, 'Mud Fling'), move('defend', 5, 1, 'Sink')]],
  ['Paper Wisp', 1, 'normal', 16, 'imp', [move('attack', 4, 2, 'Paper Nip'), move('defend', 4, 1, 'Flutter'), move('attack', 6, 1, 'Fold Bite')]],
  // Act 2 normals (6)
  ['Rapids Serpentling', 2, 'normal', 38, 'serpent', [move('attack', 10, 3, 'Coil Bite'), move('attack', 6, 1, 'Splash'), move('buff', 2, 1, 'Shed Skin')]],
  ['Drowned Drummer', 2, 'normal', 42, 'drum', [move('attack', 11, 2, 'Drum Slam'), move('buff', 3, 1, 'War Beat'), move('attack', 8, 1, 'Echo Hit')]],
  ['Mirror Shade', 2, 'normal', 36, 'mirror', [move('attack', 9, 2, 'Reflected Jab'), move('defend', 12, 1, 'Glass Guard'), move('debuff', 1, 1, 'Blur')]],
  ['Koi Revenant', 2, 'normal', 40, 'koi', [move('attack', 12, 2, 'Revenant Bite'), move('attack', 7, 1, 'Fin Slash'), move('heal', 8, 1, 'Feed')]],
  ['Lantern Swarm', 2, 'normal', 30, 'swarm', [move('attack', 5, 2, 'Swarm Bites'), move('attack', 9, 2, 'Ember Rush'), move('defend', 6, 1, 'Scatter')]],
  ['Sunken Scribe', 2, 'normal', 44, 'scribe', [move('debuff', 1, 2, 'Ink Curse'), move('attack', 10, 2, 'Brush Stab'), move('defend', 9, 1, 'Paper Wall')]],
  ['Ember Moth', 2, 'normal', 34, 'moth', [move('attack', 9, 2, 'Ember Dive'), move('debuff', 1, 1, 'Dim Flame'), move('attack', 12, 1, 'Wing Flare')]],
  ['Gong Wraith', 2, 'normal', 40, 'drum', [move('attack', 10, 2, 'Gong Crash'), move('buff', 2, 1, 'Deep Toll'), move('attack', 7, 1, 'Echo Strike')]],
  ['Reed Serpent', 2, 'normal', 36, 'serpent', [move('attack', 9, 2, 'Reed Coil'), move('buff', 2, 1, 'Shed'), move('attack', 12, 1, 'Snap')]],
  // Act 3 normals (6)
  ['Dawn Herald', 3, 'normal', 52, 'herald', [move('attack', 13, 3, 'Herald Spear'), move('buff', 3, 1, 'Proclaim'), move('attack', 9, 1, 'Wing Beat')]],
  ['Gate Sentinel', 3, 'normal', 58, 'sentinel', [move('attack', 12, 2, 'Gate Slam'), move('defend', 16, 2, 'Bar the Way'), move('attack', 16, 1, 'Judgement')]],
  ['Ash Ferryman', 3, 'normal', 50, 'ferryman', [move('attack', 14, 2, 'Ash Pole'), move('debuff', 1, 1, 'Ash Cloud'), move('attack', 10, 1, 'Cold Current')]],
  ['Moon Eater', 3, 'normal', 56, 'moon', [move('attack', 15, 2, 'Eclipse Bite'), move('heal', 10, 1, 'Drink Moonlight'), move('attack', 11, 1, 'Dark Tide')]],
  ['Final Mask', 3, 'normal', 54, 'mask', [move('attack', 13, 2, 'Last Grasp'), move('attack', 17, 1, 'Drowning Grip'), move('defend', 12, 1, 'Sink Deep')]],
  ['Storm Kite Lord', 3, 'normal', 48, 'kite', [move('attack', 9, 2, 'Storm Tail'), move('attack', 14, 2, 'Lightning Dive'), move('buff', 2, 1, 'Ride the Gale')]],
  ['Silt Warden', 3, 'normal', 60, 'sentinel', [move('attack', 14, 2, 'Silt Slam'), move('defend', 14, 1, 'Riverbed Wall'), move('attack', 18, 1, 'Dawn Toll')]],
  ['Dawn Moth', 3, 'normal', 46, 'moth', [move('attack', 12, 2, 'Dawn Dive'), move('debuff', 1, 1, 'Dim Dawn'), move('attack', 15, 1, 'Flare')]],
  // Elites (8).
  ['Giant Drowned Mask', 1, 'elite', 62, 'mask', [move('attack', 12, 2, 'Crushing Grasp'), move('defend', 12, 1, 'Submerge'), move('attack', 16, 1, 'Drag Under')]],
  ['Festival Pyre Spirit', 1, 'elite', 58, 'pyre', [move('attack', 11, 2, 'Ember Wave'), move('buff', 3, 1, 'Stoke'), move('attack', 15, 1, 'Pyre Burst')]],
  ['Paper Dragon Whelp', 2, 'elite', 78, 'dragon', [move('attack', 14, 2, 'Paper Flame'), move('attack', 9, 1, 'Wing Slash'), move('defend', 14, 1, 'Fold Wings')]],
  ['Rapids Leviathan', 2, 'elite', 86, 'serpent', [move('attack', 16, 2, 'Leviathan Bite'), move('attack', 10, 1, 'Whirlpool'), move('buff', 3, 1, 'Surge')]],
  ['Dawn Inquisitor', 3, 'elite', 98, 'inquisitor', [move('attack', 17, 2, 'Verdict'), move('debuff', 1, 1, 'Brand'), move('attack', 13, 1, 'Interrogate')]],
  ['Gate Colossus', 3, 'elite', 110, 'colossus', [move('attack', 18, 2, 'Colossus Slam'), move('defend', 20, 1, 'Gate Wall'), move('attack', 14, 1, 'Toll of Dawn')]],
  ['Twin Mask Horror', 1, 'elite', 64, 'mask', [move('attack', 12, 2, 'Twin Grasp'), move('buff', 2, 1, 'Two Faces'), move('attack', 15, 1, 'Drag Below')]],
  ['Mask Sovereign', 2, 'elite', 88, 'mask', [move('attack', 15, 2, 'Sovereign Grasp'), move('defend', 14, 1, 'Throne Sink'), move('attack', 19, 1, 'Final Grasp')]],
  // Bosses (3) — phase change at 50% HP.
  ['River Serpent', 1, 'boss', 120, 'serpent',
    [move('attack', 12, 3, 'Serpent Bite'), move('attack', 8, 1, 'Tail Sweep'), move('defend', 12, 1, 'Coil')],
    [move('summon', 1, 2, 'Call the Drowned'), move('attack', 16, 3, 'Frenzied Bite'), move('attack', 11, 1, 'Whirlpool')]],
  ['Paper Dragon', 2, 'boss', 165, 'dragon',
    [move('attack', 15, 3, 'Paper Flame'), move('attack', 10, 1, 'Wing Gust'), move('buff', 3, 1, 'Ink Scales')],
    [move('attack', 12, 2, 'Twin Flame'), move('attack', 20, 2, 'Dragon Dive'), move('summon', 1, 1, 'Shed Paper Imps')]],
  ['Dawn Warden', 3, 'boss', 220, 'warden',
    [move('attack', 17, 3, 'Warden Spear'), move('defend', 18, 1, 'Dawn Shield'), move('debuff', 1, 1, 'Snuff a Lantern')],
    [move('attack', 22, 3, 'Final Judgement'), move('attack', 14, 2, 'Gate of Dawn'), move('buff', 4, 1, 'Sunrise Fury')]],
];

export const ENEMIES = ENEMY_ROWS.map((row, i) => makeEnemy(row, i));

export function enemiesForAct(act, tier) {
  return ENEMIES.filter((e) => e.act === act && e.tier === tier);
}

export function bossForAct(act) {
  return ENEMIES.find((e) => e.act === act && e.tier === 'boss');
}

export function enemyByName(name) {
  return ENEMIES.find((e) => e.name === name);
}
