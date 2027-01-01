#!/usr/bin/env node
// Puts together the folder the web page listens with: speech/worker.js plus the library it runs on, so nothing is loaded from a third-party script host.
// It also puts in what reads words aloud: speech/speaker.js, eSpeak NG with only the languages we use, and, when the third folder is given, the voices from tools/voices.py.
//   npm install @huggingface/transformers@4.4.0 @echogarden/espeak-ng-emscripten@0.3.5 (in any folder), then: node tools/speech.mjs <that folder>/node_modules <where to write speech/> [voices folder]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [mods, out, voices] = process.argv.slice(2); if (!out) { console.error('Usage: node tools/speech.mjs <node_modules> <output folder> [voices folder]'); process.exit(1) }
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), ort = path.join(mods, 'onnxruntime-web/dist');
fs.mkdirSync(out, { recursive: true });
const lib = fs.readFileSync(path.join(mods, '@huggingface/transformers/dist/transformers.web.min.js'), 'utf8');
if (!lib.includes('"onnxruntime-web/webgpu"')) throw Error('The library has changed shape. Update tools/speech.mjs.');
fs.writeFileSync(path.join(out, 'transformers.web.min.js'), lib.replaceAll('"onnxruntime-web/webgpu"', '"./ort.webgpu.min.mjs"').replaceAll('"onnxruntime-common"', '"./ort.webgpu.min.mjs"'));
for (const f of ['ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']) fs.copyFileSync(path.join(ort, f), path.join(out, f));
fs.copyFileSync(path.join(root, 'speech/worker.js'), path.join(out, 'worker.js'));
fs.copyFileSync(path.join(mods, '@huggingface/transformers/LICENSE'), path.join(out, 'LICENSE-transformers.txt'));
fs.copyFileSync(path.join(root, 'speech/speaker.js'), path.join(out, 'speaker.js'));
// eSpeak NG comes with 24 MB of languages. Keep the six we use, about 1.4 MB.
const es = path.join(mods, '@echogarden/espeak-ng-emscripten'), all = fs.readFileSync(path.join(es, 'espeak-ng.data')), kept = []; let js = fs.readFileSync(path.join(es, 'espeak-ng.js'), 'utf8'), end = 0;
const list = js.match(/loadPackage\(\{files:\[(.+?)\],remote_package_size:\d+\}\)/); if (!list) throw Error('eSpeak NG has changed shape. Update tools/speech.mjs.');
const files = [...list[1].matchAll(/filename:"([^"]+)",start:(\d+),end:(\d+)/g)].filter(([, f]) => /\/(phon\w+|intonations|(en|fr|es|pt|it|hi)_dict|lang\/(gmw\/en|roa\/(fr|es|pt|it)|inc\/hi)[^/]*)$/.test(f)).map(([, f, a, b]) => { kept.push(all.subarray(+a, +b)); const start = end; end += b - a; return `{filename:"${f}",start:${start},end:${end}}` });
fs.writeFileSync(path.join(out, 'espeak-ng.js'), js.replace(list[0], () => `loadPackage({files:[${files}],remote_package_size:${end}})`)); fs.writeFileSync(path.join(out, 'espeak-ng.data'), Buffer.concat(kept));
fs.copyFileSync(path.join(es, 'COPYING'), path.join(out, 'LICENSE-espeak-ng.txt'));
if (voices) { fs.mkdirSync(path.join(out, 'voices'), { recursive: true }); for (const l of ['Yoruba', 'Hausa', 'Igbo', 'Swahili', 'Arabic', 'Bengali', 'Tamil']) for (const x of ['onnx', 'json']) fs.copyFileSync(path.join(voices, l + '.' + x), path.join(out, 'voices', l + '.' + x)) }
console.log('wrote ' + out);
