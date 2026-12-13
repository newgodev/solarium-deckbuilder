// Branching 12-floor Conservatory Expedition Map across 3 Wings leading to The Grand Orrery.

export const WINGS = Object.freeze([
  { index: 1, name: 'Wing I · Sunlit Terrarium', floors: [1, 2, 3, 4], accent: '#53c898' },
  { index: 2, name: 'Wing II · Glasshouse Foundry', floors: [5, 6, 7, 8], accent: '#e7a948' },
  { index: 3, name: 'Wing III · Zenith Observatory', floors: [9, 10, 11, 12], accent: '#c978f0' },
]);

export const NODE_META = Object.freeze({
  combat: { label: 'Skirmish', icon: '⚔', color: '#e0635a', desc: 'Battle conservatory automata for Gold & Card Draft.' },
  elite: { label: 'Elite', icon: '♛', color: '#f0b849', desc: 'Formidable guardian yielding Gold, Rare Draft & Relic.' },
  forge: { label: 'Forge', icon: '♨', color: '#47c995', desc: 'Rest to heal 30% HP or Upgrade a card to +.' },
  merchant: { label: 'Merchant', icon: '◈', color: '#58b8e5', desc: 'Trade Gold for Cards, Relics, or Card Pruning.' },
  event: { label: 'Mystery', icon: '✦', color: '#c486f5', desc: 'Unknown botanical phenomenon with risk & reward.' },
  boss: { label: 'Grand Orrery', icon: '☀', color: '#ff6e54', desc: 'Two-phase sovereign boss that concludes the expedition.' },
});

export function getWingForFloor(floor) {
  if (floor <= 4) return WINGS[0];
  if (floor <= 8) return WINGS[1];
  return WINGS[2];
}

export function generateExpeditionMap(rng) {
  // 12 columns (floors 1..12). Floor 1 has 2 starting rooms, floors 2..10 have 3 lanes,
  // floor 11 has 2 pre-boss Forges, floor 12 converges on the Grand Orrery Boss.
  const floorTemplates = [
    { floor: 1, lanes: [0.32, 0.68], types: ['combat', 'combat'] },
    { floor: 2, lanes: [0.22, 0.5, 0.78], types: ['combat', 'event', 'combat'] },
    { floor: 3, lanes: [0.22, 0.5, 0.78], types: ['merchant', 'combat', 'event'] },
    { floor: 4, lanes: [0.22, 0.5, 0.78], types: ['elite', 'forge', 'elite'] },
    { floor: 5, lanes: [0.22, 0.5, 0.78], types: ['combat', 'combat', 'forge'] },
    { floor: 6, lanes: [0.22, 0.5, 0.78], types: ['event', 'merchant', 'combat'] },
    { floor: 7, lanes: [0.22, 0.5, 0.78], types: ['combat', 'elite', 'event'] },
    { floor: 8, lanes: [0.22, 0.5, 0.78], types: ['forge', 'combat', 'merchant'] },
    { floor: 9, lanes: [0.22, 0.5, 0.78], types: ['elite', 'combat', 'event'] },
    { floor: 10, lanes: [0.22, 0.5, 0.78], types: ['merchant', 'combat', 'combat'] },
    { floor: 11, lanes: [0.34, 0.66], types: ['forge', 'forge'] },
    { floor: 12, lanes: [0.5], types: ['boss'] },
  ];

  const nodes = [];
  const byFloor = new Map();

  for (const tpl of floorTemplates) {
    const shuffledTypes = tpl.floor === 1 || tpl.floor === 11 || tpl.floor === 12
      ? tpl.types.slice()
      : rng.shuffle(tpl.types);
    const list = [];
    for (let i = 0; i < tpl.lanes.length; i += 1) {
      const jitterX = tpl.floor === 1 || tpl.floor === 12 ? 0 : (rng.next() - 0.5) * 0.018;
      const jitterY = tpl.floor === 12 ? 0 : (rng.next() - 0.5) * 0.045;
      const node = {
        id: `f${tpl.floor}_n${i}`,
        floor: tpl.floor,
        lane: i,
        type: shuffledTypes[i],
        nx: (tpl.floor - 1) / 11 + jitterX,
        ny: tpl.lanes[i] + jitterY,
        next: [],
        visited: false,
      };
      nodes.push(node);
      list.push(node);
    }
    byFloor.set(tpl.floor, list);
  }

  // Connect adjacent floors cleanly with guaranteed forward & incoming paths and no ugly crossovers.
  for (let f = 1; f < 12; f += 1) {
    const curr = byFloor.get(f);
    const next = byFloor.get(f + 1);
    const incoming = new Map(next.map((n) => [n.id, 0]));

    for (let i = 0; i < curr.length; i += 1) {
      const src = curr[i];
      const targets = new Set();
      if (curr.length === next.length) {
        targets.add(next[i]);
        if (i > 0 && rng.next() < 0.42) targets.add(next[i - 1]);
        if (i < next.length - 1 && rng.next() < 0.42) targets.add(next[i + 1]);
      } else if (curr.length === 2 && next.length === 3) {
        if (i === 0) {
          targets.add(next[0]);
          targets.add(next[1]);
        } else {
          targets.add(next[1]);
          targets.add(next[2]);
        }
      } else if (curr.length === 3 && next.length === 2) {
        if (i === 0) targets.add(next[0]);
        else if (i === 2) targets.add(next[1]);
        else {
          targets.add(next[0]);
          targets.add(next[1]);
        }
      } else {
        for (const dst of next) targets.add(dst);
      }
      for (const dst of targets) {
        src.next.push(dst.id);
        incoming.set(dst.id, (incoming.get(dst.id) || 0) + 1);
      }
    }

    // Ensure every node on floor f+1 has at least one parent
    for (let j = 0; j < next.length; j += 1) {
      const dst = next[j];
      if ((incoming.get(dst.id) || 0) === 0) {
        const parent = curr[Math.min(curr.length - 1, j)];
        if (!parent.next.includes(dst.id)) parent.next.push(dst.id);
      }
    }
  }

  return {
    nodes,
    byId: Object.fromEntries(nodes.map((n) => [n.id, n])),
    currentNodeId: null,
    visitedIds: [],
  };
}

export function getReachableNodes(map) {
  if (!map.currentNodeId) {
    return map.nodes.filter((n) => n.floor === 1).map((n) => n.id);
  }
  const curr = map.byId[map.currentNodeId];
  return curr ? curr.next.slice() : [];
}

export function advanceMapNode(map, nodeId) {
  const reachable = getReachableNodes(map);
  if (!reachable.includes(nodeId)) return null;
  const node = map.byId[nodeId];
  node.visited = true;
  map.currentNodeId = nodeId;
  map.visitedIds.push(nodeId);
  return node;
}
