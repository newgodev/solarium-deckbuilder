// Enemy archetypes, multi-phase Grand Orrery boss, encounter tables, and deterministic intent planning.

export const ENEMY_ARCHETYPES = Object.freeze({
  clockwork_beetle: {
    id: 'clockwork_beetle',
    name: 'Brass Scarab',
    sprite: 'scarab',
    hpRange: [28, 33],
    pattern: [
      { kind: 'attack', dmg: 8, label: 'Mandible Snap' },
      { kind: 'guard_buff', aegis: 7, vigor: 1, label: 'Carapace Wind' },
      { kind: 'attack', dmg: 10, label: 'Charging Ram' },
    ],
  },
  spore_automaton: {
    id: 'spore_automaton',
    name: 'Spore Automaton',
    sprite: 'automaton',
    hpRange: [30, 36],
    pattern: [
      { kind: 'attack_debuff', dmg: 6, wilt: 1, label: 'Soporific Vent' },
      { kind: 'attack', dmg: 9, label: 'Piston Slam' },
      { kind: 'guard', aegis: 9, label: 'Glass Seal' },
    ],
  },
  brass_mantis: {
    id: 'brass_mantis',
    name: 'Brass Mantis',
    sprite: 'mantis',
    hpRange: [34, 40],
    pattern: [
      { kind: 'multi', dmg: 4, hits: 2, label: 'Twin Scythes' },
      { kind: 'buff', vigor: 2, label: 'Hone Blades' },
      { kind: 'attack', dmg: 12, label: 'Reaping Arc' },
    ],
  },
  gilded_wasp: {
    id: 'gilded_wasp',
    name: 'Gilded Wasp',
    sprite: 'wasp',
    hpRange: [24, 29],
    pattern: [
      { kind: 'attack_debuff', dmg: 5, shatter: 1, label: 'Barbed Sting' },
      { kind: 'multi', dmg: 4, hits: 2, label: 'Swarm Dart' },
    ],
  },
  thorn_golem: {
    id: 'thorn_golem',
    name: 'Thorn Golem',
    sprite: 'golem',
    hpRange: [48, 55],
    startBriar: 2,
    pattern: [
      { kind: 'guard_attack', dmg: 9, aegis: 8, label: 'Rooted Swing' },
      { kind: 'attack', dmg: 15, label: 'Bramble Crush' },
      { kind: 'guard_buff', aegis: 12, vigor: 2, label: 'Overgrowth' },
    ],
  },
  prism_hornet: {
    id: 'prism_hornet',
    name: 'Prism Hornet',
    sprite: 'hornet',
    hpRange: [32, 38],
    pattern: [
      { kind: 'attack', dmg: 11, label: 'Refracted Lance' },
      { kind: 'debuff_guard', aegis: 8, shatter: 2, label: 'Glare Prism' },
      { kind: 'multi', dmg: 5, hits: 2, label: 'Sunburst Volley' },
    ],
  },
  astrolabe_warden: {
    id: 'astrolabe_warden',
    name: 'Astrolabe Warden',
    sprite: 'warden',
    hpRange: [54, 62],
    pattern: [
      { kind: 'guard_attack', dmg: 11, aegis: 10, label: 'Orbital Sweep' },
      { kind: 'attack_debuff', dmg: 9, wilt: 2, label: 'Gravity Well' },
      { kind: 'attack', dmg: 17, label: 'Meridian Cleave' },
    ],
  },
  // Elites
  briar_stag: {
    id: 'briar_stag',
    name: 'Vitrified Stag',
    sprite: 'stag',
    isElite: true,
    hpRange: [64, 70],
    startBriar: 2,
    pattern: [
      { kind: 'attack', dmg: 13, label: 'Crystal Antlers' },
      { kind: 'guard_buff', aegis: 12, vigor: 2, label: 'Glass Crown' },
      { kind: 'multi', dmg: 6, hits: 2, label: 'Trampling Charge' },
      { kind: 'attack_debuff', dmg: 10, shatter: 2, label: 'Shatter Gore' },
    ],
  },
  orchid_sentinel: {
    id: 'orchid_sentinel',
    name: 'Orchid Sentinel',
    sprite: 'orchid',
    isElite: true,
    hpRange: [76, 84],
    pattern: [
      { kind: 'attack_debuff', dmg: 11, wilt: 2, label: 'Nectar Bind' },
      { kind: 'multi', dmg: 6, hits: 3, label: 'Petal Barrage' },
      { kind: 'guard_buff', aegis: 14, vigor: 2, label: 'Solar Calyx' },
      { kind: 'attack', dmg: 19, label: 'Zenith Snap' },
    ],
  },
});

