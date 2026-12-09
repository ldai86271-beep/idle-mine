import fs from 'node:fs';
import vm from 'node:vm';

global.window = {};
for (const file of ['balance.js', 'state.js', 'economy.js', 'simulation.js']) {
  const code = fs.readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
  vm.runInThisContext(code, { filename: file });
}

const IM = global.window.IM;
const state = IM.createState();
const B = IM.BALANCE;

let time = 0;
let lastLayer = 0;
const marks = [];
const dt = 0.25;

function log(extra) {
  const layer = IM.currentLayer(state);
  console.log(
    [
      't=' + time.toFixed(0) + 's',
      'coins=' + state.coins.toFixed(0),
      'income=' + IM.income(state).toFixed(2),
      'layer=' + (state.layer + 1),
      'price=' + layer.price.toFixed(2),
      'levels=' + B.stages.map((s) => state.levels[s.id]).join('/')
    ].join(' ') + (extra ? ' ' + extra : '')
  );
}

function buyBest() {
  const candidates = [];
  for (const stage of B.stages) {
    const cost = IM.stageCost(state, stage);
    if (state.coins < cost) continue;
    const preview = IM.previewGain(state, stage.id);
    if (preview.gain < 0.01) continue;
    candidates.push({ stage, cost, gain: preview.gain, value: preview.gain / cost });
  }
  if (!candidates.length) return false;
  candidates.sort((a, b) => b.value - a.value);
  const pick = candidates[0];
  state.coins -= pick.cost;
  state.levels[pick.stage.id] += 1;
  return true;
}

for (let i = 0; i < 4 * 3600 / dt; i += 1) {
  time += dt;
  IM.step(state, dt);

  if (Math.abs(time % 1) < 1e-9) {
    const next = IM.nextLayer(state);
    if (next && state.coins >= next.cost) {
      state.coins -= next.cost;
      state.unlocked += 1;
      state.layer = state.unlocked - 1;
      console.log('>>> unlock layer ' + state.unlocked + ' at ' + time.toFixed(0) + 's');
    } else {
      buyBest();
    }
  }

  if (state.layer !== lastLayer) {
    lastLayer = state.layer;
    marks.push({ time, layer: state.layer + 1 });
    log('LAYER');
  }

  if (Math.abs(time - 60) < 1e-9 || Math.abs(time - 300) < 1e-9 || Math.abs(time - 600) < 1e-9 || Math.abs(time - 1800) < 1e-9 || Math.abs(time - 3600) < 1e-9) {
    log('MARK');
  }
}

console.log('marks', marks);
console.log('final', {
  time,
  coins: state.coins,
  totalEarned: state.totalEarned,
  layer: state.layer,
  unlocked: state.unlocked,
  levels: state.levels
});
