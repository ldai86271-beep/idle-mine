import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const names = ['balance.js', 'state.js', 'economy.js', 'simulation.js', 'save.js', 'analytics.js', 'audio.js', 'native.js', 'scene.js', 'ui.js', 'main.js'];
const scripts = names.map((name) => fs.readFileSync(path.join(root, 'src', name), 'utf8'));

let out = html.replace(
  '<link rel="stylesheet" href="styles.css" />',
  '<style>\n' + css + '\n</style>'
);

out = out.replace(
  '<link rel="icon" type="image/svg+xml" href="favicon.svg" />',
  '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Crect width=%2716%27 height=%2716%27 fill=%27%230b1318%27/%3E%3Crect x=%272%27 y=%274%27 width=%279%27 height=%272%27 fill=%27%23dce6ea%27/%3E%3C/svg%3E" />'
);

for (let i = 0; i < scripts.length; i += 1) {
  const marker = '<script src="src/' + names[i] + '"></script>';
  out = out.replace(marker, '<script>\n' + scripts[i] + '\n</script>');
}

if (out.includes('src="src/') || out.includes('href="styles.css"')) {
  throw new Error('external references remain');
}

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'idle-mine.html'), out, 'utf8');
console.log('wrote dist/idle-mine.html', Buffer.byteLength(out), 'bytes');
