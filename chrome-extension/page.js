{
const $ = id => document.getElementById(id);
const ICON = {               // each box ends where the drawing ends, so icon and word are centred together
  rec:'<svg viewBox="4 2 16 20"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  pause:'<svg viewBox="5 4 14 16"><path d="M8.5 6.5v11M15.5 6.5v11" stroke-width="4"/></svg>',
  stop:'<svg viewBox="5 5 14 14"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  play:'<svg viewBox="6 4 14 16"><path d="M7.5 5.5l11 6.5-11 6.5z" fill="currentColor"/></svg>',
  again:'<svg viewBox="3 3 18 18"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4.5V9h4.5"/></svg>',
  next:'<svg viewBox="4 5 16 14"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  plus:'<svg viewBox="4 4 16 16"><path d="M12 5v14M5 12h14"/></svg>',
  bin:'<svg viewBox="3 3 18 18"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'
};
const FREE = 'other', MAX = 15*60, PART = 180000;   // longest take in seconds; base64 characters per stored part
const mem = {get(k,d){try{return JSON.parse(localStorage.getItem('vr.'+k)) ?? d}catch{return d}}, set(k,v){try{localStorage.setItem('vr.'+k,JSON.stringify(v))}catch{}}};
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clock = s => { s=Math.max(0,Math.round(s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0') };

let scripts = [], freeLines = mem.get('free',[]), takes = [], sent = [];
let scriptId = mem.get('script',null), lineId = mem.get('line',null), choice = mem.get('choice',{});
let mode = 'idle';            // idle, asking, live, paused, saving
let sending = false, loaded = false, notes = {}, uidMe = null, db = null, comments = null, threadId = null;
let own = mem.get('own',[]), cast = mem.get('cast',{}), linked = [], writing = null;
let recorder, stream, ctx, analyser, chunks, bars = [], startedAt = 0, before = 0, tick;
const audio = new Audio(); let audioFor = null, audioUrl = null;

/* Recordings are kept in this browser until they are sent, so a reload never loses one. */
const store = new Promise(res => { try {
  const r = indexedDB.open('voice-recorder',1);
  r.onupgradeneeded = () => r.result.createObjectStore('takes',{keyPath:'id'});
  r.onsuccess = () => res(r.result); r.onerror = () => res(null);
} catch { res(null) }});
const idb = async (how, arg) => { const d = await store; if(!d) return how==='getAll'?[]:false;
  return new Promise(res => { const t = d.transaction('takes', how==='getAll'?'readonly':'readwrite'), q = t.objectStore('takes')[how](arg);
    if(how==='getAll'){ q.onsuccess=()=>res(q.result); q.onerror=()=>res([]) } else { t.oncomplete=()=>res(true); t.onerror=t.onabort=()=>res(false) } }) };

/* Where recordings go: Claude (this page as an artifact), a project folder (recorder/serve.mjs), or a download. */
const host = window.recorderHost || {};        // set by the Chrome extension
let dest = window.claude?.use ? 'claude' : 'download', forFigma = false;
const verb = n => { const what = n ? ' '+n+(n>1?' recordings':' recording') : ''; return dest==='claude' ? 'Send'+what+' to Claude' : dest==='project' ? 'Save'+what+' to your project' : (forFigma ? 'Copy' : 'Download')+what+(forFigma ? ' for Figma' : '') };
/* A take keeps the voice chosen for it; the recording itself is never altered. */
const fxOf = t => Voice.changed(t?.fx) ? t.fx : null;
const stamp = t => { const f=fxOf(t); return t.id+(t.clean?'-clear':'')+(t.tight?'-tight':'')+(t.fit&&goalOf(t)?'-fit'+goalOf(t):'')+(f ? '-'+[...JSON.stringify(Object.keys(Voice.PLAIN).map(k=>f[k]??Voice.PLAIN[k]))].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36) : '') };
const lineOf = t => t.script===FREE ? null : scripts.find(s=>s.id===t.script)?.lines.find(l=>l.id===t.line);
const goalOf = t => +lineOf(t)?.seconds || 0;
const over = (secs,goal) => goal>0 && secs>goal*1.02+.05;
const isSent = t => sent.some(r=>r.take===stamp(t));
const isFree = () => scriptId === FREE;
const lines = () => isFree() ? freeLines : (scripts.find(s=>s.id===scriptId)?.lines || []);
const line = () => lines().find(l=>l.id===lineId);
const key = (s,l) => s+'~'+l;
const takesOf = (s,l) => takes.filter(t=>t.script===s&&t.line===l).sort((a,b)=>a.at-b.at);
const chosen = (s,l) => { const ts = takesOf(s,l); return ts.find(t=>t.id===choice[key(s,l)]) || ts.at(-1) };
const sentOf = (s,l) => sent.find(r=>r.script===s&&r.line===l);
const unsent = () => lines().map(l=>chosen(scriptId,l.id)).filter(t=>t && !isSent(t));
const busy = () => mode!=='idle' || sending;

function settle(){
  if(dest==='download') scripts=[...linked,...own];
  if(!scripts.some(s=>s.id===scriptId) && scriptId!==FREE){ if(!loaded) return; scriptId = scripts[0]?.id || FREE }
  if(isFree() && !freeLines.length) freeLines = [{id:uid(),text:''}];
  if(!line()) lineId = (lines().find(l=>!chosen(scriptId,l.id)&&!sentOf(scriptId,l.id)) || lines()[0])?.id;
  mem.set('script',scriptId); mem.set('line',lineId);
}

function draw(){
  settle();
  const opts = [...scripts.map(s=>[s.id,s.title||'Untitled script']),[FREE,'Something else']], sel = $('script');
  if(sel.dataset.v !== JSON.stringify(opts)){ sel.replaceChildren(...opts.map(([v,t])=>new Option(t,v))); sel.dataset.v = JSON.stringify(opts) }
  sel.value = scriptId; sel.disabled = busy();
  $('write').hidden = dest!=='download' || forFigma; $('script').hidden = !scripts.length; $('pick').hidden = !scripts.length && $('write').hidden;
  $('write').textContent = own.some(s=>s.id===scriptId) ? 'Edit script' : 'Write a script'; $('write').disabled = busy();
  $('paper').hidden = !writing; for(const id of ['stage','bar']) $(id).hidden = !!writing; if(writing) $('pick').hidden=true;
  const L = line(), all = lines(), i = all.indexOf(L), t = L && chosen(scriptId,L.id), s = L && sentOf(scriptId,L.id);
  const live = mode==='live';
  $('stage').className = live ? 'live' : '';
  $('where').textContent = live ? 'Recording' : mode==='paused' ? 'Paused' : isFree() ? '' : L ? (L.character?L.character+' · ':'')+'Line '+(i+1)+' of '+all.length : '';
  const fresh = !t&&!s&&mode!=='live'&&mode!=='paused'&&mode!=='saving', named = isFree()&&!!(t||L?.text);
  $('words').hidden = named; $('title').hidden = !named; $('stage').classList.toggle('fresh',fresh); $('stage').classList.toggle('on',mode!=='idle');
  say(L,t||s); $('words').className = L?.text?.length>80 ? 'long' : '';
  if(isFree() && document.activeElement!==$('name')) $('name').value = L?.text || '';
  $('note').textContent = notes[lineId] || notes.all || tooLong(t) || '';
  acts(L,t,s);
  const ts = L ? takesOf(scriptId,L.id) : [];
  $('takes').replaceChildren();
  if(t && mode==='idle' && ts.length>1){ const g = document.createElement('div'); g.className='seg'; g.setAttribute('role','group'); g.setAttribute('aria-label','Choose which take to use'); g.innerHTML='<span class="thumb"></span>';
    ts.forEach((x,n)=>{ const b = document.createElement('button'); b.textContent='Take '+(n+1); b.setAttribute('aria-pressed',x===t); b.disabled = sending;
      b.onclick=()=>{ choice[key(scriptId,lineId)]=x.id; mem.set('choice',choice); quiet(); draw() }; g.append(b) }); $('takes').append(g); slide(g) }
  $('del').disabled = !t || isSent(t) || busy(); $('start').hidden = !fresh; $('swap').disabled = busy(); mics(fresh||!!notes[lineId]);
  list(all); 
  $('file').disabled = busy() || !L;
  const n = unsent().length;
  $('send').disabled = !n || busy();
  $('send').textContent = sending || verb(n); $('send').hidden = !n && !sending;
  drawSide(t,all); drawFx(t); drawClean(t); drawEdit(t);
  if(!live) $('stage').style.removeProperty('--lv');
  $('seek').hidden = mode!=='idle' || !(t||s);
  paint(); time();
}

/* The white pill behind the chosen option slides to it. */
const slide = g => { const on=g.querySelector('[aria-pressed=true],[aria-selected=true]'), p=g.querySelector('.thumb'); if(on&&on.offsetWidth) Object.assign(p.style,{width:on.offsetWidth+'px',height:on.offsetHeight+'px',translate:on.offsetLeft+'px '+on.offsetTop+'px'}) };
const NAMES = {child:'Child',narrator:'Narrator',story:'Storyteller',radio:'Radio host',podcast:'Podcast',promo:'Promo',trailer:'Movie trailer',stadium:'Stadium',cartoon:'Cartoon',giant:'Giant',whisper:'Whisper',phone:'Phone call',megaphone:'Megaphone',mine:'My voice',woman:'Woman',man:'Man',oldwoman:'Old woman',oldman:'Old man',robot:'Robot',tune:'Auto-tune'};
const KNOBS = [['pitch','Pitch',-12,12,1],['size','Depth',-10,10,1],['bass','Bass',-6,12,1],['bright','Brightness',-10,10,1],['tune','Tuning',0,100,10],['speed','Speed',-10,10,1]];
let knobTimer;
/* Each voice has its own small wave: how thick, how high and how uneven its bars are. [thickness, heights, how far each bar is shifted] */
const BARS = {mine:null,woman:[2.6,[6,14,9,22,12,24,10,16,7]],man:[5.5,[10,20,26,16,9]],child:[2.8,[7,11,7,13,7,11,7],[3,-5,3,-6,3,-5,3]],oldwoman:[2.6,[9,12,9,13,9,12,9,11],[-3,2,-2,3,-3,2,-2,3]],oldman:[4.4,[12,16,12,17,12],[-3,3,-3,3,-2]],
  narrator:[3.4,[9,15,20,20,15,9]],story:[3.4,[4,9,16,24,15,20,8]],radio:[4.4,[20,26,16,26,20]],podcast:[3.4,[12,22,12,0,12,22,12]],promo:[4.4,[10,24,13,28,18]],trailer:[6.5,[28,9,9,28]],stadium:[3.8,[28,20,14,9,5,2]],
  robot:[4,[10,22,10,22,10,22]],tune:[4,[6,6,6,6,6,6],[9,3,3,-3,-9,-9]],cartoon:[4.4,[9,9,9,9,9],[7,-7,7,-7,7]],giant:[9.5,[17,28,17]],whisper:[3.2,[.1,.1,.1,.1,.1,.1,.1]],phone:[2.6,[11,11,7,11,11,7,11,11]],megaphone:[4,[5,9,15,21,28]]};
const markOf = k => { const b=BARS[k]; if(!b) return '<svg viewBox="8 12 48 40" style="stroke-width:5"><path d="M14 17v30M23 18v9M32 27.500v9M41 37v9M50 17v30"/></svg>';
  const [w,h,y=[]]=b, gap=Math.max(w+2.600,6), x0=26-(h.length-1)*gap/2; return '<svg viewBox="0 0 52 30" style="stroke-width:'+w+(k==='robot'?';stroke-linecap:butt':'')+'"><path d="'+h.map((v,i)=>{ const n=k==='robot'?v:Math.max(.1,v-w), c=15+(y[i]||0); return v?'M'+(x0+i*gap)+' '+(c-n/2)+'v'+n:'' }).join('')+'"/></svg>' };
/* The voices in three groups, with your own voice first. */
const KINDS = {'':['mine'],People:['woman','man','child','oldwoman','oldman'],Marketing:['narrator','story','radio','podcast','promo','trailer','stadium'],Characters:['robot','tune','cartoon','giant','whisper','phone','megaphone']};
$('fx').append(...Object.entries(KINDS).map(([k,vs])=>{ const s=document.createElement('section'), g=document.createElement('div'); if(k){ const h=document.createElement('h2'); h.textContent=k; s.append(h) }
  g.setAttribute('role','group'); g.setAttribute('aria-label',k||'Your own voice'); g.append(...vs.map(v=>{ const b=document.createElement('button'); b.innerHTML=markOf(v); b.append(NAMES[v]); b.dataset.v=v; b.onclick=()=>setFx({voice:v}); return b })); s.append(g); return s }));
/* One panel, up to three tabs. A script opens on its lines, anything else on the voices. */
let tab = {script:'lines',free:'voice'};
const TABS = {lines:['Lines','script_'],voice:['Voice','fx'],edit:['Edit','change']};
$('tabs').append(...Object.entries(TABS).map(([k,[n,id]])=>{ const b=document.createElement('button'); b.textContent=n; b.dataset.t=k; b.id='tab-'+k; b.setAttribute('role','tab'); b.setAttribute('aria-controls',id); $(id).setAttribute('role','tabpanel'); $(id).setAttribute('aria-labelledby',b.id); b.onclick=()=>pickTab(k); return b }));
function pickTab(k){ tab[isFree()?'free':'script']=k; draw(); $('panel').scrollTop=0 }
$('tabs').onkeydown=e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key], bs=[...$('tabs').querySelectorAll('button:not([hidden])')], i=bs.indexOf(document.activeElement); if(!d||i<0) return; e.preventDefault(); const b=bs[(i+d+bs.length)%bs.length]; pickTab(b.dataset.t); b.focus() };
function drawSide(t,all){ const can={lines:all.length>1,voice:!!t,edit:!!t}, ks=Object.keys(can).filter(k=>can[k]); let on=tab[isFree()?'free':'script']; if(!can[on]) on=ks[0];
  $('side').hidden=!ks.length||!!writing; $('tabs').hidden=ks.length<2; $('desk').classList.toggle('wide',ks.length>0&&!writing); $('panel').inert=mode!=='idle';
  for(const b of $('tabs').querySelectorAll('button')){ b.hidden=!can[b.dataset.t]; b.disabled=mode!=='idle'; b.setAttribute('aria-selected',b.dataset.t===on); b.tabIndex=b.dataset.t===on?0:-1 }
  for(const k in TABS) $(TABS[k][1]).hidden=k!==on; slide($('tabs')) }
$('del').innerHTML=ICON.bin; $('del').append('Delete take'); $('del').onclick=()=>remove(); $('swap').onclick=()=>$('file').click();
$('knobs').append(...KNOBS.map(([k,n,lo,hi,step])=>{ const l=document.createElement('label'); l.innerHTML='<span></span><output></output><input type="range">'; l.children[0].textContent=n;
  Object.assign(l.children[2],{min:lo,max:hi,step}); l.children[2].dataset.k=k;
  l.children[2].oninput=e=>{ show(l,+e.target.value); clearTimeout(knobTimer) }; l.children[2].onchange=e=>{ const v=+e.target.value; knobTimer=setTimeout(()=>setFx({[k]:v}),150) }; return l }));
const show = (l,v) => { l.children[1].textContent = l.children[2].min<0&&v>0 ? '+'+v : v };
$('reset').onclick=()=>setFx(Voice.PLAIN);
function drawFx(t){ if(!t) return; const f={...Voice.PLAIN,...t.fx};
  for(const b of $('fx').querySelectorAll('button')){ b.setAttribute('aria-pressed',b.dataset.v===f.voice); b.disabled=!!sending }
  for(const l of $('knobs').children){ const i=l.children[2]; if(i!==document.activeElement||+i.value===f[i.dataset.k]||!t.fx) i.value=f[i.dataset.k]; i.disabled=!!sending; show(l,+i.value) }
  $('reset').disabled=!!sending||!KNOBS.some(([k])=>f[k]!==Voice.PLAIN[k]) }
/* Noise removal is on for new recordings and off for added files, which may be music. The recording itself is kept as it was, so it can be switched either way. */
function drawClean(t){ const b=$('clean'); b.disabled=busy()||working; b.setAttribute('aria-checked',t?!!t.clean:mem.get('clean',true)) }
$('clean').onclick=async()=>{ const t=chosen(scriptId,lineId), on=$('clean').getAttribute('aria-checked')!=='true'; if(!t||t.source!=='file') mem.set('clean',on); if(!t) return draw();
  t.clean=on; t.noisy=!on; $('said').textContent=''; $('tell').hidden=true; quiet(); draw(); idb('put',t); await play() };
/* Tighten pauses closes long gaps. Fit to length shows only when a line has a time and the take runs past it. Both leave the recording as it was. */
const spanOf = t => made?.id===stamp(t) ? made.length : (t.span||t.duration)/Voice.pace(t.fx);
function tooLong(t){ const goal=t&&mode==='idle'&&!working&&goalOf(t), s=goal&&spanOf(t); if(!goal||!over(s,goal)) return ''; const n=v=>+v.toFixed(1)+' s', head='This take is '+n(s)+' and the line has '+n(goal)+'.';
  return s/(t.fit&&made?.id===stamp(t)?1:Edit.GENTLE)>goal*1.02+.05 ? head+(t.tight?' Record it again, a little faster or with fewer words.':' Tighten the pauses, or read it a little faster.') : head }
function drawEdit(t){ const goal=t?goalOf(t):0; for(const [id,on,hide] of [['tight',t?.tight,false],['fit',t?.fit,!goal]]){ const b=$(id); b.hidden=hide; b.disabled=!!sending||working; b.setAttribute('aria-checked',!!on) } $('fit').firstChild.textContent='Fit to '+goal+' s';
  /* When a take runs past its time, the next thing that would help is offered right under the message. */
  const next=tooLong(t)&&$('note').textContent===tooLong(t)&&(!t.tight?'tight':!t.fit?'fit':''); $('fix').hidden=!next; if(next){ $('fix').textContent=next==='tight'?'Tighten pauses':'Fit to '+goal+' s'; $('fix').onclick=()=>$(next).click() } }
for(const id of ['tight','fit']) $(id).onclick=async()=>{ const t=chosen(scriptId,lineId); if(!t||busy()||working) return; t[id]=!t[id]; if(t.source!=='file') mem.set(id,t[id]); $('said').textContent=''; $('tell').hidden=true; quiet(); draw(); idb('put',t); await play() };

/* A character keeps one voice through the whole script: change it on one line and every line they say follows. */
const voiceOf = n => { n=String(n||'').trim().toLowerCase(); return Voice.VOICES[n] ? n : Object.keys(NAMES).find(k=>NAMES[k].toLowerCase()===n) };
const partOf = (s,l) => { const c=l?.character, v=voiceOf(l?.voice||(c&&s?.cast?.[c])); return (c&&cast[s.id+'~'+c]) || (v&&{...Voice.PLAIN,voice:v}) || null };
/* The words on the stage. While a take plays, the word being said turns red. */
let shown='', marks=[];
const heard = w => /[\p{L}\p{N}]/u.test(w);
function say(L,t){ const text=isFree()?'What do you want to say?':L?L.text:loaded?'':'Loading your script'; if(shown===text) return; shown=text; marks=[]; const box=document.createElement('span'); box.append(...text.split(/(\s+)/).map(w=>{ if(!heard(w)) return w; const e=document.createElement('span'); e.textContent=w; marks.push(e); return e })); $('words').replaceChildren(box) }
function follow(){ const t=current(), ws=t&&(t.buf?made?.id===stamp(t)&&made.words:t.words), now=ws&&audioFor&&(audio.currentTime>0||!audio.paused)?ws.findLastIndex(w=>w.start<=audio.currentTime+.04):-1; marks.forEach((e,i)=>e.classList.toggle('now',i===now)) }

async function setFx(o){ const t=chosen(scriptId,lineId); if(!t||busy()) return; clearTimeout(knobTimer);
  t.fx={...Voice.PLAIN,...t.fx,...o,...(o===Voice.PLAIN&&{voice:t.fx?.voice||'mine'})}; const changedNow=[t], who=!isFree()&&line().character; $('said').textContent=''; $('tell').hidden=true;
  if(who){ cast[scriptId+'~'+who]=t.fx; mem.set('cast',cast); const ids=lines().filter(l=>l.character===who).map(l=>l.id); for(const x of takes) if(x!==t&&x.script===scriptId&&ids.includes(x.line)){ x.fx={...t.fx}; changedNow.push(x) } if(o.voice&&ids.length>1) $('said').textContent='Every line '+who+' says now uses '+(o.voice==='mine'?'your own voice.':'the voice “'+NAMES[o.voice]+'”.') }
  for(const x of changedNow){ if(o.voice&&o.voice!=='mine'&&!x.noisy) x.clean=true; idb('put',x) } quiet(); draw(); await play() }

function acts(L,t,s){
  const A = [];
  if(mode==='live') A.push(['Pause','pause',pause],['Stop','stop',stop,'main']);
  else if(mode==='paused') A.push(['Stop','stop',stop],['Continue','rec',resume,'main rec']);
  else if(mode==='asking') A.push(['Opening the microphone','rec',null,'main rec']);
  else if(mode==='saving') A.push(['Saving','stop',null,'main']);
  else if(t||s){ const more = lines().indexOf(L) < lines().length-1;
    A.push(['Record again','again',record],working?['Preparing','play',null,'main play']:audio.paused?['Play','play',play,'main play']:['Pause','pause',play,'main']);
    if(more) A.push(['Next line','next',next]); else if(isFree()) A.push(['New recording','plus',add]) }
  else A.push(['Record','rec',record,'main rec']);
  const box = $('acts'), had = box.contains(document.activeElement) ? [...box.children].indexOf(document.activeElement) : -1;
  box.replaceChildren(...A.map(([text,icon,fn,cls])=>{ const b=document.createElement('button'); b.className=cls||''; b.innerHTML='<i>'+ICON[icon]+'</i>'; b.append(text); b.onclick=fn; b.disabled=!fn||!L||!!sending; return b }));
  if(had>-1) (box.children[Math.min(had,box.children.length-1)])?.focus();
}

function list(all){
  const ul = $('lines'); ul.hidden = all.length<2;
  while(ul.children.length>all.length) ul.lastChild.remove();
  all.forEach((l,i)=>{ let li = ul.children[i];
    if(!li){ li=document.createElement('li'); li.innerHTML='<button><span></span><span class="st"></span></button>'; ul.append(li) }
    const b=li.firstChild, t=chosen(scriptId,l.id), s=sentOf(scriptId,l.id);
    b.children[0].replaceChildren(...(l.character?[Object.assign(document.createElement('b'),{textContent:l.character})]:[]),l.text || 'Recording '+(i+1));
    b.children[1].textContent = t && !isSent(t) ? clock(view(t).duration) : s ? 'Sent' : '';
    b.setAttribute('aria-current',l.id===lineId); b.disabled = busy();
    b.onclick = () => { go(l.id); $('stage').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}) } });
}
function go(id){ quiet(); lineId=id; mem.set('line',id); draw() }
function next(){ const a=lines(); go(a[a.indexOf(line())+1].id) }

