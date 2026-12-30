// Runs the recorder in Chromium with a fake microphone (a steady beep) and an in-memory stand-in for claude.ai's storage.
// Usage: node tests/recorder.test.js [folder for screenshots]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const page_ = fs.readFileSync(path.join(__dirname, '../skills/na-my-voice/recorder/index.html'));
const script = JSON.parse(fs.readFileSync(path.join(__dirname, '../examples/script.json')));
const out = process.argv[2];

const stub = script => {
  const docs = window.__docs = new Map([['scripts/reel', script]]), subs = [];
  window.__told = [];
  const snap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false } });
  const inside = c => [...docs].filter(([p]) => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/')).map(([p, d]) => snap(p.split('/').pop(), d));
  const fire = () => subs.forEach(([c, f]) => { const ds = inside(c); f({ docs: ds, empty: !ds.length, metadata: { fromCache: false } }) });
  const doc = p => ({ get: async () => snap(p, docs.get(p)), collection: c => coll(p + '/' + c),
    set: async d => { if (window.__fail) throw { code: window.__fail }; if (JSON.stringify(d).length > 262144) throw { code: 'invalid_argument' }; docs.set(p, d); fire() },
    delete: async () => { docs.delete(p); fire() } });
  const coll = c => ({ doc: id => doc(c + '/' + id), onSnapshot: f => { subs.push([c, f]); setTimeout(fire) } });
  const caps = { db: { collection: coll, doc }, user: { id: async () => 'u1' },
    comments: { anchorFor: async () => ({ path: 'x', x: 0, y: 0 }), canSendToClaude: async () => window.__noClaude ? 'no_session' : 'available', sendToClaude: async o => { window.__told.push(o.text); return { threadId: 't', commentId: 'c' } } } };
  window.claude = { use: async n => caps[n] || null };
};

