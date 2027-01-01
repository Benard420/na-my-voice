// Checks captions, tightened pauses, fit to length, character voices and the script box. Usage: node tests/edit.test.js [folder for screenshots]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), http = require('http');
const html = fs.readFileSync(path.join(__dirname, '../skills/na-my-voice/recorder/index.html'), 'utf8'), out = process.argv[2], sr = 48000;
const Edit = new Function(html.match(/<script id="edit">([\s\S]*?)<\/script>/)[1] + ';return Edit')();
const near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a} is not near ${b}`);

// A voice-like buzz that dips between beats, placed at the given times. `hum` has no dips and no hiss, like an "erm".
function sound(secs, spans) { const x = new Float32Array(Math.round(sr * secs)); for (const [a, b, hum] of spans) for (let i = Math.round(a * sr); i < b * sr; i++) { const t = i / sr - a; let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(2 * Math.PI * 130 * h * t) / h; x[i] = .09 * v * (hum ? 1 : .35 + .65 * Math.abs(Math.sin(Math.PI * t / .2))) + (hum ? 0 : .03 * (Math.random() - .5) * (t % .4 < .08 ? 4 : 0)) } return x.map(v => v + .0002 * (Math.random() - .5)) }
const wavOf = x => { const w = Buffer.alloc(44 + x.length * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + x.length * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(sr, 24); w.writeUInt32LE(sr * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => w.writeInt16LE(Math.round(v * 32000), 44 + i * 2)); return w };

(async () => {
  // Words land on the speech, sentences end where the voice stops, and a lone hum belongs to nobody.
  const text = 'We open at six. Come early. Your first one is on us.', x = sound(9, [[.5, 1.5], [2.6, 3.1, true], [3.9, 4.6], [6, 7.6]]), A = Edit.align(x, sr, text), at = w => A.words.find(q => q.text === w);
  assert.equal(A.words.map(w => w.text).join(' '), text); near(at('We').start, .5, .06, 'first word'); near(at('six.').end, 1.5, .06, 'sentence end'); near(at('Come').start, 3.9, .06, 'second sentence'); near(at('Your').start, 6, .06, 'third sentence'); near(at('us.').end, 7.6, .06, 'last word');
  A.words.forEach((w, i) => assert(w.end > w.start && (!i || w.start >= A.words[i - 1].end - 1e-6), 'words are in order')); assert.equal(A.stray.length, 1);

  // Pauses close to about a quarter of a second, the hum goes, the words stay whole; without words nothing but silence goes.
  const T = Edit.tighten(x, sr, text), runs = Edit.speech(T.y, sr).runs; assert.equal(runs.length, 3); near(runs.reduce((s, [a, b]) => s + b - a, 0) / 100, 3.3, .12, 'speech kept'); runs.slice(1).forEach(([a], i) => near((a - runs[i][1]) / 100, .26, .06, 'pause')); assert(T.y.every(isFinite));
  assert.equal(Edit.speech(Edit.tighten(x, sr, '').y, sr).runs.length, 4, 'a hum stays when there is no script'); assert.equal(Edit.speech(Edit.tighten(x, sr, text, true).y, sr).runs.length, 4, 'only the ends');
  for (const s of [new Float32Array(0), new Float32Array(500), new Float32Array(sr)]) { assert.equal(Edit.align(s, sr, 'Hello there').words.length, 0); assert.equal(Edit.tighten(s, sr, 'Hello').y.length, s.length) }
  assert.equal(Edit.align(sound(2, [[.5, 1]]), sr, 'Far more words than there are beats in the sound, all the same').words.length, 13);
  const srt = Edit.srt(A.words, 60); assert.match(srt, /^1\n00:01:00,\d{3} --> 00:01:0\d,\d{3}\nWe open at six\.\n\n2\n/); assert(srt.split('\n').every(l => l.length < 42));

  // The page: write a script with characters and times, and record it with a made-up voice as the microphone.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-')), mic = path.join(dir, 'mic.wav'); fs.writeFileSync(mic, wavOf(sound(4, [[.1, 1.2], [2.6, 3.8]])));
  const s = http.createServer((q, r) => { r.statusCode = q.url === '/' ? 200 : 404; r.setHeader('content-type', 'text/html'); r.end(q.url === '/' ? html : '') }).listen(0), url = 'http://localhost:' + s.address().port + '/';
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-audio-capture=' + mic, '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: 1100, height: 900 }, acceptDownloads: true, permissions: ['microphone', 'clipboard-read', 'clipboard-write'] }), errors = []; await c.route(/fonts\./, r => r.abort());
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); const shot = n => out && p.screenshot({ path: path.join(out, n + '.png') });
  const take = async ms => { await p.locator('#acts button', { hasText: /^Record/ }).click(); await p.waitForSelector('#stage.live'); await p.waitForTimeout(ms); await p.locator('#acts').getByRole('button', { name: 'Stop' }).click(); await p.locator('#acts').getByText('Play', { exact: true }).waitFor() };
  const idle = () => p.locator('#acts').getByText('Play', { exact: true }).waitFor(), on = id => p.locator(id).getAttribute('aria-checked');
  const tab = k => p.click('#tab-' + k);
  await p.goto(url); await p.click('#write'); await p.fill('#ptitle', 'Road talk'); await p.fill('#ptext', 'Ada: Is the road free? (3s)\nTunde: Leave now, now.\n\nAda: Remember: carry water. (2 sec)'); await shot('e1-write'); await p.click('#puse');
  assert.deepEqual(await p.locator('#lines button > span:first-child').allInnerTexts().then(a => a.map(v => v.replace(/\s+/g, ' '))), ['AdaIs the road free?', 'TundeLeave now, now.', 'AdaRemember: carry water.'].map(v => v)); await p.getByText('Ada · Line 1 of 3').waitFor();
  assert(await p.locator('#tight').isHidden()); assert.deepEqual(await p.locator('#tabs button:visible').allInnerTexts(), ['Lines','Words'], 'lines and words before there is a take');

  // A take that runs over its time says so. Tightened and fitted, it is as long as its line.
  await take(4300); await p.getByText('and the line has 3 s').waitFor(); await shot('e2-over');
  await p.click('#fix'); await p.locator('#words .now').waitFor(); await shot('e3-word'); await idle(); assert.equal(await on('#tight'), 'true');
  await tab('edit'); if (await on('#fit') !== 'true') { await p.click('#fit'); await p.locator('#acts').getByText('Pause').waitFor(); await idle(); assert.equal(await on('#fit'), 'true') }

  // Ada's voice follows her to her next line, and Tunde keeps his own.
  await tab('voice'); await p.getByRole('button', { name: 'Child' }).click(); await p.getByText('Every line Ada says now uses').waitFor(); await p.locator('#acts').getByText('Pause').waitFor(); await idle();
  await tab('lines'); await p.locator('#lines button').nth(1).click(); await take(1500); await tab('voice'); await p.getByRole('button', { name: 'My voice', pressed: true }).waitFor();
  await tab('lines'); await p.locator('#lines button').nth(2).click(); await take(1800); await tab('voice'); await p.getByRole('button', { name: 'Child', pressed: true }).waitFor(); await shot('e4-cast');
  const got = []; p.on('download', d => got.push(d)); await p.click('#send'); await p.getByText('Downloaded, with captions').waitFor(); await p.waitForTimeout(400);
  assert.deepEqual(got.map(d => d.suggestedFilename()), ['01-is-the-road-free.wav', '01-is-the-road-free.srt', '02-leave-now-now.wav', '02-leave-now-now.srt', '03-remember-carry-water.wav', '03-remember-carry-water.srt']);
  const w = fs.readFileSync(await got[0].path()); assert((w.length - 44) / 2 / sr <= 3.06, 'fits its time: ' + (w.length - 44) / 2 / sr); assert.match(fs.readFileSync(await got[1].path(), 'utf8'), /--> .*\nIs the road free\?/);

  // The script is remembered, can be edited without losing takes, and can be deleted.
  await p.reload(); await p.getByText('Edit script').click(); assert.equal(await p.inputValue('#ptext'), 'Ada: Is the road free? (3s)\nTunde: Leave now, now.\nAda: Remember: carry water. (2s)');
  await p.fill('#ptext', 'Ada: Is the road free? (3s)\nA new line.'); await p.click('#puse'); await p.getByText('Line 2 of 2').waitFor(); await p.locator('#lines button').first().click(); await p.getByText('Record again').waitFor(); assert.equal(await p.locator('#lines li').count(), 2);

  // A cast in the link, and the copy that the Figma plugin pastes.
  await p.goto('about:blank'); await p.goto(url + '#for=figma&title=Frames&cast=Ada:woman&line=5|@Ada|Hello+there&line=Plain'); await p.getByText('Ada · Line 1 of 2').waitFor(); assert(await p.locator('#write').isHidden()); await take(1500); await tab('voice'); await p.getByRole('button', { name: 'Woman', pressed: true, exact: true }).waitFor();
  await p.getByText('Copy 1 recording for Figma').click(); await p.getByText('Copied. Go back to Figma').waitFor(); const clip = await p.evaluate(() => navigator.clipboard.readText()), [r] = JSON.parse(clip.replace(/^na-my-voice:/, '')); assert.equal(r.text, 'Hello there'); assert.equal(r.fx.voice, 'woman'); assert.equal(r.words.length, 2); assert(Buffer.from(r.audio, 'base64').length > 2000);
  await p.setViewportSize({ width: 375, height: 760 }); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll'); await shot('e5-phone');
  // An added file gets a readable name, and an app's own file name is not used as a title.
  await p.goto('about:blank'); await p.goto(url); await p.selectOption('#script', 'other'); const file = fs.readFileSync(await got[0].path());
  for (const [name, title] of [['ElevenLabs_audio_v4_[cheerful, outd_2026-12-24T08_01_34.wav', 'Added audio'], ['Shop opening.wav', 'Shop opening'], ['my_new_advert.wav', 'my new advert']]) { await p.setInputFiles('#file', { name, mimeType: 'audio/wav', buffer: file }); await p.locator('#acts').getByText('Play', { exact: true }).waitFor(); assert.equal(await p.inputValue('#name'), title); await p.getByText('New recording').click() }
  assert.deepEqual(errors, []); await b.close(); s.close(); fs.rmSync(dir, { recursive: true }); console.log('edit: all checks passed');
})().catch(e => { console.error(e); process.exit(1) });
