(function (IM) {
  'use strict';

  const KEY = 'idle-mine-analytics-v1';
  const MAX_EVENTS = 300;
  let queue = [];

  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) queue = parsed.slice(-MAX_EVENTS);
    }
  } catch (error) {
    queue = [];
  }

  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(queue.slice(-MAX_EVENTS)));
    } catch (error) {
      // 本地存储不可用时只保留内存队列。
    }
  }

  IM.Analytics = {
    track(name, data) {
      queue.push({
        t: Date.now(),
        name: String(name || 'unknown'),
        data: data && typeof data === 'object' ? data : undefined
      });
      if (queue.length > MAX_EVENTS) queue = queue.slice(-MAX_EVENTS);
      persist();
    },
    getEvents() {
      return queue.slice();
    },
    count() {
      return queue.length;
    },
    clear() {
      queue = [];
      persist();
    }
  };
})(window.IM = window.IM || {});
