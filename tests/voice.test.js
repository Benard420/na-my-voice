// Checks the voice changer on made-up speech-like sound, and saving into a project folder. Usage: node tests/voice.test.js [folder for screenshots]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), http = require('http'), { spawn } = require('child_process');
const html = fs.readFileSync(path.join(__dirname, '../skills/na-my-voice/recorder/index.html'), 'utf8'), out = process.argv[2];
const Voice = new Function(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + ';return Voice')();
const Noise = new Function(html.match(/<script id="noise">([\s\S]*?)<\/script>/)[1] + ';return Noise')();
const sr = 48000, middle = a => { const s = Array.from(a).filter(Boolean).sort((x, y) => x - y); return s[s.length >> 1] };
const near = (a, b, by, what) => assert(Math.abs(a / b - 1) < by, `${what}: ${a} is not near ${b}`);

// A buzzing throat sound through two mouth resonances, gliding in pitch, with gaps of silence.
function speech(hz, secs = 3) { const x = new Float32Array(sr * secs); let ph = 0, a = [0, 0], b = [0, 0];
  for (let i = 0; i < x.length; i++) { const t = i / sr; ph += hz * (1 + .12 * Math.sin(t * 4)) / sr; let v = 0; if (ph >= 1) { ph--; v = 1 } if (t % 1 > .8) v = 0;
    const res = (m, f, bw, u) => { const r = Math.exp(-Math.PI * bw / sr), y = u + 2 * r * Math.cos(2 * Math.PI * f / sr) * m[0] - r * r * m[1]; m[1] = m[0]; m[0] = y; return y };
    x[i] = (res(a, 600, 90, v) + .6 * res(b, 1500, 120, v)) * .1 } return x }

