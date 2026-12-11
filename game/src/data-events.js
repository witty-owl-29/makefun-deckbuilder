// data-events.js — 18 branching river events with deterministic outcomes:
// coins, light, card, curse, keepsake, upgrade, remove, elixir.

function makeEvent(row, index) {
  const [title, text, choices] = row;
  return { id: 'event-' + index, title, text, choices };
}

const EVENT_ROWS = [
  ['Stranded Spirit', 'A small spirit clings to a reed, begging a ride to the far bank.', [
    { label: 'Ferry it across (+45 coins)', outcome: { coins: 45 } },
    { label: 'Take its charm (gain a keepsake, lose 6 Light)', outcome: { keepsake: 1, light: -6 } },
    { label: 'Pole on by (nothing happens)', outcome: {} },
  ]],
  ['Sunken Shrine', 'A shrine bell glints under the water. Something watches from below.', [
    { label: 'Offer 40 coins (gain a keepsake)', outcome: { coins: -40, keepsake: 1 } },
    { label: 'Reach in blindly (gain a card, take a curse)', outcome: { card: 1, curse: 1 } },
    { label: 'Ring the bell (heal 10 Light)', outcome: { light: 10 } },
  ]],
  ['Koi School', 'Golden koi circle the boat, hungry and hopeful.', [
    { label: 'Feed them (gain Koi Splash, heal 4)', outcome: { cardName: 'Koi Splash', light: 4 } },
    { label: 'Follow them (gain 30 coins)', outcome: { coins: 30 } },
  ]],
  ['Broken Lantern', 'Your spare lantern cracks against a piling. It can still be saved.', [
    { label: 'Repair it (heal 12 Light)', outcome: { light: 12 } },
    { label: 'Rework the wick (upgrade a card)', outcome: { upgrade: 1 } },
  ]],
  ['Festival Drifter', 'A drifting festival stall offers one last bargain before dawn.', [
    { label: 'Buy a charm (pay 35 coins, gain a keepsake)', outcome: { coins: -35, keepsake: 1 } },
    { label: 'Trade stories (gain 25 coins)', outcome: { coins: 25 } },
    { label: 'Help pack up (remove a card)', outcome: { remove: 1 } },
  ]],
  ['Drowned Library', 'Waterlogged scrolls float in a ruined reading boat.', [
    { label: 'Study the scrolls (gain 2 cards)', outcome: { card: 2 } },
    { label: 'Burn them for warmth (heal 8, gain 15 coins)', outcome: { light: 8, coins: 15 } },
  ]],
  ['Mask Merchant', 'A masked merchant rows alongside, masks stacked high.', [
    { label: 'Buy a mask (pay 50 coins, gain a rare card)', outcome: { coins: -50, cardRarity: 'rare' } },
    { label: 'Sell a memory (lose 8 Light, gain 70 coins)', outcome: { light: -8, coins: 70 } },
  ]],
  ['Quiet Rapids', 'The river slows. For once, nothing is trying to snuff your light.', [
    { label: 'Rest on the water (heal 14 Light)', outcome: { light: 14 } },
    { label: 'Meditate (upgrade a card)', outcome: { upgrade: 1 } },
    { label: 'Fish for coins (gain 35 coins)', outcome: { coins: 35 } },
  ]],
  ['Lantern Eater Nest', 'A nest of lantern-eaters sleeps in the reeds, bellies glowing.', [
    { label: 'Steal their oil (gain an elixir, lose 5 Light)', outcome: { elixir: 1, light: -5 } },
    { label: 'Scatter them (gain 40 coins)', outcome: { coins: 40 } },
    { label: 'Slip past quietly (nothing happens)', outcome: {} },
  ]],
  ['Old Ferryman', 'An old ferryman poles the other way. He nods at your lantern.', [
    { label: 'Ask his route (gain a keepsake)', outcome: { keepsake: 1 } },
    { label: 'Trade lanterns (upgrade a card, heal 6)', outcome: { upgrade: 1, light: 6 } },
  ]],
  ['Paper Storm', 'A storm of festival paper whirls across the river.', [
    { label: 'Catch the paper (gain a card)', outcome: { card: 1 } },
    { label: 'Shield the lantern (lose 4 Light, gain 30 coins)', outcome: { light: -4, coins: 30 } },
  ]],
  ['Dawn Bell Tower', 'A bell tower rises from the mist, its rope swaying.', [
    { label: 'Ring for dawn (heal 16 Light)', outcome: { light: 16 } },
    { label: 'Climb for the view (gain a keepsake, lose 7 Light)', outcome: { keepsake: 1, light: -7 } },
    { label: 'Leave an offering (pay 25 coins, upgrade a card)', outcome: { coins: -25, upgrade: 1 } },
  ]],
  ['Moonlit Ferry', 'An empty ferry drifts beside yours, its lantern still lit.', [
    { label: 'Take its lantern (gain an elixir, heal 6)', outcome: { elixir: 1, light: 6 } },
    { label: 'Search the benches (gain 40 coins)', outcome: { coins: 40 } },
    { label: 'Let it drift on (nothing happens)', outcome: {} },
  ]],
  ['Serpent Scales', 'Bright scales gleam on a half-sunk rock, humming faintly.', [
    { label: 'Gather scales (gain a keepsake, lose 5 Light)', outcome: { keepsake: 1, light: -5 } },
    { label: 'Trade scales at dawn (gain 55 coins)', outcome: { coins: 55 } },
  ]],
  ['Kite Festival', 'Paper kites dive and climb above a bend in the river.', [
    { label: 'Catch a kite (gain a card, heal 4)', outcome: { card: 1, light: 4 } },
    { label: 'Sell ribbons (gain 35 coins)', outcome: { coins: 35 } },
  ]],
  ['Sunken Gong', 'A great gong rests in the shallows, green with river moss.', [
    { label: 'Strike it (upgrade a card, lose 4 Light)', outcome: { upgrade: 1, light: -4 } },
    { label: 'Polish it (gain an elixir)', outcome: { elixir: 1 } },
    { label: 'Leave it silent (nothing happens)', outcome: {} },
  ]],
  ['Lantern Market', 'A floating market of lanterns blocks the channel.', [
    { label: 'Buy a lantern (pay 45 coins, gain a keepsake)', outcome: { coins: -45, keepsake: 1 } },
    { label: 'Sell stories (gain 30 coins)', outcome: { coins: 30 } },
    { label: 'Trade a card away (remove a card)', outcome: { remove: 1 } },
  ]],
  ['Serpent Shrine', 'A shrine shaped like a coiled serpent glows ahead.', [
    { label: 'Offer 30 coins (upgrade a card)', outcome: { coins: -30, upgrade: 1 } },
    { label: 'Pray (heal 12 Light)', outcome: { light: 12 } },
    { label: 'Take its oil (gain an elixir, lose 5 Light)', outcome: { elixir: 1, light: -5 } },
  ]],
];

export const EVENTS = EVENT_ROWS.map((row, i) => makeEvent(row, i));

export function eventByIndex(index) {
  return EVENTS[((index % EVENTS.length) + EVENTS.length) % EVENTS.length];
}
