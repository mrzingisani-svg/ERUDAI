import { cp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = process.argv[2];
if (!directory) throw new Error('Pass the hosting staging directory.');
const root = resolve(directory);
const release = 'r2192';
for (const folder of ['js', 'css']) {
  await cp(resolve(root, folder), resolve(root, folder + '-' + release), { recursive: true });
}
const index = resolve(root, 'index.html');
const html = (await readFile(index, 'utf8'))
  .replaceAll('./js/', './js-' + release + '/')
  .replaceAll('./css/', './css-' + release + '/');
await writeFile(index, html);
await writeFile(resolve(root, 'home-r2192.html'), html);
const worker = resolve(root, 'sw.js');
const source = (await readFile(worker, 'utf8'))
  .replaceAll("'./js/", "'./js-" + release + "/")
  .replaceAll("'./css/", "'./css-" + release + "/");
await writeFile(worker, source);
console.log('Prepared versioned hosting assets for ' + release);
