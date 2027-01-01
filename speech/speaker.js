/* Reads words aloud in another language, on this device. Nothing that is typed or said leaves it: only the voice itself is downloaded, once.
   Two kinds of voice:
   - Kokoro (Apache-2.0) for English, French, Spanish, Portuguese, Italian and Hindi. It reads sounds, not letters, so eSpeak NG (GPL-3.0) turns the letters into sounds first.
   - VITS OpenBible by Coqui and Masakhane (CC BY-SA 4.0) for Yoruba, Hausa, Igbo, Swahili, Arabic, Bengali and Tamil. It reads letters. tools/voices.py turned it into ONNX. */
const base = new URL('.', import.meta.url).href, at = self.localVoices || {};
const KOKORO = at.kokoro || 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/', LETTERS = at.letters || base + 'voices/';
const SOUNDS = { en: ['en-us', 'af_heart', 'am_fenrir'], fr: ['fr', 'ff_siwis', 'ff_siwis'], es: ['es', 'ef_dora', 'em_alex'], pt: ['pt-br', 'pf_dora', 'pm_alex'], it: ['it', 'if_sara', 'im_nicola'], hi: ['hi', 'hf_alpha', 'hm_omega'] };
const NAMES = { yo: 'Yoruba', ha: 'Hausa', ig: 'Igbo', sw: 'Swahili', ar: 'Arabic', bn: 'Bengali', ta: 'Tamil' };
let ort, session, loaded, kit, espeak, vocab;

/* The browser keeps what was downloaded, so the second time needs no internet. */
async function get(url, tell) {
  const store = await caches.open('na-my-voice-voices').catch(() => null), kept = await store?.match(url); if (kept) return kept.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw Error('load'); const parts = []; let done = 0;
  for (const reader = r.body.getReader(); ;) { const { value, done: end } = await reader.read(); if (end) break; parts.push(value); done += value.length; tell?.(done) }
  const all = new Blob(parts); await store?.put(url, new Response(all)).catch(() => {}); return all.arrayBuffer();
}
const json = async url => JSON.parse(new TextDecoder().decode(await get(url)));
async function ready(lang, tell) {
  if (!ort) { ort = await import(base + 'ort.webgpu.min.mjs'); ort.env.wasm.wasmPaths = base; ort.env.logLevel = 'error' }
  const what = SOUNDS[lang] ? 'kokoro' : lang; if (loaded === what) return;
  await session?.release(); session = loaded = null;
  const model = await get(SOUNDS[lang] ? KOKORO + 'onnx/model_quantized.onnx' : LETTERS + NAMES[lang] + '.onnx', tell);
  if (SOUNDS[lang]) { vocab ||= (await json(KOKORO + 'tokenizer.json')).model.vocab; espeak ||= new (await (await import(base + 'espeak-ng.js')).default({ locateFile: f => base + f })).eSpeakNGWorker() } else kit = await json(LETTERS + NAMES[lang] + '.json');
  session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }); loaded = what;
}

