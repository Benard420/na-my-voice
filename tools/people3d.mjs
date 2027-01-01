#!/usr/bin/env node
// Gathers the 3D people into one folder the recorder can load from: people.js (the code with Three.js inside) and a file for each person.
//   node tools/people3d.mjs <folder with node_modules> <folder with the baked .bin files> <out> [--text]
// --text  writes the files as scripts, for sites that refuse .bin files, such as a Claude page
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const mods = path.resolve(process.argv[2]), cast = path.resolve(process.argv[3]), out = path.resolve(process.argv[4]), text = process.argv.includes('--text'), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { build } = createRequire(path.join(mods, 'x.js'))('esbuild');
fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: [path.join(root, 'people/stage.js')], outfile: path.join(out, 'people.js'), bundle: true, minify: true, format: 'esm', target: 'es2022', nodePaths: [mods], legalComments: 'inline', alias: { 'three/addons': path.join(mods, 'three/examples/jsm') } });
const who = JSON.parse(fs.readFileSync(path.join(root, 'faces/people.json'), 'utf8')).map(p => p.who);
for (const f of ['shared', ...who]) { const b = fs.readFileSync(path.join(cast, f + '.bin')); if (text) fs.writeFileSync(path.join(out, f + '.data.js'), 'export default "' + b.toString('base64') + '";\n'); else if (path.resolve(cast) !== out) fs.writeFileSync(path.join(out, f + '.bin'), b) }
fs.copyFileSync(path.join(root, 'people/try/hello.mp3'), path.join(out, 'hello.mp3')); // the man's own line
console.log(who.length + ' people in ' + out);
