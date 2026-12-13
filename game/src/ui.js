// Interactive DOM UI controller: top brass HUD, fanned card hand, clickable map nodes,
// Reward Draft, Conservatory Forge, Clockwork Merchant, Mystery Events, Pile Modal, and Run Ledger.

import { drawCardEmblem } from './art.js';
import {
  CARD_CATALOG,
  computeCardPreview,
  getCardCost,
  getCardSpec,
  getCardTitle,
} from './cards.js';
import { NODE_META } from './map.js';
import { RELIC_CATALOG } from './relics.js';
import { SCREENS } from './run.js';

export class GameUI {
  constructor(actions) {
    this.actions = actions;
    this.el = {
      topHud: document.getElementById('topHud'),
      hudHp: document.getElementById('hudHp'),
      hudGold: document.getElementById('hudGold'),
      hudFloor: document.getElementById('hudFloor'),
      hudRelics: document.getElementById('hudRelics'),
      hudSeed: document.getElementById('hudSeed'),
      btnDeckView: document.getElementById('btnDeckView'),
      btnMute: document.getElementById('btnMute'),
      btnNewRun: document.getElementById('btnNewRun'),

      mapOverlay: document.getElementById('mapOverlay'),
      mapNodes: document.getElementById('mapNodes'),
      mapLegend: document.getElementById('mapLegend'),

      combatHud: document.getElementById('combatHud'),
      resCount: document.getElementById('resCount'),
      resPips: document.getElementById('resPips'),
      energyOrb: document.getElementById('energyOrb'),
      energyVal: document.getElementById('energyVal'),
      energyMax: document.getElementById('energyMax'),
      drawCount: document.getElementById('drawCount'),
      discardCount: document.getElementById('discardCount'),
      exhaustCount: document.getElementById('exhaustCount'),
      handContainer: document.getElementById('handContainer'),
      combatToast: document.getElementById('combatToast'),
      btnEndTurn: document.getElementById('btnEndTurn'),
      btnDrawPile: document.getElementById('btnDrawPile'),
      btnDiscardPile: document.getElementById('btnDiscardPile'),
      btnExhaustPile: document.getElementById('btnExhaustPile'),

      screenOverlay: document.getElementById('screenOverlay'),
      pileModal: document.getElementById('pileModal'),
      pileModalTitle: document.getElementById('pileModalTitle'),
      pileModalGrid: document.getElementById('pileModalGrid'),
      btnClosePile: document.getElementById('btnClosePile'),
    };

    this.hoveredHandIndex = -1;
    this.toastTimer = null;
    this.bindStaticControls();
  }

  bindStaticControls() {
    this.el.btnEndTurn.addEventListener('click', () => this.actions.onEndTurn());
    this.el.btnDrawPile.addEventListener('click', () => this.actions.onInspectPile('draw'));
    this.el.btnDiscardPile.addEventListener('click', () => this.actions.onInspectPile('discard'));
    this.el.btnExhaustPile.addEventListener('click', () => this.actions.onInspectPile('exhaust'));
    this.el.btnDeckView.addEventListener('click', () => this.actions.onInspectPile('deck'));
    this.el.btnMute.addEventListener('click', () => this.actions.onToggleMute());
    this.el.btnNewRun.addEventListener('click', () => this.actions.onNewRun());
    this.el.btnClosePile.addEventListener('click', () => this.closePileModal());
    this.el.pileModal.addEventListener('click', (ev) => {
      if (ev.target === this.el.pileModal) this.closePileModal();
    });
  }