/* Microphone */
async function record(){
  if(mode!=='idle') return;
  quiet(); delete notes.all; delete notes[lineId]; $('said').textContent=''; mode='asking'; draw();
  try{
    if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw {name:'NotFoundError'};
    const id = mem.get('mic',''), a = {echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1};
    if(id) a.deviceId = {ideal:id};
    stream = await navigator.mediaDevices.getUserMedia({audio:a});
    ctx = new (window.AudioContext||window.webkitAudioContext)(); await ctx.resume();
    analyser = ctx.createAnalyser(); analyser.fftSize=2048; ctx.createMediaStreamSource(stream).connect(analyser);
    const type = ['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported(x));
    recorder = new MediaRecorder(stream,{...(type&&{mimeType:type}),audioBitsPerSecond:160000});
    chunks=[]; bars=[]; before=0;
    recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
    recorder.onstart = () => { startedAt=performance.now(); mode='live'; draw(); tick=setInterval(meter,60) };
    recorder.onstop = keep;
    recorder.start(1000);
    listMics();
  }catch(e){
    release(); mode='idle';
    notes[lineId] = e.name==='NotFoundError' ? 'No microphone was found. Plug one in, or add an audio file you recorded elsewhere.'
      : e.name==='NotAllowedError' ? 'The microphone isn’t open yet. If you just pressed Allow, press Record again. If not, open this page at claude.ai in a web browser.'
      : 'The microphone could not start. Close any other app that is using it, then press Record again.';
    const help=host.refused?.(e); if(help) notes[lineId]=help; draw();
  }
}
const spent = () => before + (mode==='live' ? (performance.now()-startedAt)/1000 : 0);
function meter(){
  if(mode!=='live') return;
  const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
  bars.push(d.reduce((m,v)=>Math.max(m,Math.abs(v)),0)); $('stage').style.setProperty('--lv',Math.min(1,Math.sqrt(bars.at(-1))).toFixed(2)); paint(); time();
  if(spent()>=MAX){ notes[lineId]='That take reached 15 minutes, so it was stopped and kept.'; stop() }
}
function pause(){ before=spent(); mode='paused'; recorder.pause(); draw() }
function resume(){ recorder.resume(); startedAt=performance.now(); mode='live'; draw() }
function stop(){ if(mode!=='live'&&mode!=='paused') return; before=spent(); mode='saving'; draw(); recorder.stop() }
function release(){ clearInterval(tick); stream?.getTracks().forEach(t=>t.stop()); if(ctx&&ctx.state!=='closed') ctx.close(); stream=ctx=null }
async function keep(){
  const secs = mode==='saving' ? before : spent(); mode='saving'; release();
  await save(new Blob(chunks,{type:recorder.mimeType}), secs, 'recorded'); chunks=[];
}
let many = false; const mics = on => { $('mic').hidden = !many || !on };
async function listMics(){ try{
  const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId);
  many = ds.length>1; draw(); $('mics').replaceChildren(...ds.map((d,i)=>new Option(d.label||'Microphone '+(i+1),d.deviceId)));
  const on = stream?.getAudioTracks()[0]?.getSettings().deviceId; if(on) $('mics').value=on }catch{} }
