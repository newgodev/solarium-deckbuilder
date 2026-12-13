// Main application bootstrap, keyboard/mouse controller, 60fps canvas animation loop,
// and real-engine deterministic showcase hooks (?shot=combat|map|boss|victory&seed=77).

import {
  drawConservatoryBackdrop,
  drawEnemySprite,
  drawHeroSprite,
  drawMapCanvas,
  drawTargetingArc,
  getEnemyAnchors,
  getHeroAnchor,
} from './art.js';
import { SoundEngine } from './audio.js';
import { computeDamageValue, createCardInstance, getCardSpec, upgradeCard } from './cards.js';
import { createRunSeed } from './rng.js';
import { RunState, SCREENS, playGreedyTurn } from './run.js';
import { GameUI } from './ui.js';
import { VfxEngine } from './vfx.js';

export function bootstrapGame() {
  const canvas = document.getElementById('stageCanvas');
  const ctx = canvas.getContext('2d');
  const audio = new SoundEngine();
  const vfx = new VfxEngine();

  let viewW = 1280;
  let viewH = 720;
  let animTime = 0;
  let hoveredEnemyIdx = -1;
  let hoveredCardIdx = -1;
  let mapLayout = [];

  const params = new URLSearchParams(window.location.search);
  const initialSeed = createRunSeed(window.location.search);
  const shotMode = params.get('shot');

  const run = new RunState(initialSeed, handleCombatEvent);

  const ui = new GameUI({
    onStartExpedition() {
      audio.playCardSnap();
      run.beginExpedition();
      syncAll();
    },
    onNewRun() {
      audio.playCardSnap();
      vfx.clearCombatVfx();
      const freshSeed = ((Date.now() ^ Math.floor(Math.random() * 999999)) >>> 0) % 899999 + 100000;
      run.startNewRun(freshSeed);
      run.beginExpedition();
      syncAll();
    },
    onReplaySeed() {
      audio.playCardSnap();
      vfx.clearCombatVfx();
      run.startNewRun(run.seed);
      run.beginExpedition();
      syncAll();
    },
    onToggleMute() {
      const muted = audio.toggleMute();
      ui.setMutedIcon(muted);
    },
    onSelectMapNode(nodeId) {
      audio.playCardSnap();
      vfx.clearCombatVfx();
      hoveredCardIdx = -1;
      ui.hoveredHandIndex = -1;
      run.enterNode(nodeId);
      syncAll();
    },
    onHoverCard(idx) {
      hoveredCardIdx = idx;
      if (idx >= 0) audio.playCardHover();
    },
    onPlayHandCard(idx) {
      if (run.screen !== SCREENS.COMBAT || !run.combat) return;
      const target = hoveredEnemyIdx >= 0 ? hoveredEnemyIdx : run.combat.ensureValidTarget();
      if (run.combat.playCard(idx, target)) {
        hoveredCardIdx = -1;
        ui.hoveredHandIndex = -1;
        syncAll();
      } else {
        ui.showToast('Not enough Sun-Drop Energy for that card.');
      }
    },
    onEndTurn() {
      if (run.screen !== SCREENS.COMBAT || !run.combat) return;
      audio.playEndTurn();
      hoveredCardIdx = -1;
      ui.hoveredHandIndex = -1;
      run.combat.endPlayerTurn();
      syncAll();
    },
    onPickRewardCard(cardUid) {
      audio.playCoin();
      run.pickRewardCard(cardUid);
      syncAll();
    },
    onSkipReward() {
      audio.playCardSnap();
      run.skipRewardCard();
      syncAll();
    },
    onForgeRest() {
      audio.playShieldBlock();
      run.forgeRest();
      syncAll();
    },
    onForgeUpgrade(cardUid) {
      audio.playSolarBloom();
      run.forgeUpgradeCard(cardUid);
      syncAll();
    },
    onBuyShopCard(index) {
      if (run.buyShopCard(index)) {
        audio.playCoin();
        syncAll();
      }
    },
    onBuyShopRelic(index) {
      if (run.buyShopRelic(index)) {
        audio.playSolarBloom();
        syncAll();
      }
    },
    onOpenPrunePicker() {
      if (!run.merchant || run.merchant.pruned || run.gold < run.merchant.pruneCost) return;
      ui.openPileModal('Select a Card to Prune (◈ 60g)', run.deck, (card) => {
        if (run.removeDeckCard(card.uid)) {
          audio.playCardSnap();
          syncAll();
        }
      });
    },
    onLeaveMerchant() {
      audio.playCardSnap();
      run.leaveMerchant();
      syncAll();
    },
    onChooseEvent(choiceId) {
      audio.playCardSnap();
      run.chooseEventOption(choiceId);
      syncAll();
    },
    onLeaveEvent() {
      audio.playCardSnap();
      run.leaveEvent();
      syncAll();
    },
    onInspectPile(kind) {
      audio.playCardHover();
      if (kind === 'deck') {
        ui.openPileModal('Master Deck', run.deck);
      } else if (run.combat) {
        if (kind === 'draw') ui.openPileModal('Draw Pile (Order Hidden)', run.combat.drawPile.slice().sort((a, b) => a.id.localeCompare(b.id)));
        if (kind === 'discard') ui.openPileModal('Discard Pile', run.combat.discardPile);
        if (kind === 'exhaust') ui.openPileModal('Exhausted & Active Powers', run.combat.exhaustPile);
      }
    },
  });

  function handleCombatEvent(ev) {
    if (!run.combat) return;
    const heroPt = getHeroAnchor(viewW, viewH);
    const enemyPts = getEnemyAnchors(run.combat.enemies, viewW, viewH);

    if (ev.type === 'card_played') {
      audio.playCardSnap();
    } else if (ev.type === 'enemy_hit') {
      const pt = enemyPts[ev.enemyIndex] || enemyPts[0];
      if (pt) {
        if (ev.style === 'burn') {
          audio.playBurnTick();
          vfx.spawnDamageNumber(pt.x + 56, pt.y - 18, `-${ev.damage} BURN`, '#ffad42', 0.95);
          vfx.spawnBurst(pt.x, pt.y, '#ffb347', 10);
        } else {
          const foe = run.combat.enemies[ev.enemyIndex];
          const dx = foe?.isBoss ? 92 : 60;
          audio.playStrikeHit();
          vfx.spawnSlashArc(pt.x, pt.y - 4, ev.style === 'briar' ? '#6af09c' : '#ffe27d');
          vfx.spawnDamageNumber(pt.x + dx, pt.y - 16, ev.damage > 0 ? `-${ev.damage}` : 'BLOCKED', ev.damage > 0 ? '#ff6a5c' : '#7ae8f8', ev.damage >= 14 ? 1.25 : 1.05);
          vfx.triggerShake(ev.damage >= 12 ? 7 : 4, 0.16);
        }
      }
    } else if (ev.type === 'hero_hit') {
      if (ev.damage > 0) {
        audio.playStrikeHit();
        vfx.spawnDamageNumber(heroPt.x + 52, heroPt.y - 24, `-${ev.damage}`, '#ff5e57', 1.05);
        vfx.triggerShake(6, 0.18);
      } else if (ev.blocked > 0) {
        audio.playShieldBlock();
        vfx.spawnShieldRing(heroPt.x, heroPt.y, '#70e4f8');
        vfx.spawnDamageNumber(heroPt.x + 52, heroPt.y - 24, `BLOCKED ${ev.blocked}`, '#7be9fa', 0.9);
      }
    } else if (ev.type === 'hero_aegis') {
      audio.playShieldBlock();
      vfx.spawnShieldRing(heroPt.x, heroPt.y + 4, '#66def5');
      vfx.spawnDamageNumber(heroPt.x + 52, heroPt.y - 8, `+${ev.amount} AEGIS`, '#74e6fa', 0.88);
    } else if (ev.type === 'hero_heal') {
      vfx.spawnDamageNumber(heroPt.x, heroPt.y - 28, `+${ev.amount} HP`, '#6af0a4', 0.95);
    } else if (ev.type === 'solar_bloom') {
      audio.playSolarBloom();
      vfx.spawnShieldRing(heroPt.x, heroPt.y, '#ffe078');
      vfx.spawnBurst(heroPt.x, heroPt.y - 12, '#ffe078', 24);
      vfx.spawnBanner('☀ SOLAR BLOOM!', '+1 Energy · +4 Aegis · Draw 1 Card', '#ffe078');
    } else if (ev.type === 'boss_phase') {
      audio.playPhaseShift();
      vfx.triggerShake(11, 0.35);
      vfx.spawnBanner('THE GRAND ORRERY · PHASE II', 'OVERBLOOM! +16 Aegis · +3 Vigor', '#ff7aa8');
    } else if (ev.type === 'combat_end' && ev.outcome === 'victory') {
      audio.playVictoryFanfare();
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (run.screen === SCREENS.MAP) {
      mapLayout = drawMapCanvas(ctx, viewW, viewH, run.map, run.getReachableNodeIds(), animTime);
      ui.renderMapNodes(run, mapLayout);
    }
  }

  function syncAll() {
    ui.renderTopHud(run);
    ui.renderCombatHud(run);
    ui.renderScreenOverlay(run);
    if (run.screen === SCREENS.MAP) {
      mapLayout = drawMapCanvas(ctx, viewW, viewH, run.map, run.getReachableNodeIds(), animTime);
      ui.renderMapNodes(run, mapLayout);
    } else {
      ui.el.mapOverlay.classList.add('hidden');
    }
  }

  function findEnemyAtPoint(mx, my) {
    if (run.screen !== SCREENS.COMBAT || !run.combat) return -1;
    const anchors = getEnemyAnchors(run.combat.enemies, viewW, viewH);
    for (let i = 0; i < run.combat.enemies.length; i += 1) {
      const e = run.combat.enemies[i];
      if (e.hp <= 0) continue;
      const a = anchors[i];
      const rad = e.isBoss ? 115 : 85;
      if (Math.hypot(mx - a.x, my - a.y) <= rad) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    hoveredEnemyIdx = findEnemyAtPoint(ev.clientX - rect.left, ev.clientY - rect.top);
  });

  canvas.addEventListener('click', (ev) => {
    if (run.screen !== SCREENS.COMBAT || !run.combat) return;
    const rect = canvas.getBoundingClientRect();
    const hit = findEnemyAtPoint(ev.clientX - rect.left, ev.clientY - rect.top);
    if (hit >= 0) {
      run.combat.selectedEnemyIndex = hit;
      audio.playCardHover();
      ui.renderCombatHud(run);
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (ui.isModalOpen()) {
        ui.closePileModal();
      } else {
        hoveredCardIdx = -1;
        ui.hoveredHandIndex = -1;
      }
      return;
    }
    if (ev.key === 'm' || ev.key === 'M') {
      const muted = audio.toggleMute();
      ui.setMutedIcon(muted);
      return;
    }
    if (ui.isModalOpen()) return;
    if (run.screen === SCREENS.TITLE && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      run.beginExpedition();
      syncAll();
      return;
    }
    if (run.screen !== SCREENS.COMBAT || !run.combat) return;

    if (ev.key >= '1' && ev.key <= '9') {
      const idx = Number(ev.key) - 1;
      if (idx < run.combat.hand.length) {
        if (run.combat.playCard(idx, run.combat.ensureValidTarget())) {
          hoveredCardIdx = -1;
          ui.hoveredHandIndex = -1;
          syncAll();
        }
      }
    } else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
      ev.preventDefault();
      audio.playEndTurn();
      run.combat.endPlayerTurn();
      syncAll();
    } else if (ev.key === 'd' || ev.key === 'D') {
      ui.openPileModal('Draw Pile (Order Hidden)', run.combat.drawPile.slice().sort((a, b) => a.id.localeCompare(b.id)));
    } else if (ev.key === 'x' || ev.key === 'X') {
      ui.openPileModal('Discard Pile', run.combat.discardPile);
    } else if (ev.key === 'Tab' || ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      ev.preventDefault();
      const living = run.combat.enemies
        .map((e, idx) => ({ e, idx }))
        .filter((x) => x.e.hp > 0);
      if (living.length > 1) {
        const curPos = living.findIndex((x) => x.idx === run.combat.selectedEnemyIndex);
        const dir = ev.key === 'ArrowLeft' ? -1 : 1;
        const nextPos = (curPos + dir + living.length) % living.length;
        run.combat.selectedEnemyIndex = living[nextPos].idx;
        ui.renderCombatHud(run);
      }
    }
  });

  function renderFrame(dt) {
    animTime += dt;
    vfx.update(dt);

    if (run.screen === SCREENS.MAP) {
      drawMapCanvas(ctx, viewW, viewH, run.map, run.getReachableNodeIds(), animTime);
      return;
    }

    const wingIdx = run.getWing().index;
    const bossPhase2 = Boolean(run.combat?.enemies?.some((e) => e.isBoss && e.phase === 2));

    ctx.save();
    const shake = vfx.getShakeOffset();
    ctx.translate(shake.x, shake.y);

    drawConservatoryBackdrop(ctx, viewW, viewH, animTime, wingIdx, bossPhase2, vfx.ambientMotes);

    if (run.screen === SCREENS.COMBAT && run.combat) {
      const c = run.combat;
      // Decay transient character animations
      c.hero.hitFlash = Math.max(0, c.hero.hitFlash - dt * 3.5);
      c.hero.lunge = Math.max(0, c.hero.lunge - dt * 4.5);
      for (const e of c.enemies) {
        e.hitFlash = Math.max(0, e.hitFlash - dt * 3.5);
        e.lunge = Math.max(0, e.lunge - dt * 4.5);
        e.shake = Math.max(0, e.shake - dt * 4.2);
      }

      const heroPt = getHeroAnchor(viewW, viewH);
      drawHeroSprite(ctx, c.hero, heroPt, animTime);

      const enemyPts = getEnemyAnchors(c.enemies, viewW, viewH);
      const selectedIdx = c.ensureValidTarget();
      c.enemies.forEach((enemy, idx) => {
        drawEnemySprite(
          ctx,
          enemy,
          c.hero,
          enemyPts[idx],
          animTime,
          idx === selectedIdx,
          idx === hoveredEnemyIdx
        );
      });

      // Draw targeting arc when hovering a single-target playable card
      if (hoveredCardIdx >= 0 && c.hand[hoveredCardIdx]) {
        const card = c.hand[hoveredCardIdx];
        const { def, stats } = getCardSpec(card);
        const cardEl = ui.el.handContainer.querySelector(`[data-hand-index="${hoveredCardIdx}"]`);
        const tIdx = hoveredEnemyIdx >= 0 ? hoveredEnemyIdx : selectedIdx;
        const tEnemy = c.enemies[tIdx];
        if (def.target === 'enemy' && cardEl && tEnemy && tEnemy.hp > 0) {
          const r = cardEl.getBoundingClientRect();
          const targetPt = enemyPts[tIdx];
          let preview = '';
          if (stats.damage) {
            const base = stats.damage + (stats.damagePerBurn ? (tEnemy.statuses.burn || 0) * stats.damagePerBurn : 0);
            const d = computeDamageValue(base, c.hero, tEnemy, c);
            preview = stats.hits > 1 ? `-${d}×${stats.hits}` : `-${d} DMG`;
          } else if (stats.damageFromAegis) {
            preview = `-${computeDamageValue(c.hero.aegis, c.hero, tEnemy, c)} DMG`;
          } else if (stats.burnMult) {
            preview = `Burn ×${stats.burnMult}`;
          }
          drawTargetingArc(ctx, r.left + r.width * 0.5, r.top + 8, targetPt.x, targetPt.y - 16, preview, animTime);
        }
      }

      vfx.render(ctx, viewW, viewH);
    } else if (run.screen === SCREENS.TITLE) {
      // Live animated Keeper diorama on Title background
      drawHeroSprite(ctx, { hp: 74, maxHp: 74, aegis: 6, statuses: { briar: 2 }, hitFlash: 0, lunge: 0 }, { x: viewW * 0.16, y: viewH * 0.50 }, animTime);
    }
    ctx.restore();
  }

  // Deterministic real-engine showcase scenarios (?shot=combat|map|boss|victory)
  function stageShowcase(mode) {
    run.startNewRun(initialSeed);
    run.beginExpedition();

    // Build a genuine mid-run expedition state by walking real map nodes & combats
    const advanceToFloor = (targetFloor) => {
      for (let step = 0; step < 24 && run.floor < targetFloor; step += 1) {
        const reach = run.getReachableNodeIds();
        if (reach.length === 0) break;
        const pickId = reach[step % reach.length];
        run.enterNode(pickId);
        if (run.screen === SCREENS.COMBAT && run.combat) {
          let turns = 0;
          while (run.screen === SCREENS.COMBAT && run.combat && turns < 30) {
            playGreedyTurn(run.combat);
            if (run.screen === SCREENS.COMBAT && run.combat) run.combat.endPlayerTurn();
            turns += 1;
          }
          if (run.screen === SCREENS.REWARD && run.reward) {
            run.pickRewardCard(run.reward.cards[0].uid);
          }
        } else if (run.screen === SCREENS.FORGE) {
          const up = run.deck.find((c) => !c.upgraded);
          if (up) run.forgeUpgradeCard(up.uid);
          else run.forgeRest();
        } else if (run.screen === SCREENS.MERCHANT) {
          run.buyShopCard(0);
          run.leaveMerchant();
        } else if (run.screen === SCREENS.EVENT && run.activeEvent) {
          run.chooseEventOption(run.activeEvent.choices[0].id);
          run.leaveEvent();
        }
        if (run.screen === SCREENS.DEFEAT) {
          run.hero.hp = run.hero.maxHp;
          run.screen = SCREENS.MAP;
        }
      }
    };

    if (mode === 'map') {
      advanceToFloor(5);
      syncAll();
      return;
    }

    if (mode === 'combat') {
      advanceToFloor(4);
      run.hero.hp = 62;
      run.relics = ['brass_sundial', 'amber_prism', 'thorn_brooch'];
      const reach = run.getReachableNodeIds();
      const combatNode = reach.find((id) => run.map.byId[id].type === 'combat') || reach[0];
      run.enterNode(combatNode);
      vfx.clearCombatVfx();
      if (run.combat) {
        const c = run.combat;
        // Showcase a 5-card synergy hand against the Wing II 2-enemy pack after one live opening strike
        c.hand = [
          createCardInstance('thorn_wall', true),
          createCardInstance('shatter_fang', true),
          createCardInstance('solar_flourish', false),
          createCardInstance('sunbeam_dart', true),
          createCardInstance('nectar_fumes', false),
        ];
        c.discardPile.push(createCardInstance('briar_lash', false), createCardInstance('pollen_mist', false));
        c.exhaustPile.push(createCardInstance('chrono_cog', false));
        c.energy = 3;
        c.resonance = 3;
        c.hero.aegis = 12;
        c.hero.statuses.briar = 3;
        c.hero.statuses.vigor = 1;
        const foe0 = c.enemies[0];
        if (foe0) {
          foe0.statuses.shatter = 2;
          foe0.statuses.burn = 5;
          c.dealDirectDamageToEnemy(foe0, 14, 'strike');
        }
        if (c.enemies[1]) {
          c.enemies[1].statuses.burn = 3;
        }
        c.selectedEnemyIndex = 0;
        hoveredCardIdx = 1;
        ui.hoveredHandIndex = 1;
      }
      syncAll();
      return;
    }

    if (mode === 'boss') {
      advanceToFloor(11);
      run.hero.hp = 64;
      run.relics = ['brass_sundial', 'amber_prism', 'gilded_loupe', 'orrery_key'];
      run.deck.slice(0, 4).forEach((c) => upgradeCard(c));
      const bossReach = run.getReachableNodeIds();
      run.enterNode(bossReach[0]);
      vfx.clearCombatVfx();
      if (run.combat) {
        const c = run.combat;
        const boss = c.enemies[0];
        c.hand = [
          createCardInstance('prism_lens', true),
          createCardInstance('helios_lance', true),
          createCardInstance('ironwood_slam', true),
          createCardInstance('vaulted_dome', false),
          createCardInstance('zenith_nova', false),
        ];
        c.discardPile.push(createCardInstance('sunbeam_dart', true), createCardInstance('thorn_wall', true));
        c.exhaustPile.push(createCardInstance('brass_overclock', true));
        c.hero.aegis = 20;
        c.hero.statuses.briar = 4;
        c.hero.statuses.vigor = 2;
        c.resonance = 3;
        c.energy = 3;
        // Wear boss down in Phase 1, then trigger Phase 2 Overbloom with a crisp 28-dmg strike!
        boss.hp = Math.ceil(boss.maxHp * 0.5) + 18;
        vfx.clearCombatVfx();
        c.dealDirectDamageToEnemy(boss, 28, 'lance');
        hoveredCardIdx = 1;
        ui.hoveredHandIndex = 1;
      }
      syncAll();
      return;
    }

    if (mode === 'victory') {
      advanceToFloor(11);
      run.relics = ['brass_sundial', 'amber_prism', 'pressed_fern', 'gilded_loupe'];
      run.deck.slice(0, 5).forEach((c) => upgradeCard(c));
      const bossReach = run.getReachableNodeIds();
      run.enterNode(bossReach[0]);
      if (run.combat) {
        run.combat.dealDirectDamageToEnemy(run.combat.enemies[0], run.combat.enemies[0].maxHp + 50, 'sunburst');
      }
      syncAll();
    }
  }

  resize();
  window.addEventListener('resize', resize);

  if (shotMode) {
    stageShowcase(shotMode);
  } else {
    syncAll();
  }

  // Expose lightweight read-only debug handle for automated browser QA
  window.__SOLARIUM__ = {
    getState: () => ({
      screen: run.screen,
      floor: run.floor,
      seed: run.seed,
      gold: run.gold,
      hero: run.combat ? run.combat.hero : run.hero,
      relics: run.relics,
      deckSize: run.deck.length,
      reachable: run.getReachableNodeIds(),
      combat: run.combat
        ? {
            turn: run.combat.turn,
            energy: run.combat.energy,
            resonance: run.combat.resonance,
            handSize: run.combat.hand.length,
            drawSize: run.combat.drawPile.length,
            discardSize: run.combat.discardPile.length,
            exhaustSize: run.combat.exhaustPile.length,
            conserved: run.combat.verifyConservation(),
            enemies: run.combat.enemies.map((e) => ({
              name: e.name,
              hp: e.hp,
              maxHp: e.maxHp,
              aegis: e.aegis,
              phase: e.phase,
              intent: e.intent,
            })),
          }
        : null,
    }),
    run,
    syncAll,
  };

  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    renderFrame(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

bootstrapGame();
