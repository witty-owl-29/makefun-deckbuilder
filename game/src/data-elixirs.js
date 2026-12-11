// data-elixirs.js — 14 elixirs carried in the ferryman's belt (3 slots).
// Effects reuse the combat effect vocabulary plus a few belt-only kinds:
//   heal, oil, ward, draw, damageAll, burnAll, strength, reviveLight.

function makeElixir(row, index) {
  const [name, icon, kind, value, price, text] = row;
  return { id: 'elixir-' + index, name, icon, kind, value, price, text };
}

const ELIXIR_ROWS = [
  ['Ember Tonic', 'ember', 'damageAll', 8, 45, 'Deal 8 damage to ALL spirits.'],
  ['Lantern Oil Flask', 'lantern', 'oil', 2, 40, 'Gain 2 Oil.'],
  ['Koi Spring Water', 'koi', 'heal', 12, 50, 'Restore 12 Light.'],
  ['Ward Broth', 'wave', 'ward', 12, 40, 'Gain 12 Ward.'],
  ['Moon Dew', 'moon', 'draw', 3, 45, 'Draw 3 cards.'],
  ['Cinder Vial', 'ember', 'burnAll', 4, 55, 'Apply 4 Burn to ALL spirits.'],
  ['Drum Draught', 'drum', 'strength', 2, 60, 'Gain 2 Strength.'],
  ['Pearl Elixir', 'pearl', 'heal', 20, 75, 'Restore 20 Light.'],
  ['Soaking Mist', 'wave', 'soakedAll', 3, 50, 'Apply 3 Soaked to ALL spirits.'],
  ['Fan Wind Cordial', 'fan', 'wardDraw', 8, 55, 'Gain 8 Ward and draw 1 card.'],
  ['Bell Chime Tincture', 'bell', 'oilDraw', 1, 65, 'Gain 1 Oil and draw 2 cards.'],
  ['Serpent Venom', 'spark', 'damageAll', 14, 80, 'Deal 14 damage to ALL spirits.'],
  ['Dawn Draught', 'lantern', 'reviveLight', 30, 100, 'Restore 30 Light.'],
  ['Festival Feast Jar', 'charm', 'healWard', 10, 70, 'Restore 10 Light and gain 10 Ward.'],
];

export const ELIXIRS = ELIXIR_ROWS.map((row, i) => makeElixir(row, i));

export function elixirByName(name) {
  return ELIXIRS.find((e) => e.name === name);
}
