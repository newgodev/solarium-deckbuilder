// Card catalog, starter deck, upgrade transforms, and live damage/effect preview for Solarium.

export const CARD_TYPES = Object.freeze({ ATTACK: 'attack', SKILL: 'skill', POWER: 'power' });
export const CARD_RARITIES = Object.freeze({ STARTER: 'starter', COMMON: 'common', UNCOMMON: 'uncommon', RARE: 'rare' });

const def = (id, name, type, rarity, target, art, base, plus) => [id, { id, name, type, rarity, target, art, base, plus }];

export const CARD_CATALOG = Object.freeze(Object.fromEntries([
  def('pruning_slash', 'Pruning Slash', 'attack', 'starter', 'enemy', 'shears', { cost: 1, damage: 6 }, { cost: 1, damage: 9 }),
  def('glass_ward', 'Glass Ward', 'skill', 'starter', 'self', 'pane', { cost: 1, aegis: 5 }, { cost: 1, aegis: 8 }),
  def('briar_lash', 'Briar Lash', 'attack', 'starter', 'enemy', 'vine', { cost: 1, damage: 5, shatter: 2 }, { cost: 1, damage: 8, shatter: 3 }),
  def('pollen_mist', 'Pollen Mist', 'skill', 'starter', 'all', 'spore', { cost: 1, aegis: 4, burnAll: 3 }, { cost: 1, aegis: 6, burnAll: 5 }),
  def('thorn_wall', 'Thorn Wall', 'skill', 'common', 'self', 'thorn', { cost: 1, aegis: 7, briar: 2 }, { cost: 1, aegis: 10, briar: 3 }),
  def('ironwood_slam', 'Ironwood Slam', 'attack', 'uncommon', 'enemy', 'hammer', { cost: 1, damageFromAegis: true }, { cost: 0, damageFromAegis: true }),
  def('vaulted_dome', 'Vaulted Dome', 'skill', 'common', 'self', 'dome', { cost: 2, aegis: 14 }, { cost: 2, aegis: 19 }),
  def('rooted_bastion', 'Rooted Bastion', 'power', 'uncommon', 'self', 'roots', { cost: 1, powerAegisPerTurn: 4 }, { cost: 1, powerAegisPerTurn: 6 }),
  def('bramble_crown', 'Bramble Crown', 'power', 'rare', 'self', 'crown', { cost: 2, aegis: 6, briar: 4 }, { cost: 2, aegis: 10, briar: 6 }),
  def('mirror_shard', 'Mirror Shard', 'skill', 'common', 'enemy', 'prism', { cost: 1, aegis: 6, wilt: 2 }, { cost: 1, aegis: 9, wilt: 3 }),
  def('aegis_pulse', 'Aegis Pulse', 'attack', 'uncommon', 'all', 'pulse', { cost: 2, aegis: 9, damageAll: 9 }, { cost: 2, aegis: 13, damageAll: 13 }),
  def('spore_dart', 'Spore Dart', 'attack', 'common', 'enemy', 'dart', { cost: 0, damage: 3, burn: 3 }, { cost: 0, damage: 5, burn: 4 }),
  def('nectar_fumes', 'Nectar Fumes', 'skill', 'common', 'all', 'flask', { cost: 1, burnAll: 5, wiltAll: 1 }, { cost: 1, burnAll: 8, wiltAll: 2 }),
  def('catalyst_dew', 'Catalyst Dew', 'skill', 'rare', 'enemy', 'drop', { cost: 1, burnMult: 2, exhaust: true }, { cost: 1, burnMult: 3, exhaust: true }),
  def('sunscorch_flask', 'Sunscorch Flask', 'attack', 'uncommon', 'enemy', 'sunflask', { cost: 2, damage: 10, burn: 6 }, { cost: 2, damage: 14, burn: 9 }),
  def('wilt_spores', 'Wilt Spores', 'skill', 'common', 'all', 'mist', { cost: 1, wiltAll: 2, draw: 1 }, { cost: 1, wiltAll: 3, draw: 2 }),
  def('blazing_canopy', 'Blazing Canopy', 'power', 'uncommon', 'self', 'canopy', { cost: 1, powerBurnBonus: 2 }, { cost: 1, powerBurnBonus: 3 }),
  def('cinder_bloom', 'Solar Detonate', 'attack', 'uncommon', 'enemy', 'nova', { cost: 2, damage: 8, damagePerBurn: 2 }, { cost: 2, damage: 11, damagePerBurn: 3 }),
  def('sunbeam_dart', 'Sunbeam Dart', 'attack', 'common', 'enemy', 'ray', { cost: 0, damage: 4, extraResonance: 1 }, { cost: 0, damage: 7, extraResonance: 1 }),
  def('prism_lens', 'Prism Lens', 'skill', 'rare', 'self', 'lens', { cost: 1, draw: 2, echo: 1 }, { cost: 1, draw: 3, echo: 1 }),
  def('chrono_cog', 'Chrono Cog', 'skill', 'uncommon', 'self', 'cog', { cost: 0, gainEnergy: 1, draw: 1, exhaust: true }, { cost: 0, gainEnergy: 2, draw: 1, exhaust: true }),
  def('solar_flourish', 'Solar Flourish', 'attack', 'common', 'enemy', 'blades', { cost: 1, damage: 4, hits: 3 }, { cost: 1, damage: 6, hits: 3 }),
  def('shatter_fang', 'Shatter Fang', 'attack', 'uncommon', 'enemy', 'fang', { cost: 2, damage: 14, shatter: 2 }, { cost: 2, damage: 19, shatter: 3 }),
  def('gilded_shears', 'Gilded Shears', 'attack', 'common', 'enemy', 'goldshears', { cost: 1, damage: 8, ifShatterEnergy: 1, ifShatterDraw: 1 }, { cost: 1, damage: 11, ifShatterEnergy: 1, ifShatterDraw: 1 }),
  def('brass_overclock', 'Brass Overclock', 'power', 'uncommon', 'self', 'gear', { cost: 1, vigor: 2 }, { cost: 1, vigor: 3 }),
  def('pendulum_sweep', 'Pendulum Sweep', 'attack', 'common', 'all', 'pendulum', { cost: 1, damageAll: 7 }, { cost: 1, damageAll: 10 }),
  def('helios_lance', 'Helios Lance', 'attack', 'rare', 'enemy', 'lance', { cost: 2, damage: 18, bloomDiscount: 1 }, { cost: 2, damage: 24, bloomDiscount: 1 }),
  def('pressed_petal', 'Pressed Petal', 'skill', 'common', 'self', 'petal', { cost: 0, aegis: 4, draw: 1, exhaust: true }, { cost: 0, aegis: 7, draw: 1, exhaust: true }),
  def('astrolabe_spin', 'Astrolabe Spin', 'skill', 'uncommon', 'self', 'astrolabe', { cost: 1, draw: 3, aegis: 4 }, { cost: 1, draw: 4, aegis: 6 }),
  def('zenith_nova', 'Zenith Nova', 'attack', 'rare', 'all', 'sunburst', { cost: 3, damageAll: 15, shatterAll: 2, burnAll: 4 }, { cost: 3, damageAll: 21, shatterAll: 3, burnAll: 6 }),
  def('verdant_mend', 'Verdant Mend', 'skill', 'uncommon', 'self', 'leaf', { cost: 1, heal: 6, aegis: 5, exhaust: true }, { cost: 1, heal: 9, aegis: 8, exhaust: true }),
  def('clockwork_reflex', 'Clockwork Reflex', 'skill', 'common', 'self', 'spring', { cost: 1, aegis: 7, draw: 2 }, { cost: 1, aegis: 10, draw: 2 }),
  def('sovereign_sun', 'Sovereign Sun', 'power', 'rare', 'self', 'sun', { cost: 2, powerEnergyPerTurn: 1, vigor: 1 }, { cost: 2, powerEnergyPerTurn: 1, vigor: 2 }),
]));