  showToast(message) {
    this.el.combatToast.textContent = message;
    this.el.combatToast.classList.add('visible');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.combatToast.classList.remove('visible');
    }, 2100);
  }

  setMutedIcon(muted) {
    this.el.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  buildCardElement(card, opts = {}) {
    const { def } = getCardSpec(card);
    const cost = getCardCost(card, opts.combat || null);
    const div = document.createElement('div');
    div.className = `deck-card card-type-${def.type}`;
    if (card.upgraded) div.classList.add('upgraded');
    if (opts.playable === true) div.classList.add('playable');
    if (opts.playable === false) div.classList.add('unplayable');
    if (opts.hovered) div.classList.add('hovered');

    const costGem = document.createElement('div');
    costGem.className = `card-cost-gem${cost === 0 ? ' zero-cost' : ''}`;
    costGem.textContent = String(cost);
    div.appendChild(costGem);

    if (opts.hotkey) {
      const hk = document.createElement('span');
      hk.className = 'card-hotkey';
      hk.textContent = String(opts.hotkey);
      div.appendChild(hk);
    }

    const banner = document.createElement('div');
    banner.className = 'card-banner';
    banner.textContent = getCardTitle(card);
    div.appendChild(banner);

    const artFrame = document.createElement('div');
    artFrame.className = 'card-art-frame';
    const artCanvas = document.createElement('canvas');
    artCanvas.className = 'card-art-canvas';
    artCanvas.width = 128;
    artCanvas.height = 68;
    drawCardEmblem(artCanvas, def.art, def.type, card.upgraded);
    artFrame.appendChild(artCanvas);
    div.appendChild(artFrame);

    const strip = document.createElement('div');
    strip.className = 'card-type-strip';
    const leftType = document.createElement('span');
    leftType.textContent = def.type;
    const rightRarity = document.createElement('span');
    rightRarity.className = `rarity-${def.rarity}`;
    rightRarity.textContent = card.upgraded ? `${def.rarity} +` : def.rarity;
    strip.append(leftType, rightRarity);
    div.appendChild(strip);

    const body = document.createElement('div');
    body.className = 'card-body-text';
    body.textContent = computeCardPreview(card, opts.hero || null, opts.targetEnemy || null, opts.combat || null);
    div.appendChild(body);

    return div;
  }

  renderTopHud(run) {
    const show = run.screen !== SCREENS.TITLE;
    this.el.topHud.classList.toggle('hidden', !show);
    if (!show) return;

    const hp = run.combat ? run.combat.hero.hp : run.hero.hp;
    const maxHp = run.combat ? run.combat.hero.maxHp : run.hero.maxHp;
    this.el.hudHp.textContent = `♥ ${hp} / ${maxHp}`;
    this.el.hudGold.textContent = `◈ ${run.gold}g`;
    const wing = run.getWing();
    this.el.hudFloor.textContent = `Wing ${wing.index} · Floor ${run.floor}/12`;
    this.el.hudSeed.textContent = `#${run.seed}`;
    this.el.btnDeckView.textContent = `Deck (${run.deck.length})`;

    this.el.hudRelics.innerHTML = '';
    for (const rid of run.relics) {
      const r = RELIC_CATALOG[rid];
      if (!r) continue;
      const badge = document.createElement('div');
      badge.className = 'relic-badge';
      badge.title = `${r.name}: ${r.desc}`;
      const glyph = document.createElement('span');
      glyph.className = 'relic-glyph';
      glyph.style.color = r.color;
      glyph.textContent = r.glyph;
      const name = document.createElement('span');
      name.textContent = r.name;
      badge.append(glyph, name);
      this.el.hudRelics.appendChild(badge);
    }
  }

  renderCombatHud(run) {
    const isCombat = run.screen === SCREENS.COMBAT && run.combat;
    this.el.combatHud.classList.toggle('hidden', !isCombat);
    if (!isCombat) return;

    const c = run.combat;
    this.el.energyVal.textContent = String(c.energy);
    this.el.energyMax.textContent = String(c.maxEnergy + (c.hero.statuses.powerEnergy || 0));
    this.el.energyOrb.classList.toggle('empty', c.energy <= 0);

    this.el.resCount.textContent = `${c.resonance}/${c.resonanceMax}`;
    this.el.resPips.innerHTML = '';
    for (let i = 0; i < c.resonanceMax; i += 1) {
      const pip = document.createElement('div');
      pip.className = `res-pip${i < c.resonance ? ' lit' : ''}`;
      this.el.resPips.appendChild(pip);
    }

    this.el.drawCount.textContent = String(c.drawPile.length);
    this.el.discardCount.textContent = String(c.discardPile.length);
    this.el.exhaustCount.textContent = String(c.exhaustPile.length);

    const anyPlayable = c.hand.some((_, idx) => c.canPlayCard(idx));
    this.el.btnEndTurn.classList.toggle('ready-glow', !anyPlayable);

    this.el.handContainer.innerHTML = '';
    const targetEnemy = c.enemies[c.ensureValidTarget()] || null;
    const count = c.hand.length;
    this.el.handContainer.classList.toggle('tight', count >= 6);
    c.hand.forEach((card, idx) => {
      const playable = c.canPlayCard(idx);
      const isHovered = this.hoveredHandIndex === idx;
      const el = this.buildCardElement(card, {
        combat: c,
        hero: c.hero,
        targetEnemy,
        playable,
        hovered: isHovered,
        hotkey: idx + 1,
      });

      const mid = (count - 1) * 0.5;
      const offset = idx - mid;
      const angle = offset * 1.7;
      const liftY = Math.abs(offset) * Math.abs(offset) * 1.6;
      el.style.transform = `translateY(${liftY}px) rotate(${angle}deg)`;
      el.style.zIndex = String(10 + idx);
      el.dataset.handIndex = String(idx);

      el.addEventListener('mouseenter', () => {
        this.hoveredHandIndex = idx;
        this.actions.onHoverCard(idx);
      });
      el.addEventListener('mouseleave', () => {
        if (this.hoveredHandIndex === idx) {
          this.hoveredHandIndex = -1;
          this.actions.onHoverCard(-1);
        }
      });
      el.addEventListener('click', () => {
        this.actions.onPlayHandCard(idx);
      });

      this.el.handContainer.appendChild(el);
    });
  }

  renderMapNodes(run, layoutNodes) {
    const isMap = run.screen === SCREENS.MAP;
    this.el.mapOverlay.classList.toggle('hidden', !isMap);
    if (!isMap) return;

    const reachable = new Set(run.getReachableNodeIds());
    this.el.mapNodes.innerHTML = '';

    for (const item of layoutNodes) {
      const { node, x, y, meta } = item;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-node-btn';
      btn.dataset.nodeId = node.id;
      if (node.type === 'boss') btn.classList.add('boss-node');
      if (node.visited) btn.classList.add('visited');
      if (node.id === run.map.currentNodeId) btn.classList.add('current');
      if (reachable.has(node.id)) {
        btn.classList.add('reachable');
        btn.addEventListener('click', () => this.actions.onSelectMapNode(node.id));
      } else if (!node.visited) {
        btn.classList.add('locked');
      }

      btn.style.left = `${x}px`;
      btn.style.top = `${y}px`;
      btn.title = `Floor ${node.floor} · ${meta.label}: ${meta.desc}`;

      const icon = document.createElement('span');
      icon.className = 'node-icon';
      icon.style.color = node.visited ? '#ffe28c' : meta.color;
      icon.textContent = node.visited && node.id !== run.map.currentNodeId ? '✓' : meta.icon;

      const tag = document.createElement('span');
      tag.className = 'node-tag';
      tag.textContent = node.type === 'boss' ? 'BOSS: ORRERY' : `F${node.floor} ${meta.label}`;

      btn.append(icon, tag);
      this.el.mapNodes.appendChild(btn);
    }

    this.el.mapLegend.innerHTML = '';
    const hint = document.createElement('span');
    hint.style.color = '#7cf0bc';
    hint.textContent = `Choose Next Room (${reachable.size} reachable):`;
    this.el.mapLegend.appendChild(hint);

    for (const key of ['combat', 'elite', 'forge', 'merchant', 'event', 'boss']) {
      const m = NODE_META[key];
      const item = document.createElement('span');
      item.className = 'legend-item';
      const ic = document.createElement('span');
      ic.style.color = m.color;
      ic.textContent = m.icon;
      const tx = document.createElement('span');
      tx.textContent = m.label;
      item.append(ic, tx);
      this.el.mapLegend.appendChild(item);
    }
  }

  renderScreenOverlay(run) {
    const overlayScreens = new Set([
      SCREENS.TITLE,
      SCREENS.REWARD,
      SCREENS.FORGE,
      SCREENS.MERCHANT,
      SCREENS.EVENT,
      SCREENS.VICTORY,
      SCREENS.DEFEAT,
    ]);
    const visible = overlayScreens.has(run.screen);
    this.el.screenOverlay.classList.toggle('hidden', !visible);
    if (!visible) return;

    this.el.screenOverlay.innerHTML = '';
    const panel = document.createElement('div');
    panel.className = 'panel-card';

    if (run.screen === SCREENS.TITLE) {
      this.populateTitlePanel(panel, run);
    } else if (run.screen === SCREENS.REWARD) {
      this.populateRewardPanel(panel, run);
    } else if (run.screen === SCREENS.FORGE) {
      this.populateForgePanel(panel, run);
    } else if (run.screen === SCREENS.MERCHANT) {
      this.populateMerchantPanel(panel, run);
    } else if (run.screen === SCREENS.EVENT) {
      this.populateEventPanel(panel, run);
    } else if (run.screen === SCREENS.VICTORY || run.screen === SCREENS.DEFEAT) {
      this.populateEndLedgerPanel(panel, run);
    }
    this.el.screenOverlay.appendChild(panel);
  }

  populateTitlePanel(panel, run) {
    panel.innerHTML = `
      <div class="panel-eyebrow">Victorian Astronomical Roguelike Deckbuilder</div>
      <h1 class="panel-title">SOLARIUM</h1>
      <p class="panel-subtitle">
        Ascend the 12-floor Clockwork Conservatory across three glasshouse wings, weave Briar, Pollen Burn, and
        Solar Bloom combos, outsmart telegraphed clockwork beasts, and topple <strong>The Grand Orrery</strong>.
      </p>
      <div class="title-pillars">
        <div class="pillar-box">
          <h3>☀ Astrolabe Solar Bloom</h3>
          <p>Play 4 cards in a turn to trigger Solar Bloom (+1 Energy, +4 Aegis, Draw 1) and unlock explosive chains.</p>
        </div>
        <div class="pillar-box">
          <h3>⚔ Telegraphed Intents</h3>
          <p>Read every enemy intent before it lands—counter multi-hits with Briar, guard heavy blows, or burst with Shatter.</p>
        </div>
        <div class="pillar-box">
          <h3>◈ 12-Floor Branching Atlas</h3>
          <p>Draft 33 upgradeable cards, collect 10 passive relics, visit Forges, Merchants, Events, and a 2-phase Boss.</p>
        </div>
      </div>
    `;
    const row = document.createElement('div');
    row.className = 'cta-row';
    const startBtn = document.createElement('button');
    startBtn.id = 'btnStartExpedition';
    startBtn.className = 'primary-cta';
    startBtn.type = 'button';
    startBtn.textContent = `Enter Conservatory (Seed #${run.seed})`;
    startBtn.addEventListener('click', () => this.actions.onStartExpedition());

    const seedBtn = document.createElement('button');
    seedBtn.className = 'secondary-cta';
    seedBtn.type = 'button';
    seedBtn.textContent = 'Roll Random Seed';
    seedBtn.addEventListener('click', () => this.actions.onNewRun());

    row.append(startBtn, seedBtn);
    panel.appendChild(row);
  }

  populateRewardPanel(panel, run) {
    const rw = run.reward;
    const relic = rw.relicId ? RELIC_CATALOG[rw.relicId] : null;
    const heading = document.createElement('div');
    heading.innerHTML = `
      <div class="panel-eyebrow">Encounter Cleared · Floor ${run.floor}</div>
      <h2 class="panel-title">Conservatory Spoils</h2>
      <p class="panel-subtitle">
        Claimed <strong>+${rw.gold} Gold</strong>${relic ? ` &nbsp;·&nbsp; Relic Unlocked: <strong>${relic.glyph} ${relic.name}</strong> (${relic.desc})` : ''}.
        Draft <strong>1 card</strong> into your deck or skip to keep your cycle lean:
      </p>
    `;
    panel.appendChild(heading);

    const row = document.createElement('div');
    row.className = 'choice-cards-row';
    for (const card of rw.cards) {
      const el = this.buildCardElement(card, { playable: true });
      el.addEventListener('click', () => this.actions.onPickRewardCard(card.uid));
      row.appendChild(el);
    }
    panel.appendChild(row);

    const ctas = document.createElement('div');
    ctas.className = 'cta-row';
    const skip = document.createElement('button');
    skip.className = 'secondary-cta';
    skip.type = 'button';
    skip.textContent = 'Skip Card Draft → Return to Map';
    skip.addEventListener('click', () => this.actions.onSkipReward());
    ctas.appendChild(skip);
    panel.appendChild(ctas);
  }

  populateForgePanel(panel, run) {
    const healAmt = Math.round(run.hero.maxHp * 0.3);
    const upgradable = run.deck.filter((c) => !c.upgraded);
    panel.innerHTML = `
      <div class="panel-eyebrow">Conservatory Forge · Floor ${run.floor}</div>
      <h2 class="panel-title">Warmth of the Steam Kiln</h2>
      <p class="panel-subtitle">Restore your vitality by the conservatory brazier, or temper one card permanently to <strong>+</strong>.</p>
    `;

    const ctas = document.createElement('div');
    ctas.className = 'cta-row';
    const restBtn = document.createElement('button');
    restBtn.className = 'primary-cta';
    restBtn.type = 'button';
    restBtn.textContent = `♨ Rest & Heal (+${healAmt} HP)`;
    restBtn.addEventListener('click', () => this.actions.onForgeRest());
    ctas.appendChild(restBtn);
    panel.appendChild(ctas);

    if (upgradable.length > 0) {
      const sub = document.createElement('p');
      sub.className = 'panel-subtitle';
      sub.style.marginTop = '16px';
      sub.textContent = 'Or click any card below to Forge Upgrade (+):';
      panel.appendChild(sub);

      const grid = document.createElement('div');
      grid.className = 'choice-cards-row';
      for (const card of upgradable) {
        const previewUp = { ...card, upgraded: true };
        const el = this.buildCardElement(previewUp, { playable: true });
        el.title = `Upgrade ${CARD_CATALOG[card.id].name} → ${getCardTitle(previewUp)}`;
        el.addEventListener('click', () => this.actions.onForgeUpgrade(card.uid));
        grid.appendChild(el);
      }
      panel.appendChild(grid);
    }
  }

  populateMerchantPanel(panel, run) {
    const m = run.merchant;
    panel.innerHTML = `
      <div class="panel-eyebrow">Clockwork Merchant · Floor ${run.floor}</div>
      <h2 class="panel-title">Curator’s Glass Stall · ◈ ${run.gold}g</h2>
    `;

    const shopGrid = document.createElement('div');
    shopGrid.className = 'shop-grid';

    const left = document.createElement('div');
    const cardRow = document.createElement('div');
    cardRow.className = 'choice-cards-row';
    m.cards.forEach((item, idx) => {
      const slot = document.createElement('div');
      slot.className = `shop-card-slot${item.sold ? ' sold-out' : ''}`;
      const el = this.buildCardElement(item.card, { playable: !item.sold && run.gold >= item.price });
      el.addEventListener('click', () => this.actions.onBuyShopCard(idx));
      const price = document.createElement('span');
      price.className = 'price-tag';
      price.textContent = item.sold ? 'SOLD' : `◈ ${item.price}g`;
      slot.append(el, price);
      cardRow.appendChild(slot);
    });
    left.appendChild(cardRow);

    const right = document.createElement('div');
    m.relics.forEach((item, idx) => {
      const r = RELIC_CATALOG[item.relicId];
      if (!r) return;
      const box = document.createElement('div');
      box.className = `shop-relic-item${item.sold ? ' sold-out' : ''}`;
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-weight:800;color:#ffe28a;">
          <span>${r.glyph} ${r.name}</span>
          <span>${item.sold ? 'SOLD' : `◈ ${item.price}g`}</span>
        </div>
        <div style="font-size:12px;color:#d0ded9;margin-top:4px;">${r.desc}</div>
      `;
      box.addEventListener('click', () => this.actions.onBuyShopRelic(idx));
      right.appendChild(box);
    });

    const pruneBox = document.createElement('div');
    pruneBox.className = `shop-relic-item${m.pruned ? ' sold-out' : ''}`;
    pruneBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-weight:800;color:#82f0be;">
        <span>✂ Prune 1 Card</span>
        <span>${m.pruned ? 'USED' : `◈ ${m.pruneCost}g`}</span>
      </div>
      <div style="font-size:12px;color:#d0ded9;margin-top:4px;">Permanently remove a weak card from your deck.</div>
    `;
    pruneBox.addEventListener('click', () => this.actions.onOpenPrunePicker());
    right.appendChild(pruneBox);

    shopGrid.append(left, right);
    panel.appendChild(shopGrid);

    const ctas = document.createElement('div');
    ctas.className = 'cta-row';
    const leaveBtn = document.createElement('button');
    leaveBtn.className = 'primary-cta';
    leaveBtn.type = 'button';
    leaveBtn.textContent = 'Leave Merchant → Map';
    leaveBtn.addEventListener('click', () => this.actions.onLeaveMerchant());
    ctas.appendChild(leaveBtn);
    panel.appendChild(ctas);
  }

  populateEventPanel(panel, run) {
    const ev = run.activeEvent;
    panel.innerHTML = `
      <div class="panel-eyebrow">Glasshouse Mystery · Floor ${run.floor}</div>
      <h2 class="panel-title">${ev.glyph} ${ev.title}</h2>
      <p class="panel-subtitle">${ev.prompt}</p>
    `;

    if (run.eventResult) {
      const res = document.createElement('p');
      res.style.fontSize = '17px';
      res.style.fontWeight = '800';
      res.style.color = '#7cf0bc';
      res.textContent = run.eventResult;
      panel.appendChild(res);

      const ctas = document.createElement('div');
      ctas.className = 'cta-row';
      const cont = document.createElement('button');
      cont.className = 'primary-cta';
      cont.type = 'button';
      cont.textContent = 'Continue Expedition → Map';
      cont.addEventListener('click', () => this.actions.onLeaveEvent());
      ctas.appendChild(cont);
      panel.appendChild(ctas);
      return;
    }

    const list = document.createElement('div');
    list.className = 'choice-list';
    for (const ch of ev.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'event-choice-btn';
      btn.innerHTML = `<strong>${ch.label}</strong><span class="event-hint">${ch.hint}</span>`;
      btn.addEventListener('click', () => this.actions.onChooseEvent(ch.id));
      list.appendChild(btn);
    }
    panel.appendChild(list);
  }

  populateEndLedgerPanel(panel, run) {
    const won = run.screen === SCREENS.VICTORY;
    const upgradedCount = run.deck.filter((c) => c.upgraded).length;
    panel.innerHTML = `
      <div class="panel-eyebrow">${won ? 'Expedition Complete · Floor 12 / 12 Cleared' : `Expedition Fallen · Floor ${run.floor} / 12`}</div>
      <h2 class="panel-title">${won ? '☀ CONSERVATORY RESTORED' : '✦ THE ORRERY ENDURES'}</h2>
      <p class="panel-subtitle">
        ${won
          ? `The Grand Orrery shattered in Overbloom! Seed #${run.seed} completed with ${run.hero.hp}/${run.hero.maxHp} HP, ${run.relics.length} Relics, and ${upgradedCount} Forged (+) Cards.`
          : `Your expedition ended on Floor ${run.floor} (Seed #${run.seed}). Refine your route and card synergies on the next climb.`}
      </p>
      <div class="ledger-grid">
        <div class="ledger-stat"><div class="ledger-val">${run.stats.combatsWon}</div><div class="ledger-lbl">Battles Won (${run.stats.elitesWon} Elite)</div></div>
        <div class="ledger-stat"><div class="ledger-val">${run.stats.damageDealt}</div><div class="ledger-lbl">Total Damage Dealt</div></div>
        <div class="ledger-stat"><div class="ledger-val">${run.stats.solarBlooms}</div><div class="ledger-lbl">Solar Blooms Triggered</div></div>
        <div class="ledger-stat"><div class="ledger-val">${run.stats.peakCombo} Cards</div><div class="ledger-lbl">Best Single-Turn Combo</div></div>
      </div>
    `;

    // Active Relics Row
    const relWrap = document.createElement('div');
    relWrap.style.display = 'flex';
    relWrap.style.justifyContent = 'center';
    relWrap.style.flexWrap = 'wrap';
    relWrap.style.gap = '8px';
    relWrap.style.margin = '10px 0';
    for (const rid of run.relics) {
      const r = RELIC_CATALOG[rid];
      if (!r) continue;
      const b = document.createElement('span');
      b.className = 'relic-badge';
      b.innerHTML = `<span class="relic-glyph" style="color:${r.color}">${r.glyph}</span><span>${r.name}</span>`;
      relWrap.appendChild(b);
    }
    panel.appendChild(relWrap);

    // Final Deck Showcase Strip
    const deckLabel = document.createElement('div');
    deckLabel.style.fontSize = '12px';
    deckLabel.style.fontWeight = '800';
    deckLabel.style.color = '#d9c496';
    deckLabel.style.marginTop = '10px';
    deckLabel.textContent = `FINAL DECK (${run.deck.length} CARDS · ${upgradedCount} UPGRADED):`;
    panel.appendChild(deckLabel);

    const deckStrip = document.createElement('div');
    deckStrip.className = 'mini-deck-strip';
    for (const c of run.deck) {
      const def = CARD_CATALOG[c.id];
      const pill = document.createElement('span');
      pill.className = `mini-card-pill type-${def.type}${c.upgraded ? ' is-plus' : ''}`;
      pill.textContent = getCardTitle(c);
      deckStrip.appendChild(pill);
    }
    panel.appendChild(deckStrip);

    const ctas = document.createElement('div');
    ctas.className = 'cta-row';
    const replayBtn = document.createElement('button');
    replayBtn.className = 'primary-cta';
    replayBtn.type = 'button';
    replayBtn.textContent = 'Start New Expedition';
    replayBtn.addEventListener('click', () => this.actions.onNewRun());

    const sameSeedBtn = document.createElement('button');
    sameSeedBtn.className = 'secondary-cta';
    sameSeedBtn.type = 'button';
    sameSeedBtn.textContent = `Replay Seed #${run.seed}`;
    sameSeedBtn.addEventListener('click', () => this.actions.onReplaySeed());

    ctas.append(replayBtn, sameSeedBtn);
    panel.appendChild(ctas);
  }

  openPileModal(title, cards, onSelectCard = null) {
    this.el.pileModalTitle.textContent = `${title} (${cards.length})`;
    this.el.pileModalGrid.innerHTML = '';
    if (cards.length === 0) {
      const empty = document.createElement('p');
      empty.style.color = '#c7d6d2';
      empty.textContent = 'No cards in this pile right now.';
      this.el.pileModalGrid.appendChild(empty);
    } else {
      for (const card of cards) {
        const el = this.buildCardElement(card, { playable: Boolean(onSelectCard) });
        if (onSelectCard) {
          el.addEventListener('click', () => {
            onSelectCard(card);
            this.closePileModal();
          });
        }
        this.el.pileModalGrid.appendChild(el);
      }
    }
    this.el.pileModal.classList.remove('hidden');
  }

  closePileModal() {
    this.el.pileModal.classList.add('hidden');
  }

  isModalOpen() {
    return !this.el.pileModal.classList.contains('hidden');
  }
}
