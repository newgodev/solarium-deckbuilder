// Top-level RunState machine: expedition progression, rewards, Forge, Merchant, Events,
// Victory/Defeat ledger, and deterministic real-engine showcase runner for screenshots & tests.

import {
  CARD_CATALOG,
  STARTER_DECK_IDS,
  createCardInstance,
  resetCardUidCounter,
  rollCardRewardChoices,
  upgradeCard,
} from './cards.js';
import { CombatEngine } from './combat.js';
import { createEncounter } from './enemies.js';
import { resolveEventChoice, rollMysteryEvent } from './events.js';
import { advanceMapNode, generateExpeditionMap, getReachableNodes, getWingForFloor } from './map.js';
import { RELIC_CATALOG, applyRelicTriggers, rollRelicChoice } from './relics.js';
import { SeededRng, hashSeed } from './rng.js';

export const SCREENS = Object.freeze({
  TITLE: 'title',
  MAP: 'map',
  COMBAT: 'combat',
  REWARD: 'reward',
  FORGE: 'forge',
  MERCHANT: 'merchant',
  EVENT: 'event',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
});

export class RunState {
  constructor(seed = 77, onCombatEvent = null) {
    this.onCombatEvent = onCombatEvent;
    this.startNewRun(seed);
  }

  startNewRun(seed = 77) {
    resetCardUidCounter();
    this.seed = hashSeed(seed) % 999999 || 77;
    this.rng = new SeededRng(this.seed);
    this.screen = SCREENS.TITLE;

    this.hero = {
      name: 'The Conservatory Keeper',
      maxHp: 74,
      hp: 74,
    };
    this.gold = 95;
    this.deck = STARTER_DECK_IDS.map((id) => createCardInstance(id, false));
    this.relics = ['brass_sundial'];
    this.map = generateExpeditionMap(this.rng.fork('map'));
    this.floor = 0;

    this.combat = null;
    this.reward = null;
    this.merchant = null;
    this.activeEvent = null;
    this.eventResult = null;
    this.seenEvents = [];
    this.forgeDone = false;

    this.stats = {
      combatsWon: 0,
      elitesWon: 0,
      turnsTaken: 0,
      cardsPlayed: 0,
      solarBlooms: 0,
      damageDealt: 0,
      peakCombo: 0,
    };
  }

  beginExpedition() {
    this.screen = SCREENS.MAP;
  }