export const STARTER_DECK_IDS = Object.freeze([
  'pruning_slash', 'pruning_slash', 'pruning_slash', 'pruning_slash',
  'glass_ward', 'glass_ward', 'glass_ward', 'glass_ward', 'briar_lash', 'pollen_mist',
]);

let nextCardUid = 1;
export function resetCardUidCounter() { nextCardUid = 1; }

export function createCardInstance(cardId, upgraded = false) {
  const cardDef = CARD_CATALOG[cardId];
  if (!cardDef) throw new Error(`Unknown card id: ${cardId}`);
  return { uid: `c${nextCardUid++}`, id: cardDef.id, upgraded: Boolean(upgraded), tempCostDelta: 0 };
}

export function getCardSpec(card) {
  const cardDef = CARD_CATALOG[card.id];
  return { def: cardDef, stats: card.upgraded ? cardDef.plus : cardDef.base };
}

export function getCardCost(card, combatState = null) {
  const { stats } = getCardSpec(card);
  let cost = stats.cost + (card.tempCostDelta || 0);
  if (stats.bloomDiscount && combatState && combatState.bloomsThisTurn > 0) cost -= stats.bloomDiscount;
  return Math.max(0, cost);
}

export function upgradeCard(card) { card.upgraded = true; return card; }
export function getCardTitle(card) { const d = CARD_CATALOG[card.id]; return card.upgraded ? `${d.name}+` : d.name; }

