// The Figma side. It knows which frames are selected, and keeps each voice inside its frame, so anyone with the file and this plugin can play it.
// Figma holds 100 kB in one entry, so a recording is kept in pieces: 'take' says how many, 'sound0', 'sound1' and so on hold them.
const PIECE = 90000;
const SOURCES = ['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'SECTION', 'GROUP', 'SLIDE'];
figma.showUI(__html__, { width: 420, height: 640, themeColors: true, title: 'Na My Voice' });

const read = (n, k) => { try { return JSON.parse(n.getPluginData(k) || 'null') } catch (e) { return null } };
const clear = n => { const t = read(n, 'take'); for (let i = 0; t && i < t.pieces; i++) n.setPluginData('sound' + i, ''); n.setPluginData('take', '') };
const mark = n => { const has = n.getPluginData('take') || n.getPluginData('line'); if ('setRelaunchData' in n) n.setRelaunchData(n.getPluginData('take') ? { open: '' } : {}); return has };
const get = id => figma.getNodeByIdAsync(id);
// The frame that holds what is selected, the one a person would call the screen.
function screen(n) { let best = null; for (let p = n; p && p.type !== 'PAGE' && p.type !== 'DOCUMENT'; p = p.parent) if (SOURCES.includes(p.type) && !(best && p.type === 'SECTION') && !['SLIDE_GRID', 'SLIDE_ROW'].includes(p.type)) best = p; return best }

const pictures = new Map(); let turn = 0;
async function picture(n) { if (!pictures.has(n.id)) try { pictures.set(n.id, await n.exportAsync({ format: 'JPG', constraint: { type: 'WIDTH', value: 144 } })) } catch (e) { pictures.set(n.id, null) } return pictures.get(n.id) }

async function send() {
  const mine = ++turn, found = new Map();
  for (const n of figma.currentPage.selection) { const s = screen(n); if (s) found.set(s.id, s) }
  for (const n of figma.currentPage.findAllWithCriteria({ pluginData: { keys: ['take', 'line'] } })) if (n.getPluginData('take') || n.getPluginData('line')) found.set(n.id, n);
  const place = n => { const b = n.absoluteBoundingBox || { x: 0, y: 0, height: 1 }; return b };
  // Reading order: row by row, then left to right.
  const list = [...found.values()].sort((a, b) => { const p = place(a), q = place(b); return Math.abs(p.y - q.y) > Math.min(p.height, q.height) / 2 ? p.y - q.y : p.x - q.x });
  figma.ui.postMessage({ type: 'frames', frames: list.map(n => ({ id: n.id, name: n.name, line: n.getPluginData('line'), take: read(n, 'take') })) });
  for (const n of list) { if (mine !== turn) return; if (n.removed) continue; figma.ui.postMessage({ type: 'picture', id: n.id, bytes: await picture(n) }) }
}

figma.ui.onmessage = async m => {
  try {
    if (m.type === 'ready') return send();
    if (m.type === 'open') return figma.openExternal(m.url);
    if (m.type === 'say') return figma.notify(m.text, m.error ? { error: true } : {});
    const n = m.id && await get(m.id); if (!n) return m.ask && figma.ui.postMessage({ type: 'answer', ask: m.ask, sound: null });
    if (m.type === 'line') { n.setPluginData('line', m.line); mark(n) }
    if (m.type === 'show') figma.viewport.scrollAndZoomIntoView([n]);
    if (m.type === 'remove') { clear(n); mark(n); figma.commitUndo(); send() }
    if (m.type === 'settings') { n.setPluginData('take', JSON.stringify({ ...read(n, 'take'), ...m.take })) }
    if (m.type === 'save') { clear(n); let i = 0; for (let o = 0; o < m.sound.length; o += PIECE) n.setPluginData('sound' + i++, m.sound.slice(o, o + PIECE)); n.setPluginData('take', JSON.stringify({ ...m.take, pieces: i })); if (m.line !== undefined) n.setPluginData('line', m.line); mark(n); figma.commitUndo(); figma.ui.postMessage({ type: 'answer', ask: m.ask }); send() }
    if (m.type === 'load') { const t = read(n, 'take'); let s = ''; for (let i = 0; t && i < t.pieces; i++) s += n.getPluginData('sound' + i); figma.ui.postMessage({ type: 'answer', ask: m.ask, sound: s }) }
  } catch (e) { figma.notify('That did not work: ' + e.message, { error: true }); if (m.ask) figma.ui.postMessage({ type: 'answer', ask: m.ask, error: e.message }) }
};
figma.on('selectionchange', send);
figma.on('currentpagechange', send);