(async () => {
  for (const hz of [110, 210]) {
    const x = speech(hz), as = async o => middle(await Voice.pitch(await Voice.change(x, sr, o), sr));
    near(middle(await Voice.pitch(x, sr)), hz, .06, 'pitch found');
    near(await as({ voice: 'woman' }), 255, .08, 'woman from ' + hz); near(await as({ voice: 'man' }), 92, .08, 'man from ' + hz);
    near(await as({ pitch: 5 }), hz * 2 ** (5 / 12), .08, 'pitch up'); near(await as({ size: 6 }), hz, .06, 'depth leaves the pitch alone');
    const robot = Array.from(await Voice.pitch(await Voice.change(x, sr, { voice: 'robot' }), sr)).filter(Boolean), m = middle(robot);
    assert(robot.filter(h => Math.abs(h / m - 1) < .03).length / robot.length > .8, 'robot holds one note');
    const sung = Array.from(await Voice.pitch(await Voice.change(x, sr, { voice: 'tune' }), sr)).filter(Boolean); assert(sung.length > 50, 'auto-tune still has a voice');
    const slow = await Voice.change(x, sr, { speed: -10 }); near(slow.length / x.length, Math.SQRT2, .01, 'slower');
    for (const v of Object.keys(Voice.VOICES)) { const y = await Voice.change(x, sr, { voice: v, bass: 12, bright: 10 }); assert(y.every(s => Math.abs(s) <= .98), v + ' is clean') }
  }
  { // A dull hum has nothing above 4 kHz, so anything heard there was added by the change itself: the click on every beat that once blurred the voices.
    const n = 48000 * 1.5, x = Float32Array.from({ length: n }, (_, i) => { let v = 0; for (let h = 1; h < 12; h++) v += Math.sin(2 * Math.PI * 130 * h * i / 48000 + h * h) / h; return v * .1 * Math.min(1, i / 9600, (n - i) / 9600) });
    const top = y => { let a = 0, b = 0, p = 0, q = 0; for (let i = 4; i < y.length; i++) { const d = y[i] - 4 * y[i - 1] + 6 * y[i - 2] - 4 * y[i - 3] + y[i - 4]; a += d * d; b += y[i] ** 2 } return 10 * Math.log10(a / b) };
    for (const v of ['man', 'narrator', 'radio', 'trailer']) { const y = await Voice.change(x, 48000, { voice: v }); assert(top(y) < -55, v + ' adds haze: ' + top(y).toFixed(1) + ' dB') } }
  for (const x of [new Float32Array(0), new Float32Array(300), new Float32Array(sr)]) assert((await Voice.change(x, sr, { voice: 'oldman' })).every(isFinite), 'silence and very short takes are fine');

  // Changing the voice adds no noise: with a faint hiss under the voice, the gaps between words stay at least 40 dB under it.
  { const x = speech(210, 6).map(v => v + .0006 * (Math.random() * 2 - 1)), rms = (a, pace, from, to) => { let s = 0, n = 0; for (let k = 2; k < 5; k++) for (let i = (k + from) / pace * sr | 0; i < (k + to) / pace * sr; i++) { s += a[i] ** 2; n++ } return 10 * Math.log10(s / n + 1e-12) };
    for (const v of ['woman', 'man', 'child', 'podcast', 'robot', 'whisper', 'phone']) { const y = await Voice.change(x, sr, { voice: v }), pace = Voice.VOICES[v].speed || 1; assert(rms(y, pace, .3, .7) - rms(y, pace, .955, .975) > 40, v + ' is quiet between words') } }

  // Noise removal: a hum and hiss under the voice go down by at least 15 dB in the gaps, the voice stays, and the length is the same.
  { const x = speech(150, 6), n = x.map((v, i) => v + .012 * Math.sin(i / sr * 2 * Math.PI * 100) + .006 * (Math.random() * 2 - 1)), y = await Noise.clean(n, sr); assert.equal(y.length, n.length);
    const gap = a => { let s = 0; for (let k = 3; k < 6; k++) for (let i = (k + .9) * sr; i < (k + .99) * sr; i++) s += a[i | 0] ** 2; return 10 * Math.log10(s + 1e-12) }, all = a => 10 * Math.log10(a.reduce((s, v) => s + v * v, 0));
    assert(gap(n) - gap(y) > 15, 'noise goes down'); assert(y.every(s => Math.abs(s) <= .98)); assert((await Noise.clean(new Float32Array(sr), sr)).every(v => v === 0), 'silence stays silent'); }

  // The page, saving into a folder.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-')), port = 4791, script = path.join(dir, 's.json');
  fs.writeFileSync(script, JSON.stringify({ title: 'Test film', lines: [{ text: 'First line' }, { text: 'Second line' }] }));
  const srv = spawn('node', [path.join(__dirname, '../skills/na-my-voice/recorder/serve.mjs'), '--script', script, '--out', path.join(dir, 'out'), '--port', port, '--wait']); let said = ''; srv.stdout.on('data', d => said += d); srv.stderr.on('data', d => said += d);
  const ended = new Promise(r => srv.on('exit', r)); while (!said) await new Promise(r => setTimeout(r, 50));
  const ask = headers => new Promise(r => http.get({ host: '127.0.0.1', port, path: '/api/session', headers }, q => { q.resume(); r(q.statusCode) }));
  assert.equal(await ask({ host: 'evil.example' }), 403); assert.equal(await ask({ origin: 'https://evil.example' }), 403); assert.equal(await ask({}), 200);
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }), errors = [];
  const go = async (url, o) => { const c = await browser.newContext({ viewport: { width: 1000, height: 1000 }, acceptDownloads: true, ...o }); await c.route(/fonts\./, r => r.abort()); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); return p };
  const shot = (p, n) => out && p.screenshot({ path: path.join(out, n + '.png'), fullPage: true });
  const take = async (p, name = 'Record') => { await p.locator('#acts').getByRole('button', { name, exact: true }).click(); await p.waitForSelector('#stage.live'); await p.waitForTimeout(1500); await p.locator('#acts').getByRole('button', { name: 'Stop' }).click(); await p.locator('#acts').getByText('Play', { exact: true }).waitFor() };
  let p = await go(`http://localhost:${port}/`); await p.getByText('First line').first().waitFor(); assert(await p.locator('#fx').isHidden(), 'no voices before there is a take');
  await take(p); await p.click('#tab-voice'); await p.getByRole('button', { name: 'Old woman' }).click(); await p.locator('#acts').getByText('Pause').waitFor(); await p.locator('#acts').getByText('Play', { exact: true }).waitFor();
  await p.click('#tab-edit'); await p.locator('[data-k=bass]').fill('6'); await p.locator('[data-k=bass]').dispatchEvent('change'); await p.waitForTimeout(500); await shot(p, 'v1-adjust');
  await p.reload(); await p.click('#tab-voice'); await p.getByRole('button', { name: 'Old woman', pressed: true }).waitFor();   // the choice is remembered
  await p.locator('#acts').getByRole('button', { name: 'Next line' }).click(); await take(p); await p.getByRole('button', { name: 'My voice', pressed: true }).waitFor();   // each take has its own
  await p.getByText('Save 2 recordings to your project').click(); await p.getByText('Saved. Go back').waitFor(); assert.equal(await ended, 0, 'stops after saving');
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'out/recordings.json'))); assert.deepEqual(list.map(r => r.file), ['01-first-line.wav', '02-second-line.wav']);
  assert.equal(list[0].voice.voice, 'oldwoman'); assert.equal(list[0].voice.bass, 6); assert.equal(list[1].voice, undefined); assert.equal(list[0].clean, true);
  for (const r of list) { const w = fs.readFileSync(path.join(dir, 'out', r.file)); near((w.length - 44) / 2 / w.readUInt32LE(24), r.duration, .02, 'length of ' + r.file) }
  assert(list[0].duration > 1.6, 'old woman is slower than the take'); assert.match(said, /Saved .*01-first-line/);

  // Opened as a plain web page: a changed voice downloads as WAV.
  const web = http.createServer((q, r) => { if (q.url !== '/') { r.statusCode = 404; return r.end() } r.setHeader('content-type', 'text/html'); r.end(html) }).listen(0);
  p = await go('http://localhost:' + web.address().port, { viewport: { width: 375, height: 760 }, colorScheme: 'dark', deviceScaleFactor: 2 });
  await take(p); await p.fill('#name', 'My advert'); await p.click('#tab-edit'); assert.equal(await p.locator('#clean').getAttribute('aria-checked'), 'true'); await p.click('#clean'); assert.equal(await p.locator('#clean').getAttribute('aria-checked'), 'false'); await p.click('#clean'); await p.click('#tab-voice'); await p.getByRole('button', { name: 'Robot' }).click(); await p.waitForTimeout(300); await shot(p, 'v2-phone');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#send')]); assert.equal(d.suggestedFilename(), '01-my-advert.wav'); await p.getByText('Downloaded.').waitFor();
  assert.deepEqual(errors, []); fs.rmSync(dir, { recursive: true }); await browser.close(); web.close(); console.log('all passed');
})().catch(e => { console.error(e); process.exit(1) });
