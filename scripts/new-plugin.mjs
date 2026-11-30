// Creates a frontend (React) plugin from src/plugins/_template:
//   npm run plugin:new -- my-plugin
// The dev server picks it up at once; turn it on in Admin > Plugins.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!name || !/^[a-z0-9][a-z0-9-]{0,48}$/.test(name)) {
  console.error('Usage: npm run plugin:new -- <name>   (lowercase letters, digits, hyphens)');
  process.exit(1);
}
const dir = path.join(root, 'src', 'plugins', name);
if (fs.existsSync(dir)) {
  console.error(`src/plugins/${name} already exists.`);
  process.exit(1);
}
const title = name.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const template = fs.readFileSync(path.join(root, 'src', 'plugins', '_template', 'index.jsx'), 'utf8')
  .replaceAll('my-plugin', name)
  .replaceAll('My plugin', title);
fs.mkdirSync(dir);
fs.writeFileSync(path.join(dir, 'index.jsx'), template);
console.log(`Created src/plugins/${name}/index.jsx`);
console.log('Next: turn it on in Admin > Plugins. Backend part (optional): in Trend-jr-back run  npm run plugin:new -- ' + name);