  healHero(amount) {
    const prev = this.hero.hp;
    this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + Math.max(0, Math.floor(amount)));
    return this.hero.hp - prev;
  }

  getWing() {
    return getWingForFloor(Math.max(1, this.floor));
  }

  getReachableNodeIds() {
    return getReachableNodes(this.map);
  }

  enterNode(nodeId) {
    const node = advanceMapNode(this.map, nodeId);
    if (!node) return false;
    this.floor = node.floor;
    const nodeRng = this.rng.fork(`floor_${node.floor}_${node.id}`);

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const enemies = createEncounter(node.type, node.floor, nodeRng);
      this.combat = new CombatEngine({
        hero: this.hero,
        deck: this.deck,
        relics: this.relics,
        enemies,
        rng: nodeRng.fork('combat'),
        floor: node.floor,
        nodeType: node.type,
        onEvent: (ev) => {
          if (ev.type === 'card_played') this.stats.cardsPlayed += 1;
          if (ev.type === 'solar_bloom') this.stats.solarBlooms += 1;
          if (ev.type === 'combat_end') this.handleCombatEnded(ev.outcome);
          if (typeof this.onCombatEvent === 'function') this.onCombatEvent(ev);
        },
      });
      this.screen = SCREENS.COMBAT;
      return true;
    }

    if (node.type === 'forge') {
      this.forgeDone = false;
      this.screen = SCREENS.FORGE;
      return true;
    }

    if (node.type === 'merchant') {
      this.merchant = this.buildMerchantStock(nodeRng);
      this.screen = SCREENS.MERCHANT;
      return true;
    }

    if (node.type === 'event') {
      this.activeEvent = rollMysteryEvent(nodeRng, this.seenEvents);
      this.seenEvents.push(this.activeEvent.id);
      this.eventResult = null;
      this.screen = SCREENS.EVENT;
      return true;
    }

    return false;
  }

  handleCombatEnded(outcome) {
    if (!this.combat) return;
    this.hero.hp = this.combat.hero.hp;
    this.stats.turnsTaken += this.combat.turn;
    this.stats.damageDealt += this.combat.totalDamageDealt;
    if (this.combat.peakComboTurn > this.stats.peakCombo) {
      this.stats.peakCombo = this.combat.peakComboTurn;
    }

    if (outcome === 'defeat') {
      this.screen = SCREENS.DEFEAT;
      return;
    }

    this.stats.combatsWon += 1;
    if (this.combat.nodeType === 'elite') this.stats.elitesWon += 1;
    applyRelicTriggers('combat_victory', this.combat, { run: this });

    if (this.combat.nodeType === 'boss') {
      this.screen = SCREENS.VICTORY;
      return;
    }

    const rRng = this.rng.fork(`reward_${this.floor}`);
    const baseGold = this.combat.nodeType === 'elite' ? rRng.int(44, 58) : rRng.int(22, 34);
    const bonusGold = this.relics.includes('glasswing_compass') ? 15 : 0;
    const goldGain = baseGold + bonusGold;
    this.gold += goldGain;

    const relicId = this.combat.nodeType === 'elite' ? rollRelicChoice(rRng, this.relics) : null;
    if (relicId) this.relics.push(relicId);

    this.reward = {
      gold: goldGain,
      relicId,
      cards: rollCardRewardChoices(rRng, 3, this.combat.nodeType === 'elite'),
      picked: false,
    };
    this.screen = SCREENS.REWARD;
  }

  pickRewardCard(cardUid) {
    if (!this.reward || this.reward.picked) return false;
    const card = this.reward.cards.find((c) => c.uid === cardUid);
    if (!card) return false;
    this.deck.push(card);
    this.reward.picked = true;
    this.combat = null;
    this.screen = SCREENS.MAP;
    return true;
  }

  skipRewardCard() {
    if (!this.reward) return false;
    this.reward.picked = true;
    this.combat = null;
    this.screen = SCREENS.MAP;
    return true;
  }

  forgeRest() {
    if (this.screen !== SCREENS.FORGE || this.forgeDone) return 0;
    const amount = Math.round(this.hero.maxHp * 0.3);
    const healed = this.healHero(amount);
    this.forgeDone = true;
    this.screen = SCREENS.MAP;
    return healed;
  }

  forgeUpgradeCard(cardUid) {
    if (this.screen !== SCREENS.FORGE || this.forgeDone) return false;
    const card = this.deck.find((c) => c.uid === cardUid && !c.upgraded);
    if (!card) return false;
    upgradeCard(card);
    this.forgeDone = true;
    this.screen = SCREENS.MAP;
    return true;
  }

  buildMerchantStock(rng) {
    const cards = rollCardRewardChoices(rng, 5, false).map((card) => {
      const def = CARD_CATALOG[card.id];
      const price = def.rarity === 'rare' ? 115 : def.rarity === 'uncommon' ? 75 : 48;
      return { card, price, sold: false };
    });

    const relics = [];
    const taken = this.relics.slice();
    for (let i = 0; i < 2; i += 1) {
      const rid = rollRelicChoice(rng, taken);
      if (rid) {
        taken.push(rid);
        const r = RELIC_CATALOG[rid];
        const price = r.rarity === 'rare' ? 145 : r.rarity === 'uncommon' ? 115 : 90;
        relics.push({ relicId: rid, price, sold: false });
      }
    }

    return {
      cards,
      relics,
      pruneCost: 60,
      pruned: false,
    };
  }

  buyShopCard(index) {
    if (this.screen !== SCREENS.MERCHANT || !this.merchant) return false;
    const item = this.merchant.cards[index];
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.deck.push(item.card);
    return true;
  }

  buyShopRelic(index) {
    if (this.screen !== SCREENS.MERCHANT || !this.merchant) return false;
    const item = this.merchant.relics[index];
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.relics.push(item.relicId);
    return true;
  }

  removeDeckCard(cardUid) {
    if (this.screen !== SCREENS.MERCHANT || !this.merchant || this.merchant.pruned) return false;
    if (this.gold < this.merchant.pruneCost || this.deck.length <= 5) return false;
    const idx = this.deck.findIndex((c) => c.uid === cardUid);
    if (idx < 0) return false;
    this.gold -= this.merchant.pruneCost;
    this.deck.splice(idx, 1);
    this.merchant.pruned = true;
    return true;
  }

  leaveMerchant() {
    if (this.screen !== SCREENS.MERCHANT) return;
    this.merchant = null;
    this.screen = SCREENS.MAP;
  }

  chooseEventOption(choiceId) {
    if (this.screen !== SCREENS.EVENT || !this.activeEvent || this.eventResult) return null;
    this.eventResult = resolveEventChoice(this, this.activeEvent, choiceId);
    return this.eventResult;
  }

  leaveEvent() {
    if (this.screen !== SCREENS.EVENT) return;
    this.activeEvent = null;
    this.eventResult = null;
    this.screen = SCREENS.MAP;
  }
}

// Plays one smart greedy turn on the real CombatEngine (used by automated QA and showcase scenes).
export function playGreedyTurn(combat) {
  let safety = 24;
  while (!combat.outcome && safety > 0) {
    safety -= 1;
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < combat.hand.length; i += 1) {
      if (!combat.canPlayCard(i)) continue;
      const card = combat.hand[i];
      const def = CARD_CATALOG[card.id];
      const stats = card.upgraded ? def.plus : def.base;
      let score = 10;
      if (def.type === 'power') score = 45;
      else if (stats.echo || stats.gainEnergy) score = 50;
      else if (stats.cost === 0) score = 42;
      else if (stats.aegis && incomingThreat(combat) > combat.hero.aegis) score = 36 + stats.aegis;
      else if (stats.damage || stats.damageAll || stats.damageFromAegis) score = 30 + (stats.damage || stats.damageAll || combat.hero.aegis);
      else if (stats.burnAll || stats.burn || stats.burnMult) score = 28;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    // Target lowest-HP living enemy
    const living = combat.enemies
      .map((e, idx) => ({ e, idx }))
      .filter((item) => item.e.hp > 0)
      .sort((a, b) => a.e.hp - b.e.hp);
    const targetIdx = living.length > 0 ? living[0].idx : 0;
    combat.playCard(bestIdx, targetIdx);
  }
}

function incomingThreat(combat) {
  let total = 0;
  for (const e of combat.enemies) {
    if (e.hp <= 0 || !e.intent || !e.intent.dmg) continue;
    total += e.intent.dmg * (e.intent.hits || 1);
  }
  return total;
}
