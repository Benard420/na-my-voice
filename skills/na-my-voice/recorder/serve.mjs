#!/usr/bin/env node
// Opens the recorder on this computer and saves what is recorded into a folder. Needs Node 18 or newer and nothing else.
//   node recorder/serve.mjs [--script lines.json] [--out recordings] [--port 4747] [--wait]
// --script  {"title": "...", "lines": [{"id": "1", "text": "Words to say", "seconds": 7}]}
// --wait    stop once the person presses Save, so the assistant that started this carries on
// It listens on this computer only and sends nothing to the internet.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i < 0 ? fallback : process.argv[i + 1] };
const out = path.resolve(arg('out', 'recordings')), port = Number(arg('port', 4747)), wait = process.argv.includes('--wait');
const page = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html');
const listFile = path.join(out, 'recordings.json');
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');

let scripts = [];
if (arg('script')) {
  const s = JSON.parse(fs.readFileSync(arg('script'), 'utf8'));
  if (!Array.isArray(s.lines) || !s.lines.length) { console.error('The script needs a "lines" list.'); process.exit(1) }
  scripts = [{ ...(s.cast && { cast: s.cast }), ...(s.lang && { lang: s.lang }), id: slug(s.title) || 'script', title: s.title || 'Script', lines: s.lines.map((l, i) => ({ ...l, id: String(l.id ?? i + 1), text: String(l.text ?? l) })) }];
}
const list = () => { try { return JSON.parse(fs.readFileSync(listFile, 'utf8')) } catch { return [] } };
const body = q => new Promise((yes, no) => { const parts = []; let size = 0;
  q.on('data', c => { size += c.length; if (size > 200e6) { q.destroy(); no(Error('too big')) } else parts.push(c) }); q.on('end', () => yes(Buffer.concat(parts))); q.on('error', no) });

const server = http.createServer(async (q, r) => {
  const here = [`localhost:${port}`, `127.0.0.1:${port}`], json = (code, d) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(d)) };
  // Other websites open in the same browser must not be able to read or write here.
  if (!here.includes(q.headers.host) || (q.headers.origin && !here.includes(q.headers.origin.replace('http://', '')))) return json(403, { error: 'refused' });
  try {
    const url = new URL(q.url, 'http://localhost');
    if (q.method === 'GET' && url.pathname === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return r.end(fs.readFileSync(page)) }
    if (q.method === 'GET' && url.pathname === '/api/session') return json(200, { app: 'na-my-voice', scripts, recordings: list().filter(x => fs.existsSync(path.join(out, x.file))) });
    if (q.method === 'GET' && url.pathname.startsWith('/api/audio/')) { const f = list().find(x => x.file === decodeURIComponent(url.pathname.slice(11)));
      if (!f) return json(404, {}); r.writeHead(200, { 'content-type': 'audio/wav' }); return r.end(fs.readFileSync(path.join(out, f.file))) }
    if (q.method === 'POST' && url.pathname === '/api/recordings') {
      const b = await body(q), cut = b.indexOf(10), head = JSON.parse(b.subarray(0, cut)), audio = b.subarray(cut + 1);
      if (audio.toString('latin1', 0, 4) !== 'RIFF') return json(400, { error: 'not a WAV file' });
      const all = list(), old = all.find(x => x.id === head.id);
      // The number keeps lines in order; the ending keeps two recordings with the same words apart.
      let file = old?.file, n = 1; const base = String(Number(head.order) || 1).padStart(2, '0') + '-' + (slug(head.text) || 'recording');
      if (!file) do file = base + (n > 1 ? '-' + n : '') + '.wav'; while (n++ && all.some(x => x.file === file));
      fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, path.basename(file)), audio);
      // Captions sit beside the recording, under the same name.
      const { srt, ...rest } = head, captions = path.basename(file).replace(/\.wav$/, '.srt');
      if (srt) fs.writeFileSync(path.join(out, captions), String(srt)); else if (old?.captions) fs.rmSync(path.join(out, captions), { force: true });
      fs.writeFileSync(listFile, JSON.stringify([...all.filter(x => x.id !== head.id), { ...rest, file, ...(srt && { captions }) }].sort((a, b) => a.order - b.order), null, 1));
      console.log(`Saved ${path.join(out, file)} (${head.duration} s): ${String(head.text).replace(/\s+/g, ' ')}`);
      return json(200, { file });
    }
    if (q.method === 'POST' && url.pathname === '/api/done') { json(200, {}); console.log('The person pressed Save. ' + list().length + ' recordings are listed in ' + listFile);
      if (wait) setTimeout(() => process.exit(0), 300); return }
    json(404, { error: 'not found' });
  } catch (e) { json(500, { error: e.message }) }
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Add --port 4748.` : e.message); process.exit(1) });
server.listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port} in a browser to record. Files go to ${out}`));
