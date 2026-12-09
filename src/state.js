(function (IM) {
  'use strict';

  const B = IM.BALANCE;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function finite(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  }

  function createLevels() {
    const levels = {};
    for (const stage of B.stages) levels[stage.id] = 1;
    return levels;
  }

  function createTalents() {
    const talents = {};
    for (const talent of B.prestige.talents) talents[talent.id] = 0;
    return talents;
  }

  function rollVein(previousId, pool) {
    const source = (pool || B.veins).filter((vein) => vein.id !== previousId);
    const usable = source.length ? source : (pool || B.veins);
    return usable[Math.floor(Math.random() * usable.length)].id;
  }

  function createVeins(count) {
    const veins = [];
    for (let i = 0; i < count; i += 1) {
      const earlySafe = i === 0
        ? B.veins.filter((vein) => vein.id !== 'gas' && vein.id !== 'collapse')
        : B.veins;
      veins.push(rollVein(veins[veins.length - 1], earlySafe));
    }
    return veins;
  }

  IM.createVeins = createVeins;

  function normalizeVeins(raw, count) {
    const result = [];
    const source = Array.isArray(raw) ? raw : [];
    for (let i = 0; i < count; i += 1) {
      const earlySafe = i === 0
        ? B.veins.filter((vein) => vein.id !== 'gas' && vein.id !== 'collapse')
        : B.veins;
      const candidate = source[i];
      const valid = earlySafe.some((vein) => vein.id === candidate);
      if (valid && candidate !== result[result.length - 1]) {
        result.push(candidate);
      } else {
        result.push(rollVein(result[result.length - 1], earlySafe));
      }
    }
    return result;
  }

  IM.createState = function createState() {
    const now = Date.now();
    return {
      version: B.version,
      coins: B.startCoins,
      totalEarned: 0,
      runEarned: 0,
      totalOre: 0,
      playSeconds: 0,
      levels: createLevels(),
      layer: 0,
      unlocked: 1,
      scene: 0,
      veins: createVeins(B.scenes[0].layers.length),
      underground: 1,
      surface: 0,
      boostRemaining: 0,
      adsWatched: 0,
      drill: {
        unlocked: false,
        ads: 0,
        level: 1
      },
      pickaxe: {
        unlocked: false,
        ads: 0
      },
      core: 0,
      autoSeller: {
        unlocked: false,
        enabled: true
      },
      cartGroup: {
        unlocked: false
      },
      doubleElevator: {
        unlocked: false
      },
      prestige: {
        points: 0,
        totalPoints: 0,
        resets: 0,
        talents: createTalents()
      },
      daily: {
        date: '',
        ore: 0,
        layers: 0,
        ads: 0,
        claimed: {},
        bonusClaimed: false
      },
      achievements: {},
      createdAt: now,
      lastSeen: now
    };
  };

  IM.sanitizeState = function sanitizeState(raw) {
    const base = IM.createState();
    if (!raw || typeof raw !== 'object') return base;

    const levels = createLevels();
    if (raw.levels && typeof raw.levels === 'object') {
      for (const stage of B.stages) {
        levels[stage.id] = clamp(
          Math.floor(finite(raw.levels[stage.id], 1)),
          1,
          9999
        );
      }
    }

    const scene = clamp(
      Math.floor(finite(raw.scene, 0)),
      0,
      B.scenes.length - 1
    );
    const layers = B.scenes[scene].layers;
    const unlocked = clamp(
      Math.floor(finite(raw.unlocked, 1)),
      1,
      layers.length
    );
    const layer = clamp(
      Math.floor(finite(raw.layer, 0)),
      0,
      unlocked - 1
    );
    const veins = normalizeVeins(raw.veins, layers.length);

    const drillRaw = raw.drill && typeof raw.drill === 'object' ? raw.drill : {};
    const drillAds = clamp(Math.floor(finite(drillRaw.ads, 0)), 0, B.drill.unlockAds);
    const drill = {
      unlocked: Boolean(drillRaw.unlocked) || drillAds >= B.drill.unlockAds,
      ads: drillAds,
      level: clamp(Math.floor(finite(drillRaw.level, 1)), 1, B.drill.maxLevel)
    };

    const pickaxeRaw = raw.pickaxe && typeof raw.pickaxe === 'object' ? raw.pickaxe : {};
    const pickaxeAds = clamp(
      Math.floor(finite(pickaxeRaw.ads, 0)),
      0,
      B.pickaxe.unlockAds
    );
    const pickaxe = {
      unlocked: Boolean(pickaxeRaw.unlocked) || pickaxeAds >= B.pickaxe.unlockAds,
      ads: pickaxeAds
    };

    const autoRaw = raw.autoSeller && typeof raw.autoSeller === 'object' ? raw.autoSeller : {};
    const autoSeller = {
      unlocked: Boolean(autoRaw.unlocked) ||
        Math.max(0, Math.floor(finite(raw.prestige && raw.prestige.resets, 0))) >= 1,
      enabled: autoRaw.enabled === undefined ? true : Boolean(autoRaw.enabled)
    };

    const cartRaw = raw.cartGroup && typeof raw.cartGroup === 'object' ? raw.cartGroup : {};
    const cartGroup = {
      unlocked: Boolean(cartRaw.unlocked) ||
        Math.max(0, Math.floor(finite(raw.prestige && raw.prestige.resets, 0))) > 0
    };

    const elevatorRaw = raw.doubleElevator && typeof raw.doubleElevator === 'object' ? raw.doubleElevator : {};
    const doubleElevator = {
      unlocked: Boolean(elevatorRaw.unlocked) ||
        Math.max(0, Math.floor(finite(raw.prestige && raw.prestige.resets, 0))) >= 3
    };

    const prestigeRaw = raw.prestige && typeof raw.prestige === 'object' ? raw.prestige : {};
    const talents = createTalents();
    if (prestigeRaw.talents && typeof prestigeRaw.talents === 'object') {
      for (const talent of B.prestige.talents) {
        talents[talent.id] = clamp(
          Math.floor(finite(prestigeRaw.talents[talent.id], 0)),
          0,
          talent.max
        );
      }
      const legacyGem = Math.floor(finite(prestigeRaw.talents.gem, 0));
      const priceTalent = B.prestige.talents.find((talent) => talent.id === 'price');
      if (legacyGem > 0 && priceTalent) {
        talents.price = clamp(Math.max(talents.price, legacyGem), 0, priceTalent.max);
      }
    }
    const prestige = {
      points: Math.max(0, Math.floor(finite(prestigeRaw.points, 0))),
      totalPoints: Math.max(0, Math.floor(finite(prestigeRaw.totalPoints, 0))),
      resets: Math.max(0, Math.floor(finite(prestigeRaw.resets, 0))),
      talents
    };

    const boostMax = B.ad.duration + 30 * (talents.adDuration || 0);
    const dailyRaw = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
    const claimed = {};
    if (dailyRaw.claimed && typeof dailyRaw.claimed === 'object') {
      for (const contract of B.contracts) claimed[contract.id] = Boolean(dailyRaw.claimed[contract.id]);
    }
    const daily = {
      date: typeof dailyRaw.date === 'string' ? dailyRaw.date : '',
      ore: Math.max(0, finite(dailyRaw.ore, 0)),
      layers: Math.max(0, finite(dailyRaw.layers, 0)),
      ads: Math.max(0, finite(dailyRaw.ads, 0)),
      claimed,
      bonusClaimed: Boolean(dailyRaw.bonusClaimed)
    };

    const achievements = {};
    if (raw.achievements && typeof raw.achievements === 'object') {
      for (const achievement of B.achievements) {
        achievements[achievement.id] = Boolean(raw.achievements[achievement.id]);
      }
    }

    const now = Date.now();

    return {
      version: B.version,
      coins: Math.max(0, finite(raw.coins, base.coins)),
      totalEarned: Math.max(0, finite(raw.totalEarned, 0)),
      runEarned: Math.max(0, finite(raw.runEarned, finite(raw.totalEarned, 0))),
      totalOre: Math.max(0, finite(raw.totalOre, 0)),
      playSeconds: Math.max(0, finite(raw.playSeconds, 0)),
      levels,
      layer,
      unlocked,
      scene,
      veins,
      underground: clamp(finite(raw.underground, 0), 0, B.storage.underground),
      surface: clamp(finite(raw.surface, 0), 0, B.storage.surface),
      boostRemaining: clamp(finite(raw.boostRemaining, 0), 0, boostMax),
      adsWatched: Math.max(0, Math.floor(finite(raw.adsWatched, 0))),
      drill,
      pickaxe,
      core: Math.max(0, finite(raw.core, 0)),
      autoSeller,
      cartGroup,
      doubleElevator,
      prestige,
      daily,
      achievements,
      createdAt: Math.max(0, finite(raw.createdAt, now)),
      lastSeen: Math.min(now + 5 * 60 * 1000, Math.max(0, finite(raw.lastSeen, now)))
    };
  };
})(window.IM = window.IM || {});
