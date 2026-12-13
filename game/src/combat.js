// Turn-based deckbuilder CombatEngine: card play, Astrolabe Resonance (Solar Bloom),
// status effects, multi-phase boss transitions, and strict pile conservation.

import { computeDamageValue, getCardCost, getCardSpec, getCardTitle } from './cards.js';
import { computeEnemyIntentDamage, rollEnemyIntent } from './enemies.js';
import { applyRelicTriggers } from './relics.js';

export const RESONANCE_MAX = 4;
export const MAX_HAND_SIZE = 9;

export class CombatEngine {
  constructor({ hero, deck, relics, enemies, rng, floor = 1, nodeType = 'combat', onEvent = null }) {
    this.rng = rng;
    this.floor = floor;
    this.nodeType = nodeType;
    this.relics = relics.slice();
    this.onEvent = onEvent;

    this.hero = {
      maxHp: hero.maxHp,
      hp: hero.hp,
      aegis: 0,
      statuses: {
        shatter: 0,
        wilt: 0,
        briar: 0,
        vigor: 0,
        echo: 0,
        powerAegis: 0,
        powerBurnBonus: 0,
        powerEnergy: 0,
      },
      hitFlash: 0,
      lunge: 0,
    };

    this.enemies = enemies;
    this.turn = 0;
    this.maxEnergy = 3;
    this.energy = 3;
    this.resonance = 0;
    this.resonanceMax = RESONANCE_MAX;
    this.bloomsThisTurn = 0;
    this.bloomsThisCombat = 0;
    this.cardsPlayedThisTurn = 0;
    this.attacksPlayedThisTurn = 0;
    this.peakComboTurn = 0;
    this.totalDamageDealt = 0;

    // Clone deck instances for this battle so combat tempCostDelta never mutates master deck
    const combatCards = deck.map((c) => ({ ...c, tempCostDelta: 0 }));
    this.initialDeckSize = combatCards.length;
    this.drawPile = this.rng.shuffle(combatCards);
    this.hand = [];
    this.discardPile = [];
    this.exhaustPile = [];

    this.selectedEnemyIndex = 0;
    this.outcome = null; // null | 'victory' | 'defeat'
    this.combatLog = [];

    this.startTurn(true);
  }

  hasRelic(id) {
    return this.relics.includes(id);
  }

  emit(type, data = {}) {
    if (typeof this.onEvent === 'function') {
      this.onEvent({ type, ...data });
    }
  }

  logEvent(text) {
    this.combatLog.unshift(text);
    if (this.combatLog.length > 24) this.combatLog.length = 24;
  }

  getLivingEnemies() {
    return this.enemies.filter((e) => e.hp > 0);
  }

  ensureValidTarget() {
    if (this.enemies[this.selectedEnemyIndex] && this.enemies[this.selectedEnemyIndex].hp > 0) {
      return this.selectedEnemyIndex;
    }
    const idx = this.enemies.findIndex((e) => e.hp > 0);
    this.selectedEnemyIndex = idx >= 0 ? idx : 0;
    return this.selectedEnemyIndex;
  }

  startTurn(isFirstTurn = false) {
    if (this.outcome) return;
    this.turn += 1;
    this.hero.aegis = this.hero.statuses.powerAegis || 0;
    this.energy = this.maxEnergy + (this.hero.statuses.powerEnergy || 0);
    this.resonance = 0;
    this.bloomsThisTurn = 0;
    this.cardsPlayedThisTurn = 0;
    this.attacksPlayedThisTurn = 0;
    this.hero.statuses.echo = 0;

    if (isFirstTurn) {
      applyRelicTriggers('combat_start', this);
    }

    this.drawCards(5);
    this.ensureValidTarget();
    this.emit('turn_start', { turn: this.turn, isFirstTurn });
  }

