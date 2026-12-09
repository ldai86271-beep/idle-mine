(function (IM) {
  'use strict';

  const B = IM.BALANCE;
  let storageOk = true;

  IM.storageAvailable = function storageAvailable() {
    return storageOk;
  };

  IM.load = function load() {
    try {
      const raw = window.localStorage.getItem(B.saveKey);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      return IM.sanitizeState(data);
    } catch (error) {
      storageOk = false;
      console.warn('[idle-mine] 读档失败', error);
      return null;
    }
  };

  IM.save = function save(state) {
    try {
      state.lastSeen = Date.now();
      window.localStorage.setItem(B.saveKey, JSON.stringify(state));
      storageOk = true;
    } catch (error) {
      storageOk = false;
      console.warn('[idle-mine] 存档失败', error);
    }
  };

  IM.clearSave = function clearSave() {
    try {
      window.localStorage.removeItem(B.saveKey);
    } catch (error) {
      console.warn('[idle-mine] 清档失败', error);
    }
  };
})(window.IM = window.IM || {});