(async () => {
  const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(page_) }).listen(0);
  const url = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  const open = async (o = {}, noMic) => {
    const c = await browser.newContext({ viewport: { width: 1000, height: 900 }, ...o });
    if (!noMic) await c.grantPermissions(['microphone'], { origin: url });
    await c.route(/fonts\./, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(stub, script);
    if (noMic) await p.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', 'NotAllowedError') } });
    await p.goto(url); await p.waitForSelector('#lines li'); return p };
  const press = (p, n) => p.locator('#acts').getByRole('button', { name: n, exact: true }).click();
  const shot = async (p, n) => out && p.screenshot({ path: path.join(out, n + '.png') });
  const take = async (p, ms) => { await press(p, await p.locator('#acts button', { hasText: /^Record/ }).innerText()); await p.waitForSelector('#stage.live'); await p.waitForTimeout(ms); await press(p, 'Stop'); await p.locator('#acts').getByText('Play', { exact: true }).waitFor() };

  let p = await open();
  assert.equal(await p.locator('#lines li').count(), script.lines.length);
  await shot(p, '1-ready');

  // Record, pause and continue: paused time must not be in the recording.
  await press(p, 'Record'); await p.waitForSelector('#stage.live'); await p.waitForTimeout(2000); await shot(p, '2-recording');
  await press(p, 'Pause'); const t0 = await p.innerText('#time'); await p.waitForTimeout(2500); assert.equal(await p.innerText('#time'), t0); await shot(p, '3-paused');
  await press(p, 'Continue'); await p.waitForTimeout(1000); await press(p, 'Stop'); await p.locator('#acts').getByText('Play', { exact: true }).waitFor();
  const stored = () => p.evaluate(() => new Promise(r => { const q = indexedDB.open('voice-recorder', 1); q.onsuccess = () => { const g = q.result.transaction('takes').objectStore('takes').getAll(); g.onsuccess = () => r(g.result.map(t => ({ line: t.line, duration: t.duration, size: t.buf.byteLength, mime: t.mime, max: Math.max(...t.peaks) }))) } }));
  let s = await stored(); assert(s[0].duration > 2.5 && s[0].duration < 4.2, 'duration without the pause: ' + s[0].duration); assert(s[0].max > .05, 'sound was captured');
  await shot(p, '4-review');

  // Play, seek, pause.
  await press(p, 'Play'); await p.locator('#acts').getByText('Pause', { exact: true }).waitFor(); await p.waitForTimeout(900); await press(p, 'Pause'); assert.match(await p.innerText('#time'), /^0:01/);
  await p.locator('#seek').evaluate(e => { e.value = 0; e.dispatchEvent(new Event('input')) }); await p.waitForTimeout(100); assert.match(await p.innerText('#time'), /^0:00/);

  // A second take can be chosen, and the first is kept.
  await take(p, 800); assert.equal(await p.locator('#takes .seg button').count(), 2); await p.locator('#takes button').first().click(); await shot(p, '5-takes');
  await press(p, 'Next line'); await take(p, 1200);

  // Nothing is lost on reload.
  await p.reload(); await p.waitForSelector('#lines li'); await p.getByText('Send 2 recordings to Claude').waitFor();

  // A failed send keeps the recordings, then a second try works.
  await p.evaluate(() => window.__fail = 'revoked'); await p.click('#send'); await p.getByText('safe on this device').waitFor(); await shot(p, '6-failed');
  await p.evaluate(() => window.__fail = null); await p.click('#send'); await p.getByText('Claude has been told').waitFor(); await shot(p, '7-sent');
  const told = await p.evaluate(() => window.__told); assert.equal(told.length, 1); assert.match(told[0], /2 recordings sent.*6 still to record/);
  const docs = await p.evaluate(() => [...window.__docs]);
  const heads = docs.filter(([k, v]) => v.parts); assert.equal(heads.length, 2);
  const [k, h] = heads.sort((a, b) => a[1].order - b[1].order)[0];
  const bytes = Buffer.from(Array.from({ length: h.parts }, (_, i) => docs.find(d => d[0] === k + '/parts/' + i)[1].data).join(''), 'base64');
  assert.equal(bytes.length, h.bytes); assert.equal(h.clean, true); assert.equal(Buffer.from(Array.from({ length: h.original.parts }, (_, i) => docs.find(d => d[0] === k + '/parts/original-' + i)[1].data).join(''), 'base64').length, h.original.bytes, 'the untouched recording goes too'); assert(h.duration > 2.5, 'the chosen first take was sent');
  if (out) { fs.writeFileSync(path.join(out, 'sent.webm'), bytes); fs.writeFileSync(path.join(out, 'docs.json'), JSON.stringify(docs)) }

  // Sending a new take of the same line replaces the old one.
  await p.locator('#lines button').first().click(); await take(p, 700); await p.click('#send'); await p.waitForFunction(() => window.__told.length === 2);
  assert.equal(await p.evaluate(() => [...window.__docs].filter(([k, v]) => v.parts && v.order === 1).length), 1);

  // Something else: name it, record it, send it when no Claude session is listening.
  await p.selectOption('#script', 'other'); await p.fill('#name', 'Radio jingle'); await take(p, 700); await shot(p, '8-other');
  await p.evaluate(() => window.__noClaude = true); await p.click('#send'); await p.getByText('My recordings are in').waitFor();

  // Microphone refused: says so, and a file still works. (Phone size, dark.)
  p = await open({ viewport: { width: 375, height: 760 }, colorScheme: 'dark', deviceScaleFactor: 2 }, true);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll'); await shot(p, '9-phone-dark');
  await press(p, 'Record'); await p.getByText('isn’t open yet').waitFor(); await shot(p, '10-refused');
  const w = Buffer.alloc(44 + 96000); w.write('RIFF', 0); w.writeUInt32LE(36 + 96000, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(48000, 24); w.writeUInt32LE(96000, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(96000, 40); for (let i = 0; i < 48000; i++) w.writeInt16LE(9000 * Math.sin(i / 20), 44 + i * 2);
  await p.setInputFiles('#file', { name: 'note.wav', mimeType: 'audio/wav', buffer: w }); await p.getByText('Send 1 recording to Claude').waitFor(); await shot(p, '11-file');
  await p.setInputFiles('#file', { name: 'bad.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('nope') }); await p.getByText('could not be opened').waitFor();

  assert.deepEqual(errors, []);
  console.log('all passed'); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1) });
