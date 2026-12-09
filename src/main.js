(function (IM) {
  'use strict';

  const B = IM.BALANCE;
  const STEP = 0.1;
  const DEBUG = new URLSearchParams(window.location.search).get('debug') === '1';

  const saved = IM.load();
  const state = saved || IM.createState();
  if (state.veins && (state.veins[0] === 'gas' || state.veins[0] === 'collapse')) {
    state.veins[0] = 'rich';
  }

  if (DEBUG) {
    const leaderboardBtn = document.getElementById('btnLeaderboard');
    const debugBtn = document.getElementById('btnDebug');
    if (leaderboardBtn) leaderboardBtn.hidden = false;
    if (debugBtn) debugBtn.hidden = false;
    document.body.classList.add('debug-mode');
  }

  if (IM.Analytics) {
    IM.Analytics.track('app_start', {
      resets: state.prestige.resets,
      scene: state.scene,
      layer: state.layer
    });
  }

  const now = Date.now();
  const away = (now - state.lastSeen) / 1000;
  let offline = null;
  if (away > 1) {
    offline = IM.applyOffline(state, away);
  } else {
    state.lastSeen = now;
  }
  IM.ensureDaily(state);
  IM.save(state);

  const canvas = document.getElementById('scene');
  const scene = new IM.MineScene(canvas, state);
  let ui = null;
  let suppressSave = false;

  const actions = {
    upgrade(stageId) {
      const stage = IM.stageById(stageId);
      const cost = IM.stageCost(state, stage);
      if (!IM.affordable(state, cost)) {
        ui.toast('还差 ' + IM.formatInt(Math.ceil(cost - state.coins)) + ' 金币', 'is-bad');
        return;
      }

      const preview = IM.previewGain(state, stageId);
      state.coins -= cost;
      state.levels[stageId] += 1;
      if (IM.Analytics) {
        IM.Analytics.track('upgrade', {
          stage: stageId,
          level: state.levels[stageId],
          cost,
          blocked: Boolean(preview.blocked)
        });
      }
      IM.save(state);
      ui.render();
      IM.Audio.play('upgrade');
      ui.shake();

      if (preview.blocked) {
        ui.toast(
          stage.name + ' Lv.' + state.levels[stageId] + ' · 仍被' +
          IM.stageById(preview.bottleneck).name + '卡住',
          'is-bad'
        );
      } else {
        ui.toast(
          stage.name + ' Lv.' + state.levels[stageId] + ' · ' +
          IM.formatPercent(preview.gain) + ' 产能',
          'is-gold'
        );
      }
    },

    upgradeDrill() {
      if (!IM.drillUnlocked(state)) {
        ui.toast('钻机尚未解锁');
        return;
      }
      if (state.drill.level >= B.drill.maxLevel) {
        ui.toast('钻机已经满级');
        return;
      }
      const cost = IM.drillCost(state);
      if (!IM.affordable(state, cost)) {
        ui.toast('还差 ' + IM.formatInt(Math.ceil(cost - state.coins)) + ' 金币', 'is-bad');
        IM.Audio.play('error');
        return;
      }
      const preview = IM.drillPreviewGain(state);
      state.coins -= cost;
      state.drill.level += 1;
      if (IM.Analytics) {
        IM.Analytics.track('drill_upgrade', { level: state.drill.level, cost });
      }
      IM.save(state);
      ui.render();
      IM.Audio.play('upgrade');
      ui.shake();
      ui.toast(
        '钻机 Lv.' + state.drill.level + ' · 全产线 ' +
        IM.formatPercent(preview.gain) + ' 提升',
        'is-gold'
      );
    },

    watchDrillAd() {
      if (state.drill.unlocked) return;
      state.drill.ads = Math.min(B.drill.unlockAds, state.drill.ads + 1);
      if (state.drill.ads >= B.drill.unlockAds) {
        state.drill.unlocked = true;
        state.drill.ads = B.drill.unlockAds;
        if (state.daily) state.daily.ads += 1;
        if (IM.Analytics) IM.Analytics.track('drill_unlock');
        IM.save(state);
        ui.render();
        IM.Audio.play('prestige');
        ui.toast('钻机已永久解锁 · 全产线 +10%', 'is-gold');
      } else {
        if (state.daily) state.daily.ads += 1;
        if (IM.Analytics) IM.Analytics.track('drill_ad_progress', { ads: state.drill.ads });
        IM.save(state);
        ui.render();
        ui.toast('钻机进度 ' + state.drill.ads + ' / ' + B.drill.unlockAds);
      }
    },

    watchPickaxeAd() {
      if (state.pickaxe.unlocked) return;
      state.pickaxe.ads = Math.min(B.pickaxe.unlockAds, state.pickaxe.ads + 1);
      if (state.daily) state.daily.ads += 1;
      if (state.pickaxe.ads >= B.pickaxe.unlockAds) {
        state.pickaxe.unlocked = true;
        state.pickaxe.ads = B.pickaxe.unlockAds;
        if (IM.Analytics) IM.Analytics.track('pickaxe_unlock');
        IM.save(state);
        ui.render();
        IM.Audio.play('prestige');
        ui.toast('黄金镐已永久解锁 · 全产线 +15%', 'is-gold');
      } else {
        if (IM.Analytics) IM.Analytics.track('pickaxe_ad_progress', { ads: state.pickaxe.ads });
        IM.save(state);
        ui.render();
        ui.toast('黄金镐进度 ' + state.pickaxe.ads + ' / ' + B.pickaxe.unlockAds);
      }
    },

    upgradeTalent(talentId) {
      const talent = IM.talentById(talentId);
      if (!talent) return;
      const level = state.prestige.talents[talentId] || 0;
      if (state.prestige.points < 1) {
        ui.toast('没有可用天赋点', 'is-bad');
        return;
      }
      if (level >= talent.max) {
        ui.toast('这个天赋已经满级');
        return;
      }
      if (!IM.talentAvailable(state, talent)) {
        ui.toast('前置天赋还没满足', 'is-bad');
        return;
      }

      state.prestige.points -= 1;
      state.prestige.talents[talentId] = level + 1;
      if (IM.Analytics) {
        IM.Analytics.track('talent_upgrade', { talent: talentId, level: level + 1 });
      }
      IM.save(state);
      ui.render();
      ui.showTalents(true);
      ui.toast(talent.name + ' 升到 ' + (level + 1) + ' 级', 'is-gold');
    },

    resetTalents() {
      let spent = 0;
      for (const talent of B.prestige.talents) {
        spent += state.prestige.talents[talent.id] || 0;
        state.prestige.talents[talent.id] = 0;
      }
      if (spent <= 0) {
        ui.toast('还没有投入天赋点');
        return;
      }
      state.prestige.points += spent;
      IM.save(state);
      ui.render();
      ui.showTalents(true);
      ui.toast('已返还 ' + spent + ' 点天赋点', 'is-gold');
    },

    prestige() {
      if (state.unlocked < B.prestige.minLayers) {
        ui.toast('需要先开拓到第 4 层', 'is-bad');
        return;
      }
      if (!IM.coreComplete(state)) {
        ui.toast('先采完第 4 层的矿脉核心', 'is-bad');
        return;
      }

      const points = IM.prestigePoints(state);
      const nextScene = IM.nextScene(state);

      state.prestige.points += points;
      state.prestige.totalPoints += points;
      state.prestige.resets += 1;
      state.coins = IM.startCoins(state);
      state.layer = 0;
      state.unlocked = 1;
      state.underground = 0;
      state.surface = 0;
      state.boostRemaining = 0;
      state.runEarned = 0;
      state.core = 0;
      for (const stage of B.stages) {
        state.levels[stage.id] = 1;
      }
      if (state.prestige.resets >= 1) state.autoSeller.unlocked = true;
      if (state.prestige.resets >= 2) state.cartGroup.unlocked = true;
      if (state.prestige.resets >= 3) state.doubleElevator.unlocked = true;
      if (nextScene) {
        state.scene += 1;
      }
      state.veins = IM.createVeins(IM.sceneLayers(state).length);
      if (IM.Analytics) {
        IM.Analytics.track('prestige', {
          points,
          resets: state.prestige.resets,
          scene: state.scene
        });
      }

      const unlockText = state.prestige.resets === 1
        ? ' · 解锁自动售矿机'
        : state.prestige.resets === 2
          ? ' · 解锁矿车编组'
          : state.prestige.resets === 3
            ? ' · 解锁双层电梯'
            : '';

      IM.save(state);
      ui.closeModal();
      ui.render();
      IM.Audio.play('prestige');
      ui.shake();

      if (nextScene) {
        ui.toast(
          points > 0
            ? '转生完成 · +' + points + ' 天赋点' + unlockText + ' · 已进入' + nextScene.name
            : '转生完成 · 天赋已满' + unlockText + ' · 已进入' + nextScene.name,
          'is-gold'
        );
      } else {
        ui.toast(
          (points > 0 ? '转生完成 · +' + points + ' 天赋点' : '转生完成 · 天赋已满') + unlockText,
          'is-gold'
        );
      }
    },

    unlockNextLayer() {
      const next = IM.nextLayer(state);
      if (!next) {
        ui.toast('已经开采到最深一层');
        return;
      }
      const cost = IM.layerUnlockCost(state);
      if (!IM.affordable(state, cost)) {
        ui.toast('还差 ' + IM.formatInt(Math.ceil(cost - state.coins)) + ' 金币', 'is-bad');
        return;
      }

      state.coins -= cost;
      state.unlocked += 1;
      state.layer = state.unlocked - 1;
      if (state.daily) state.daily.layers += 1;
      IM.clampBuffers(state);
      const mod = IM.layerModifier(state);
      if (IM.Analytics) {
        IM.Analytics.track('unlock_layer', { layer: state.unlocked, cost, vein: mod.id });
      }
      IM.save(state);
      ui.render();
      IM.Audio.play('layer');
      ui.shake();
      ui.toast(
        '第 ' + state.unlocked + ' 层 · ' + mod.name + '：' + mod.desc,
        'is-gold'
      );
    },

    switchLayer(index) {
      if (index >= state.unlocked) {
        ui.toast('第 ' + (index + 1) + ' 层尚未开拓', 'is-bad');
        return;
      }
      if (index === state.layer) return;
      state.layer = index;
      IM.clampBuffers(state);
      if (IM.Analytics) IM.Analytics.track('switch_layer', { layer: index + 1 });
      IM.save(state);
      ui.render();
      const mod = IM.layerModifier(state);
      IM.Audio.play('tap');
      ui.toast('第 ' + (index + 1) + ' 层 · ' + mod.name + '：' + mod.desc);
    },

    grantBoost() {
      if (IM.adDisabled(state)) {
        ui.toast(IM.layerModifier(state).name + '：广告加速失效', 'is-bad');
        return;
      }
      state.boostRemaining = IM.boostDuration(state);
      state.adsWatched += 1;
      if (state.daily) state.daily.ads += 1;
      if (IM.Analytics) IM.Analytics.track('boost_start', { seconds: state.boostRemaining });
      IM.save(state);
      ui.render();
      IM.Audio.play('boost');
      ui.shake();
      ui.toast('生产 ×3 已开启 · ' + IM.formatTimer(IM.boostDuration(state)), 'is-gold');
    },

    toggleAutoSeller() {
      if (!state.autoSeller.unlocked) {
        ui.toast('第一次转生后解锁自动售矿机');
        return;
      }
      state.autoSeller.enabled = !state.autoSeller.enabled;
      IM.save(state);
      ui.render();
      IM.Audio.play('tap');
      ui.toast(state.autoSeller.enabled ? '自动售矿机已开启' : '自动售矿机已关闭');
    },

    claimContract(contractId) {
      IM.ensureDaily(state);
      const contract = B.contracts.find((item) => item.id === contractId);
      if (!contract) return;
      if (state.daily.claimed[contractId]) {
        ui.toast('这个合同已经领取过了');
        return;
      }
      if (IM.contractProgress(state, contract) < IM.contractTarget(state, contract)) {
        ui.toast('合同还没完成', 'is-bad');
        return;
      }

      const reward = IM.contractReward(state);
      state.coins += reward;
      state.totalEarned += reward;
      state.daily.claimed[contractId] = true;
      let bonus = 0;
      if (IM.contractsAllClaimed(state) && !state.daily.bonusClaimed) {
        state.daily.bonusClaimed = true;
        if (!IM.talentsMaxed(state)) {
          state.prestige.points += 1;
          state.prestige.totalPoints += 1;
          bonus = 1;
        }
      }
      if (IM.Analytics) {
        IM.Analytics.track('contract_claim', { id: contractId, reward, bonus });
      }
      IM.save(state);
      ui.render();
      if (ui.el.modalRoot.querySelector('[data-contract]')) ui.showContracts();
      IM.Audio.play('upgrade');
      ui.toast(
        '合同奖励 +' + IM.formatInt(reward) + ' 金币' + (bonus ? ' · 全部完成 +1 天赋点' : ''),
        'is-gold'
      );
    },

    reset() {
      suppressSave = true;
      IM.clearSave();
      window.location.reload();
    },

    debugCoins(amount) {
      state.coins += amount;
      IM.save(state);
      ui.render();
      ui.toast('+' + IM.formatInt(amount) + ' 金币', 'is-gold');
    },

    debugCore() {
      state.core = IM.coreTarget(state);
      IM.save(state);
      ui.render();
      ui.toast('矿脉核心已采完', 'is-gold');
    },

    debugPickaxe() {
      state.pickaxe.unlocked = true;
      state.pickaxe.ads = B.pickaxe.unlockAds;
      IM.save(state);
      ui.render();
      ui.toast('黄金镐已解锁', 'is-gold');
    },

    debugLevels(amount) {
      for (const stage of B.stages) {
        state.levels[stage.id] += amount;
      }
      IM.save(state);
      ui.render();
      ui.toast('全部设备 +' + amount + ' 级', 'is-gold');
    },

    debugOffline(seconds) {
      const result = IM.applyOffline(state, seconds);
      IM.save(state);
      ui.render();
      ui.showOffline(result);
    },

    debugUnlock() {
      const layers = IM.sceneLayers(state);
      if (state.unlocked >= layers.length) {
        ui.toast('已经解锁当前矿区全部矿层');
        return;
      }
      state.unlocked += 1;
      state.layer = state.unlocked - 1;
      if (state.daily) state.daily.layers += 1;
      IM.clampBuffers(state);
      const mod = IM.layerModifier(state);
      IM.save(state);
      ui.render();
      ui.toast('解锁第 ' + state.unlocked + ' 层 · ' + mod.name, 'is-gold');
    },

    debugUnlockDrill() {
      state.drill.unlocked = true;
      state.drill.ads = B.drill.unlockAds;
      IM.save(state);
      ui.render();
      ui.toast('钻机已解锁', 'is-gold');
    },

    debugTalentPoints(amount) {
      state.prestige.points += amount;
      state.prestige.totalPoints += amount;
      IM.save(state);
      ui.render();
      ui.toast('+' + amount + ' 天赋点', 'is-gold');
    }
  };

  ui = new IM.GameUI(state, actions);
  scene.draw();

  document.addEventListener('pointerdown', () => IM.Audio.unlock(), { once: true });
  document.addEventListener('keydown', () => IM.Audio.unlock(), { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) IM.Audio.pauseForBackground();
    else IM.Audio.resumeFromBackground();
  });

  if (offline && offline.seconds >= B.offline.minSeconds) {
    window.setTimeout(() => ui.showOffline(offline), 500);
  } else if (offline && offline.coins >= 1) {
    window.setTimeout(() => {
      ui.toast(
        '离开 ' + Math.round(offline.seconds) + ' 秒，+' + IM.formatInt(offline.coins) + ' 金币',
        'is-gold'
      );
    }, 500);
  }

  let last = performance.now();
  let acc = 0;
  let lastUi = 0;
  let lastSave = performance.now();

  function loop(nowMs) {
    const raw = Math.min(0.5, Math.max(0, (nowMs - last) / 1000));
    last = nowMs;

    if (!document.hidden) {
      acc += raw;
      let steps = 0;
      while (acc >= STEP && steps < 8) {
        IM.step(state, STEP);
        acc -= STEP;
        steps += 1;
      }
      if (steps >= 8) acc = 0;

      scene.update(raw);
      scene.draw();

      if (nowMs - lastUi >= 100) {
        ui.render();
        lastUi = nowMs;
      }

      if (nowMs - lastSave >= 5000) {
        if (!suppressSave) IM.save(state);
        lastSave = nowMs;
      }
    }

    window.requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!suppressSave) IM.save(state);
      return;
    }

    const gap = (Date.now() - state.lastSeen) / 1000;
    if (gap > 1) {
      const result = IM.applyOffline(state, gap);
      IM.save(state);
      ui.render();
      if (gap >= B.offline.minSeconds) {
        ui.showOffline(result);
      } else if (result.coins >= 1) {
        ui.toast('离开 ' + Math.round(gap) + ' 秒，+' + IM.formatInt(result.coins) + ' 金币', 'is-gold');
      }
    }

    last = performance.now();
    acc = 0;
    lastUi = 0;
  });

  window.addEventListener('pagehide', () => {
    if (!suppressSave) IM.save(state);
  });

  window.requestAnimationFrame(loop);

  window.__idleMine = {
    state,
    actions,
    scene,
    get ui() { return ui; }
  };
})(window.IM = window.IM || {});
