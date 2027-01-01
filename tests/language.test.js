// Languages: the page in other languages, writing down speech, and the three ways of translating. The speech model, Chrome's translator and Claude are stand-ins.
// Usage: node tests/language.test.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '../skills/na-my-voice/recorder/index.html'));
const worker = `self.onmessage=({data:{id,model,sound,tongue}})=>{postMessage({id,kind:'loading',done:model.size*5e5});postMessage({id,kind:'hearing'});if(self.localModels==='slow')return;if(self.localModels==='broken')return postMessage({id,kind:'failed',why:'x'});postMessage({id,kind:'done',text:'How far? I dey come. '+tongue+' '+Math.round(sound.length/16000)})}`;
const speaker = `self.onmessage=({data:{id,text,lang,man}})=>{postMessage({id,kind:'loading',done:3e7});postMessage({id,kind:'speaking'});if(self.localVoices==='slow')return;if(self.localVoices==='broken')return postMessage({id,kind:'failed',why:'x'});const n=22050*(text.length>12?2:1),sound=new Float32Array(n);for(let i=0;i<n;i++)sound[i]=Math.sin(i/20)*.4*(i%6000<4500);postMessage({id,kind:'done',sound,rate:22050,missed:/3/.test(text)?['3']:[]})}`;
const tone = () => { const n = 48000 * 3, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE((i / 48000 % 1 < .7) ? Math.sin(i / 20) * 9000 : 0, 44 + i * 2); return b };
(async () => {
  const server = http.createServer((q, r) => { if (q.url.startsWith('/speech/')) { r.setHeader('content-type', 'text/javascript'); r.setHeader('access-control-allow-origin', '*'); return r.end(q.url.includes('speaker') ? speaker : worker) } if (q.url !== '/') { r.statusCode = 404; return r.end() } r.setHeader('content-type', 'text/html'); r.end(html) }).listen(0);
  const url = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(), errors = [];
  const open = async (init, hash = '', o = {}) => { const c = await browser.newContext({ viewport: { width: 1100, height: 860 }, ...o }); await c.route(/fonts\./, r => r.abort()); await c.addInitScript(u => { window.recorderSpeech = u + '/speech/' }, url); if (init) await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url + '/' + hash); await p.waitForFunction(() => document.querySelector('#tongues').value); return p };
  const add = async p => { await p.setInputFiles('#file', { name: 'note.wav', mimeType: 'audio/wav', buffer: tone() }); await p.locator('#acts').getByText('Play', { exact: true }).waitFor() };
  const script = '#title=Road+talk&cast=Ada:woman&line=4|@Ada|Is+the+road+free%3F&line=@Tunde|Leave+now.';

  // The page itself, in every language, with nothing cut off and nothing left in English on the main controls.
  let p = await open(null, script); await add(p);
  const english = await p.locator('#fx button').allInnerTexts();
  for (const c of await p.locator('#tongues option').evaluateAll(os => os.map(o => o.value))) { await p.selectOption('#tongues', c);
    assert.equal(await p.getAttribute('html', 'lang'), c); assert.equal(await p.getAttribute('html', 'dir'), c === 'ar' ? 'rtl' : 'ltr');
    if (c !== 'en') { const now = await p.locator('#fx button').allTextContents(); assert(now.filter((v, i) => v === english[i]).length < 18, c + ' voices are translated') }
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), c + ' fits the page');
    const cut = await p.locator('#tabs button').evaluateAll(bs => bs.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent)); assert.deepEqual(cut, [], c + ' tabs fit') }
  await p.reload(); await p.waitForTimeout(200); assert.equal(await p.getAttribute('html', 'lang'), 'pt', 'the choice is remembered');

  // No translator in the browser: copy a request, paste the answer, and the script opens in the new language with the first words under each line.
  p = await open(null, script); await p.click('#tab-words'); assert(await p.locator('#hear').isHidden(), 'nothing to write down before a take'); await p.selectOption('#target', 'pcm'); await p.click('#turn'); await p.locator('#copyask').waitFor();
  await p.fill('#answer', '1. Only one'); await p.click('#useask'); assert.match(await p.innerText('#turning'), /2 lines/);
  await p.fill('#answer', 'Here you go:\n\n1. Road free?\n2. Comot now now.'); await p.click('#useask');
  assert.equal(await p.innerText('#words'), 'Road free?'); assert.equal(await p.innerText('#from'), 'Is the road free?'); assert.equal(await p.getAttribute('#words', 'lang'), 'pcm'); assert.match(await p.innerText('#where'), /Ada/);
  await add(p); await p.click('#tab-voice'); assert.equal(await p.locator('#fx [aria-pressed=true]').innerText(), 'Woman', 'a character keeps their voice in the new language');
  await p.click('#write'); await p.fill('#ptext', 'Ada: Road free so?\nTunde: Comot now now.'); await p.click('#puse'); assert.equal(await p.innerText('#from'), 'Is the road free?', 'editing keeps the first words');

  // Speech to words, corrected by hand, then captions and a translation from it.
  p = await open(null); await add(p); await p.click('#tab-words'); await p.selectOption('#spoken', 'ig'); assert.match(await p.innerText('#hearing'), /890 MB/); assert(await p.locator('#turn').isHidden());
  await p.click('#hear'); await p.locator('#heard').waitFor(); assert.equal(await p.inputValue('#heard'), 'How far? I dey come. sn 3');
  await p.fill('#heard', 'How far? I dey come now.'); await p.waitForTimeout(600);
  const names = []; let srt = ''; p.on('download', async d => { names.push(d.suggestedFilename()); if (/srt$/.test(d.suggestedFilename())) srt = fs.readFileSync(await d.path(), 'utf8') }); await p.click('#send'); await p.getByText('Downloaded, with captions').waitFor(); await p.waitForTimeout(500); assert(names.some(n => /srt$/.test(n))); assert.match(srt, /come now\./, 'captions use the corrected words');
  await p.selectOption('#target', 'ha'); await p.click('#turn'); await p.fill('#answer', 'Ina kwana?\nIna zuwa yanzu.'); await p.click('#useask'); assert.equal(await p.locator('#lines li').count(), 2, 'one line for each sentence');
  await p.reload(); await p.waitForTimeout(300); assert.equal(await p.innerText('#words'), 'Ina kwana?', 'kept after a reload');

  // Speak in one language, listen in another: one press writes the words down, asks for the translation, then reads every line and plays the first.
  p = await open(null); await add(p); await p.click('#tab-words'); await p.selectOption('#target', 'pcm'); assert.match(await p.innerText('#reader'), /no free voice/); await p.selectOption('#target', 'ha'); assert.equal(await p.innerText('#aloud'), 'Listen in Hausa'); assert.match(await p.innerText('#reader'), /computer voice.*57 MB/); assert(await p.locator('#turn').isHidden(), 'only one button before there are words');
  await p.click('#aloud'); await p.locator('#copyask').waitFor(); assert.match(await p.inputValue('#heard'), /How far/); await p.evaluate(() => { navigator.clipboard.writeText = async t => { window.copied = t } }); await p.click('#copyask'); assert.match(await p.evaluate(() => window.copied), /into Hausa.*Write every number as words/s);
  await p.fill('#answer', 'Ina kwana?\nIna zuwa yanzu 3.'); await p.click('#useask'); await p.locator('#acts').getByText(/^(Pause|Play)$/).waitFor(); await p.waitForTimeout(400); assert.equal(await p.innerText('#words'), 'Ina kwana?');
  assert.equal(await p.locator('#lines li').count(), 2); await p.locator('#lines li button').nth(1).click(); await p.getByText('This voice can’t say 3.').waitFor(); assert(await p.evaluate(() => { const b = q => document.querySelector(q).getBoundingClientRect(), s = b('#stage'); return b('#words').bottom <= b('#wave').top + 1 && b('#acts').bottom <= s.bottom }), 'nothing overlaps or is cut off while the question shows'); await p.locator('#acts').getByText('Play', { exact: true }).waitFor();
  await p.click('#tab-voice'); await p.locator('#fx button').nth(5).click(); await p.waitForTimeout(500); assert.equal(await p.locator('#fx [aria-pressed=true]').count(), 1, 'the other voices work on it');
  await p.click('#tab-words'); assert.equal(await p.innerText('#read'), 'Read this line in Hausa'); await p.click('#read'); await p.locator('#aloud:enabled').waitFor(); assert.equal(await p.innerText('#read'), 'Read this line in Hausa');
  for (const [how, say] of [['slow', null], ['broken', /didn’t work/]]) { p = await open('window.recorderVoices=' + JSON.stringify(how) + ';window.Translator={availability:async()=>"available",create:async()=>({translate:async t=>"Hola"})}', script); await p.click('#tab-words'); await p.selectOption('#target', 'es'); await p.click('#aloud');
    if (!say) { await p.getByText('Reading 1 of 2').waitFor(); await p.locator('#acts').getByText('Stop', { exact: true }).click() } await p.waitForFunction(() => !document.querySelector('#stage').classList.contains('on')); assert.equal(await p.innerText('#words'), 'Hola'); if (say) assert.match(await p.innerText('#note'), say); else assert.equal(await p.innerText('#note'), ''); assert(await p.locator('#acts').getByText('Record', { exact: true }).isVisible()) }

  // Stop, and a failure, both leave the take alone.
  for (const [how, press, say] of [['slow', true, /^First time|^$/], ['broken', false, /didn’t work/]]) { p = await open('window.recorderModels=' + JSON.stringify(how)); await add(p); await p.click('#tab-words'); await p.click('#hear'); if (press) { await p.getByText('Listening').waitFor(); await p.click('#hear') } await p.waitForFunction(() => document.querySelector('#hear').textContent === 'Write down the words'); assert.match(await p.innerText('#hearing'), say); assert(await p.locator('#heard').isHidden()) }

  // A phone is told no for a model it cannot hold, and gets the light one where there is one.
  p = await open(null, '', { viewport: { width: 390, height: 800 }, screen: { width: 390, height: 800 }, isMobile: true, hasTouch: true }); await add(p); await p.click('#tab-words'); await p.selectOption('#spoken', 'ha'); assert.match(await p.innerText('#hearing'), /too big/); assert(await p.locator('#hear').isHidden()); await p.selectOption('#spoken', 'yo'); assert.match(await p.innerText('#hearing'), /290 MB/);

  // Chrome's own translator, where it has the pair.
  p = await open(() => { window.Translator = { availability: async o => o.targetLanguage === 'hi' ? 'downloadable' : 'unavailable', create: async o => ({ translate: async t => 'हिन्दी ' + t }) } }, script); await p.click('#tab-words'); await p.selectOption('#target', 'hi'); await p.click('#turn'); await p.waitForFunction(() => document.querySelector('#words').textContent.startsWith('हिन्दी')); assert.equal(await p.locator('#lines li').count(), 2);

  // Inside Claude, Claude translates, and the new script stays beside the ones Claude gave.
  p = await open(() => { const s = { title: 'Reel', lines: [{ id: '1', text: 'Good morning.' }, { id: '2', text: 'Good night.' }] }, q = { empty: false, metadata: {}, docs: [{ id: 'reel', data: () => s }] }; window.asked = [];
    window.claude = { use: async n => ({ db: { collection: () => ({ onSnapshot: f => setTimeout(() => f(q)), doc: () => ({}) }) }, user: { id: async () => 'u1' }, sample: async t => { window.asked.push(t); return { text: '1. Ẹ káàárọ̀.\n2. Ó dàárọ̀.' } } })[n] || null } });
  await p.getByText('Good morning.').first().waitFor(); await p.click('#tab-words'); await p.selectOption('#target', 'yo'); await p.click('#turn'); await p.waitForFunction(() => document.querySelector('#words').textContent === 'Ẹ káàárọ̀.'); assert.match((await p.evaluate(() => window.asked[0])), /into Yoruba, with full tone marks/); assert.equal(await p.locator('#script option').count(), 3);

  // Words and captions in scripts that are written differently.
  const e = await p.evaluate(() => { const sr = 16000, x = new Float32Array(sr * 4); for (let i = 0; i < x.length; i++) x[i] = (i / sr % 2 < 1.6) ? Math.sin(i / 6) * .4 : 0; return ['नमस्ते दोस्तों। आप कैसे हैं?', '今日はいい天気です。散歩に行きます。', 'مرحبا يا أصدقاء. كيف حالكم؟'].map(t => { const w = Edit.align(x, sr, t).words; return [w.length, w.every((v, i) => v.end > v.start && (!i || v.start >= w[i - 1].start)), Edit.srt(w)] }) });
  assert.equal(e[0][0], 5); assert(e[1][0] > 5, 'Japanese is split into words'); assert(e.every(v => v[1])); assert.match(e[1][2], /今日はいい天気です。/, 'and joined again without spaces'); assert.match(e[0][2], /दोस्तों।\n/);
  assert.deepEqual(errors, []); await browser.close(); server.close(); console.log('language: all checks passed');
})().catch(e => { console.error(e); process.exit(1) });