$('mics').onchange = e => mem.set('mic',e.target.value);

async function decode(buf){ const c=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,48000); return c.decodeAudioData(buf.slice(0)) }
const peaksOf = d => { const n=160, w=Math.max(1,Math.floor(d.length/n)), out=[]; for(let i=0;i<n;i++){ let m=0; for(let j=i*w,e=Math.min(d.length,j+w);j<e;j++) m=Math.max(m,Math.abs(d[j])); out.push(+m.toFixed(3)) } return out };
async function save(blob, secs, source){
  const L=line(), buf=await blob.arrayBuffer(); let peaks=[], max=0, span=0;
  try{ const a=await decode(buf), d=a.getChannelData(0), top=peaksOf(d); secs=a.duration; peaks=top; const q=Edit.speech(d,a.sampleRate).runs; if(q.length) span=(q.at(-1)[1]-q[0][0])/100; max=Math.max(...top);
    if(max<.004) notes[lineId]='No sound was picked up. Check that the right microphone is on, then record again.';
    else if(max<.05) notes[lineId]='This take is very quiet. Move closer to the microphone and record again.';
    else if(max>=.995 && source==='recorded') notes[lineId]='This take is too loud in places. Move back a little and record again.';
  }catch{ if(source==='file'){ mode='idle'; notes[lineId]='That file could not be opened as audio. Try an MP3, M4A or WAV file.'; return draw() } }
  const t={id:uid(),script:scriptId,line:L.id,at:Date.now(),mime:blob.type||'audio/mpeg',duration:secs||0,peaks,source,buf,span,clean:source==='recorded'&&mem.get('clean',true),...(source==='recorded'&&mem.get('tight',false)&&{tight:true}),...(mem.get('fit',false)&&+L.seconds&&{fit:true})};
  const part=!isFree()&&partOf(scripts.find(s=>s.id===scriptId),L); if(part){ t.fx={...part}; if(part.voice!=='mine') t.clean=true }
  takes.push(t); choice[key(scriptId,L.id)]=t.id; mem.set('choice',choice);
  if(!await idb('put',t)) notes[lineId]=(notes[lineId]||'')+' This browser can’t keep it after you close the page, so '+(dest==='download'?(forFigma?'copy':'download'):'send')+' it before you leave.';
  mode='idle'; draw();
}
/* An app's own file name (dates, codes, underscores) is not a title. Keep the readable words, or say what it is. */
const tidy = name => { const v=name.replace(/\.[^.\s]{2,4}$/,''); if(!/_|\d{4}-\d\d|[\[\]]|\d{6}/.test(v)) return v; const words=v.replace(/\[[^\]]*\]?/g,' ').replace(/\d[\dT:_-]{4,}/g,' ').split(/[\s_]+/).filter(w=>/^\p{L}+$/u.test(w)); return /eleven|whatsapp|record|audio|ptt|voice/i.test(v)||!words.length ? 'Added audio' : words.join(' ') };
$('file').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f||!line()) return; quiet(); delete notes[lineId];
  if(f.size>20*1024*1024){ notes[lineId]='That file is over 20 MB. Send a shorter one.'; return draw() }
  if(isFree()&&!line().text){ line().text=tidy(f.name); mem.set('free',freeLines) }
  mode='saving'; draw(); await save(f,0,'file') };
