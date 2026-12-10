(function (IM) {
  'use strict';

  const W = 320;
  const H = 160;
  const SURFACE = 72;
  const TUNNEL_TOP = 112;
  const GAP = 34;
  const SHAFT_X = 44;
  const SHAFT_W = 20;

  const COLORS = {
    sky0: '#071018',
    sky1: '#0a1a23',
    sky2: '#0e232d',
    sky3: '#12313c',
    rock: '#2a1b13',
    rockLine: '#3a271b',
    rockDark: '#1c110b',
    wood: '#7a5233',
    woodLight: '#a98050',
    woodDark: '#3a2617',
    beam: '#8a6340',
    rail: '#aab4b8',
    railDark: '#4a3120',
    shaft: '#07090a',
    metal: '#8b98a2',
    cable: '#6f7e87'
  };

  function fract(n) {
    return n - Math.floor(n);
  }

  function hash(n) {
    return fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  class MineScene {
    constructor(canvas, state) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.state = state;
      this.time = 0;
      this.cycle = 0;
      this.cam = state.layer * GAP;
      this.particles = [];
      this.sparkClock = 0;
      this.smokeClock = 0;
      this.dustClock = 0;
      this.drillClock = 0;

      this.stars = [];
      for (let i = 0; i < 26; i += 1) {
        this.stars.push({
          x: Math.floor(hash(i * 3.1) * W),
          y: Math.floor(hash(i * 7.7) * 48),
          phase: hash(i * 9.3) * 6.28,
          size: hash(i * 5.5) > 0.82 ? 2 : 1
        });
      }

      this.specks = [];
      for (let i = 0; i < 200; i += 1) {
        this.specks.push({
          x: Math.floor(hash(i * 2.3) * W),
          y: 78 + Math.floor(hash(i * 4.7) * 250),
          c: hash(i * 6.1) > 0.55 ? '#342218' : '#1b100a'
        });
      }

      this.clouds = [
        { x: 12, y: 17, s: 1.0, v: 1.0 },
        { x: 190, y: 34, s: 0.65, v: 0.6 },
        { x: 254, y: 11, s: 1.15, v: 0.45 }
      ];
    }

    rect(x, y, w, h, color) {
      const ctx = this.ctx;
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.max(0, Math.floor(w)), Math.max(0, Math.floor(h)));
    }

    line(x0, y0, x1, y1, color, size) {
      let x = Math.floor(x0);
      let y = Math.floor(y0);
      const ex = Math.floor(x1);
      const ey = Math.floor(y1);
      const thickness = size || 1;
      const dx = Math.abs(ex - x);
      const sx = x < ex ? 1 : -1;
      const dy = -Math.abs(ey - y);
      const sy = y < ey ? 1 : -1;
      let err = dx + dy;

      for (let guard = 0; guard < 800; guard += 1) {
        this.rect(x, y, thickness, thickness, color);
        if (x === ex && y === ey) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y += sy;
        }
      }
    }

    pixelCircle(cx, cy, r, color) {
      for (let y = -r; y <= r; y += 1) {
        const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)));
        this.rect(cx - w, cy + y, w * 2 + 1, 1, color);
      }
    }

    pixelRing(cx, cy, r, color) {
      for (let y = -r; y <= r; y += 1) {
        for (let x = -r; x <= r; x += 1) {
          const d = x * x + y * y;
          if (d <= r * r && d >= (r - 1) * (r - 1)) {
            this.rect(cx + x, cy + y, 1, 1, color);
          }
        }
      }
    }

    glow(cx, cy, r, color) {
      if (r <= 0) return;
      const ctx = this.ctx;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    update(dt) {
      const delta = Math.min(0.1, Math.max(0, dt));
      const previousCycle = this.cycle;
      this.time += delta;
      this.cycle = (this.time % 12) / 12;

      if (previousCycle < 0.9 && this.cycle >= 0.9) {
        this.spawnCoinBurst();
      }

      const target = this.state.layer * GAP;
      this.cam += (target - this.cam) * Math.min(1, delta * 5.5);
      if (Math.abs(target - this.cam) < 0.03) this.cam = target;

      for (const cloud of this.clouds) {
        cloud.x += cloud.v * delta * 2.2;
        if (cloud.x > W + 30) cloud.x = -40;
      }

      this.spawn(delta);

      for (const p of this.particles) {
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        p.vy += p.g * delta;
        p.life -= delta;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
      if (this.particles.length > 120) {
        this.particles.splice(0, this.particles.length - 120);
      }
    }

    spawn(dt) {
      const sy = TUNNEL_TOP + this.state.layer * GAP - this.cam;
      const layer = IM.currentLayer(this.state);
      this.smokeClock += dt;
      this.dustClock += dt;

      if (this.cycle < 0.4) {
        this.sparkClock += dt;
        while (this.sparkClock > 0.075) {
          this.sparkClock -= 0.075;
          if (Math.random() < 0.85) {
            this.particles.push({
              x: 292 + Math.random() * 4,
              y: sy + 1 + Math.random() * 3,
              vx: -12 - Math.random() * 30,
              vy: -20 - Math.random() * 26,
              g: 110,
              life: 0.35 + Math.random() * 0.45,
              maxLife: 0.8,
              size: Math.random() > 0.6 ? 2 : 1,
              color: Math.random() > 0.55 ? '#ffe9a6' : layer.ore
            });
          }
        }
      } else {
        this.sparkClock = 0;
      }

      const surfaceY = SURFACE - this.cam;
      while (this.smokeClock > 0.3) {
        this.smokeClock -= 0.3;
        if (surfaceY > -60) {
          this.particles.push({
            x: 305 + Math.random() * 2,
            y: surfaceY - 43,
            vx: 1 + Math.random() * 2,
            vy: -7 - Math.random() * 4,
            g: -1,
            life: 1.4 + Math.random() * 0.9,
            maxLife: 2.3,
            size: Math.random() > 0.5 ? 2 : 1,
            color: '#6a7f88'
          });
        }
      }

      while (this.dustClock > 0.34) {
        this.dustClock -= 0.34;
        this.particles.push({
          x: 84 + Math.random() * 220,
          y: sy - 8 + Math.random() * 16,
          vx: 1 + Math.random() * 3,
          vy: -1 - Math.random() * 2,
          g: 0,
          life: 0.8 + Math.random() * 1.1,
          maxLife: 1.9,
          size: 1,
          color: '#a8936b'
        });
      }

      this.drillClock += dt;
      while (this.drillClock > 0.18) {
        this.drillClock -= 0.18;
        if (IM.drillUnlocked(this.state)) {
          this.particles.push({
            x: 312 + Math.random() * 4,
            y: sy + 3,
            vx: -6 - Math.random() * 12,
            vy: -8 - Math.random() * 10,
            g: 70,
            life: 0.25 + Math.random() * 0.3,
            maxLife: 0.55,
            size: 1,
            color: Math.random() > 0.5 ? '#8ee7dc' : '#d9fff8'
          });
        }
      }
    }

    spawnCoinBurst() {
      const sy = SURFACE - this.cam;
      if (sy < -30 || sy > H + 20) return;
      for (let i = 0; i < 7; i += 1) {
        this.particles.push({
          x: 246 + Math.random() * 8,
          y: sy - 8 + Math.random() * 4,
          vx: -18 + Math.random() * 36,
          vy: -18 - Math.random() * 26,
          g: 70,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: Math.random() > 0.5 ? 2 : 1,
          color: Math.random() > 0.4 ? '#f2c14e' : '#ffe9a6'
        });
      }
    }

    cartX() {
      const c = this.cycle;
      if (c < 0.4 || c >= 0.8) return 230;
      if (c < 0.55) return Math.round(230 - ((c - 0.4) / 0.15) * 142);
      if (c < 0.65) return 88;
      return Math.round(88 + ((c - 0.65) / 0.15) * 142);
    }

    draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, W, H);
      const cam = this.cam;
      this.theme = IM.currentScene(this.state).theme || COLORS;

      this.drawSky(cam);
      this.drawRock(cam);
      this.drawTunnels(cam);
      this.drawSurface(cam);
      this.drawAutoSeller(cam);
      this.drawShaft(cam);
      this.drawHeadframe(cam);
      this.drawSurfaceCart(cam);
      this.drawElevator(cam);
      if (IM.drillUnlocked(this.state)) {
        this.drawDrillRig(TUNNEL_TOP + this.state.layer * GAP - cam);
      }
      this.drawSkyWindow(cam);
      this.drawParticles();
      this.drawLighting(cam);
    }

    drawSky(cam) {
      const surfaceY = SURFACE - cam;
      const bottom = Math.min(H, Math.max(0, surfaceY));
      if (bottom <= 0) return;

      const bands = [
        [0, 22, this.theme.sky0],
        [22, 42, this.theme.sky1],
        [42, 58, this.theme.sky2],
        [58, bottom, this.theme.sky3]
      ];
      for (const band of bands) {
        const y0 = Math.max(0, band[0]);
        const y1 = Math.min(bottom, band[1]);
        if (y1 > y0) this.rect(0, y0, W, y1 - y0, band[2]);
      }

      for (const star of this.stars) {
        if (star.y > bottom - 4) continue;
        const alpha = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(this.time * 1.7 + star.phase));
        this.ctx.globalAlpha = alpha;
        this.rect(star.x, star.y, star.size, star.size, '#cfe4ea');
        this.ctx.globalAlpha = 1;
      }

      if (bottom > 26) {
        this.glow(150, 19, 30, 'rgba(242, 193, 78, 0.14)');
        this.pixelCircle(150, 19, 9, '#d9bd77');
        this.pixelCircle(150, 19, 7, '#f2dda1');
        this.rect(147, 15, 3, 2, '#fff0be');
        this.rect(146, 22, 5, 1, '#c9a95e');
      }

      for (const cloud of this.clouds) {
        this.drawCloud(cloud.x, cloud.y, cloud.s, bottom);
      }

      if (bottom > 8) {
        for (let x = 0; x < W; x += 16) {
          const h = 7 + Math.floor(4 * Math.abs(Math.sin(x * 0.052 + 2.1)));
          this.rect(x, bottom - 2 - h, 16, h, '#123039');
        }
        for (let x = 0; x < W; x += 12) {
          const h = 4 + Math.floor(4 * Math.abs(Math.sin(x * 0.11 + 0.8)));
          this.rect(x, bottom - 2 - h + 4, 12, h + 2, '#0c2229');
        }
        this.rect(0, bottom - 3, W, 2, '#0a1b21');
      }
    }

    drawSkyWindow(cam) {
      if (cam <= 4) return;
      const h = 48;
      const layer = this.state.layer;
      const bands = [
        [0, 14, this.theme.sky0],
        [14, 28, this.theme.sky1],
        [28, 40, this.theme.sky2],
        [40, h, this.theme.sky3]
      ];
      for (const band of bands) this.rect(0, band[0], W, band[1] - band[0], band[2]);

      if (layer === 3) {
        for (const star of this.stars) {
          if (star.y > h - 4) continue;
          this.ctx.globalAlpha = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(this.time * 1.7 + star.phase));
          this.rect(star.x, star.y, star.size, star.size, '#cfe4ea');
        }
        this.ctx.globalAlpha = 1;
        this.pixelCircle(242, 18, 7, '#c9d6dc');
        this.pixelCircle(239, 16, 5, this.theme.sky2);
        this.glow(242, 18, 20, 'rgba(180, 220, 255, 0.10)');
      } else {
        const sunX = layer === 2 ? 242 : 150;
        const sunY = layer === 2 ? 26 : 18;
        const sunColor = layer === 2 ? '#f2a45e' : '#f2dda1';
        this.glow(sunX, sunY, 24, 'rgba(242, 193, 78, 0.12)');
        this.pixelCircle(sunX, sunY, 8, '#d9bd77');
        this.pixelCircle(sunX, sunY, 6, sunColor);
      }

      for (const cloud of this.clouds) {
        this.drawCloud(cloud.x, cloud.y, cloud.s, h);
      }

      const tints = [
        'rgba(255, 180, 80, 0.05)',
        'rgba(0, 0, 0, 0)',
        'rgba(180, 80, 60, 0.14)',
        'rgba(10, 20, 60, 0.38)'
      ];
      this.rect(0, 0, W, h, tints[layer] || tints[0]);
      this.rect(0, h - 2, W, 2, '#0b0d0f');
    }

    drawCloud(x, y, scale, bottom) {
      if (y > bottom) return;
      const s = Math.max(1, Math.round(scale * 2));
      const color = '#1e3944';
      const light = '#2a4c59';
      this.rect(x, y + 3 * s, 12 * s, 2 * s, color);
      this.rect(x + 3 * s, y, 6 * s, 4 * s, color);
      this.rect(x + 7 * s, y + 2 * s, 8 * s, 3 * s, color);
      this.rect(x + 3 * s, y, 5 * s, 1 * s, light);
      this.ctx.globalAlpha = 0.85;
      this.rect(x + 2 * s, y + 4 * s, 10 * s, 1, light);
      this.ctx.globalAlpha = 1;
    }

    drawRock(cam) {
      const top = Math.max(0, Math.floor(SURFACE - cam));
      if (top >= H) return;

      this.rect(0, top, W, H - top, this.theme.rock);

      for (let worldY = 92; worldY < 440; worldY += 46) {
        const y = worldY - cam;
        if (y >= top - 2 && y < H) {
          this.rect(0, y, W, 4, '#332218');
          this.rect(0, y, W, 1, '#3f2b1d');
          this.rect(0, y + 3, W, 1, '#20150e');
        }
      }

      for (let i = 0; i < 34; i += 1) {
        const x = Math.floor(hash(i * 4.3) * W);
        const y = 86 + hash(i * 9.1) * 300 - cam;
        const w = 2 + Math.floor(hash(i * 2.7) * 5);
        const h = 2 + Math.floor(hash(i * 6.9) * 3);
        if (y > top && y < H) {
          this.rect(x, y, w, h, hash(i * 7.3) > 0.5 ? '#332218' : '#21150e');
          this.rect(x, y, w, 1, '#3f2b1d');
        }
      }

      for (let i = 0; i < 16; i += 1) {
        const x = Math.floor(hash(i * 3.7) * W);
        const worldY = 90 + hash(i * 8.3) * 260;
        const y = worldY - cam;
        if (y > top && y < H) {
          this.rect(x, y, 1, 16 + Math.floor(hash(i) * 24), this.theme.rockDark);
        }
      }

      for (const speck of this.specks) {
        const y = speck.y - cam;
        if (y > top && y < H) this.rect(speck.x, y, 1, 1, speck.c);
      }

      for (let i = 0; i < 10; i += 1) {
        const x = Math.floor(hash(i * 12.7) * W);
        const y = 120 + hash(i * 5.9) * 220 - cam;
        if (y > top && y < H) this.rect(x, y, 1, 1, '#6e4a15');
      }
    }

    drawTunnels(cam) {
      for (let i = 0; i < 5; i += 1) {
        const sy = TUNNEL_TOP + i * GAP - cam;
        if (sy < -34 || sy > H + 34) continue;
        this.drawTunnel(i, sy);
      }
    }

    drawTunnel(index, sy) {
      const active = index === this.state.layer;
      const unlocked = index < this.state.unlocked;
      const layer = IM.sceneLayers(this.state)[index];
      const oreColor = layer ? layer.ore : '#f2c14e';
      const x0 = 62;
      const x1 = 318;

      this.rect(x0, sy - 11, x1 - x0, 22, active ? '#2c1a10' : '#0b0705');
      this.rect(x0, sy - 11, x1 - x0, 7, active ? '#352117' : '#0b0705');
      this.rect(x0, sy + 4, x1 - x0, 7, active ? '#1b100a' : '#0b0705');
      if (active) {
        for (let x = 66; x < 312; x += 14) {
          this.rect(x, sy - 4, 1, 11, '#3a2617');
        }
        this.glow(92, sy + 2, 110, 'rgba(242, 193, 78, 0.10)');
        this.glow(268, sy - 1, 54, 'rgba(242, 193, 78, 0.075)');
      }
      this.rect(x0, sy - 14, x1 - x0, 3, active ? '#5a3c26' : this.theme.woodDark);
      this.rect(x0, sy - 14, x1 - x0, 1, active ? '#7a5233' : '#4a3120');
      this.rect(x0, sy - 12, x1 - x0, 1, active ? '#3a2617' : '#241811');
      this.rect(x0, sy + 11, x1 - x0, 3, active ? '#5a3c26' : this.theme.woodDark);
      this.rect(x0, sy + 13, x1 - x0, 1, active ? '#3a2617' : '#241811');
      this.rect(313, sy - 11, 5, 22, '#3a2617');

      for (let x = 90; x <= 270; x += 45) {
        this.rect(x, sy - 11, 5, 22, active ? '#6b4a2f' : this.theme.woodDark);
        this.rect(x, sy - 11, 5, 1, active ? '#8a6340' : '#4a3120');
        this.rect(x + 4, sy - 11, 1, 22, active ? '#3a2617' : '#241811');
        this.rect(x - 2, sy - 13, 9, 2, active ? '#5a3c26' : this.theme.woodDark);
        this.line(x + 5, sy - 11, x + 15, sy + 10, active ? '#4a3120' : '#241811', 1);
      }

      this.rect(64, sy + 7, 250, 3, active ? '#3a2617' : '#1b110b');
      this.rect(64, sy + 9, 250, 1, active ? '#4a3120' : '#241811');
      for (let x = 68; x < 312; x += 16) {
        this.rect(x, sy + 7, 1, 2, active ? '#241811' : '#0f0a07');
      }
      this.rect(64, sy + 7, 250, 1, active ? this.theme.rail : '#4a5258');
      this.rect(64, sy + 9, 250, 1, active ? '#4a3120' : '#2f2017');
      for (let x = 64; x < 312; x += 8) {
        this.rect(x, sy + 8, 5, 1, active ? this.theme.railDark : '#241811');
      }
      if (active) {
        for (let i = 0; i < 12; i += 1) {
          this.rect(66 + hash(i * 3.3) * 240, sy + 10, 1, 1, i % 2 ? '#4a3120' : '#6b4a2f');
        }
      }

      this.drawOre(292, sy, oreColor, active, index);
      if (active) {
        this.drawOre(244, sy, oreColor, false, index + 9);
        this.drawTunnelOre(oreColor, sy);
      }

      this.drawEntrance(sy, active, index);
      this.drawLantern(74, sy - 5);

      if (active) {
        this.glow(80, sy + 8, 34, 'rgba(242, 193, 78, 0.09)');
        this.drawCart(sy, oreColor);
        this.drawMiner(252, sy + 8);
      }

      if (!active) {
        this.ctx.globalAlpha = 0.58;
        this.rect(x0, sy - 14, x1 - x0, 28, '#000000');
        this.ctx.globalAlpha = 1;
      }

      if (!unlocked) {
        this.ctx.globalAlpha = 0.5;
        this.rect(x0, sy - 14, x1 - x0, 28, '#000000');
        this.ctx.globalAlpha = 1;
        this.rect(148, sy - 9, 34, 3, '#2b1d13');
        this.rect(156, sy - 13, 3, 24, '#2b1d13');
        this.rect(168, sy - 13, 3, 24, '#2b1d13');
        this.line(148, sy + 8, 182, sy - 8, '#3a2617', 2);
      }
    }

    drawEntrance(sy, active, index) {
      const color = active ? this.theme.wood : this.theme.woodDark;
      this.rect(60, sy - 15, 4, 30, color);
      this.rect(76, sy - 15, 4, 30, color);
      this.rect(58, sy - 16, 24, 4, active ? this.theme.beam : this.theme.woodDark);
      this.rect(58, sy - 16, 24, 1, active ? this.theme.woodLight : '#4a3120');
      this.rect(60, sy - 15, 1, 30, active ? '#4a3120' : '#241811');
      this.rect(79, sy - 15, 1, 30, active ? '#4a3120' : '#241811');

      this.rect(64, sy - 9, 9, 7, active ? '#c9a24d' : '#3a2617');
      this.rect(65, sy - 8, 7, 5, active ? '#f2c14e' : '#2b1d13');
      for (let i = 0; i <= index; i += 1) {
        this.rect(66 + i * 2, sy - 7, 1, 3, active ? '#4a3120' : '#1b110b');
      }
    }

    drawTunnelOre(color, sy) {
      for (let i = 0; i < 10; i += 1) {
        const x = 220 + Math.floor(hash(i * 3.9) * 66);
        const y = sy - 9 + Math.floor(hash(i * 7.1) * 17);
        const size = 1 + Math.floor(hash(i * 5.3) * 3);
        this.rect(x, y, size, size, color);
        this.rect(x, y, 1, 1, '#fff1bd');
      }
    }

    drawOre(x, sy, color, active, index) {
      for (let k = 0; k < 9; k += 1) {
        const ox = x + 2 + Math.floor(hash(index * 11 + k * 3.3) * 20);
        const oy = sy - 8 + Math.floor(hash(index * 7 + k * 5.1) * 15);
        const size = 2 + Math.floor(hash(index * 5 + k * 9.7) * 3);
        this.rect(ox, oy, size, size, color);
        this.rect(ox, oy, 1, 1, '#fff1bd');
        this.rect(ox, oy + size - 1, size, 1, '#6e4a15');
      }

      if (active) {
        for (let k = 0; k < 4; k += 1) {
          const twinkle = Math.sin(this.time * 3.2 + k * 1.7);
          if (twinkle > 0.55) {
            const ox = x + 4 + Math.floor(hash(index * 13 + k * 2.1) * 18);
            const oy = sy - 7 + Math.floor(hash(index * 17 + k * 4.9) * 13);
            this.rect(ox, oy, 1, 1, '#ffffff');
          }
        }
      }
    }

    drawLantern(x, y) {
      this.glow(x + 2, y, 64, 'rgba(242, 193, 78, 0.22)');
      this.glow(x + 8, y + 6, 48, 'rgba(255, 220, 130, 0.16)');
      this.rect(x, y - 8, 1, 5, '#3a2617');
      this.rect(x - 2, y - 4, 8, 2, '#2a1b12');
      this.rect(x - 1, y - 2, 6, 5, '#2a1b12');
      this.rect(x, y - 1, 4, 3, '#f2c14e');
      this.rect(x + 1, y - 1, 2, 2, '#fff3be');
      this.rect(x, y + 2, 4, 1, '#8a5a12');
    }

    drawCartAt(x, sy, oreColor) {
      this.rect(x - 1, sy + 1, 24, 2, 'rgba(0, 0, 0, 0.5)');
      this.rect(x, sy - 7, 22, 10, '#4f626b');
      this.rect(x, sy - 7, 22, 1, '#8a9da6');
      this.rect(x, sy - 6, 22, 2, '#34454d');
      this.rect(x + 1, sy + 2, 20, 1, '#26353b');
      if (this.cycle < 0.62) {
        this.rect(x + 2, sy - 11, 6, 4, oreColor);
        this.rect(x + 9, sy - 12, 5, 5, oreColor);
        this.rect(x + 15, sy - 10, 4, 3, oreColor);
        this.rect(x + 3, sy - 10, 1, 2, '#ffe9a6');
        this.rect(x + 10, sy - 11, 1, 2, '#ffe9a6');
        this.rect(x + 16, sy - 9, 1, 1, '#ffe9a6');
      }
      this.pixelCircle(x + 5, sy + 4, 3, '#1c262b');
      this.pixelCircle(x + 17, sy + 4, 3, '#1c262b');
      this.pixelCircle(x + 5, sy + 4, 2, '#6f828b');
      this.pixelCircle(x + 17, sy + 4, 2, '#6f828b');
      this.rect(x + 4, sy + 3, 2, 2, '#c9d6dc');
      this.rect(x + 16, sy + 3, 2, 2, '#c9d6dc');
      this.rect(x + 2, sy - 6, 2, 2, '#c9a24d');
      this.rect(x + 20, sy - 6, 1, 4, '#c9a24d');
    }

    drawCart(sy, oreColor) {
      const x = this.cartX();
      this.drawCartAt(x, sy, oreColor);
      // 编组后第二辆在后方，和头车同款，停在电梯外侧，不再插进电梯。
      if (this.state.cartGroup && this.state.cartGroup.unlocked) {
        this.drawCartAt(x + 26, sy, oreColor);
        this.rect(x + 22, sy - 3, 4, 1, '#c9a24d');
      }
    }

    drawMiner(x, footY) {
      this.rect(x - 3, footY + 1, 14, 1, 'rgba(0, 0, 0, 0.5)');
      this.rect(x, footY - 5, 3, 6, '#25333a');
      this.rect(x + 5, footY - 5, 3, 6, '#25333a');
      this.rect(x, footY + 1, 3, 1, '#0f171a');
      this.rect(x + 5, footY + 1, 3, 1, '#0f171a');
      this.rect(x - 1, footY - 12, 9, 7, '#4f8291');
      this.rect(x - 1, footY - 12, 9, 1, '#6fa3b0');
      this.rect(x - 1, footY - 6, 9, 1, '#1d2a30');
      this.rect(x + 1, footY - 17, 5, 5, '#e0b184');
      this.rect(x, footY - 19, 7, 3, '#f2c14e');
      this.rect(x + 2, footY - 20, 2, 1, '#fff3be');
      this.rect(x + 7, footY + 2, 2, 1, '#25333a');
      this.glow(x + 3, footY - 19, 14, 'rgba(255, 220, 130, 0.12)');

      const shoulderX = x + 6;
      const shoulderY = footY - 11;
      const pivotX = x + 18;
      const pivotY = footY - 14;
      const golden = this.state.pickaxe && this.state.pickaxe.unlocked;
      const headColor = golden ? '#f2c14e' : '#c9d6dc';
      const edgeColor = golden ? '#6e4510' : '#4b5e67';

      // 肩部弧线，但支点放在身体前方：镐头从右上方抡到右下方。
      const p = (this.time / 1.8) % 1;
      let angle;
      if (p < 0.28) angle = 0.55 - (p / 0.28) * 0.30;
      else if (p < 0.44) angle = 0.25 + ((p - 0.28) / 0.16) * 1.75;
      else if (p < 0.58) angle = 2.0;
      else angle = 2.0 - ((p - 0.58) / 0.42) * 1.45;
      const impact = p > 0.42 && p < 0.47;

      const headX = pivotX + Math.sin(angle) * 19;
      const headY = pivotY - Math.cos(angle) * 19;
      if (golden) {
        this.glow(headX, headY, 16, 'rgba(242, 193, 78, 0.24)');
      }

      // 前臂连到胸前的握点。
      this.line(x + 8, footY - 22, pivotX, pivotY, '#e0b184', 4);
      this.rect(pivotX - 1, pivotY - 1, 5, 5, '#e0b184');

      const ctx = this.ctx;
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angle);

      this.line(0, 0, 0, -18, '#8a6340', 2);
      this.rect(-1, -16, 2, 2, '#c9a24d');

      const headPoints = [
        [-7, -18],
        [-4, -20],
        [0, -20],
        [4, -20],
        [7, -18]
      ];
      for (let i = 0; i < headPoints.length - 1; i += 1) {
        this.line(
          headPoints[i][0], headPoints[i][1],
          headPoints[i + 1][0], headPoints[i + 1][1],
          edgeColor, 4
        );
      }
      for (let i = 0; i < headPoints.length - 1; i += 1) {
        this.line(
          headPoints[i][0], headPoints[i][1],
          headPoints[i + 1][0], headPoints[i + 1][1],
          headColor, 2
        );
      }
      this.line(-5, -19, -2, -20, '#fff3be', 1);
      this.line(5, -19, 2, -20, golden ? '#ffd76a' : '#ffffff', 1);
      this.rect(-1, -20, 3, 4, '#6d858d');

      if (golden) {
        this.rect(-8, -18, 1, 1, '#fff3be');
        this.rect(7, -18, 1, 1, '#ffd76a');
      }

      ctx.restore();

      if (impact) {
        this.glow(headX, headY, 22, 'rgba(242, 193, 78, 0.34)');
        this.rect(headX - 4, headY + 2, 3, 2, '#fff3be');
        this.rect(headX + 5, headY + 1, 2, 2, '#ffd76a');
        this.rect(headX, headY + 5, 2, 2, '#f2c14e');
      }
    }

    drawSurface(cam) {
      const sy = SURFACE - cam;
      if (sy < -60 || sy > H + 30) return;

      this.rect(0, sy - 2, W, 2, '#4a5b34');
      this.rect(0, sy - 2, W, 1, '#667a44');
      this.rect(0, sy, W, 3, '#3a2a1c');

      const bx = 238;
      const by = sy;

      this.rect(bx, by - 1, 78, 3, '#1a110b');

      const ctx = this.ctx;
      ctx.fillStyle = '#5a3f2a';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 24);
      ctx.lineTo(bx + 38, by - 38);
      ctx.lineTo(bx + 80, by - 24);
      ctx.closePath();
      ctx.fill();

      this.line(bx - 4, by - 24, bx + 38, by - 38, '#8a6340', 2);
      this.line(bx + 38, by - 38, bx + 80, by - 24, '#8a6340', 2);
      this.rect(bx + 4, by - 28, 66, 1, '#6b4a2e');
      this.rect(bx + 14, by - 32, 46, 1, '#6b4a2e');

      this.rect(bx, by - 24, 76, 24, '#5a3f2a');
      this.rect(bx, by - 24, 76, 1, '#7a5233');
      this.rect(bx, by - 12, 76, 1, '#4a3120');
      this.rect(bx - 4, by - 25, 84, 2, '#a98050');
      this.rect(bx - 4, by - 25, 84, 1, '#c9a26a');
      this.rect(bx + 2, by - 23, 2, 23, '#4a3120');
      this.rect(bx + 72, by - 23, 2, 23, '#4a3120');

      this.rect(bx + 30, by - 14, 17, 14, '#1d130c');
      this.rect(bx + 30, by - 14, 17, 1, '#0f0905');
      this.rect(bx + 37, by - 14, 1, 14, '#0f0905');
      this.rect(bx + 31, by - 6, 5, 1, '#3a2617');

      this.rect(bx + 9, by - 19, 9, 7, '#2a1b12');
      this.rect(bx + 10, by - 18, 7, 5, '#f2c14e');
      this.rect(bx + 10, by - 18, 7, 1, '#ffe9a6');
      this.rect(bx + 58, by - 19, 9, 7, '#2a1b12');
      this.rect(bx + 59, by - 18, 7, 5, '#f2c14e');
      this.rect(bx + 59, by - 18, 7, 1, '#ffe9a6');

      this.rect(bx + 24, by - 31, 26, 6, '#f2c14e');
      this.rect(bx + 26, by - 30, 22, 1, '#5a3b24');
      this.rect(bx + 26, by - 27, 22, 1, '#5a3b24');
      this.rect(bx + 25, by - 32, 24, 1, '#8a5a12');

      this.rect(bx + 64, by - 42, 6, 18, '#5a3b24');
      this.rect(bx + 64, by - 42, 6, 2, '#8a6340');
      this.rect(bx + 64, by - 42, 1, 18, '#3a2617');
      this.rect(bx + 69, by - 42, 1, 18, '#3a2617');

      this.rect(226, by - 12, 2, 12, '#3a2617');
      this.rect(223, by - 16, 8, 5, '#2a1b12');
      this.rect(224, by - 15, 6, 3, '#f2c14e');
      this.glow(227, by - 14, 22, 'rgba(242, 193, 78, 0.12)');

      this.rect(82, by - 10, 148, 3, '#2a3540');
      this.rect(82, by - 10, 148, 1, '#435561');
      for (let x = 88; x < 228; x += 28) {
        this.rect(x, by - 7, 2, 7, '#2a1b12');
      }
      for (let i = 0; i < 7; i += 1) {
        const dotX = 84 + ((this.time * 9 + i * 23) % 142);
        this.rect(dotX, by - 10, 2, 2, IM.currentLayer(this.state).ore);
      }
    }

    drawAutoSeller(cam) {
      if (!this.state.autoSeller || !this.state.autoSeller.unlocked) return;
      const sy = SURFACE - cam;
      if (sy < -30 || sy > H + 20) return;
      const x = 220;
      const y = sy - 12;
      if (this.state.autoSeller.enabled) {
        this.glow(x + 7, y + 3, 18, 'rgba(242, 193, 78, 0.12)');
      }
      this.rect(x, y, 16, 10, '#4a5a63');
      this.rect(x, y, 16, 1, '#8a9da6');
      this.rect(x + 2, y + 2, 8, 5, '#1f2a30');
      this.rect(x + 3, y + 3, 6, 2, '#f2c14e');
      this.rect(x + 12, y + 2, 3, 3, this.state.autoSeller.enabled ? '#7bd88f' : '#e07a5f');
      this.rect(x + 4, y - 5, 8, 5, '#2a3540');
      this.rect(x + 5, y - 6, 6, 2, '#c9a24d');
      this.rect(x + 16, y + 4, 8, 2, '#2a3540');
      this.rect(x + 23, y + 2, 2, 6, '#3a4b54');
    }

    drawShaft(cam) {      const sy = SURFACE - cam;
      const top = Math.max(-20, sy);
      if (top >= H) return;

      this.rect(SHAFT_X, top, SHAFT_W, H - top, COLORS.shaft);
      this.rect(SHAFT_X - 2, top, 2, H - top, '#4a3120');
      this.rect(SHAFT_X + SHAFT_W, top, 2, H - top, '#4a3120');
      this.rect(SHAFT_X + 3, top, 1, H - top, '#56636b');
      this.rect(SHAFT_X + SHAFT_W - 4, top, 1, H - top, '#56636b');

      for (let y = Math.floor(top); y < H; y += 9) {
        this.rect(SHAFT_X + 1, y, SHAFT_W - 2, 1, '#2a1b12');
      }

      for (let y = Math.floor(top) + 2; y < H; y += 26) {
        this.rect(SHAFT_X - 3, y, SHAFT_W + 6, 2, '#5a3c26');
        this.rect(SHAFT_X - 3, y, SHAFT_W + 6, 1, '#7a5233');
      }

      this.rect(SHAFT_X + SHAFT_W - 7, top, 1, H - top, '#3a4b54');
      for (let y = Math.floor(top) + 4; y < H; y += 6) {
        this.rect(SHAFT_X + SHAFT_W - 8, y, 3, 1, '#2a3540');
      }

      if (sy > -20) {
        this.rect(SHAFT_X - 5, sy - 3, SHAFT_W + 10, 3, '#6b4a2f');
        this.rect(SHAFT_X - 5, sy - 3, SHAFT_W + 10, 1, '#a98050');
        this.rect(SHAFT_X - 6, sy - 6, 3, 4, '#4a3120');
        this.rect(SHAFT_X + SHAFT_W + 3, sy - 6, 3, 4, '#4a3120');
      }
    }

    drawHeadframe(cam) {
      const sy = SURFACE - cam;
      if (sy < -80) return;

      this.rect(31, sy - 11, 16, 11, '#4a3120');
      this.rect(29, sy - 13, 20, 2, '#7a5233');
      this.rect(29, sy - 13, 20, 1, '#a98050');
      this.rect(36, sy - 7, 6, 7, '#1b110b');
      this.rect(38, sy - 7, 2, 7, '#2a1b12');
      this.rect(42, sy - 10, 3, 3, '#f2c14e');
      this.glow(44, sy - 9, 12, 'rgba(242, 193, 78, 0.12)');

      this.line(46, sy, 50, sy - 32, '#7a5233', 3);
      this.line(62, sy, 58, sy - 32, '#7a5233', 3);
      this.line(47, sy, 51, sy - 31, '#a98050', 1);
      this.line(61, sy, 57, sy - 31, '#a98050', 1);
      this.rect(47, sy - 12, 14, 2, '#5a3c26');
      this.rect(48, sy - 24, 12, 2, '#5a3c26');
      this.line(49, sy - 12, 59, sy - 24, '#5a3c26', 1);
      this.line(59, sy - 12, 49, sy - 24, '#5a3c26', 1);

      const cx = 54;
      const cy = sy - 37;
      this.pixelRing(cx, cy, 8, '#aab4b8');
      this.pixelRing(cx, cy, 7, '#6f7e87');
      for (let k = 0; k < 4; k += 1) {
        const angle = this.time * 1.4 + (k * Math.PI) / 2;
        this.line(cx, cy, cx + Math.cos(angle) * 6, cy + Math.sin(angle) * 6, '#8b98a2', 1);
      }
      this.rect(cx - 2, cy - 2, 5, 4, '#f2c14e');
      this.rect(cx - 1, cy - 1, 3, 2, '#fff3be');
      this.rect(cx - 3, cy + 8, 7, 2, '#3a2617');
      this.line(cx - 3, cy + 9, 47, sy - 30, '#3a2617', 2);
      this.line(cx + 3, cy + 9, 61, sy - 30, '#3a2617', 2);
    }

    drawSurfaceCart(cam) {
      const sy = SURFACE - cam;
      if (sy < -20 || sy > H + 20) return;

      this.rect(64, sy - 2, 172, 1, '#4a5258');
      for (let x = 64; x < 236; x += 9) {
        this.rect(x, sy - 1, 5, 1, '#2f2017');
      }

      const c = this.cycle;
      let x = 76;
      if (c >= 0.8 && c < 0.9) x = 76 + ((c - 0.8) / 0.1) * 130;
      else if (c >= 0.9 && c < 0.95) x = 206;
      else if (c >= 0.95) x = 206 - ((c - 0.95) / 0.05) * 130;
      this.rect(x - 1, sy - 1, 22, 2, 'rgba(0, 0, 0, 0.45)');
      this.rect(x, sy - 10, 20, 8, '#4f626b');
      this.rect(x, sy - 10, 20, 1, '#8a9da6');
      this.rect(x, sy - 9, 20, 2, '#34454d');
      this.rect(x + 1, sy - 2, 18, 1, '#26353b');
      if (this.cycle >= 0.8 && this.cycle < 0.96) {
        this.rect(x + 2, sy - 14, 5, 4, IM.currentLayer(this.state).ore);
        this.rect(x + 8, sy - 15, 5, 5, IM.currentLayer(this.state).ore);
        this.rect(x + 14, sy - 13, 4, 3, IM.currentLayer(this.state).ore);
        this.rect(x + 3, sy - 13, 1, 2, '#ffe9a6');
        this.rect(x + 9, sy - 14, 1, 2, '#ffe9a6');
      }
      this.pixelCircle(x + 5, sy - 1, 3, '#1c262b');
      this.pixelCircle(x + 16, sy - 1, 3, '#1c262b');
      this.pixelCircle(x + 5, sy - 1, 2, '#6f828b');
      this.pixelCircle(x + 16, sy - 1, 2, '#6f828b');
      this.rect(x + 4, sy - 2, 2, 2, '#c9d6dc');
      this.rect(x + 15, sy - 2, 2, 2, '#c9d6dc');
      this.rect(x + 18, sy - 9, 2, 7, '#c9a24d');
    }

    drawElevator(cam) {
      const sy = SURFACE - cam;
      const currentSy = TUNNEL_TOP + this.state.layer * GAP - cam;
      const topY = Math.max(-40, sy + 3);
      const bottomY = currentSy - 5;

      const c = this.cycle;
      let p = 0;
      if (c >= 0.4 && c < 0.55) p = easeInOut((c - 0.4) / 0.15);
      else if (c >= 0.55 && c < 0.65) p = 1;
      else if (c >= 0.65 && c < 0.8) p = 1 - easeInOut((c - 0.65) / 0.15);

      const carY = topY + (bottomY - topY) * p;
      const cableTop = Math.max(-20, sy - 37);
      this.line(54, cableTop, 54, carY, this.theme.cable, 1);
      this.line(53, cableTop, 53, carY, '#4a5a63', 1);

      this.rect(45, carY - 1, 16, 11, '#2a3540');
      this.rect(46, carY, 14, 9, '#8b98a2');
      this.rect(46, carY, 14, 1, '#c9d6dc');
      this.rect(46, carY + 8, 14, 1, '#3d4b53');
      this.rect(47, carY + 2, 1, 6, '#4a5a63');
      this.rect(58, carY + 2, 1, 6, '#4a5a63');
      this.rect(49, carY + 3, 8, 3, '#1f2a30');
      this.rect(50, carY + 4, 6, 1, '#c9a24d');
      this.rect(54, carY - 2, 2, 2, '#c9d6dc');
      this.rect(46, carY + 7, 14, 1, '#c9a24d');
      this.glow(53, carY + 4, 16, 'rgba(255, 220, 130, 0.12)');

      if (c >= 0.55 && c < 0.85) {
        const ore = IM.currentLayer(this.state).ore;
        this.rect(48, carY + 1, 4, 2, ore);
        this.rect(53, carY, 3, 3, ore);
        this.rect(56, carY + 1, 2, 2, ore);
      }

      if (this.state.doubleElevator && this.state.doubleElevator.unlocked) {
        // 双层电梯并排同步升降，不再一上一下错位。
        const carY2 = carY;
        this.line(70, cableTop, 70, carY2, this.theme.cable, 1);
        this.line(69, cableTop, 69, carY2, '#4a5a63', 1);
        this.rect(61, carY2 - 1, 16, 11, '#2a3540');
        this.rect(62, carY2, 14, 9, '#8b98a2');
        this.rect(62, carY2, 14, 1, '#c9d6dc');
        this.rect(62, carY2 + 8, 14, 1, '#3d4b53');
        this.rect(63, carY2 + 2, 1, 6, '#4a5a63');
        this.rect(74, carY2 + 2, 1, 6, '#4a5a63');
        this.rect(65, carY2 + 3, 8, 3, '#1f2a30');
        this.rect(66, carY2 + 4, 6, 1, '#c9a24d');
        this.rect(70, carY2 - 2, 2, 2, '#c9d6dc');
        this.rect(62, carY2 + 7, 14, 1, '#c9a24d');
        this.glow(69, carY2 + 4, 16, 'rgba(255, 220, 130, 0.12)');
        if (c >= 0.55 && c < 0.85) {
          const ore = IM.currentLayer(this.state).ore;
          this.rect(64, carY2 + 1, 4, 2, ore);
          this.rect(69, carY2, 3, 3, ore);
          this.rect(72, carY2 + 1, 2, 2, ore);
        }
      }
    }

    drawDrillRig(sy) {
      const x = 292;
      const floor = sy - 1;
      const top = sy - 35;
      const lift = Math.abs(Math.sin(this.time * 2.2)) * 6;
      const hammerY = floor - 19 - lift;
      const impact = lift < 1.2;

      this.glow(x + 12, floor - 4, 34, 'rgba(95, 208, 197, 0.14)');
      this.rect(x, floor - 3, 24, 8, '#26353b');
      this.rect(x, floor - 3, 24, 1, '#5f737c');
      this.rect(x + 2, floor + 2, 20, 3, '#1a2429');
      this.rect(x + 3, floor + 5, 6, 2, '#4f626b');
      this.rect(x + 15, floor + 5, 6, 2, '#4f626b');

      this.rect(x + 3, top + 4, 2, floor - top - 6, '#8a9da6');
      this.rect(x + 19, top + 4, 2, floor - top - 6, '#5f737c');
      this.rect(x + 1, top, 22, 4, '#6d858d');
      this.rect(x + 1, top, 22, 1, '#c9d6dc');
      this.rect(x + 2, top + 4, 3, 3, '#3f525b');
      this.rect(x + 19, top + 4, 3, 3, '#3f525b');

      this.pixelCircle(x + 12, top + 2, 3, '#6d858d');
      this.pixelCircle(x + 12, top + 2, 1, '#eafffb');
      this.line(x + 12, top + 5, x + 12, hammerY, '#b9c6ce', 1);

      this.rect(x + 7, hammerY, 11, 7, '#3f525b');
      this.rect(x + 8, hammerY + 1, 9, 2, '#8a9da6');
      this.rect(x + 8, hammerY + 4, 9, 1, '#f2c14e');
      this.rect(x + 9, hammerY + 7, 7, 3, '#26353b');
      this.rect(x + 11, hammerY + 10, 3, floor - hammerY - 10, '#5f737c');
      this.rect(x + 10, floor - 2, 5, 2, '#c9d6dc');

      this.rect(x + 21, top + 8, 2, 2, '#f2c14e');
      this.rect(x + 21, top + 10, 2, 1, '#8a6340');

      if (impact) {
        this.glow(x + 12, floor, 12, 'rgba(242, 193, 78, 0.28)');
        this.rect(x + 7, floor - 1, 2, 1, '#fff3be');
        this.rect(x + 16, floor - 1, 2, 1, '#ffd76a');
        this.rect(x + 12, floor - 2, 1, 1, '#ffffff');
      }
    }

    drawParticles() {
      const ctx = this.ctx;
      for (const p of this.particles) {
        const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.globalAlpha = alpha;
        this.rect(p.x, p.y, p.size, p.size, p.color);
      }
      ctx.globalAlpha = 1;
    }

    drawLighting(cam) {
      const sy = TUNNEL_TOP + this.state.layer * GAP - cam;
      this.glow(74, sy - 4, 58, 'rgba(242, 193, 78, 0.12)');
      this.glow(286, sy + 1, 54, 'rgba(242, 193, 78, 0.10)');
      this.glow(268, sy - 8, 26, 'rgba(255, 220, 130, 0.08)');

      const depth = Math.min(0.16, this.state.layer * 0.032);
      if (depth > 0) {
        this.ctx.globalAlpha = depth;
        this.rect(0, 0, W, H, '#080512');
        this.ctx.globalAlpha = 1;
      }

      this.ctx.globalAlpha = 0.1;
      this.rect(0, 0, W, 2, '#000000');
      this.rect(0, H - 2, W, 2, '#000000');
      this.ctx.globalAlpha = 1;

      if (this.theme && this.theme.tint) {
        this.rect(0, 0, W, H, this.theme.tint);
      }
    }
  }

  IM.MineScene = MineScene;
})(window.IM = window.IM || {});
