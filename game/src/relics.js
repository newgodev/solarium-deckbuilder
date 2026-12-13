// Passive relic catalog and combat/run lifecycle hooks for Solarium.

export const RELIC_CATALOG = Object.freeze({
  brass_sundial: {
    id: 'brass_sundial',
    name: 'Brass Sundial',
    rarity: 'starter',
    glyph: '☀',
    color: '#e5b24c',
    desc: 'Start each combat with +6 Aegis and +1 Resonance.',
  },
  amber_prism: {
    id: 'amber_prism',
    name: 'Amber Prism',
    rarity: 'uncommon',
    glyph: '◆',
    color: '#f29f3d',
    desc: 'Whenever Solar Bloom triggers, deal 5 damage to ALL enemies.',
  },
  pressed_fern: {
    id: 'pressed_fern',
    name: 'Pressed Fern',
    rarity: 'common',
    glyph: '❧',
    color: '#46c183',
    desc: 'Restore 6 HP after every combat victory.',
  },
  mainspring: {
    id: 'mainspring',
    name: 'Mainspring',
    rarity: 'rare',
    glyph: '⚙',
    color: '#5ec7d4',
    desc: 'Gain +1 Energy on Turn 1 of every combat.',
  },
  thorn_brooch: {
    id: 'thorn_brooch',
    name: 'Thorn Brooch',
    rarity: 'common',
    glyph: '✶',
    color: '#d96b6b',
    desc: 'Start each combat with 3 Briar (Thorns).',
  },
  pollen_vial: {
    id: 'pollen_vial',
    name: 'Pollen Vial',
    rarity: 'common',
    glyph: '✦',
    color: '#88d64b',
    desc: 'Start each combat applying 4 Pollen Burn to ALL enemies.',
  },
  gilded_loupe: {
    id: 'gilded_loupe',
    name: 'Gilded Loupe',
    rarity: 'uncommon',
    glyph: '◎',
    color: '#f4ca5c',
    desc: 'Your first Attack each turn deals +4 bonus damage.',
  },
  obsidian_gear: {
    id: 'obsidian_gear',
    name: 'Obsidian Gear',
    rarity: 'uncommon',
    glyph: '❂',
    color: '#b47bf0',
    desc: 'Start each combat with +1 Vigor (+2 if below 50% HP).',
  },
  glasswing_compass: {
    id: 'glasswing_compass',
    name: 'Glasswing Compass',
    rarity: 'common',
    glyph: '✧',
    color: '#52b8e8',
    desc: 'Draw +1 card on Turn 1 and earn +15 bonus Gold per battle.',
  },
  orrery_key: {
    id: 'orrery_key',
    name: 'Orrery Key',
    rarity: 'rare',
    glyph: '⚷',
    color: '#e6b85c',
    desc: 'Whenever you play a Power card, gain +6 Aegis and draw 1 card.',
  },
});

export function rollRelicChoice(rng, ownedIds) {
  const pool = Object.values(RELIC_CATALOG).filter(
    (r) => r.rarity !== 'starter' && !ownedIds.includes(r.id)
  );
  if (pool.length === 0) return null;
  return rng.pick(pool).id;
}

export function applyRelicTriggers(hook, combat, payload = {}) {
  const owned = combat.relics || [];
  const has = (id) => owned.includes(id);

  if (hook === 'combat_start') {
    if (has('brass_sundial')) {
      combat.hero.aegis += 6;
      combat.resonance = Math.min(combat.resonanceMax, combat.resonance + 1);
      combat.logEvent('Brass Sundial grants +6 Aegis & +1 Resonance.');
    }
    if (has('mainspring')) {
      combat.energy += 1;
      combat.logEvent('Mainspring grants +1 Turn 1 Energy.');
    }
    if (has('thorn_brooch')) {
      combat.hero.statuses.briar = (combat.hero.statuses.briar || 0) + 3;
      combat.logEvent('Thorn Brooch grants 3 Briar.');
    }
    if (has('pollen_vial')) {
      for (const e of combat.enemies) {
        if (e.hp > 0) e.statuses.burn = (e.statuses.burn || 0) + 4;
      }
      combat.logEvent('Pollen Vial coats all foes in 4 Pollen Burn.');
    }
    if (has('obsidian_gear')) {
      const gain = combat.hero.hp <= combat.hero.maxHp * 0.5 ? 2 : 1;
      combat.hero.statuses.vigor = (combat.hero.statuses.vigor || 0) + gain;
      combat.logEvent(`Obsidian Gear grants +${gain} Vigor.`);
    }
    if (has('glasswing_compass')) {
      combat.drawCards(1);
      combat.logEvent('Glasswing Compass draws +1 opening card.');
    }
  } else if (hook === 'solar_bloom') {
    if (has('amber_prism')) {
      for (const e of combat.enemies) {
        if (e.hp > 0) {
          combat.dealDirectDamageToEnemy(e, 5, 'prism');
        }
      }
      combat.logEvent('Amber Prism flashes for 5 damage to all foes!');
    }
  } else if (hook === 'power_played') {
    if (has('orrery_key')) {
      combat.hero.aegis += 6;
      combat.drawCards(1);
      combat.logEvent('Orrery Key grants +6 Aegis and draws 1 card.');
    }
  } else if (hook === 'combat_victory') {
    if (has('pressed_fern') && payload.run) {
      payload.run.healHero(6);
    }
  }
}
