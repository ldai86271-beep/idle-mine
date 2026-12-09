(function (IM) {
  'use strict';

  const KEY = 'idle-mine-audio-v1';
  const BGM_KEY = 'idle-mine-bgm-v1';
  let ctx = null;
  let master = null;
  let bgmGain = null;
  let bgmVolume = 0.20;
  let enabled = true;
  let bgmMode = 'main';
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmTrack = null;
  let adPaused = false;
  let adWasPlaying = false;
  let backgroundPaused = false;
  let backgroundWasPlaying = false;
  let sceneId = 'iron';

  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === '0') enabled = false;
  } catch (error) {
    enabled = true;
  }

  const TRACKS = {
    main: {
      step: 0.22,
      bass: [220, 0, 220, 293.7, 196, 0, 196, 261.6, 174.6, 0, 174.6, 233.1, 196, 0, 196, 261.6],
      lead: [0, 440, 0, 523.3, 0, 392, 0, 440, 0, 349.2, 0, 392, 0, 440, 523.3, 0]
    },
    iron: {
      step: 0.22,
      bass: [110, 0, 110, 146.8, 98, 0, 98, 130.8, 87.3, 0, 87.3, 116.5, 98, 0, 98, 130.8],
      lead: [0, 220, 0, 261.6, 0, 196, 0, 220, 0, 174.6, 0, 196, 0, 220, 261.6, 0]
    },
    crystal: {
      step: 0.18,
      bass: [130.8, 0, 130.8, 174.6, 116.5, 0, 116.5, 155.6, 104.6, 0, 104.6, 139.7, 116.5, 0, 116.5, 155.6],
      lead: [523.3, 0, 659.3, 0, 784, 0, 659.3, 523.3, 466.2, 0, 587.3, 0, 698.5, 0, 587.3, 466.2]
    },
    lava: {
      step: 0.28,
      bass: [82.4, 0, 82.4, 110, 73.4, 0, 73.4, 98, 65.4, 0, 65.4, 87.3, 73.4, 0, 73.4, 98],
      lead: [164.8, 0, 0, 196, 0, 0, 146.8, 0, 130.8, 0, 0, 164.8, 0, 0, 146.8, 0]
    }
  };

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try { ctx = new Ctor(); } catch (error) { return null; }
      master = ctx.createGain();
      master.gain.value = 1.35;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 24;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmVolume;
      bgmGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(freq, duration, options) {
    const audio = ensure();
    if (!audio) return;
    const opts = options || {};
    const start = audio.currentTime + (opts.delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(freq, start);
    if (opts.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(opts.slideTo, start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(opts.volume || 0.035, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(opts.bgm ? bgmGain : (master || audio.destination));
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  const SOUNDS = {
    upgrade() {
      beep(520, 0.07, { volume: 0.07 });
      beep(780, 0.1, { delay: 0.07, volume: 0.07 });
    },
    layer() {
      beep(110, 0.25, { type: 'sawtooth', slideTo: 220, volume: 0.09 });
      beep(440, 0.18, { delay: 0.2, volume: 0.06 });
    },
    boost() {
      beep(330, 0.22, { type: 'sine', slideTo: 880, volume: 0.09 });
    },
    prestige() {
      beep(110, 0.3, { type: 'sawtooth', slideTo: 330, volume: 0.09 });
      beep(660, 0.25, { delay: 0.2, volume: 0.07 });
      beep(990, 0.3, { delay: 0.32, volume: 0.055 });
    },
    error() {
      beep(130, 0.12, { type: 'sawtooth', volume: 0.06 });
    },
    tap() {
      beep(260, 0.04, { type: 'square', volume: 0.045 });
    }
  };

  function stopBgm() {
    if (bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
    bgmTrack = null;
  }

  function startBgm() {
    if (!enabled || bgmMode === 'off' || adPaused || backgroundPaused) return;
    const id = bgmMode === 'main' ? 'main' : bgmMode;
    const track = TRACKS[id] || TRACKS.main;
    if (bgmTimer && bgmTrack === track) return;
    stopBgm();
    bgmTrack = track;
    bgmStep = 0;
    const audio = ensure();
    if (!audio) return;
    bgmTimer = window.setInterval(() => {
      if (!enabled) return;
      const step = bgmStep % track.bass.length;
      const bass = track.bass[step];
      const lead = track.lead[step];
      if (bass) beep(bass, track.step * 0.9, { type: 'square', volume: 0.55, bgm: true });
      if (lead) beep(lead, track.step * 0.7, { type: 'triangle', volume: 0.35, bgm: true, delay: 0.02 });
      bgmStep += 1;
    }, track.step * 1000);
  }

  IM.Audio = {
    unlock() {
      ensure();
      startBgm();
    },
    play(name) {
      if (!enabled) return;
      ensure();
      if (!bgmTimer) startBgm();
      const fn = SOUNDS[name];
      if (fn) fn();
    },
    toggle() {
      enabled = !enabled;
      try { window.localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (error) {}
      if (enabled) {
        this.play('tap');
        startBgm();
      } else {
        stopBgm();
      }
      return enabled;
    },
    isEnabled() { return enabled; },
    isBgmPlaying() { return Boolean(bgmTimer); },
    pauseForAd() {
      adPaused = true;
      adWasPlaying = Boolean(bgmTimer);
      stopBgm();
    },
    resumeAfterAd() {
      adPaused = false;
      if (adWasPlaying) {
        adWasPlaying = false;
        if (enabled && !backgroundPaused) startBgm();
      }
    },
    pauseForBackground() {
      backgroundPaused = true;
      backgroundWasPlaying = Boolean(bgmTimer);
      stopBgm();
    },
    resumeFromBackground() {
      backgroundPaused = false;
      if (backgroundWasPlaying) {
        backgroundWasPlaying = false;
        if (enabled && !adPaused) startBgm();
      }
    },
    getBgmMode() { return bgmMode; },
    getBgmVolume() { return bgmVolume; },
    setBgmVolume(value) {
      bgmVolume = Math.max(0, Math.min(1.2, Number(value) || 0));
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      return bgmVolume;
    },
    setBgmMode(mode) {
      bgmMode = mode === 'off' ? 'off' : 'main';
      try { window.localStorage.setItem(BGM_KEY, bgmMode); } catch (error) {}
      if (bgmMode === 'off' || !enabled) stopBgm();
      else startBgm();
    },
    onScene() {
      // 固定一首 BGM，不随矿区切换。
    }
  };
})(window.IM = window.IM || {});
