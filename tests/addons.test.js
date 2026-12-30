// Opens the real Chrome extension, and the Figma plugin inside a stand-in for Figma. Usage: node tests/addons.test.js [folder for screenshots]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), http = require('http'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), out = process.argv[2], args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
execFileSync('node', [path.join(root, 'tools/build.mjs'), '--check'], { stdio: 'inherit' });

async function extension() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-')), ext = path.join(root, 'chrome-extension'), errors = [];
  const c = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true, viewport: { width: 380, height: 820 }, acceptDownloads: true, args: [...args, '--disable-extensions-except=' + ext, '--load-extension=' + ext] });
  const w = c.serviceWorkers()[0] || await c.waitForEvent('serviceworker'), base = w.url().replace('background.js', '');
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('request', r => { if (!/^(chrome-extension|blob|data):/.test(r.url())) errors.push('asked the internet for ' + r.url()) });
  await p.goto(base + 'recorder.html'); await p.getByText('Record', { exact: true }).waitFor(); assert(await p.evaluate(() => document.fonts.load('600 20px Figtree').then(f => f.length > 0)), 'its own font');
  // Words selected on a website arrive as a script, one sentence a line.
  await w.evaluate(() => chrome.storage.session.set({ selection: { text: 'We open at six. No. Your first one is on us!', title: 'From example.com', at: 1 } }));
  await p.locator('#ptext').waitFor(); assert.equal(await p.inputValue('#ptext'), 'We open at six.\nNo. Your first one is on us!'); assert.equal(await p.inputValue('#ptitle'), 'From example.com'); if (out) await p.screenshot({ path: path.join(out, 'x1-selected.png') });
  await p.click('#puse'); await p.getByText('Line 1 of 2').waitFor(); await p.locator('#acts button', { hasText: /^Record/ }).click(); await p.waitForSelector('#stage.live'); await p.waitForTimeout(1500); await p.locator('#acts').getByRole('button', { name: 'Stop' }).click(); await p.locator('#acts').getByText('Play', { exact: true }).waitFor();
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll'); await p.click('#tab-voice'); await p.getByRole('button', { name: 'Woman', exact: true }).click(); await p.locator('#acts').getByText('Pause').waitFor({ timeout: 20000 }); if (out) await p.screenshot({ path: path.join(out, 'x2-panel.png'), fullPage: true });   // noise removal needs WebAssembly
  const got = []; p.on('download', d => got.push(d.suggestedFilename())); await p.click('#send'); await p.getByText('Downloaded, with captions').waitFor(); assert.deepEqual(got, ['01-we-open-at-six.wav', '01-we-open-at-six.srt']);
  // A refused microphone opens the page that asks for it.
  await p.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', 'NotAllowedError') } }); const [t] = await Promise.all([c.waitForEvent('page'), p.locator('#acts button', { hasText: /^Record/ }).click()]);
  await p.getByText('Allow the microphone in the tab').waitFor(); await t.waitForLoadState(); await t.click('#b'); await t.getByText('You can record now').waitFor(); if (out) await t.screenshot({ path: path.join(out, 'x3-allow.png') });
  assert.deepEqual(errors, []); await c.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log('extension: all checks passed') }

