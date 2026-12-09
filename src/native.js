(function (IM) {
  'use strict';

  let initialized = false;

  function initNative() {
    if (initialized) return;
    const cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) {
      return;
    }
    initialized = true;

    const plugins = cap.Plugins || {};

    try {
      if (plugins.ScreenOrientation) {
        plugins.ScreenOrientation.lock({ orientation: 'portrait' }).catch(() => {});
      }
    } catch (error) {
      // 方向锁定失败时保持默认，不阻塞游戏。
    }

    try {
      if (plugins.StatusBar) {
        plugins.StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
        plugins.StatusBar.setBackgroundColor({ color: '#070b0e' }).catch(() => {});
        plugins.StatusBar.setStyle({ style: 'LIGHT' }).catch(() => {});
      }
    } catch (error) {
      // 状态栏适配失败时保持系统默认。
    }

    try {
      if (plugins.App) {
        plugins.App.addListener('appStateChange', (state) => {
          if (state.isActive) IM.Audio.resumeFromBackground();
          else IM.Audio.pauseForBackground();
        });
      }
    } catch (error) {
      // 没有 App 插件时由 visibilitychange 兜底。
    }
  }

  document.addEventListener('deviceready', initNative, { once: true });
  window.addEventListener('load', initNative, { once: true });
  if (document.readyState === 'complete') initNative();
})(window.IM = window.IM || {});