async function remove(){ const t=chosen(scriptId,lineId); if(!t) return; quiet(); takes=takes.filter(x=>x!==t); delete choice[key(scriptId,lineId)]; mem.set('choice',choice); delete notes[lineId];
  draw(); await idb('delete',t.id) }

/* Playback. Takes are played as WAV so that the position slider works in every browser. */
function wav(a){ const d=a.getChannelData(0), v=new DataView(new ArrayBuffer(44+d.length*2)), s=(o,x)=>[...x].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  s(0,'RIFF'); v.setUint32(4,36+d.length*2,true); s(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,a.sampleRate,true); v.setUint32(28,a.sampleRate*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); s(36,'data'); v.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++) v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true); return new Blob([v],{type:'audio/wav'}) }
const current = () => chosen(scriptId,lineId) || sentOf(scriptId,lineId);
let made = null;                 // the last take that was played or sent, with its voice applied
let cleaned = null, working = false;
async function sound(t){         // {blob, duration, peaks} as WAV, with the chosen voice
  const id=stamp(t); if(made?.id===id) return made;
  let a=await decode(t.buf); const f=fxOf(t);
  if(t.clean){ const y=cleaned?.id===t.id?cleaned.y:await Noise.clean(a.getChannelData(0),a.sampleRate); cleaned={id:t.id,y}; a={sampleRate:a.sampleRate,duration:y.length/a.sampleRate,getChannelData:()=>y} }
  const sr=a.sampleRate, {y,words,length}=await Edit.render(a.getChannelData(0),sr,{tight:t.tight,fit:t.fit?goalOf(t):0,fx:f,text:lineOf(t)?.text}); a={sampleRate:sr,duration:y.length/sr,getChannelData:()=>y};
  return made={id,blob:wav(a),duration:a.duration,length,words,peaks:peaksOf(a.getChannelData(0))} }