async function figma() {
  // A stand-in for Figma: frames that hold plugin data with the real 100 kB limit, and the plugin's page in a sandboxed frame with no microphone.
  const code = fs.readFileSync(path.join(root, 'figma-plugin/code.js'), 'utf8'), ui = fs.readFileSync(path.join(root, 'figma-plugin/ui.html'), 'utf8'), errors = [];
  const shell = `<body style="margin:0"><script>
    const page={type:'PAGE',selection:[],children:[],findAllWithCriteria:({pluginData:{keys}})=>page.children.filter(n=>keys.some(k=>k in n.data&&n.data[k]))}; window.opened=[]; window.shown=[]; window.notes=[]; const on={};
    const node=(id,name,x,type='FRAME',parent=page)=>({id,name,type,parent,absoluteBoundingBox:{x,y:0,width:300,height:600},data:{},getPluginData(k){return this.data[k]||''},setPluginData(k,v){ if((k+v).length+20>100000) throw Error('too big'); if(v) this.data[k]=v; else delete this.data[k] },setRelaunchData(d){this.relaunch=d},exportAsync:async()=>new Uint8Array(await (await new Promise(r=>{const c=document.createElement('canvas');c.width=144;c.height=280;const g=c.getContext('2d');g.fillStyle=['#c22a1d','#1f4fd8','#0f7a4a'][x/400]||'#888';g.fillRect(0,0,144,280);g.fillStyle='#fff';g.fillRect(20,30,104,12);c.toBlob(r,'image/jpeg')})).arrayBuffer())});
    const a=node('1:1','Home',0), b=node('1:2','Pick a road',400), c=node('1:3','Leave now',800); page.children=[a,b,c]; const inner=node('1:9','Button',0,'RECTANGLE',c);
    window.frames_=[a,b,c];
    window.figma={currentPage:page,showUI(h){ const f=document.createElement('iframe'); f.sandbox='allow-scripts allow-downloads allow-same-origin'; f.style='width:420px;height:640px;border:0'; f.srcdoc=h; document.body.append(f); this.f=f },ui:{postMessage:m=>figma.f.contentWindow.postMessage({pluginMessage:m},'*'),onmessage:null},on:(e,f)=>on[e]=f,getNodeByIdAsync:async id=>page.children.find(n=>n.id===id)||null,openExternal:u=>opened.push(u),notify:(t)=>notes.push(t),commitUndo(){},viewport:{scrollAndZoomIntoView:n=>shown.push(n[0].id)}};
    addEventListener('message',e=>{ if(e.data.pluginMessage) figma.ui.onmessage(e.data.pluginMessage) });
    window.select=(...n)=>{ page.selection=n; on.selectionchange() }; window.selectAll=()=>select(a,b,inner);
  </script><script>const __html__=${JSON.stringify(ui).replace(/</g, '\\u003c')};</script><script>${code}</script></body>`;
  const rec = fs.readFileSync(path.join(root, 'skills/na-my-voice/recorder/index.html')), s = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(q.url === '/figma' ? shell : rec) }).listen(0), url = 'http://localhost:' + s.address().port;
  const b = await chromium.launch({ args }), c = await b.newContext({ viewport: { width: 420, height: 640 }, acceptDownloads: true, deviceScaleFactor: 2 }); await c.route(/fonts\./, r => r.abort()); await c.grantPermissions(['microphone', 'clipboard-read', 'clipboard-write'], { origin: url });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); const shot = n => out && p.screenshot({ path: path.join(out, n + '.png') });
  await p.goto(url + '/figma'); const f = p.frameLocator('iframe'); await f.getByText('Select the frames').waitFor(); await shot('f1-empty');
  await p.evaluate(() => selectAll()); await f.locator('li').nth(2).waitFor(); assert.deepEqual(await f.locator('.name').allInnerTexts(), ['Home', 'Pick a road', 'Leave now']); assert(await f.locator('#rec').isDisabled());
  await f.locator('textarea').nth(0).fill('This is where you start.'); await f.locator('textarea').nth(1).fill('Tap the road, and it tells you.'); await f.locator('textarea').nth(1).blur(); await shot('f2-lines');
  await f.getByText('Record 2 lines').click(); await p.waitForFunction(() => opened.length); const open = await p.evaluate(() => opened[0]); assert(open.startsWith('https://benard420.github.io/na-my-voice/#for=figma'));
  // Record on the web page that opens, copy, and paste back.
  const r = await c.newPage(); r.on('pageerror', e => errors.push(e.message)); await r.goto(url + '/' + open.slice(open.indexOf('#'))); await r.getByText('Line 1 of 2').waitFor();
  for (const more of [true, false]) { await r.locator('#acts button', { hasText: /^Record/ }).click(); await r.waitForSelector('#stage.live'); await r.waitForTimeout(more ? 6000 : 1500); await r.locator('#acts').getByRole('button', { name: 'Stop' }).click(); await r.locator('#acts').getByText('Play', { exact: true }).waitFor(); if (more) await r.getByText('Next line').click() }
  await r.getByText('Copy 2 recordings for Figma').click(); await r.getByText('Copied. Go back').waitFor(); const clip = await r.evaluate(() => navigator.clipboard.readText()); await p.bringToFront();
  const paste = t => f.locator('body').evaluate((e, t) => { const d = new DataTransfer(); d.setData('text/plain', t); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, t);
  await paste('shopping list'); await f.getByText('no recordings on the clipboard').waitFor(); await paste(clip); await f.getByText('2 recordings are on their frames').waitFor(); assert(await p.evaluate(() => JSON.parse(frames_[0].data.take).pieces >= 1 && frames_[0].relaunch.open === ''));
  await f.getByText('Play all').waitFor(); await shot('f3-voices');
  await f.locator('li').nth(1).locator('select').selectOption('child'); await f.locator('li').nth(1).getByText('Stop').waitFor({ timeout: 20000 }); await f.locator('li.now .words b').waitFor(); await shot('f4-playing'); await f.locator('li').nth(1).getByText(/^Play/).waitFor({ timeout: 20000 });
  assert.equal(await p.evaluate(() => JSON.parse(frames_[1].data.take).fx.voice), 'child');
  await f.getByText('Play all').click(); await p.waitForFunction(() => shown.join() === '1:1,1:2', null, { timeout: 30000 }); await f.getByText('Play all').waitFor({ timeout: 20000 });
  const got = []; p.on('download', d => got.push(d.suggestedFilename())); await f.getByText('Download all').click(); await f.getByText('Downloaded, with captions').waitFor(); assert.deepEqual(got, ['01-home.wav', '01-home.srt', '02-pick-a-road.wav', '02-pick-a-road.srt']);
  await f.locator('li').nth(0).getByText('Remove').click(); await f.getByText('Record 1 line').waitFor(); assert.deepEqual(await p.evaluate(() => Object.keys(frames_[0].data)), ['line']);
  assert.deepEqual(await p.evaluate(() => notes), []); assert.deepEqual(errors, []); await b.close(); s.close(); console.log('figma: all checks passed') }

Promise.all([extension(), figma()]).catch(e => { console.error(e); process.exit(1) });
