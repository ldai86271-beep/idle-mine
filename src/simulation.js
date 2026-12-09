(function (IM) {
  'use strict';

  const B = IM.BALANCE;

  IM.step = function step(state, dt) {
    const delta = Math.min(0.5, Math.max(0, dt));
    if (delta <= 0) return { earned: 0, sold: 0 };

    const rates = IM.rates(state);
    const price = IM.layerPrice(state);
    const caps = IM.storageCaps(state);
    IM.clampBuffers(state);

    const capU = caps.underground;
    const capS = caps.surface;

    const mined = Math.min(rates.mining * delta, capU - state.underground);
    if (mined > 0) {
      state.underground += mined;
      state.totalOre += mined;
      if (state.daily) state.daily.ore += mined;
      if (state.layer === IM.sceneLayers(state).length - 1) {
        state.core = Math.min(IM.coreTarget(state), (state.core || 0) + mined);
      }
    }

    const lifted = Math.min(
      rates.elevator * delta,
      state.underground,
      capS - state.surface
    );
    if (lifted > 0) {
      state.underground -= lifted;
      state.surface += lifted;
    }

    const sold = Math.min(rates.transport * delta, state.surface);
    if (sold > 0) {
      state.surface -= sold;
      state.coins += sold * price;
      state.totalEarned += sold * price;
      state.runEarned += sold * price;
    }

    const autoRate = IM.autoSellerRate(state);
    if (autoRate > 0 && state.surface > 0) {
      const autoSold = Math.min(autoRate * delta, state.surface);
      const autoPrice = IM.autoSellerPrice(state);
      state.surface -= autoSold;
      state.coins += autoSold * autoPrice;
      state.totalEarned += autoSold * autoPrice;
      state.runEarned += autoSold * autoPrice;
    }

    if (state.boostRemaining > 0 && !IM.adDisabled(state)) {
      state.boostRemaining = Math.max(0, state.boostRemaining - delta);
    }

    state.playSeconds += delta;

    return { earned: sold * price, sold };
  };

  IM.applyOffline = function applyOffline(state, seconds) {
    const rawSeconds = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const cappedSeconds = Math.min(rawSeconds, B.offline.capSeconds);
    const rate = IM.baseIncome(state) *
      IM.offlineEfficiency(state) *
      IM.layerOfflineMult(state);
    const coins = rate * cappedSeconds;

    state.coins += coins;
    state.totalEarned += coins;
    state.runEarned += coins;
    state.lastSeen = Date.now();

    return {
      seconds: cappedSeconds,
      rawSeconds,
      capped: rawSeconds > B.offline.capSeconds,
      rate,
      coins
    };
  };
})(window.IM = window.IM || {});