const view = t => t?.buf && made?.id===stamp(t) ? made : t;
async function ready(){
  const t=current(); if(!t) return false; const tag=t.buf?stamp(t):t.id; if(audioFor===tag) return true;
  let b; if(t.buf) try{ b=(await sound(t)).blob }catch(e){ if(fxOf(t)) throw e; b=new Blob([t.buf],{type:t.mime}) }
  else { const buf=await fetchSent(t); try{ b=wav(await decode(buf)) }catch{ b=new Blob([buf],{type:t.mime}) } }
  const now=current(); if(!now||(now.buf?stamp(now):now.id)!==tag) return false;
  if(audioUrl) URL.revokeObjectURL(audioUrl); audioUrl=URL.createObjectURL(b); audio.src=audioUrl; audioFor=tag; return true }
async function play(){ if(!audio.paused){ audio.pause(); return } if(working) return;
  const was=lineId; working=true; draw(); try{ let ok; try{ ok=await ready() }finally{ working=false; draw() } if(ok && was===lineId && mode==='idle') await audio.play() }catch{ notes[lineId]='This recording could not be played. Try again in a moment.'; draw() } }
function quiet(){ audio.pause(); if(audioFor){ audioFor=null; audio.removeAttribute('src') } $('seek').value=0 }
audio.onplay=audio.onpause=()=>draw();
audio.onended=()=>{ audio.currentTime=0; draw() };
const step=()=>{ follow(); if(!audio.paused) requestAnimationFrame(step) }; audio.addEventListener('play',step); audio.addEventListener('emptied',follow); audio.addEventListener('ended',follow);
audio.ontimeupdate=()=>{ follow(); if(audio.duration) $('seek').value=audio.currentTime/audio.duration*1000; paint(); time() };
$('seek').oninput=async e=>{ const v=e.target.value/1000; try{ await ready(); const set=()=>{ audio.currentTime=v*audio.duration; paint(); time() }; audio.duration?set():audio.onloadedmetadata=set }catch{} };

