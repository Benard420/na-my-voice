// The script in the link, as the directory edition writes it, on the plain web page. Usage: node tests/link.test.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), html = fs.readFileSync(root + '/skills/na-my-voice/recorder/index.html');
const link = fs.readFileSync(root + '/directory/skills/na-my-voice/SKILL.md', 'utf8').match(/\]\(https:[^)]*(#title=[^)]*)\)/)[1];
(async () => {
  const s = http.createServer((q, r) => { r.statusCode = q.url === '/' ? 200 : 404; r.setHeader('content-type', 'text/html'); r.end(q.url === '/' ? html : '') }).listen(0);
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 900 } }), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.route(/fonts\./, r => r.abort());
  const url = 'http://localhost:' + s.address().port + '/';
  const texts = () => p.locator('#lines li').allInnerTexts();
  await p.goto(url + link); await p.waitForSelector('#pick:not([hidden])');
  let t = (await texts()).join('\n');
  assert(t.includes('You know that first sip in the morning?') && t.includes('The one that makes everything quiet.'), t);
  assert.equal(await p.locator('#script option').first().innerText(), 'Coffee shop advert');
  // record one line and download it
  await p.locator('#acts button', { hasText: /^Record/ }).click(); await p.waitForSelector('#stage.live'); await p.waitForTimeout(1200);
  await p.locator('#acts').getByRole('button', { name: 'Stop', exact: true }).click(); await p.locator('#acts').getByText('Play', { exact: true }).waitFor();
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#send').click()]);
  assert(/^01-you-know-that-first-sip/.test(d.suggestedFilename()), d.suggestedFilename());
  await p.getByText('Downloaded, with captions').waitFor();
  // markup in a link stays text, accents and symbols survive, a repeated line is its own line
  await p.goto(url + '#title=T&line=' + encodeURIComponent('<img src=x onerror="window.bad=1">') + '&line=' + encodeURIComponent('Ẹ káàbọ̀ & 100% + more') + '&line=Again&line=Again');
  await p.waitForFunction(() => document.querySelectorAll('#lines li').length === 4);
  t = (await texts()).join('\n'); assert(t.includes('<img src=x') && t.includes('Ẹ káàbọ̀ & 100% + more'), t); assert(!await p.evaluate(() => window.bad));
  assert.deepEqual(errors, []); console.log('link: all checks passed'); await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1) });