export function computeDamageValue(baseDmg, hero, enemy, combatState = null) {
  let dmg = baseDmg + (hero?.statuses?.vigor || 0);
  if (combatState && combatState.attacksPlayedThisTurn === 0 && combatState.hasRelic?.('gilded_loupe')) dmg += 4;
  if (hero?.statuses?.wilt > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy?.statuses?.shatter > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function computeCardPreview(card, hero = null, enemy = null, combatState = null) {
  const { stats } = getCardSpec(card);
  const parts = [];
  if (stats.damageFromAegis) {
    const val = hero ? computeDamageValue(hero.aegis, hero, enemy, combatState) : null;
    parts.push(val !== null ? `Deal ${val} dmg (=Aegis)` : 'Deal dmg = your Aegis');
  } else if (stats.damage) {
    const base = stats.damage + (stats.damagePerBurn && enemy ? (enemy.statuses.burn || 0) * stats.damagePerBurn : 0);
    const val = hero ? computeDamageValue(base, hero, enemy, combatState) : base;
    if (stats.hits > 1) parts.push(`Deal ${val}×${stats.hits} dmg`);
    else if (stats.damagePerBurn && !enemy) parts.push(`Deal ${val} +${stats.damagePerBurn}/Burn`);
    else parts.push(`Deal ${val} dmg`);
  }
  if (stats.damageAll) parts.push(`Deal ${hero ? computeDamageValue(stats.damageAll, hero, enemy, combatState) : stats.damageAll} to ALL`);
  if (stats.aegis) parts.push(`Gain ${stats.aegis} Aegis`);
  if (stats.briar) parts.push(`Gain ${stats.briar} Briar`);
  if (stats.vigor) parts.push(`Gain ${stats.vigor} Vigor`);
  if (stats.shatter) parts.push(`Apply ${stats.shatter} Shatter`);
  if (stats.shatterAll) parts.push(`All: ${stats.shatterAll} Shatter`);
  if (stats.wilt) parts.push(`Apply ${stats.wilt} Wilt`);
  if (stats.wiltAll) parts.push(`All: ${stats.wiltAll} Wilt`);
  if (stats.burn) parts.push(`Apply ${stats.burn} Burn`);
  if (stats.burnAll) parts.push(`All: ${stats.burnAll} Burn`);
  if (stats.burnMult) parts.push(stats.burnMult === 2 ? 'Double Burn' : 'Triple Burn');
  if (stats.ifShatterEnergy) parts.push('If Shattered: +1E, Draw 1');
  if (stats.gainEnergy) parts.push(`Gain +${stats.gainEnergy} Energy`);
  if (stats.draw) parts.push(`Draw ${stats.draw}`);
  if (stats.echo) parts.push('Next card Echoes ×2');
  if (stats.extraResonance) parts.push('+1 Resonance');
  if (stats.bloomDiscount) parts.push('-1E after Bloom');
  if (stats.heal) parts.push(`Heal ${stats.heal} HP`);
  if (stats.powerAegisPerTurn) parts.push(`Turn start: +${stats.powerAegisPerTurn} Aegis`);
  if (stats.powerBurnBonus) parts.push(`Burn applied +${stats.powerBurnBonus}`);
  if (stats.powerEnergyPerTurn) parts.push('Turn start: +1 Energy');
  if (stats.exhaust) parts.push('Exhaust');
  return parts.join('. ');
}

export function getDraftPoolByRarity(rarity) {
  return Object.values(CARD_CATALOG).filter((c) => c.rarity === rarity);
}

export function rollCardRewardChoices(rng, count = 3, boostRare = false) {
  const commons = getDraftPoolByRarity('common');
  const uncommons = getDraftPoolByRarity('uncommon');
  const rares = getDraftPoolByRarity('rare');
  const picked = new Set();
  const out = [];
  for (let i = 0; i < count; i += 1) {
    for (let tries = 0; tries < 20; tries += 1) {
      const roll = rng.next();
      const pool = boostRare ? (roll < 0.42 ? rares : roll < 0.85 ? uncommons : commons) : (roll < 0.16 ? rares : roll < 0.56 ? uncommons : commons);
      const chosen = rng.pick(pool);
      if (chosen && !picked.has(chosen.id)) {
        picked.add(chosen.id);
        out.push(createCardInstance(chosen.id, false));
        break;
      }
    }
  }
  return out;
}