function time(){
  const L=line(), goal=L?.seconds, t=L&&current(), on=mode==='live'||mode==='paused'||mode==='saving';
  const [now,rest] = on||mode==='asking' ? [clock(spent()),goal&&'of about '+clock(goal)] : t ? [clock(audioFor?audio.currentTime:0),'of '+clock(audioFor&&audio.duration||view(t).duration)] : goal ? ['0:00','of about '+clock(goal)] : ['0:00'];
  $('time').textContent = now; if(rest){ const e=document.createElement('small'); e.textContent=' '+rest; $('time').append(e) } }
function paint(){
  const c=$('cv'), W=c.clientWidth, H=c.clientHeight, r=devicePixelRatio||1; if(!W) return;
  if(c.width!==Math.round(W*r)||c.height!==Math.round(H*r)){ c.width=Math.round(W*r); c.height=Math.round(H*r) }
  const g=c.getContext('2d'); g.setTransform(r,0,0,r,0,0); g.clearRect(0,0,W,H);
  const S=7, B=4, n=Math.floor((W+S-B)/S), on=mode!=='idle', t=!on&&current(), src=on?bars:(view(t)?.peaks||[]), top=t&&src.length?Math.max(.05,...src):1;
  const ink=mode==='live'?'#fff':getComputedStyle($('stage')).color, red=getComputedStyle(c).color;
  const at=t&&audioFor&&audio.duration?audio.currentTime/audio.duration:0, x0=(W-n*S+S-B)/2;
  for(let i=0;i<n;i++){ let v; if(on){ const k=src.length-n+i; v=k>=0?Math.min(1,Math.sqrt(src[k])):0 } else v=src.length?src[Math.floor(i/n*src.length)]/top:0;
    const h=Math.max(B,v*(H-8)), done=t&&at&&i/n<at; g.fillStyle=done?red:ink; g.globalAlpha=on?(v?1:.35):done?1:t?(at?.3:.85):.22; g.beginPath(); g.roundRect?g.roundRect(x0+i*S,(H-h)/2,B,h,B/2):g.rect(x0+i*S,(H-h)/2,B,h); g.fill() }
}
const ro=new ResizeObserver(()=>{ paint(); document.querySelectorAll('.seg').forEach(slide) }); ro.observe($('cv')); new MutationObserver(paint).observe(document.documentElement,{attributes:true});

/* Sending: each recording is stored in this page's private data as small parts, then a header that marks it complete. */
const b64 = buf => { const u=new Uint8Array(buf); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode(...u.subarray(i,i+32768)); return btoa(s) };
const home = () => db.collection('data/users/'+uidMe);
const wait = ms => new Promise(r=>setTimeout(r,ms));
async function put(ref,data){ for(let n=0;;n++) try{ return await ref.set(data) }catch(e){ if(n>4||!['unavailable','resource_exhausted'].includes(e.code)) throw e; await wait(800*2**n+Math.random()*400) } }
async function fetchSent(r){ if(dest==='project') return (await fetch('api/audio/'+encodeURIComponent(r.file))).arrayBuffer(); let s=''; for(let i=0;i<r.parts;i++){ const d=await home().doc(r.id).collection('parts').doc(String(i)).get(); if(!d.exists) throw Error('missing part'); s+=d.data().data }
  return Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer }
