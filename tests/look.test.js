// Faces and dropdowns: every voice has a face, lips take the shape of the sound, faces turn to the pointer, and each dropdown works by mouse, keyboard and touch.
// Usage: node tests/look.test.js [folder for pictures]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '../skills/na-my-voice/recorder/index.html'), 'utf8').replace('new Audio(', 'window.sounding = new Audio('), shots = process.argv[2];
const talk = () => fs.readFileSync(path.join(__dirname, 'say.wav')); // a computer voice says: Papa. Two moons. Eve sees.
(async () => {
  const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(q.url === '/' ? html : '') }).listen(0), url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errors = [];
  const open = async (hash = '', o = {}) => { const c = await browser.newContext({ viewport: { width: 1200, height: 900 }, ...o }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); if (!shots) await c.route(/fonts\./, r => r.abort()); await p.goto(url + hash); return p };
  const snap = async (p, n) => { if (shots) { await p.waitForTimeout(550); await p.screenshot({ path: path.join(shots, n + '.png') }) } };
  const add = async p => { await p.setInputFiles('#file', { name: 'note.wav', mimeType: 'audio/wav', buffer: talk() }); await p.locator('#acts').getByText('Play', { exact: true }).waitFor() };
  const script = '#title=Road+talk&cast=Ada:woman&cast=Tunde:giant&line=4|@Ada|Is+the+road+free%3F&line=@Tunde|Leave+now,+now.&line=@Musa|I+am+already+outside.';

  const desk = async () => { const p = await open(script);
    await p.locator('#who[data-f=woman]').waitFor({ timeout: 5000 }); // the page reads its saved takes before it draws
    assert.equal(await p.getAttribute('#who', 'data-f'), 'woman', 'a character shows before recording'); assert.deepEqual(await p.locator('#lines .av').evaluateAll(a => a.map(e => e.dataset.f)), ['woman', 'giant', 'mine']); await snap(p, 'd-lines');
    await p.click('#script + *, .sel:has(#script)>button'); const m = p.locator('#menu'); assert(await m.isVisible()); assert.equal(await m.locator('.pics').first().locator('.face').count(), 3, 'a script shows its cast'); await snap(p, 'd-script');
    await p.keyboard.press('End'); await p.keyboard.press('Enter'); assert.equal(await p.inputValue('#script'), 'other'); assert(await m.isHidden()); assert(await p.evaluate(() => document.activeElement.closest('.sel') !== null), 'focus returns to the pill');
    await p.keyboard.press('ArrowDown'); assert(await m.isVisible()); await p.keyboard.press('Escape'); assert(await m.isHidden()); assert.equal(await p.inputValue('#script'), 'other', 'Escape changes nothing');
    await add(p); const fs = await p.locator('#fx button .face').evaluateAll(a => a.map(e => e.dataset.f)); assert.equal(new Set(fs).size, 20, 'a face of its own for every voice'); assert.equal(await p.getAttribute('#who', 'data-f'), 'mine');
    /* Nobody is called a woman or a man until they say so. */
    assert(await p.locator('#ask').isVisible()); assert(await p.locator('#ask [data-w]').count() > 3, 'a real choice of people'); assert(await p.locator('#who').isHidden()); assert.equal(await p.locator('#fx [data-v=mine] [data-w]').count(), 0, 'no face is guessed'); const shown = await p.locator('#fx [data-w]').evaluateAll(a => a.map(e => e.dataset.w)); assert.equal(new Set(shown).size, shown.length, 'no two voices share a person'); await snap(p, 'd-ask');
    await p.locator('#ask button').last().click(); assert(await p.locator('#ask').isHidden()); assert.equal(await p.locator('#who [data-w]').count(), 0, 'no face is a choice too'); await p.click('#reface'); assert(await p.locator('#ask').isVisible()); await p.locator('#ask button').first().click(); assert(await p.locator('#who [data-w]').isVisible()); assert.equal(await p.locator('#fx [data-v=mine] [data-w]').count(), 1);
    await snap(p, 'd-voices'); await p.click('#fx [data-v=promo]'); await p.waitForFunction(() => document.querySelector('#who .face.talk')); assert.equal(await p.getAttribute('#who', 'data-f'), 'promo');
    await p.locator('#acts').getByText('Pause', { exact: true }).click(); await p.click('#fx [data-v=mine]'); await p.waitForFunction(() => document.querySelector('#who .face.talk'));
    const ms = []; for (let i = 0; i < 170; i++) { ms.push(await p.evaluate(() => { const c = document.querySelector('#who .face'), m = c.querySelector('.mouth'), k = m && +m.style.opacity ? +m.style.getPropertyValue('--c') : -1; return [sounding.currentTime, k] })); await p.waitForTimeout(25) }
    const part = (cells, a, b) => { const w = ms.filter(m => m[0] > a && m[0] < b); return w.filter(m => cells.includes(m[1])).length / w.length };
    if (process.env.SHOW) console.log(ms.map(m => m[0].toFixed(2) + ':' + m[1]).join(' '));
    assert(part([0, 3, 4, 5], .1, .5) > .5, 'aah in Papa'); assert(part([2, 9, 10, 11], 1.3, 2.9) > .3, 'ooo in Two moons'); assert(part([1, 6, 7, 8], 3.1, 4.5) > .3, 'eee in Eve sees'); assert(part([-1], 1.14, 1.26) > .5, 'lips shut between words');
    let far = 0; for (let i = 1; i < ms.length; i++) { const wide = k => [0, 1, 2].includes(k); if (wide(ms[i][1]) && wide(ms[i - 1][1]) && ms[i][1] !== ms[i - 1][1] && ms[i][0] - ms[i - 1][0] < .03) far++ } assert(far === 0, 'a mouth never jumps from one wide shape to another');
    assert(await p.locator('.face.talk:visible').count() <= 2, 'only the chosen voice talks'); await snap(p, 'd-playing');
    await p.waitForFunction(() => !document.querySelector('.face.talk'), null, { timeout: 8000 });
    const pose = () => p.locator('#who .fig').evaluate(e => +/rotateY\(([-\d.]+)/.exec(e.style.transform)[1]); await p.waitForTimeout(1700); let turned = 0; for (let i = 0; i < 4 && turned < 12; i++) { await p.mouse.move(20, 300); await p.waitForTimeout(700); const left = await pose(); await p.mouse.move(1150, 300); await p.waitForTimeout(350); turned = await pose() - left } assert(turned > 12, 'faces turn to the pointer'); await p.mouse.move(600, 890); await p.waitForTimeout(4200);
    const seen = new Set(); for (let i = 0; i < 20; i++) { seen.add(await p.locator('#who .fig').evaluate(e => e.style.transform)); await p.waitForTimeout(50) } assert(seen.size > 8, 'faces keep moving when nothing plays');
    /* The pad: drag the face up and to the right for a higher, bigger voice. */
    await p.click('#tab-edit'); const pad = await p.locator('#pad').boundingBox(), face = await p.locator('#pad .who').boundingBox(); await p.mouse.move(face.x + face.width / 2, face.y + face.height / 2); await p.mouse.down(); await p.mouse.move(pad.x + pad.width - 70, pad.y + 60, { steps: 5 }); await p.mouse.up(); assert(+await p.locator('#pad [data-k=pitch]').inputValue() > 4); assert(+await p.locator('#pad [data-k=size]').inputValue() > 4);
    await p.close() };

  const words = async () => { const p = await open(script, { colorScheme: 'dark' }); await p.click('#tab-words'); const from = p.locator('.sel:has(#target)>button'), m = p.locator('#menu'); await from.focus(); await p.keyboard.press('Enter'); await snap(p, 'd-language-dark');
    const inside = await p.evaluate(() => { const b = document.querySelector('#menu').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight }); assert(inside, 'the list stays on the screen');
    await p.keyboard.type('yoruba'); assert.equal(await m.locator('[role=option]:visible').count(), 1, 'finds a language by its English name'); await p.keyboard.press('Enter'); assert.equal(await p.inputValue('#target'), 'yo'); assert.match(await from.getAttribute('aria-label'), /Yor/);
    await from.click(); await p.keyboard.type('zzz'); assert(await m.getByText('Nothing found').isVisible()); await p.mouse.click(20, 880); assert(await m.isHidden(), 'a click outside closes it');
    const foot = p.locator('.sel:has(#tongues)>button'); await foot.click(); await snap(p, 'd-foot-dark'); await m.locator('[data-v=ar]').click(); assert.equal(await p.getAttribute('html', 'dir'), 'rtl'); await from.click(); await snap(p, 'd-arabic'); await p.close() };

  const phone = async () => { const p = await open(script, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), m = p.locator('#menu'); await snap(p, 'm-lines');
    await p.locator('.sel:has(#script)>button').tap(); await p.waitForTimeout(400); const b = await m.boundingBox(); assert(b.y + b.height > 760 && b.x >= 8 && b.width >= 370, 'a sheet from the bottom'); assert.equal(Math.round(b.x), Math.round(390 - b.x - b.width), 'the same space left and right'); await snap(p, 'm-script');
    await p.touchscreen.tap(195, 60); assert(await m.isHidden()); await p.selectOption('#script', 'other'); await add(p); await p.locator('#fx [data-v=cartoon]').tap(); await snap(p, 'm-voices'); await p.evaluate(() => scrollTo(0, 9999)); await snap(p, 'm-voices2'); await p.locator('#tab-words').tap(); await p.locator('.sel:has(#spoken)>button').tap(); await snap(p, 'm-language');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.close() };

  const calm = async () => { const p = await open('', { reducedMotion: 'reduce', viewport: { width: 360, height: 700 } }); await add(p); await p.locator('#ask button').first().click(); const at = () => p.locator('#who .fig').evaluate(e => e.style.transform); await p.waitForTimeout(600); const a = await at(); await p.waitForTimeout(700); assert.equal(await at(), a, 'faces keep still when motion is off'); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await snap(p, 's-panel'); await p.close() };
  await Promise.all([desk(), words(), phone(), calm()]); assert.deepEqual(errors, []); await browser.close(); server.close(); console.log('look: all checks passed');
})().catch(e => { console.error(e); process.exit(1) });