  drawCards(count) {
    let drawn = 0;
    for (let i = 0; i < count; i += 1) {
      if (this.hand.length >= MAX_HAND_SIZE) break;
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) break;
        this.drawPile = this.rng.shuffle(this.discardPile);
        this.discardPile = [];
        this.emit('reshuffle', {});
      }
      const card = this.drawPile.pop();
      if (card) {
        card.tempCostDelta = 0;
        this.hand.push(card);
        drawn += 1;
      }
    }
    if (drawn > 0) this.emit('draw', { count: drawn });
    return drawn;
  }

  canPlayCard(handIndex) {
    if (this.outcome) return false;
    const card = this.hand[handIndex];
    if (!card) return false;
    const cost = getCardCost(card, this);
    return this.energy >= cost;
  }

  addResonance(amount) {
    this.resonance += amount;
    while (this.resonance >= this.resonanceMax) {
      this.resonance -= this.resonanceMax;
      this.bloomsThisTurn += 1;
      this.bloomsThisCombat += 1;
      this.energy += 1;
      this.hero.aegis += 4;
      this.drawCards(1);
      this.logEvent('SOLAR BLOOM! +1 Energy, +4 Aegis, Draw 1.');
      this.emit('solar_bloom', { bloomsThisTurn: this.bloomsThisTurn });
      applyRelicTriggers('solar_bloom', this);
    }
  }

  dealDirectDamageToEnemy(enemy, rawAmount, style = 'strike') {
    if (!enemy || enemy.hp <= 0) return 0;
    let remaining = Math.max(0, Math.floor(rawAmount));
    const blocked = Math.min(enemy.aegis, remaining);
    enemy.aegis -= blocked;
    remaining -= blocked;

    const dealt = Math.min(enemy.hp, remaining);
    enemy.hp = Math.max(0, enemy.hp - dealt);
    this.totalDamageDealt += dealt;
    enemy.hitFlash = 1;
    enemy.shake = 1;

    this.emit('enemy_hit', {
      enemyId: enemy.uid,
      enemyIndex: this.enemies.indexOf(enemy),
      damage: dealt,
      blocked,
      style,
      killed: enemy.hp <= 0,
    });

    this.checkBossPhaseTransition(enemy);
    this.checkOutcome();
    return dealt;
  }

  checkBossPhaseTransition(enemy) {
    if (!enemy.isBoss || enemy.phase !== 1 || enemy.hp <= 0) return;
    if (enemy.hp <= Math.ceil(enemy.maxHp * 0.5)) {
      enemy.phase = 2;
      enemy.statuses.shatter = 0;
      enemy.statuses.wilt = 0;
      enemy.statuses.vigor = (enemy.statuses.vigor || 0) + 3;
      enemy.aegis += 16;
      enemy.turnIndex = 0;
      enemy.intent = rollEnemyIntent(enemy);
      this.logEvent('THE GRAND ORRERY fractures into PHASE II: OVERBLOOM (+16 Aegis, +3 Vigor)!');
      this.emit('boss_phase', { enemyId: enemy.uid, phase: 2 });
    }
  }

  dealDamageToHero(rawAmount, attacker = null) {
    let remaining = Math.max(0, Math.floor(rawAmount));
    const blocked = Math.min(this.hero.aegis, remaining);
    this.hero.aegis -= blocked;
    remaining -= blocked;

    const dealt = Math.min(this.hero.hp, remaining);
    this.hero.hp = Math.max(0, this.hero.hp - dealt);
    this.hero.hitFlash = dealt > 0 ? 1 : 0.4;

    this.emit('hero_hit', { damage: dealt, blocked });

    if (attacker && attacker.hp > 0 && (this.hero.statuses.briar || 0) > 0) {
      const thorns = this.hero.statuses.briar;
      this.logEvent(`Briar reflects ${thorns} damage to ${attacker.name}.`);
      this.dealDirectDamageToEnemy(attacker, thorns, 'briar');
    }

    this.checkOutcome();
    return dealt;
  }

  applyBurnToEnemy(enemy, stacks) {
    if (!enemy || enemy.hp <= 0) return;
    const total = stacks + (this.hero.statuses.powerBurnBonus || 0);
    enemy.statuses.burn = (enemy.statuses.burn || 0) + total;
    this.emit('status_applied', { target: 'enemy', enemyIndex: this.enemies.indexOf(enemy), status: 'burn', amount: total });
  }

  executeCardEffects(card, targetEnemy) {
    const { def, stats } = getCardSpec(card);
    const living = this.getLivingEnemies();

    if (stats.aegis) {
      this.hero.aegis += stats.aegis;
      this.emit('hero_aegis', { amount: stats.aegis });
    }
    if (stats.heal) {
      const gained = Math.min(this.hero.maxHp - this.hero.hp, stats.heal);
      this.hero.hp += gained;
      if (gained > 0) this.emit('hero_heal', { amount: gained });
    }
    if (stats.briar) {
      this.hero.statuses.briar += stats.briar;
    }
    if (stats.vigor) {
      this.hero.statuses.vigor += stats.vigor;
    }
    if (stats.powerAegisPerTurn) {
      this.hero.statuses.powerAegis += stats.powerAegisPerTurn;
    }
    if (stats.powerBurnBonus) {
      this.hero.statuses.powerBurnBonus += stats.powerBurnBonus;
    }
    if (stats.powerEnergyPerTurn) {
      this.hero.statuses.powerEnergy += stats.powerEnergyPerTurn;
    }

    // Single-target damage
    if (stats.damageFromAegis && targetEnemy && targetEnemy.hp > 0) {
      const dmg = computeDamageValue(this.hero.aegis, this.hero, targetEnemy, this);
      this.hero.lunge = 1;
      this.dealDirectDamageToEnemy(targetEnemy, dmg, 'slam');
    } else if (stats.damage && targetEnemy && targetEnemy.hp > 0) {
      const hits = stats.hits || 1;
      const bonus = stats.damagePerBurn ? (targetEnemy.statuses.burn || 0) * stats.damagePerBurn : 0;
      const hadShatter = (targetEnemy.statuses.shatter || 0) > 0;
      this.hero.lunge = 1;
      for (let h = 0; h < hits; h += 1) {
        if (targetEnemy.hp <= 0) break;
        const dmg = computeDamageValue(stats.damage + bonus, this.hero, targetEnemy, this);
        this.dealDirectDamageToEnemy(targetEnemy, dmg, def.art);
      }
      if (hadShatter && stats.ifShatterEnergy) {
        this.energy += stats.ifShatterEnergy;
        if (stats.ifShatterDraw) this.drawCards(stats.ifShatterDraw);
        this.logEvent('Gilded Shears cleaved Shatter: +1 Energy & Draw 1!');
      }
    }

    // AoE damage
    if (stats.damageAll) {
      this.hero.lunge = 1;
      for (const foe of living) {
        if (foe.hp <= 0) continue;
        const dmg = computeDamageValue(stats.damageAll, this.hero, foe, this);
        this.dealDirectDamageToEnemy(foe, dmg, 'aoe');
      }
    }

    // Debuffs & Burn
    if (targetEnemy && targetEnemy.hp > 0) {
      if (stats.shatter) {
        targetEnemy.statuses.shatter += stats.shatter;
        this.emit('status_applied', { target: 'enemy', enemyIndex: this.enemies.indexOf(targetEnemy), status: 'shatter', amount: stats.shatter });
      }
      if (stats.wilt) {
        targetEnemy.statuses.wilt += stats.wilt;
        this.emit('status_applied', { target: 'enemy', enemyIndex: this.enemies.indexOf(targetEnemy), status: 'wilt', amount: stats.wilt });
      }
      if (stats.burn) {
        this.applyBurnToEnemy(targetEnemy, stats.burn);
      }
      if (stats.burnMult && targetEnemy.statuses.burn > 0) {
        const added = targetEnemy.statuses.burn * (stats.burnMult - 1);
        targetEnemy.statuses.burn *= stats.burnMult;
        this.emit('status_applied', { target: 'enemy', enemyIndex: this.enemies.indexOf(targetEnemy), status: 'burn', amount: added });
      }
    }

    if (stats.shatterAll) {
      for (const foe of this.getLivingEnemies()) foe.statuses.shatter += stats.shatterAll;
    }
    if (stats.wiltAll) {
      for (const foe of this.getLivingEnemies()) foe.statuses.wilt += stats.wiltAll;
    }
    if (stats.burnAll) {
      for (const foe of this.getLivingEnemies()) this.applyBurnToEnemy(foe, stats.burnAll);
    }

    if (stats.gainEnergy) {
      this.energy += stats.gainEnergy;
    }
    if (stats.draw) {
      this.drawCards(stats.draw);
    }
    if (stats.echo) {
      this.hero.statuses.echo += stats.echo;
      this.logEvent('Prism Lens armed: your next card echoes TWICE!');
    }
  }

  playCard(handIndex, explicitTargetIndex = null) {
    if (!this.canPlayCard(handIndex)) return false;
    const card = this.hand[handIndex];
    const { def, stats } = getCardSpec(card);
    const cost = getCardCost(card, this);

    let targetIndex = explicitTargetIndex !== null ? explicitTargetIndex : this.ensureValidTarget();
    let targetEnemy = this.enemies[targetIndex];
    if (def.target === 'enemy' && (!targetEnemy || targetEnemy.hp <= 0)) {
      targetIndex = this.ensureValidTarget();
      targetEnemy = this.enemies[targetIndex];
    }

    this.energy -= cost;
    this.hand.splice(handIndex, 1);

    const echoActive = this.hero.statuses.echo > 0 && !stats.echo;
    if (echoActive) {
      this.hero.statuses.echo -= 1;
    }

    this.emit('card_played', {
      card,
      cardType: def.type,
      targetIndex,
      echoed: echoActive,
    });
    this.logEvent(`Played ${getCardTitle(card)}${echoActive ? ' (Echo ×2!)' : ''}.`);

    const repeats = echoActive ? 2 : 1;
    for (let r = 0; r < repeats; r += 1) {
      if (this.outcome) break;
      if (def.target === 'enemy' && (!targetEnemy || targetEnemy.hp <= 0)) {
        targetIndex = this.ensureValidTarget();
        targetEnemy = this.enemies[targetIndex];
      }
      this.executeCardEffects(card, targetEnemy);
      if (def.type === 'attack') {
        this.attacksPlayedThisTurn += 1;
      }
    }

    if (def.type === 'power') {
      applyRelicTriggers('power_played', this);
      this.exhaustPile.push(card);
    } else if (stats.exhaust) {
      this.exhaustPile.push(card);
    } else {
      this.discardPile.push(card);
    }

    this.cardsPlayedThisTurn += 1;
    if (this.cardsPlayedThisTurn > this.peakComboTurn) {
      this.peakComboTurn = this.cardsPlayedThisTurn;
    }

    if (!this.outcome) {
      this.addResonance(1 + (stats.extraResonance || 0));
    }

    this.ensureValidTarget();
    this.checkOutcome();
    return true;
  }

  endPlayerTurn() {
    if (this.outcome) return;

    // Discard entire remaining hand cleanly
    while (this.hand.length > 0) {
      const c = this.hand.pop();
      c.tempCostDelta = 0;
      this.discardPile.push(c);
    }

    this.emit('enemy_turn_start', { turn: this.turn });

    // Resolve each living enemy
    for (let idx = 0; idx < this.enemies.length; idx += 1) {
      const foe = this.enemies[idx];
      if (foe.hp <= 0) continue;

      // Enemy Aegis clears at start of its turn
      foe.aegis = 0;

      // Tick Pollen Burn before enemy acts
      if (foe.statuses.burn > 0) {
        const burnDmg = foe.statuses.burn;
        this.logEvent(`${foe.name} takes ${burnDmg} Pollen Burn!`);
        this.dealDirectDamageToEnemy(foe, burnDmg, 'burn');
        foe.statuses.burn = Math.max(0, foe.statuses.burn - 1);
        if (foe.hp <= 0 || this.outcome) continue;
      }

      const intent = foe.intent;
      if (intent) {
        if (intent.aegis) {
          foe.aegis += intent.aegis;
          this.emit('enemy_aegis', { enemyIndex: idx, amount: intent.aegis });
        }
        if (intent.vigor) {
          foe.statuses.vigor += intent.vigor;
        }
        if (intent.dmg) {
          const hits = intent.hits || 1;
          foe.lunge = 1;
          for (let h = 0; h < hits; h += 1) {
            if (this.outcome || foe.hp <= 0) break;
            const dmg = computeEnemyIntentDamage(foe, this.hero);
            this.dealDamageToHero(dmg, foe);
          }
        }
        if (!this.outcome && foe.hp > 0) {
          if (intent.shatter) {
            this.hero.statuses.shatter += intent.shatter;
            this.emit('status_applied', { target: 'hero', status: 'shatter', amount: intent.shatter });
          }
          if (intent.wilt) {
            this.hero.statuses.wilt += intent.wilt;
            this.emit('status_applied', { target: 'hero', status: 'wilt', amount: intent.wilt });
          }
        }
      }

      if (foe.hp > 0) {
        foe.statuses.shatter = Math.max(0, foe.statuses.shatter - 1);
        foe.statuses.wilt = Math.max(0, foe.statuses.wilt - 1);
        foe.turnIndex += 1;
        foe.intent = rollEnemyIntent(foe);
      }
      if (this.outcome) break;
    }

    // Tick hero debuffs
    this.hero.statuses.shatter = Math.max(0, this.hero.statuses.shatter - 1);
    this.hero.statuses.wilt = Math.max(0, this.hero.statuses.wilt - 1);

    this.checkOutcome();
    if (!this.outcome) {
      this.startTurn(false);
    }
  }

  checkOutcome() {
    if (this.outcome) return this.outcome;
    if (this.hero.hp <= 0) {
      this.outcome = 'defeat';
      this.emit('combat_end', { outcome: 'defeat' });
    } else if (this.enemies.every((e) => e.hp <= 0)) {
      this.outcome = 'victory';
      this.emit('combat_end', { outcome: 'victory' });
    }
    return this.outcome;
  }

  verifyConservation() {
    const total = this.drawPile.length + this.hand.length + this.discardPile.length + this.exhaustPile.length;
    return total === this.initialDeckSize;
  }
}