async function drop(r){ await home().doc(r.id).delete(); for(let i=0;i<r.parts;i++) await home().doc(r.id).collection('parts').doc(String(i)).delete(); for(let i=0;i<(r.original?.parts||0);i++) await home().doc(r.id).collection('parts').doc('original-'+i).delete() }
async function send(){
  const go=unsent(), script=scriptId, title=isFree()?'Something else':scripts.find(s=>s.id===script).title, all=lines().slice();
  if(!go.length||busy()) return; quiet(); $('said').textContent=''; $('tell').hidden=true;
  if(dest!=='claude') return sendOut(go,title,all);
  if(!db||!uidMe){ $('said').textContent='Sending isn’t available here yet. Your recordings are safe on this device. Check that you are signed in to claude.ai, then reload.'; return }
  const anchor = comments?.anchorFor($('send')).catch(()=>null); let done=0, long=false;
  try{ for(const t of go){ sending='Sending '+(done+1)+' of '+go.length; draw();
      let f=fxOf(t), w=(f||t.clean||t.tight||t.fit)&&await sound(t), buf=w?await w.blob.arrayBuffer():t.buf; if(w&&!f&&!t.tight&&!t.fit&&buf.byteLength>20*1024*1024&&t.buf.byteLength<=20*1024*1024){ w=null; buf=t.buf; long=true } if(buf.byteLength>20*1024*1024) throw {code:'too_long'};
      const L=all.find(l=>l.id===t.line), s=b64(buf), parts=Math.ceil(s.length/PART), id=script+'~'+t.line+'~'+stamp(t);
      for(let i=0;i<parts;i++) await put(home().doc(id).collection('parts').doc(String(i)),{data:s.slice(i*PART,(i+1)*PART)});
      const o=w&&b64(t.buf), oParts=o?Math.ceil(o.length/PART):0;       // the untouched recording goes along with a cleaned or changed one
      for(let i=0;i<oParts;i++) await put(home().doc(id).collection('parts').doc('original-'+i),{data:o.slice(i*PART,(i+1)*PART)});
      const old=sent.filter(r=>r.script===script&&r.line===t.line&&r.id!==id);
      const words=(w||lineOf(t)&&await sound(t).catch(()=>null)||{}).words;
      const head={script,scriptTitle:title,line:t.line,order:all.indexOf(L)+1,text:L.text||'Recording '+(all.indexOf(L)+1),take:stamp(t),mime:w?'audio/wav':t.mime,duration:+(w||t).duration.toFixed(2),bytes:buf.byteLength,parts,peaks:(w||t).peaks,source:t.source,...(w&&t.clean&&{clean:true}),...extras(t,L,words),...(f&&{voice:f}),...(o&&{original:{mime:t.mime,bytes:t.buf.byteLength,parts:oParts}}),sentAt:new Date().toISOString()};
      await put(home().doc(id),head); sent=[...sent.filter(r=>r.id!==id&&!old.includes(r)),{...head,id}]; done++;
      for(const r of old) await drop(r).catch(()=>{}) }
  }catch(e){ sending=false; draw(); $('said').textContent=(done?done+' of '+go.length+' sent. ':'')+(e.code==='too_long'?'A recording with a changed voice can be up to 3 and a half minutes long. Record it in shorter pieces.':e.code==='quota_exceeded'?'The recorder is full. Ask Claude to clear old recordings, then send again.':'The rest could not be sent. They are safe on this device, so try again in a moment.'); return }
  const left=all.filter(l=>!sentOf(script,l.id)).length;
  const text=done+(done>1?' recordings':' recording')+' sent from the voice recorder for “'+title+'”.'+(!isFree()&&left?' '+left+' still to record.':isFree()?'':' Every line is recorded.');
  const can = await Promise.resolve(comments?.canSendToClaude()).catch(()=>null)==='available', told = can && await tell(text, await anchor);
  sending=false; draw();
  $('said').textContent = told ? 'Sent. Claude has been told.' : can ? 'Sent. Claude hasn’t been told yet.' : 'Sent. Now tell Claude in your chat: “My recordings are in”.';
  if(long) $('said').textContent += ' One was over 3 and a half minutes, so it went with its background noise.';
  $('tell').hidden = told || !can;       // a fresh press, for when the upload took too long for the first one to count
  $('tell').onclick = async()=>{ const ok=await tell(text, await comments.anchorFor($('tell')).catch(()=>null)); $('tell').hidden=true; $('said').textContent = ok ? 'Claude has been told.' : 'Tell Claude in your chat: “My recordings are in”.' };
}
const extras = (t,L,words) => ({...(L.character&&{character:L.character}),...(t.tight&&{tightened:true}),...(t.fit&&goalOf(t)&&{fitted:goalOf(t)}),...(words?.length&&{words,srt:Edit.srt(words)})});
async function tell(text,a){ try{ if(!threadId&&!a) return false; const r=await comments.sendToClaude(threadId?{threadId,text}:{anchor:a,text}); threadId=r.threadId; return true }catch{ return false } }
async function sendOut(go,title,all){
  if(forFigma) return copyOut(go,title,all);
  let done=0, captions=false; const give=async(name,blob)=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),60000); await wait(300) };
  try{ for(const t of go){ sending=(dest==='project'?'Saving ':'Preparing ')+(done+1)+' of '+go.length; draw();
      const w=await sound(t), L=all.find(l=>l.id===t.line), order=all.indexOf(L)+1, text=L.text||'Recording '+order;
      const head={id:t.script+'~'+t.line,script:t.script,scriptTitle:title,line:t.line,order,text,take:stamp(t),mime:'audio/wav',duration:+w.duration.toFixed(2),peaks:w.peaks,source:t.source,...(t.clean&&{clean:true}),...extras(t,L,w.words),...(fxOf(t)&&{voice:fxOf(t)}),sentAt:new Date().toISOString()};
      if(dest==='project'){ const q=await fetch('api/recordings',{method:'POST',body:new Blob([JSON.stringify(head)+'\n',w.blob])}); if(!q.ok) throw Error(); Object.assign(head,await q.json()) }
      else { const name=String(order).padStart(2,'0')+'-'+(text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,40).replace(/^-+|-+$/g,'')||'recording'); await give(name+'.wav',w.blob); if(head.srt){ captions=true; await give(name+'.srt',new Blob([head.srt],{type:'application/x-subrip'})) } }
      sent=[...sent.filter(r=>r.id!==head.id),head]; done++ }
    if(dest==='project') await fetch('api/done',{method:'POST'});
  }catch{ sending=false; draw(); $('said').textContent=(done?done+' of '+go.length+' saved. ':'')+'The rest could not be saved. They are safe in this browser. Ask your assistant to open the recorder again.'; return }
  sending=false; draw(); $('said').textContent = dest==='project' ? 'Saved. Go back to your chat to carry on.' : captions ? 'Downloaded, with captions for each line.' : 'Downloaded.';
}
/* For the Figma plugin, which has no microphone: the takes travel on the clipboard, with their settings, and nothing is uploaded. */
async function copyOut(go,title,all){ sending='Copying'; draw(); let ok=false;
  try{ const list=[]; for(const t of go){ const w=await sound(t), L=all.find(l=>l.id===t.line); list.push({text:L.text,duration:+w.duration.toFixed(2),mime:t.mime,clean:!!t.clean,tight:!!t.tight,fit:t.fit?goalOf(t):0,fx:fxOf(t),words:w.words,...(L.character&&{character:L.character}),audio:b64(t.buf)}) }
    const text='na-my-voice:'+JSON.stringify(list); try{ await navigator.clipboard.writeText(text); ok=true }catch{ const a=document.createElement('textarea'); a.value=text; document.body.append(a); a.select(); ok=document.execCommand('copy'); a.remove() } }catch{}
  if(ok) for(const t of go) sent=[...sent.filter(r=>r.id!==t.script+'~'+t.line),{id:t.script+'~'+t.line,script:t.script,line:t.line,take:stamp(t),duration:t.duration,copied:true}];
  sending=false; draw(); $('said').textContent = ok ? 'Copied. Go back to Figma and press Paste recordings.' : 'The recordings could not be copied. Allow this page to use the clipboard, then try again.' }