/* eSpeak writes the sounds one way and Kokoro learned them another. */
const SAME = [['ɔɪ', 'Y'], ['eɪ', 'A'], ['oʊ', 'O'], ['aɪ', 'I'], ['aʊ', 'W']], ENGLISH = [['ɚ', 'əɹ'], ['ɜː', 'ɜɹ'], ['ɐ', 'ə'], ['r', 'ɹ'], ['ː', '']], HINDI = [['r.', 'ɽ'], ['ɟ', 'ʤ'], ['c', 'ʧ']];
function sounds(text, lang) {
  espeak.set_voice(SOUNDS[lang][0]); let s = '';
  for (const p of text.match(/[^.,;:!?…।]+|[.,;:!?…।]+/g) || []) s = /[.,;:!?…।]/.test(p) ? s.trimEnd() + p[0].replace(/[।…]/, '.') + ' ' : s + espeak.synthesize_ipa(p).ipa.replace(/[_\u200b-\u200d\n-]/g, m => m === '\n' ? ' ' : '');
  for (const [a, b] of [['dʒ', 'ʤ'], ['tʃ', 'ʧ'], ['ts', 'ʦ'], ['dz', 'ʣ'], ...(lang === 'hi' ? HINDI : SAME), ...(lang === 'en' ? ENGLISH : [])]) s = s.replaceAll(a, b);
  return [...s.trim()].map(c => vocab[c]).filter(v => v !== undefined);
}
/* Letters a language does not use are read with the nearest one it does. What still can't be read, such as a number or a name in another alphabet, is reported so the person can spell it out. */
const NEAR = { c: 'k', q: 'k', x: 'ks', v: 'f', z: 's', p: 'f', 'ँ': 'ं', '।': '.', '،': ',', '؛': ',', '؟': '?', '’': "'", '‘': "'", '“': '"', '”': '"', '–': ',', '—': ',', '…': '.' };
function letters(text, k) {
  const id = k.ids ||= new Map(k.chars.map((c, i) => [c, i])), missed = [], out = [];
  for (const word of text.toLowerCase().split(/(\s+)/)) { let lost = false; const got = [];
    for (const c of word.normalize('NFC')) { const one = id.has(c) ? [c] : [...c.normalize('NFD')]; for (const d of one) for (const e of id.has(d) ? [d] : [...(NEAR[d] || d)]) if (id.has(e)) got.push(id.get(e)); else if (/\s/.test(e)) got.push(id.get(' ')); else if (/[\p{L}\p{N}]/u.test(e)) lost = true }
    if (lost) missed.push(word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')); out.push(...got) }
  return { ids: k.add_blank ? [...out.flatMap(i => [k.blank, i]), k.blank] : out, any: out.some(i => /\p{L}/u.test(k.chars[i])), missed };
}
/* A long line is read in parts, split where a person would breathe. */
const parts = text => { const out = []; for (const s of text.match(/[^.!?।؟…]+[.!?।؟…]*\s*/g) || [text]) { if (out.length && (out.at(-1) + s).length < 160) out[out.length - 1] += s; else if (s.length < 240) out.push(s); else for (const w of s.split(/(?<=[,;:،])\s+/)) if (out.length && out.at(-1).length + w.length < 200 && !/[.!?।؟…]\s*$/.test(out.at(-1))) out[out.length - 1] += ' ' + w; else out.push(w) } return out.map(s => s.trim()).filter(Boolean) };
const tensor = (type, data, dims) => new ort.Tensor(type, data, dims), whole = a => BigInt64Array.from(a, BigInt);

async function speak(text, lang, man) {
  const made = [], missed = []; let rate = 24000;
  for (const p of parts(text)) { let wave;
    if (SOUNDS[lang]) { const ids = sounds(p, lang).slice(0, 508); if (!ids.length) continue; const style = new Float32Array(await get(KOKORO + 'voices/' + SOUNDS[lang][man ? 2 : 1] + '.bin'));
      const out = await session.run({ input_ids: tensor('int64', whole([0, ...ids, 0]), [1, ids.length + 2]), style: tensor('float32', style.slice(ids.length * 256, ids.length * 256 + 256), [1, 256]), speed: tensor('float32', new Float32Array([1]), [1]) }); wave = Object.values(out)[0].data }
    else { rate = kit.sr; const { ids, any, missed: m } = letters(p, kit); missed.push(...m); if (!any) continue;
      const out = await session.run({ input: tensor('int64', whole(ids), [1, ids.length]), input_lengths: tensor('int64', whole([ids.length]), [1]), scales: tensor('float32', new Float32Array([.667, 1, .8]), [3]) }); wave = Object.values(out)[0].data }
    made.push(Float32Array.from(wave), new Float32Array(Math.round(rate * .22))) }
  made.pop(); const sound = new Float32Array(made.reduce((n, a) => n + a.length, 0)); let i = 0, top = 0; for (const a of made) { sound.set(a, i); i += a.length }
  for (const v of sound) top = Math.max(top, Math.abs(v)); if (top) for (let k = 0, g = .8 / top; k < sound.length; k++) sound[k] *= g;
  return { sound, rate, missed: [...new Set(missed)] };
}

self.onmessage = async ({ data: { id, text, lang, man } }) => {
  const tell = (kind, more, move) => self.postMessage({ id, kind, ...more }, move || []);
  try { await ready(lang, done => tell('loading', { done })); tell('speaking'); const r = await speak(text, lang, man); if (!r.sound.length) throw Error('nothing'); tell('done', r, [r.sound.buffer]) }
  catch (e) { tell('failed', { why: String(e?.message || e) }) }
};
