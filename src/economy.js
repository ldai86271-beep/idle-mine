(function (IM) {
  'use strict';

  const B = IM.BALANCE;

  IM.stageById = function stageById(id) {
    return B.stages.find((stage) => stage.id === id) || B.stages[0];
  };

  IM.talentById = function talentById(id) {
    return B.prestige.talents.find((talent) => talent.id === id) || null;
  };

  IM.currentScene = function currentScene(state) {
    return B.scenes[state.scene] || B.scenes[0];
  };

  IM.sceneLayers = function sceneLayers(state) {
    return IM.currentScene(state).layers;
  };

  IM.currentLayer = function currentLayer(state) {
    return IM.sceneLayers(state)[state.layer] || IM.sceneLayers(state)[0];
  };

  IM.layerModifier = function layerModifier(state) {
    const id = state.veins && state.veins[state.layer];
    return B.veins.find((vein) => vein.id === id) || B.veins[0];
  };

  IM.layerPrice = function layerPrice(state) {
    const mod = IM.layerModifier(state);
    const priceTalent = 1 + 0.03 * (state.prestige.talents.price || 0);
    return IM.currentLayer(state).price * (mod.price || 1) * priceTalent;
  };

  IM.storageCaps = function storageCaps(state) {
    const mod = IM.layerModifier(state);
    const veinMult = mod.storage || 1;
    const talentMult = 1 + 0.10 * (state.prestige.talents.storage || 0);
    const mult = veinMult * talentMult;
    return {
      underground: Math.max(1, Math.floor(B.storage.underground * mult)),
      surface: Math.max(1, Math.floor(B.storage.surface * mult))
    };
  };

  IM.veinRateMult = function veinRateMult(state, stageId) {
    const mod = IM.layerModifier(state);
    return (mod.rates && mod.rates[stageId]) || 1;
  };

  IM.adDisabled = function adDisabled(state) {
    return Boolean(IM.layerModifier(state).adDisabled);
  };

  IM.layerOfflineMult = function layerOfflineMult(state) {
    return IM.layerModifier(state).offline || 1;
  };

  IM.clampBuffers = function clampBuffers(state) {
    const caps = IM.storageCaps(state);
    state.underground = Math.min(state.underground, caps.underground);
    state.surface = Math.min(state.surface, caps.surface);
  };

  IM.nextLayer = function nextLayer(state) {
    const layers = IM.sceneLayers(state);
    return state.unlocked < layers.length ? layers[state.unlocked] : null;
  };

  IM.nextScene = function nextScene(state) {
    return state.scene + 1 < B.scenes.length ? B.scenes[state.scene + 1] : null;
  };

  IM.costLayer = function costLayer(state) {
    const layers = IM.sceneLayers(state);
    const index = Math.min(layers.length - 1, Math.max(0, state.unlocked - 1));
    return layers[index];
  };

  IM.costMultiplier = function costMultiplier(state) {
    return IM.costLayer(state).price;
  };

  IM.stageCost = function stageCost(state, stage) {
    const level = state.levels[stage.id] || 1;
    const discount = 1 - 0.03 * (state.prestige.talents.discount || 0);
    return Math.floor(
      stage.baseCost *
      Math.pow(stage.costGrowth, level - 1) *
      IM.costMultiplier(state) *
      discount
    );
  };

  IM.boostMultiplier = function boostMultiplier(state) {
    if (IM.adDisabled(state)) return 1;
    return state.boostRemaining > 0 ? B.ad.multiplier : 1;
  };

  IM.boostDuration = function boostDuration(state) {
    return B.ad.duration + 30 * (state.prestige.talents.adDuration || 0);
  };

  IM.drillUnlocked = function drillUnlocked(state) {
    return Boolean(state.drill && state.drill.unlocked);
  };

  IM.drillMultiplier = function drillMultiplier(state) {
    if (!IM.drillUnlocked(state)) return 1;
    const talent = state.prestige.talents.drill || 0;
    const perLevel = B.drill.bonusPerLevel + 0.02 * talent;
    return 1 + perLevel * (state.drill.level || 1);
  };

  IM.drillBonusPercent = function drillBonusPercent(state) {
    return (IM.drillMultiplier(state) - 1) * 100;
  };

  IM.drillCost = function drillCost(state) {
    const level = state.drill.level || 1;
    const discount = 1 - 0.03 * (state.prestige.talents.discount || 0);
    return Math.floor(
      B.drill.baseCost *
      Math.pow(B.drill.costGrowth, level - 1) *
      IM.costMultiplier(state) *
      discount
    );
  };

  IM.autoSellerRate = function autoSellerRate(state) {
    if (!state.autoSeller || !state.autoSeller.unlocked || !state.autoSeller.enabled) {
      return 0;
    }
    return IM.rates(state).transport * 0.5;
  };

  IM.autoSellerPrice = function autoSellerPrice(state) {
    return IM.layerPrice(state) * 0.8;
  };

  IM.talentLevel = function talentLevel(state, id) {
    return state.prestige.talents[id] || 0;
  };

  IM.talentMultiplier = function talentMultiplier(state, stageId) {
    const t = state.prestige.talents;
    let mult = 1;
    if (stageId === 'mining') mult += 0.06 * (t.mining || 0);
    if (stageId === 'elevator') mult += 0.06 * (t.elevator || 0);
    if (stageId === 'transport') mult += 0.06 * (t.transport || 0) + 0.05 * (t.cart || 0);
    mult += 0.02 * (t.global || 0);
    return mult * IM.drillMultiplier(state);
  };

  IM.rateAtLevel = function rateAtLevel(stage, level, multiplier, talentMult) {
    const mult = multiplier === undefined ? 1 : multiplier;
    const talent = talentMult === undefined ? 1 : talentMult;
    return stage.baseRate * Math.pow(stage.rateGrowth, level - 1) * mult * talent;
  };

  IM.rateFor = function rateFor(state, stage, multiplier) {
    const level = state.levels[stage.id] || 1;
    const special = stage.id === 'transport' && state.cartGroup && state.cartGroup.unlocked
      ? B.cartGroup.transportMultiplier
      : stage.id === 'elevator' && state.doubleElevator && state.doubleElevator.unlocked
        ? 1.5
        : 1;
    const pickaxe = state.pickaxe && state.pickaxe.unlocked ? 1 + B.pickaxe.bonus : 1;
    return IM.rateAtLevel(
      stage,
      level,
      multiplier,
      IM.talentMultiplier(state, stage.id)
    ) * IM.veinRateMult(state, stage.id) * special * pickaxe;
  };

  IM.rateForLevel = function rateForLevel(state, stage, level, multiplier) {
    const special = stage.id === 'transport' && state.cartGroup && state.cartGroup.unlocked
      ? B.cartGroup.transportMultiplier
      : stage.id === 'elevator' && state.doubleElevator && state.doubleElevator.unlocked
        ? 1.5
        : 1;
    const pickaxe = state.pickaxe && state.pickaxe.unlocked ? 1 + B.pickaxe.bonus : 1;
    return IM.rateAtLevel(
      stage,
      level,
      multiplier,
      IM.talentMultiplier(state, stage.id)
    ) * IM.veinRateMult(state, stage.id) * special * pickaxe;
  };

  IM.rates = function rates(state) {
    const mult = IM.boostMultiplier(state);
    const result = {};
    for (const stage of B.stages) {
      result[stage.id] = IM.rateFor(state, stage, mult);
    }
    return result;
  };

  IM.baseRates = function baseRates(state) {
    const result = {};
    for (const stage of B.stages) {
      result[stage.id] = IM.rateFor(state, stage, 1);
    }
    return result;
  };

  IM.bottleneckFromRates = function bottleneckFromRates(rates) {
    const order = ['transport', 'elevator', 'mining'];
    let id = order[0];
    let value = rates[id];
    for (const key of order) {
      if (rates[key] < value - 1e-9) {
        id = key;
        value = rates[key];
      }
    }
    return id;
  };

  IM.bottleneck = function bottleneck(state) {
    return IM.bottleneckFromRates(IM.rates(state));
  };

  IM.minRate = function minRate(state) {
    const rates = IM.rates(state);
    return Math.min(rates.mining, rates.elevator, rates.transport);
  };

  IM.income = function income(state) {
    return IM.minRate(state) * IM.layerPrice(state);
  };

  IM.baseIncome = function baseIncome(state) {
    const rates = IM.baseRates(state);
    const min = Math.min(rates.mining, rates.elevator, rates.transport);
    return min * IM.layerPrice(state);
  };

  IM.offlineEfficiency = function offlineEfficiency(state) {
    return Math.min(1, B.offline.efficiency + 0.10 * (state.prestige.talents.offline || 0));
  };

  IM.layerUnlockCost = function layerUnlockCost(state) {
    const next = IM.nextLayer(state);
    if (!next) return null;
    const index = state.unlocked;
    const resetScale = 1 + (0.05 + 0.10 * index) * state.prestige.resets;
    return Math.floor(next.cost * resetScale);
  };

  IM.affordable = function affordable(state, cost) {
    return state.coins + 1e-9 >= cost;
  };

  IM.previewGain = function previewGain(state, stageId) {
    const stage = IM.stageById(stageId);
    const mult = IM.boostMultiplier(state);
    const rates = IM.rates(state);
    const currentMin = Math.min(rates.mining, rates.elevator, rates.transport);

    const nextRates = Object.assign({}, rates);
    nextRates[stageId] = IM.rateForLevel(state, stage, state.levels[stageId] + 1, mult);

    const nextMin = Math.min(nextRates.mining, nextRates.elevator, nextRates.transport);
    const gain = currentMin > 0 ? (nextMin / currentMin - 1) * 100 : 0;
    const nextBottleneck = IM.bottleneckFromRates(nextRates);

    return {
      gain,
      nextRate: nextRates[stageId],
      nextMin,
      bottleneck: nextBottleneck,
      blocked: gain < 0.05
    };
  };

  IM.drillPreviewGain = function drillPreviewGain(state) {
    if (!IM.drillUnlocked(state)) return { gain: 0, nextMult: 1 };
    const current = IM.drillMultiplier(state);
    const talent = state.prestige.talents.drill || 0;
    const perLevel = B.drill.bonusPerLevel + 0.02 * talent;
    const next = 1 + perLevel * (state.drill.level + 1);
    return {
      gain: current > 0 ? (next / current - 1) * 100 : 0,
      nextMult: next
    };
  };

  IM.prestigePoints = function prestigePoints(state) {
    if (IM.talentsMaxed(state)) return 0;
    return B.prestige.gainPerReset;
  };

  IM.talentsMaxed = function talentsMaxed(state) {
    return B.prestige.talents.every(
      (talent) => (state.prestige.talents[talent.id] || 0) >= talent.max
    );
  };

  IM.todayKey = function todayKey() {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');
  };

  IM.ensureDaily = function ensureDaily(state) {
    const today = IM.todayKey();
    if (!state.daily) {
      state.daily = { date: today, ore: 0, layers: 0, ads: 0, claimed: {}, bonusClaimed: false };
      return true;
    }
    if (state.daily.date === today) return false;
    state.daily = { date: today, ore: 0, layers: 0, ads: 0, claimed: {}, bonusClaimed: false };
    return true;
  };

  IM.contractReward = function contractReward(state) {
    return Math.max(300, Math.floor(IM.income(state) * 30));
  };

  IM.contractTarget = function contractTarget(state, contract) {
    return contract.target + (contract.step || 0) * state.prestige.resets;
  };

  IM.contractProgress = function contractProgress(state, contract) {
    return Math.min(IM.contractTarget(state, contract), state.daily[contract.stat] || 0);
  };

  IM.contractsAllClaimed = function contractsAllClaimed(state) {
    return B.contracts.every((contract) => state.daily.claimed[contract.id]);
  };

  IM.achievementCondition = function achievementCondition(state, achievement) {
    switch (achievement.type) {
      case 'totalOre':
        return state.totalOre >= achievement.target;
      case 'stageLevel':
        return B.stages.some((stage) => (state.levels[stage.id] || 1) >= achievement.target);
      case 'allStages':
        return B.stages.every((stage) => (state.levels[stage.id] || 1) >= achievement.target);
      case 'drillLevel':
        return (state.drill.level || 1) >= achievement.target;
      case 'drill':
        return Boolean(state.drill.unlocked);
      case 'unlocked':
        return state.unlocked >= achievement.target;
      case 'resets':
        return state.prestige.resets >= achievement.target;
      case 'playTime':
        return state.playSeconds >= achievement.target;
      case 'ads':
        return state.adsWatched >= achievement.target;
      case 'runEarned':
        return state.runEarned >= achievement.target;
      default:
        return false;
    }
  };

  IM.updateAchievements = function updateAchievements(state) {
    if (!state.achievements) state.achievements = {};
    let changed = false;
    for (const achievement of B.achievements) {
      if (state.achievements[achievement.id]) continue;
      if (IM.achievementCondition(state, achievement)) {
        state.achievements[achievement.id] = true;
        changed = true;
      }
    }
    return changed;
  };

  IM.achievementDone = function achievementDone(state, achievement) {
    return Boolean(state.achievements && state.achievements[achievement.id]) ||
      IM.achievementCondition(state, achievement);
  };

  IM.canPrestige = function canPrestige(state) {
    return state.unlocked >= B.prestige.minLayers && IM.coreComplete(state);
  };

  IM.coreTarget = function coreTarget(state) {
    return B.core.baseTarget + B.core.perReset * state.prestige.resets;
  };

  IM.coreComplete = function coreComplete(state) {
    return (state.core || 0) >= IM.coreTarget(state);
  };

  IM.prestigeSpent = function prestigeSpent(state) {
    let spent = 0;
    for (const talent of B.prestige.talents) {
      spent += state.prestige.talents[talent.id] || 0;
    }
    return spent;
  };

  IM.startCoins = function startCoins(state) {
    return B.startCoins + 50 * (state.prestige.talents.startCoins || 0);
  };

  IM.talentAvailable = function talentAvailable(state, talent) {
    const req = talent.requires;
    if (!req) return true;
    if (req.drillUnlocked && !IM.drillUnlocked(state)) return false;
    if (req.anyRoot) {
      const roots = ['mining', 'elevator', 'transport'];
      if (!roots.some((id) => (state.prestige.talents[id] || 0) >= req.anyRoot)) return false;
    }
    for (const key of Object.keys(req)) {
      if (key === 'anyRoot' || key === 'drillUnlocked') continue;
      if ((state.prestige.talents[key] || 0) < req[key]) return false;
    }
    return true;
  };

  IM.formatInt = function formatInt(value) {
    if (!Number.isFinite(value)) return '0';
    return Math.max(0, Math.floor(value)).toLocaleString('en-US');
  };

  IM.formatCompact = function formatCompact(value) {
    const n = Math.max(0, Number.isFinite(value) ? value : 0);
    if (n < 10000) return IM.formatInt(n);
    if (n < 100000000) {
      const wan = n / 10000;
      return (wan >= 100 ? wan.toFixed(0) : wan.toFixed(1)) + '万';
    }
    return (n / 100000000).toFixed(2) + '亿';
  };

  IM.formatRate = function formatRate(value) {
    const n = Math.max(0, Number.isFinite(value) ? value : 0);
    if (n >= 10000) return IM.formatCompact(n);
    if (n >= 100) return n.toFixed(0);
    return n.toFixed(1);
  };

  IM.formatPrice = function formatPrice(value) {
    return (Number.isFinite(value) ? value : 0).toFixed(2);
  };

  IM.formatPercent = function formatPercent(value) {
    const abs = Math.abs(value);
    const digits = abs >= 10 ? 0 : 1;
    const sign = value > 0 ? '+' : '';
    return sign + value.toFixed(digits) + '%';
  };

  IM.formatTimer = function formatTimer(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  };

  IM.formatOfflineTime = function formatOfflineTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    if (h > 0) return h + ' 小时 ' + m + ' 分';
    if (m > 0) return m + ' 分';
    return total + ' 秒';
  };
})(window.IM = window.IM || {});
