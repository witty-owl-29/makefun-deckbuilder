// engine-map.js — seeded branching river maps: 3 acts, 7 node types, a boss
// at the far end of every act, and no dead ends. The same seed always grows
// the same river, so runs replay exactly.

import { deriveRng } from './rng.js';

export const NODE_TYPES = ['battle', 'elite', 'event', 'shop', 'shrine', 'treasure', 'boss'];

export const NODE_LABELS = {
  battle: 'Battle',
  elite: 'Elite',
  event: 'Event',
  shop: 'Shop',
  shrine: 'Shrine',
  treasure: 'Treasure',
  boss: 'Boss',
};

export const ACT_NAMES = ['Lantern Reach', 'Paper Rapids', 'Dawn Approach'];

export function generateActMap(seed, act) {
  const rng = deriveRng(seed, 'map-act-' + act);
  const floors = 7;
  const nodes = [];
  const byFloor = [];
  let idCounter = 0;
  for (let floor = 0; floor < floors; floor++) {
    const row = [];
    const count = floor === floors - 1 ? 1 : (floor === 0 ? 3 : rng.nextInt(2, 3));
    for (let i = 0; i < count; i++) {
      const node = {
        id: 'a' + act + '-n' + idCounter++,
        act,
        floor,
        column: i,
        columns: count,
        type: 'battle',
        next: [],
        visited: false,
      };
      row.push(node);
      nodes.push(node);
    }
    byFloor.push(row);
  }
  // Connect each node forward: every node reaches the next floor, and every
  // node on the next floor has at least one way in. No dead ends by design.
  for (let floor = 0; floor < floors - 1; floor++) {
    const current = byFloor[floor];
    const nextRow = byFloor[floor + 1];
    for (const node of current) {
      const targetIndex = Math.min(nextRow.length - 1, Math.round((node.column / Math.max(1, node.columns - 1 || 1)) * (nextRow.length - 1)));
      const primary = nextRow[targetIndex];
      if (!node.next.includes(primary.id)) node.next.push(primary.id);
      if (rng.chance(0.55)) {
        const extra = rng.pick(nextRow);
        if (!node.next.includes(extra.id)) node.next.push(extra.id);
      }
    }
    for (const target of nextRow) {
      const hasIncoming = current.some((n) => n.next.includes(target.id));
      if (!hasIncoming) {
        const source = rng.pick(current);
        source.next.push(target.id);
      }
    }
  }
  assignNodeTypes(rng, byFloor, act);
  const boss = byFloor[floors - 1][0];
  boss.type = 'boss';
  return {
    act,
    name: ACT_NAMES[act - 1],
    floors,
    nodes,
    byFloor,
    startIds: byFloor[0].map((n) => n.id),
    bossId: boss.id,
  };
}

function assignNodeTypes(rng, byFloor, act) {
  const middle = [];
  for (let floor = 1; floor < byFloor.length - 1; floor++) middle.push(...byFloor[floor]);
  const shuffled = rng.shuffle(middle);
  const plan = ['shop', 'shrine', 'shrine', 'elite', 'elite', 'treasure', 'event', 'event', 'event'];
  plan.forEach((type, i) => {
    if (shuffled[i]) shuffled[i].type = type;
  });
  for (const node of byFloor[0]) node.type = 'battle';
  // Elites never sit on floor 1; swap any stray back to battle.
  for (const node of byFloor[1]) if (node.type === 'elite') node.type = 'battle';
  // Guarantee the promised node types survive the swap: every act keeps at
  // least one shop, one shrine and one elite on a later floor.
  const all = byFloor.flat();
  for (const needed of ['elite', 'shop', 'shrine']) {
    if (!all.some((n) => n.type === needed)) {
      const candidate = all.find((n) => n.type === 'battle' && n.floor >= 3) || all.find((n) => n.type === 'battle' && n.floor >= 2);
      if (candidate) candidate.type = needed;
    }
  }
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

export function countPathsToBoss(map) {
  const memo = new Map();
  function pathsFrom(node) {
    if (node.id === map.bossId) return 1;
    if (memo.has(node.id)) return memo.get(node.id);
    let total = 0;
    for (const nextId of node.next) total += pathsFrom(nodeById(map, nextId));
    memo.set(node.id, total);
    return total;
  }
  return map.startIds.reduce((sum, id) => sum + pathsFrom(nodeById(map, id)), 0);
}

export function bossReachable(map) {
  const seen = new Set();
  const queue = [...map.startIds];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === map.bossId) return true;
    for (const nextId of nodeById(map, id).next) queue.push(nextId);
  }
  return false;
}

export function hasDeadEnd(map) {
  return map.nodes.some((n) => n.id !== map.bossId && n.next.length === 0);
}

export function countNodeTypes(map) {
  const counts = {};
  for (const type of NODE_TYPES) counts[type] = 0;
  for (const node of map.nodes) counts[node.type] += 1;
  return counts;
}

export function mapSignature(map) {
  return map.nodes.map((n) => n.id + ':' + n.type + '>' + n.next.join(',')).join('|');
}