$('send').onclick=send;

/* Write a script here: one line for each recording, "Ada: words" for a character, "(4s)" for the time it has. */
const hash = t => [...t].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,7).toString(36);
function numbered(ls){ const seen={}; return ls.map(l=>{ const id=hash(l.text); seen[id]=(seen[id]||0)+1; return {id:id+(seen[id]>1?'-'+seen[id]:''),...l} }) }
function parse(text,known=[]){ const rows=text.split('\n').map(v=>v.trim()).filter(heard).slice(0,200), name=/^(\p{L}[\p{L}\p{N}.'’-]*(?: [\p{L}\p{N}.'’-]+){0,2}):\s+(?=\S)/u, cued=rows.filter(v=>name.test(v)).length>1||rows.some(v=>known.includes(v.match(name)?.[1]));   // one colon alone is only a sentence
  return numbered(rows.map(v=>{ const sec=v.match(/\s*[([](\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?[)\]]$/i); if(sec&&heard(v.slice(0,sec.index))) v=v.slice(0,sec.index); const who=cued&&v.match(name); if(who) v=v.slice(who[0].length); return {text:v,...(who&&{character:who[1]}),...(sec&&+sec[1]&&{seconds:+sec[1]})} })) }
const unparse = s => s.lines.map(l=>(l.character?l.character+': ':'')+l.text+(l.seconds?' ('+l.seconds+'s)':'')).join('\n');
function write(s,title='',text=''){ quiet(); writing=s||{}; $('ptitle').value=s?s.title:title; $('ptext').value=s?unparse(s):text; $('pdrop').hidden=!s; draw(); (s||text?$('ptext'):$('ptitle')).focus() }
$('write').onclick=()=>write(own.find(s=>s.id===scriptId));
$('pno').onclick=()=>{ writing=null; draw() };
$('pdrop').onclick=()=>{ own=own.filter(s=>s.id!==writing.id); mem.set('own',own); writing=null; lineId=null; draw() };
$('paper').onsubmit=e=>{ e.preventDefault(); const ls=parse($('ptext').value,(writing.lines||[]).map(l=>l.character)); if(!ls.length) return $('ptext').focus(); const s={id:writing.id||'own-'+uid(),title:$('ptitle').value.trim()||'My script',lines:ls}; own=[s,...own.filter(x=>x.id!==s.id)]; mem.set('own',own); writing=null; scriptId=s.id; lineId=null; draw() };
host.ready?.({write:(title,text)=>busy()||write(null,title,text),add:(title,text)=>{ const s=own.find(x=>x.title===title); if(s) write({...s,lines:[...s.lines,...parse(text)]}); else write(null,title,text) }});

$('script').onchange=e=>{ quiet(); scriptId=e.target.value; lineId=null; $('said').textContent=''; draw() };
$('name').oninput=e=>{ const L=line(); if(L){ L.text=e.target.value; mem.set('free',freeLines); list(lines()) } };
function add(){ const l={id:uid(),text:''}; freeLines.push(l); mem.set('free',freeLines); go(l.id) }
addEventListener('beforeunload',e=>{ if(mode==='live'||mode==='paused'||sending) e.preventDefault() });

/* A script can come in the link itself: #title=My+advert&cast=Ada:woman&line=4|@Ada|First+line&line=Second+line (4 is its seconds, Ada is who says it). The part after # never leaves the browser. */
function fromLink(){
  const q=new URLSearchParams(location.hash.slice(1)), roles=Object.fromEntries(q.getAll('cast').map(v=>v.split(':').map(x=>x.trim())).filter(v=>v[1])); forFigma=q.get('for')==='figma';
  const ls=numbered(q.getAll('line').slice(0,200).map(v=>{ const [,sec,who,text]=v.trim().match(/^(?:(\d+(?:\.\d+)?)\|)?(?:@([^|]{1,24})\|)?([^]*)$/); return {text:text.trim(),...(who&&{character:who.trim()}),...(+sec&&{seconds:+sec})} }).filter(l=>l.text));
  linked=[]; if(!ls.length) return; const title=q.get('title')?.trim()||'Your script'; linked=[{id:'link-'+hash(title),title,cast:roles,lines:ls}]; scriptId=linked[0].id; lineId=null;
}
addEventListener('hashchange',()=>{ if(dest==='download'&&!busy()){ quiet(); fromLink(); draw() } });

(async()=>{
  takes = await idb('getAll'); for(const l of freeLines) if(l.text&&takes.some(t=>t.script===FREE&&t.line===l.id&&t.source==='file')) l.text=tidy(l.text); draw();
  if(dest==='download' && ['localhost','127.0.0.1'].includes(location.hostname)) try{ const q=await fetch('api/session'); if(q.ok){ const d=await q.json(); if(d.app==='na-my-voice'){ dest='project'; scripts=d.scripts; sent=d.recordings } } }catch{}
  if(dest==='download') fromLink();
  $('get').hidden = dest!=='download' || !!host.ready || forFigma;
  if(dest!=='claude'){ loaded=true; return draw() }
  const use = n => window.claude?.use ? window.claude.use(n).catch(()=>null) : Promise.resolve(null);
  use('comments').then(c=>comments=c);
  const late=setTimeout(()=>{ loaded=true; if(!scripts.length) notes.all='Your scripts could not be loaded. You can still record here.'; draw() },12000);
  const ok=()=>{ clearTimeout(late); loaded=true; delete notes.all };
  let user; [db,user]=await Promise.all([use('db'),use('user')]);
  if(!db){ ok(); return draw() }
  db.collection('scripts').onSnapshot(q=>{ if(!q.empty||!q.metadata.fromCache) ok();
    scripts=q.docs.map(d=>({id:d.id,...d.data()})).filter(s=>Array.isArray(s.lines)&&s.lines.length&&!s.archived).sort((a,b)=>(b.added||'').localeCompare(a.added||'')); if(mode==='idle') draw() },()=>{ ok(); draw() });
  uidMe = await user?.id();
  if(uidMe) home().onSnapshot(q=>{ if(sending) return; sent=q.docs.filter(d=>d.data().parts).map(d=>({...d.data(),id:d.id})); if(mode==='idle') draw() },()=>{});
})();
}