export const BOSS_ARCHETYPES = Object.freeze({
  grand_orrery: {
    id: 'grand_orrery',
    name: 'The Grand Orrery',
    subtitle: 'Heart of the Conservatory',
    sprite: 'orrery_boss',
    isBoss: true,
    hpRange: [152, 152],
    phase1: [
      { kind: 'guard_attack', dmg: 14, aegis: 14, label: 'Brass Alignment' },
      { kind: 'multi', dmg: 7, hits: 2, label: 'Twin Pendulums' },
      { kind: 'attack_debuff', dmg: 13, shatter: 2, label: 'Eclipse Shadow' },
      { kind: 'charge_attack', dmg: 23, label: 'Solstice Beam' },
    ],
    phase2: [
      { kind: 'charge_attack', dmg: 25, label: 'Overbloom Flare' },
      { kind: 'multi', dmg: 8, hits: 3, label: 'Orbital Barrage' },
      { kind: 'guard_buff', aegis: 18, vigor: 2, label: 'Zenith Shell' },
      { kind: 'attack_debuff', dmg: 18, wilt: 2, label: 'Gravity Collapse' },
    ],
  },
});

let nextEnemyUid = 1;

export function spawnEnemyInstance(archetype, rng, floorScale = 1) {
  const baseHp = rng.int(archetype.hpRange[0], archetype.hpRange[1]);
  const maxHp = Math.round(baseHp * floorScale);
  const enemy = {
    uid: `e${nextEnemyUid++}`,
    id: archetype.id,
    name: archetype.name,
    subtitle: archetype.subtitle || '',
    sprite: archetype.sprite,
    isElite: Boolean(archetype.isElite),
    isBoss: Boolean(archetype.isBoss),
    phase: 1,
    maxHp,
    hp: maxHp,
    aegis: 0,
    statuses: {
      shatter: 0,
      wilt: 0,
      burn: 0,
      briar: archetype.startBriar || 0,
      vigor: 0,
    },
    turnIndex: 0,
    intent: null,
    hitFlash: 0,
    lunge: 0,
    shake: 0,
  };
  enemy.intent = rollEnemyIntent(enemy);
  return enemy;
}

export function rollEnemyIntent(enemy) {
  if (enemy.isBoss) {
    const def = BOSS_ARCHETYPES[enemy.id];
    const table = enemy.phase === 2 ? def.phase2 : def.phase1;
    const raw = table[enemy.turnIndex % table.length];
    return { ...raw };
  }
  const def = ENEMY_ARCHETYPES[enemy.id];
  const raw = def.pattern[enemy.turnIndex % def.pattern.length];
  return { ...raw };
}

export function computeEnemyIntentDamage(enemy, hero) {
  if (!enemy.intent || !enemy.intent.dmg) return 0;
  let dmg = enemy.intent.dmg + (enemy.statuses.vigor || 0);
  if (enemy.statuses.wilt > 0) dmg = Math.floor(dmg * 0.75);
  if (hero?.statuses?.shatter > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function createEncounter(nodeType, floor, rng) {
  if (nodeType === 'boss') {
    return [spawnEnemyInstance(BOSS_ARCHETYPES.grand_orrery, rng, 1)];
  }
  if (nodeType === 'elite') {
    if (floor <= 5) {
      return [spawnEnemyInstance(ENEMY_ARCHETYPES.briar_stag, rng, 1)];
    }
    return [spawnEnemyInstance(ENEMY_ARCHETYPES.orchid_sentinel, rng, 1)];
  }

  // Regular combat encounters scaled by Conservatory Wing
  if (floor <= 2) {
    const pools = [
      ['clockwork_beetle'],
      ['spore_automaton'],
      ['clockwork_beetle', 'gilded_wasp'],
    ];
    const pack = rng.pick(pools);
    return pack.map((id) => spawnEnemyInstance(ENEMY_ARCHETYPES[id], rng, 0.92));
  }
  if (floor <= 5) {
    const pools = [
      ['brass_mantis', 'spore_automaton'],
      ['brass_mantis', 'gilded_wasp'],
      ['spore_automaton', 'clockwork_beetle'],
    ];
    const pack = rng.pick(pools);
    return pack.map((id) => spawnEnemyInstance(ENEMY_ARCHETYPES[id], rng, 1.08));
  }
  if (floor <= 8) {
    const pools = [
      ['prism_hornet', 'gilded_wasp'],
      ['thorn_golem', 'spore_automaton'],
      ['brass_mantis', 'prism_hornet'],
    ];
    const pack = rng.pick(pools);
    return pack.map((id) => spawnEnemyInstance(ENEMY_ARCHETYPES[id], rng, 1.18));
  }
  const latePools = [
    ['astrolabe_warden', 'gilded_wasp'],
    ['thorn_golem', 'prism_hornet'],
    ['astrolabe_warden', 'brass_mantis'],
  ];
  const pack = rng.pick(latePools);
  return pack.map((id) => spawnEnemyInstance(ENEMY_ARCHETYPES[id], rng, 1.26));
}
