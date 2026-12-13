// Interactive Conservatory Mystery Events with meaningful risk/reward choices.

import { createCardInstance, upgradeCard } from './cards.js';
import { rollRelicChoice } from './relics.js';

export const MYSTERY_EVENTS = Object.freeze([
  {
    id: 'sunken_greenhouse',
    title: 'The Sunken Greenhouse',
    glyph: '🌿',
    prompt: 'Beneath a cracked glass skylight, a golden nectar fountain hums beside a chest of antique gears.',
    choices: [
      {
        id: 'drink_nectar',
        label: 'Drink the Golden Nectar',
        hint: 'Restore +18 HP and gain +4 Max HP.',
        apply(run) {
          run.hero.maxHp += 4;
          run.healHero(18);
          return 'Warmth floods your veins: +4 Max HP and +18 HP restored.';
        },
      },
      {
        id: 'salvage_gears',
        label: 'Salvage the Clockwork Cache',
        hint: 'Gain +75 Gold and add Chrono Cog to your deck.',
        apply(run) {
          run.gold += 75;
          run.deck.push(createCardInstance('chrono_cog', false));
          return 'You recover 75 Gold and a gleaming Chrono Cog.';
        },
      },
      {
        id: 'temper_blade',
        label: 'Temper a Card in Steam',
        hint: 'Upgrade a random un-upgraded card to +.',
        apply(run) {
          const candidates = run.deck.filter((c) => !c.upgraded);
          if (candidates.length > 0) {
            const pick = run.rng.pick(candidates);
            upgradeCard(pick);
            return `Upgraded ${pick.id.replace(/_/g, ' ')} to +!`;
          }
          run.gold += 45;
          return 'Every card is already forged; you pocket 45 Gold instead.';
        },
      },
    ],
  },
  {
    id: 'astronomers_mirror',
    title: 'Astronomer’s Prism Mirror',
    glyph: '◈',
    prompt: 'A tall brass mirror reflects your deck in twin gold beams, offering an exchange of essence.',
    choices: [
      {
        id: 'claim_relic',
        label: 'Reach Through the Glass',
        hint: 'Lose 9 HP to obtain a random Conservatory Relic.',
        apply(run) {
          run.hero.hp = Math.max(1, run.hero.hp - 9);
          const relicId = rollRelicChoice(run.rng, run.relics);
          if (relicId) {
            run.relics.push(relicId);
            return `The mirror cuts for 9 HP, yielding a rare relic (${relicId.replace(/_/g, ' ')})!`;
          }
          run.gold += 80;
          return 'You claim 80 Gold from the prism vault (-9 HP).';
        },
      },
      {
        id: 'prune_starter',
        label: 'Burn Away Dross',
        hint: 'Remove one starter Pruning Slash or Glass Ward from your deck.',
        apply(run) {
          const idx = run.deck.findIndex((c) => c.id === 'pruning_slash' || c.id === 'glass_ward');
          if (idx >= 0) {
            const removed = run.deck.splice(idx, 1)[0];
            return `Pruned ${removed.id.replace(/_/g, ' ')} — your deck cycles sharper!`;
          }
          run.healHero(10);
          return 'No starter cards left; you rest and restore 10 HP.';
        },
      },
      {
        id: 'take_prism_lens',
        label: 'Capture the Refraction',
        hint: 'Add Prism Lens (Echo ×2) to your deck.',
        apply(run) {
          run.deck.push(createCardInstance('prism_lens', false));
          return 'Prism Lens joins your deck!';
        },
      },
    ],
  },
  {
    id: 'clockwork_apiary',
    title: 'The Clockwork Apiary',
    glyph: '⬡',
    prompt: 'Thousands of brass honeybees hum inside crystal combs dripping with incandescent pollen.',
    choices: [
      {
        id: 'harvest_amber',
        label: 'Harvest Radiant Comb',
        hint: 'Gain +90 Gold, take 6 damage from defending wasps.',
        apply(run) {
          run.gold += 90;
          run.hero.hp = Math.max(1, run.hero.hp - 6);
          return 'You haul away 90 Gold while brushing off 6 sting damage.';
        },
      },
      {
        id: 'bottle_catalyst',
        label: 'Bottle Catalyst Dew',
        hint: 'Add Catalyst Dew+ (Triple Burn) to your deck.',
        apply(run) {
          run.deck.push(createCardInstance('catalyst_dew', true));
          return 'You seal Catalyst Dew+ into your satchel!';
        },
      },
      {
        id: 'rest_quietly',
        label: 'Mend Cloak in Silence',
        hint: 'Heal +14 HP safely.',
        apply(run) {
          run.healHero(14);
          return 'A peaceful pause restores +14 HP.';
        },
      },
    ],
  },
  {
    id: 'cracked_astrolabe',
    title: 'The Cracked Astrolabe',
    glyph: '☀',
    prompt: 'An ancient solar dial spins erratically on a marble plinth, showering bronze sparks.',
    choices: [
      {
        id: 'calibrate',
        label: 'Calibrate the Zenith Ring',
        hint: 'Add Helios Lance+ to your deck and gain +40 Gold.',
        apply(run) {
          run.deck.push(createCardInstance('helios_lance', true));
          run.gold += 40;
          return 'The rings lock with a chime: Helios Lance+ & +40 Gold!';
        },
      },
      {
        id: 'absorb_warmth',
        label: 'Absorb Stored Sunfire',
        hint: 'Gain +6 Max HP and heal +12 HP.',
        apply(run) {
          run.hero.maxHp += 6;
          run.healHero(12);
          return 'Solar warmth reinforces you: +6 Max HP and +12 HP.';
        },
      },
    ],
  },
]);

export function rollMysteryEvent(rng, seenEventIds = []) {
  const fresh = MYSTERY_EVENTS.filter((ev) => !seenEventIds.includes(ev.id));
  const pool = fresh.length > 0 ? fresh : MYSTERY_EVENTS;
  return rng.pick(pool);
}

export function resolveEventChoice(run, eventDef, choiceId) {
  const choice = eventDef.choices.find((c) => c.id === choiceId);
  if (!choice) return 'Nothing happens.';
  return choice.apply(run);
}
