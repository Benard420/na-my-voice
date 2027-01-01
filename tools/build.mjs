#!/usr/bin/env node
// Builds the Chrome extension's page and the Figma plugin's page from the recorder, so all three share one set of sound code.
//   node tools/build.mjs          write the files
//   node tools/build.mjs --check  fail if they are out of date
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(root, ...p), read = (...p) => fs.readFileSync(at(...p), 'utf8');
const pic = n => 'data:image/webp;base64,' + fs.readFileSync(at('faces', n + '.webp')).toString('base64');
const files = {}, code = {}, PAGE = 'skills/na-my-voice/recorder/index.html';
// words/*.txt holds the page's own words, one language to a file, line for line in the order of words/en.txt.
const lists = Object.fromEntries(['en','pcm','yo','ha','ig','sw','hi','bn','ta','ar','fr','es','pt'].map(c => [c, read('words', c + '.txt').trimEnd().split('\n')]));
for (const [c, l] of Object.entries(lists)) if (l.length !== lists.en.length) throw Error('words/' + c + '.txt has ' + l.length + ' lines and words/en.txt has ' + lists.en.length);
const html = files[PAGE] = read(PAGE).replace(/(<script id="ui">\n)[\s\S]*?(<\/script>)/, (_, a, z) => a + '/* Written by tools/build.mjs from words/*.txt. Change those files, not this. */\nconst UI = {\n' + Object.entries(lists).map(([c, l]) => c + ':' + JSON.stringify(l)).join(',\n') + '};\n/* From faces/people.json. */\nconst PEOPLE = ' + JSON.stringify(JSON.parse(read('faces','people.json'))) + ';\n' + z)
  .replace(/(<style id="faces">)[^<]*/, (_, a) => a + ':root{--people:url(' + pic('people') + ');--mouths:url(' + pic('mouths') + ')}');
// Chrome extensions may not run scripts written inside a page, or load a font from another website.
let n = 0; let page = html.replace(/<script(?: id="(\w+)")?>([\s\S]*?)<\/script>/g, (_, id, body) => { const name = (id || 'page') + '.js'; code[id || 'page'] = body; files['chrome-extension/' + name] = body.trimStart(); n++; return (id ? '' : '<script src="panel.js"></script>\n') + `<script src="${name}"></script>` })
  .replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n<style>/, "<style>\n@font-face{font-family:Figtree;src:url(figtree-ext.woff2) format('woff2');font-weight:300 900;unicode-range:U+100-2BA,U+1E00-1EFF,U+20A0-20C0}\n@font-face{font-family:Figtree;src:url(figtree.woff2) format('woff2');font-weight:300 900;unicode-range:U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+300-301,U+2000-206F,U+20AC,U+2122}")
  .replace(/<meta (?:property|name)="(?:og|twitter|claude):[^>]*>\n/g, '').replace(/<link rel="icon"[^\n]*\n/, '<link rel="icon" href="icon-32.png">\n');
if (n !== 6 || /https:\/\/fonts/.test(page)) throw Error('The recorder page has changed shape. Update tools/build.mjs.');
files['chrome-extension/recorder.html'] = page;
files['figma-plugin/ui.html'] = read('figma-plugin/ui.src.html').replace('/*SOUND*/', () => ['noise', 'engine', 'edit'].map(k => code[k]).join('\n'));
let stale = 0; for (const [f, body] of Object.entries(files)) { if (process.argv.includes('--check')) { if (!fs.existsSync(at(f)) || read(f) !== body) { console.error(f + ' is out of date. Run node tools/build.mjs'); stale = 1 } } else { fs.writeFileSync(at(f), body); console.log('wrote ' + f) } }
process.exit(stale);
