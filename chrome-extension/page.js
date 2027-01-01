{
const $ = id => document.getElementById(id);
/* A person for every voice. tools/tiles.cjs takes the pictures of the 3D people and tools/build.mjs writes the pictures and the PEOPLE list into this page.
   'mine' is whoever the person says they are. Until they say, and for anyone not drawn yet, the bars from the logo do the talking. */
const Face = (() => { const all='woman man narrator radio mine child oldwoman oldman story podcast promo trailer stadium robot tune cartoon giant whisper phone megaphone'.split(' '), at=Object.fromEntries(PEOPLE.map((p,i)=>[p.who,{...p,i}])), n=PEOPLE.length;
  const mine=()=>{ try{ return JSON.parse(localStorage.getItem('vr.me')) }catch{ return null } }, person=k=>at[k==='mine'?mine():k];
  const of=k=>{ if(!all.includes(k)&&!at[k]&&k!=='none') k='mine'; const p=person(k);
    return p ? `<span class="face" data-f="${k}" data-w="${p.who}" style="--n:${n};--at:${n>1?p.i*100/(n-1):0}%;--bg:${p.bg};--x:${p.x};--y:${p.y};--e:${p.eye};--mw:${p.w}" aria-hidden="true"><span class="back"></span><span class="well"><span class="fig"><i class="body"></i><i class="mouth"></i><i class="eyes"></i></span></span></span>`
      : `<span class="face" data-f="${k}" style="--bg:var(--rec)" aria-hidden="true"><span class="back"></span><span class="bars"><b></b><b></b><b></b></span></span>` };
  const choices=()=>['me1','me2','me3','me4','me5','man','woman','podcast','oldwoman','oldman','narrator'].filter(k=>at[k]).slice(0,7);
  return {all,of,person,mine,choices} })();
/* Mouth shapes heard straight from the sound, so any language works: shut (m, b, p), aah, eee, ooo, as shares that add up to 1. A small net (5,000 numbers) that I trained on made-up speech in six languages. Nothing leaves the page. */
const Lips = (() => {
  const B=20, C=5, H=48, bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), q=new Int8Array(bytes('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').buffer), f=new Float32Array(bytes('7ze8OyicjDtgscw7cHUJPNwSxzvj5cY7AwKgO53MqztV1bI7xJidO0/+nTtSILs7icEaPAAnkTuxupc7iH7OO+yDJjsHVaM7RvGxO7eizTs/lgE8hLF4O4YhADx3Cas7ZQyhO3bbwjusrrU7nb61O/PxnTt2xYQ7rbuQO1IWtDskQLE79693O9jFZztvaCE8HpXRO5JCnztaVo07aMC6O5OpDTyns707JR6wO8LOuTu5i8k7sV27OwXTgDvgJKA7xmC/wHhIgj+rw+XAksLjPwz5Kr+m8QBA/xGCvwgb4b6nkeo/7ahivxoOYb9AK3w/uNtWQI4Raz5gxcK/68nmP4xhlb+oWRs/mCq1vhLxST8Q+xFAmTZ9v0qkEEDxyV3Am4XlP9yQkj4svss/GwX6P8gbUj+8oGC+4KWBv0MsNb8MsB1AGKjevlKhg7+l4NW/uKijP1Liaz+oGtI+pPAcwMyKP7+GBwg/u+jhP7DfuT7CK3Y+8Eu/PwHJdsBn13S/xs9qOxC9cTuXPlc7OoJmO0v6/b7Z3Sg9EhmXPhVe+z0=').buffer);
  const mel=x=>2595*Math.log10(1+x/700), hz=m=>700*(10**(m/2595)-1), edge=[...Array(B+2)].map((_,i)=>hz(mel(100)+(mel(7500)-mel(100))*i/(B+1))), kits={};
  const kit = sr => kits[sr] ||= (() => { let n=256; while(n/sr<.03) n*=2; const win=Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)), bands=[...Array(B)].map((_,b)=>{ const w=[]; let sum=0; for(let k=0;k<=n/2;k++){ const x=k*sr/n, v=Math.min((x-edge[b])/(edge[b+1]-edge[b]),(edge[b+2]-x)/(edge[b+2]-edge[b+1])); if(v>0){ w.push([k,v]); sum+=v } } return w.map(([k,v])=>[k,v/(sum||1)]) }); return {n,win,bands,re:new Float32Array(n),im:new Float32Array(n)} })();
  /* How strong each pitch band is around sample `at`. */
  function hear(d,at,sr){ const {n,win,bands,re,im}=kit(sr), bits=Math.log2(n); im.fill(0);
    for(let i=0;i<n;i++){ let r=0; for(let b=0;b<bits;b++) r|=(i>>b&1)<<(bits-1-b); re[r]=(d[at-n/2+i]||0)*win[i] }
    for(let s=2;s<=n;s*=2){ const h=s/2, a=-2*Math.PI/s; for(let j=0;j<h;j++){ const c=Math.cos(a*j), e=Math.sin(a*j); for(let i=j;i<n;i+=s){ const x=re[i+h]*c-im[i+h]*e, y=re[i+h]*e+im[i+h]*c; re[i+h]=re[i]-x; im[i+h]=im[i]-y; re[i]+=x; im[i]+=y } } }
    return bands.map(w=>Math.log10(w.reduce((t,[k,v])=>t+v*(re[k]*re[k]+im[k]*im[k])/n,0)+1e-7)) }
  /* Five moments, 25 ms apart, and the loudest it has been, to four shares. */
  function shape(five,top){ const x=five.flatMap(b=>b.map(v=>Math.max(-4,Math.min(.6,v-top)))), I=B*C, h=[], z=[];
    for(let i=0;i<H;i++){ let s=0; for(let j=0;j<I;j++) s+=q[i*I+j]*x[j]; h.push(Math.tanh(s*f[i]+f[H+i])) }
    for(let i=0;i<4;i++){ let s=0; for(let j=0;j<H;j++) s+=q[H*I+i*H+j]*h[j]; z.push(Math.exp(s*f[2*H+i]+f[2*H+4+i])) }
    const t=z[0]+z[1]+z[2]+z[3]; return z.map(v=>v/t) }
  const QUIET=-3.4;
  /* A whole take: one answer every 25 ms, filled in piece by piece so a long take never holds up the page. */
  function read(d,sr){ const hop=sr/40, n=Math.floor(d.length/hop), F=[], out=[], at=i=>F[i]||=hear(d,Math.round((i+.5)*hop),sr); if(!n) return out;
    const some=[]; for(let i=0;i<n;i+=Math.max(1,Math.floor(n/200))) some.push(Math.max(...at(i))); const top=Math.max(QUIET,some.sort((a,b)=>a-b)[Math.floor(some.length*.95)]);
    const more=()=>{ const end=Math.min(n,out.length+400); for(let i=out.length;i<end;i++) { const w=shape([-3,-2,-1,0,1].map(k=>at(Math.max(0,Math.min(n-1,i+k)))),top); w.push(Math.max(...at(i))-top); out.push(w) } if(end<n) setTimeout(more); else out.plan=plan(out) }; more(); return out }
  /* The microphone, moment by moment. */
  function live(){ let five=[], top=QUIET; return (d,sr)=>{ const b=hear(d,d.length-kit(sr).n/2,sr), m=Math.max(...b); top=Math.max(QUIET,m>top?top+(m-top)*.5:top-.0015); five.push(b); while(five.length<C) five.unshift(b); if(five.length>C) five.shift(); const w=shape(five,top); w.push(m-top); return w } }
  /* A mouth does not twitch. From the shares, this picks the run of shapes that fits best when every change costs something, and drops any shorter than a real mouth could make.
     One number every 25 ms: 0 for shut, or shape (1 aah, 2 eee, 3 ooo) times 8, plus how far open, 1 to 4. */
  const wide = l => l>-.55?4:l>-.95?3:l>-1.4?2:1;
  function plan(rows){ const N=rows.length, COST=2.4, from=[], cost=[[0,0,0,0]], hush=rows.map(r=>r[4]<-1.9);
    for(let i=0;i<N;i++){ const c=[], b=[], a=cost[i], best=a.indexOf(Math.min(...a)); for(let k=0;k<4;k++){ const move=a[best]+COST<a[k]; b[k]=move?best:k; c[k]=(move?a[best]+COST:a[k])-Math.log(hush[i]?(k?.01:.97):Math.max(.02,rows[i][k])) } from.push(b); cost.push(c) }
    const s=[]; for(let i=N-1,k=cost[N]?.indexOf(Math.min(...cost[N]));i>=0;i--){ s[i]=k; k=from[i][k] }
    for(let i=0;i<N;){ let j=i; while(j<N&&s[j]===s[i]) j++; if(i&&j-i<(s[i]?3:2)) s.fill(s[i-1],i,j); i=j }
    return s.map((k,i)=>{ if(!k) return 0; let l=0,n=0; for(let q=i-1;q<=i+1;q++) if(rows[q]){ l+=rows[q][4]; n++ } return k*8+Math.max(k>1?2:1,wide(l/n)) }) }
  /* The same for the microphone, where nobody knows yet what comes next. It learns how loud the room is and stays shut for that. */
  function steady(){ let p=[1,0,0,0], room=null, k=0, since=0, l=-3; return w=>{ const m=w[4]; room=room===null?m:m<room?room+(m-room)*.3:room+.004; const speaking=m>-1.7&&m>room+.8; p=p.map((x,i)=>x+((speaking?w[i]:i?0:1)-x)*.42); l+=(m-l)*.4; since++;
    const best=p.indexOf(Math.max(...p)); if(best!==k&&(since>3&&p[best]>p[k]*1.35||!best&&!speaking&&since>1)){ k=best; since=0 } return k?k*8+Math.max(k>1?2:1,wide(l)):0 } }
  return {read,live,steady};
})();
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
/* T gives the page's own words in the language chosen at the foot of the page, and English where a list has a gap. */
const T = (s,v={}) => { const i=UI.en.indexOf(s), x=ui!=='en'&&i>-1&&UI[ui]?.[i]||s; return x.replace(/\{(\w)\}/g,(_,k)=>v[k]??'') };
const tr = (e,s,v) => { e.dataset.t=s; e.textContent=T(s,v); return e };
const label = s => tr(document.createElement('span'),s);
function retext(){ const d=document.documentElement; d.lang=ui; d.dir=Lang.rtl(ui)?'rtl':'ltr'; needFont(ui); for(const e of document.querySelectorAll('[data-t]')) e.textContent=T(e.dataset.t); for(const e of document.querySelectorAll('[data-tp]')){ e.placeholder=T(e.dataset.tp); e.setAttribute('aria-label',e.placeholder) } $('script').dataset.v='' }
/* Figtree has no dotted letters such as ẹ, ọ and ị, so Yoruba and Igbo get a face that does. */
let fonts=false; function needFont(c){ if(fonts||!['yo','ig'].includes(c)||window.recorderHost) return; fonts=true; const l=document.createElement('link'); l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&display=swap'; document.head.append(l) }
const mem = {get(k,d){try{return JSON.parse(localStorage.getItem('vr.'+k)) ?? d}catch{return d}}, set(k,v){try{localStorage.setItem('vr.'+k,JSON.stringify(v))}catch{}}};
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clock = s => { s=Math.max(0,Math.round(s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0') };

let ui = mem.get('ui','en'); if(!UI[ui]) ui='en';
/* Every dropdown on the page. The select stays as the pill and keeps the value; a button over it opens a list in the page's own look, which is a sheet from the bottom on a phone. */
const Menu = (() => {
  const all=[], small=matchMedia('(max-width:640px)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
  const veil=document.createElement('div'), box=document.createElement('div'); veil.id='veil'; box.id='menu'; veil.hidden=box.hidden=true;
  box.innerHTML='<h2></h2><input type="text" role="combobox" aria-expanded="true" aria-controls="menulist" autocomplete="off" spellcheck="false" enterkeyhint="done"><div id="menulist" role="listbox" tabindex="-1"></div><p></p>'; document.body.append(veil,box);
  const [head,find,list,none]=box.children; let at=null, rows=[], on=-1, typed='', typing;
  const plain = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const shown = () => rows.filter(r=>!r.hidden);
  function light(i,move=true){ const rs=shown(); on=rs.length?(i+rs.length)%rs.length:-1; const r=rs[on], p=list.firstChild; rows.forEach(x=>x.classList.toggle('at',x===r)); for(const e of [find,list]) r?e.setAttribute('aria-activedescendant',r.id):e.removeAttribute('aria-activedescendant');
    p.hidden=!r; if(!r) return; Object.assign(p.style,{width:r.offsetWidth+'px',height:r.offsetHeight+'px',translate:r.offsetLeft+'px '+r.offsetTop+'px'}); if(move) r.scrollIntoView({block:'nearest'}) }
  function place(){ if(!at) return; const v=window.visualViewport, H=v?.height||innerHeight, top=v?.offsetTop||0; box.classList.toggle('sheet',small.matches); veil.classList.toggle('dim',small.matches);
    if(small.matches){ Object.assign(box.style,{left:'8px',top:'auto',width:'auto',right:'8px',bottom:innerHeight-H-top+8+'px',maxHeight:Math.min(H*.72,560)+'px'}); return }
    const r=at.b.getBoundingClientRect(), w=Math.min(innerWidth-24,Math.max(r.width,at.find?320:248)), below=H-r.bottom-20, above=r.top-20, up=below<Math.min(300,box.scrollHeight)&&above>below;
    Object.assign(box.style,{right:'auto',width:w+'px',left:Math.max(12,Math.min(innerWidth-12-w,r.left+r.width/2-w/2))+'px',top:up?'auto':r.bottom+8+'px',bottom:up?innerHeight-r.top+8+'px':'auto',maxHeight:Math.min(400,up?above:below)+'px',transformOrigin:up?'50% 100%':'50% 0'}) }
  function open(m){ if(m.sel.disabled) return; if(at) shut(false); at=m; head.textContent=m.name(); find.value=''; find.hidden=!(m.find&&m.sel.length>12); find.placeholder=T(m.find||''); find.setAttribute('aria-label',find.placeholder); list.setAttribute('aria-label',m.name()); none.hidden=true; none.textContent=T('Nothing found'); box.dir=document.documentElement.dir;
    const p=document.createElement('span'); p.className='thumb'; rows=[...m.sel.options].map((o,i)=>{ const r=document.createElement('div'), t=document.createElement('span'), [a,b=o.dataset.en]=o.textContent.split('  ·  '); r.id='opt-'+i; r.setAttribute('role','option'); r.setAttribute('aria-selected',o.selected); r.dataset.v=o.value; r.key=plain(o.textContent+' '+(b||''));
      const pics=m.pics?.(o.value); if(pics?.length){ const s=document.createElement('span'); s.className='pics'; s.innerHTML=pics.slice(0,3).map(Face.of).join(''); r.append(s) }
      t.append(Object.assign(document.createElement('bdi'),{textContent:a})); if(b) t.append(Object.assign(document.createElement('small'),{textContent:b})); r.append(t); r.insertAdjacentHTML('beforeend','<svg viewBox="3 3 18 18" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>'); return r });
    list.replaceChildren(p,...rows); veil.hidden=box.hidden=false; m.b.setAttribute('aria-expanded',true); m.w.classList.add('open'); place(); p.style.transition='none'; list.scrollTop=0; const i=Math.max(0,m.sel.selectedIndex); light(i); rows[i]?.scrollIntoView({block:'center'}); fade(); p.offsetWidth; p.style.transition='';
    (find.hidden||small.matches?list:find).focus({preventScroll:true});
    if(!calm.matches) box.animate(small.matches?[{transform:'translateY(100%)'},{transform:'none'}]:[{opacity:0,transform:'scale(.94,.6)'},{opacity:1,offset:.3},{opacity:1,transform:'none'}],{duration:small.matches?340:380,easing:small.matches?'cubic-bezier(.2,.8,.2,1)':'linear(0,.18 7%,.61 18%,.92 30%,1.03 42%,1.02 55%,1)'}) }
  function shut(back=true){ if(!at) return; const m=at; at=null; veil.hidden=box.hidden=true; list.replaceChildren(); rows=[]; m.b.setAttribute('aria-expanded',false); m.w.classList.remove('open'); if(back) m.b.focus({preventScroll:true}) }
  function pick(r){ const m=at; if(!r||!m) return; const v=r.dataset.v, changed=m.sel.value!==v; shut(); if(changed){ m.sel.value=v; m.sel.dispatchEvent(new Event('change',{bubbles:true})) } sync() }
  list.onclick=e=>pick(e.target.closest('[role=option]')); list.onpointermove=e=>{ const r=e.target.closest('[role=option]'); if(r&&e.pointerType!=='touch'&&!r.classList.contains('at')) light(shown().indexOf(r),false) };
  veil.onclick=()=>shut(); const fade=()=>list.classList.toggle('more',list.scrollHeight-list.scrollTop-list.clientHeight>4); list.onscroll=fade;
  find.oninput=()=>{ const q=plain(find.value.trim()); rows.forEach(r=>r.hidden=!r.key.includes(q)); none.hidden=shown().length>0; const c=rows.findIndex(r=>!r.hidden&&r.getAttribute('aria-selected')==='true'); light(q?0:Math.max(0,c)); fade() };
  box.onkeydown=e=>{ e.stopPropagation(); const n=shown().length, go={ArrowDown:on+1,ArrowUp:on-1,PageDown:Math.min(n-1,on+7),PageUp:Math.max(0,on-7),...(e.target!==find&&{Home:0,End:n-1})}[e.key];
    if(go!==undefined){ e.preventDefault(); light(go) } else if(e.key==='Enter'||e.key===' '&&e.target!==find){ e.preventDefault(); pick(shown()[on]) } else if(e.key==='Escape'){ e.preventDefault(); shut() } else if(e.key==='Tab'){ e.preventDefault(); shut() }
    else if(e.target!==find&&e.key.length===1&&!e.ctrlKey&&!e.metaKey){ if(!find.hidden){ find.focus(); return } clearTimeout(typing); typed+=plain(e.key); typing=setTimeout(()=>typed='',700); const i=shown().findIndex(r=>r.key.startsWith(typed)); if(i>-1) light(i) } };
  addEventListener('resize',()=>{ if(at){ place(); light(on,false) } }); window.visualViewport?.addEventListener('resize',place); addEventListener('scroll',e=>{ if(at&&!small.matches&&!box.contains(e.target)) place() },true);
  function wrap(sel,o={}){ const w=document.createElement('span'), b=document.createElement('button'); w.className='sel'; b.type='button'; b.setAttribute('aria-haspopup','listbox'); b.setAttribute('aria-expanded',false); b.innerHTML='<svg viewBox="0 0 12 8"><path d="M1.500 1.500 6 6l4.500-4.500"/></svg>'; sel.before(w); w.append(b,sel); sel.tabIndex=-1; sel.setAttribute('aria-hidden',true);
    const m={sel,b,w,...o}; b.onclick=e=>{ e.preventDefault(); at?shut():open(m) }; b.onkeydown=e=>{ if(['ArrowDown','ArrowUp'].includes(e.key)){ e.preventDefault(); open(m) } }; all.push(m); new MutationObserver(sync).observe(sel,{attributes:true,attributeFilter:['disabled','hidden'],childList:true}); sync() }
  function sync(){ for(const m of all){ m.b.disabled=m.sel.disabled; const n=m.name()+': '+(m.sel.selectedOptions[0]?.textContent||''); if(m.b.getAttribute('aria-label')!==n) m.b.setAttribute('aria-label',n) } if(at&&(at.sel.disabled||!at.b.offsetWidth)) shut(false) }
  return {wrap,sync} })();
let scripts = [], given = [], freeLines = mem.get('free',[]), takes = [], sent = [];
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
const verb = n => { if(dest==='download'&&!forFigma&&n&&ui!=='en') return T('Download {n} recordings',{n}); const what = n ? ' '+n+(n>1?' recordings':' recording') : ''; return dest==='claude' ? 'Send'+what+' to Claude' : dest==='project' ? 'Save'+what+' to your project' : (forFigma ? 'Copy' : 'Download')+what+(forFigma ? ' for Figma' : '') };
/* A take keeps the voice chosen for it; the recording itself is never altered. */
const fxOf = t => Voice.changed(t?.fx) ? t.fx : null;
const stamp = t => { const f=fxOf(t); return t.id+(t.clean?'-clear':'')+(t.tight?'-tight':'')+(t.said?'-said'+code(t.said):'')+(t.fit&&goalOf(t)?'-fit'+goalOf(t):'')+(f ? '-'+[...JSON.stringify(Object.keys(Voice.PLAIN).map(k=>f[k]??Voice.PLAIN[k]))].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36) : '') };
const code = s => [...s].reduce((h,c)=>(h*31+c.codePointAt(0))>>>0,7).toString(36);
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
  scripts = dest==='download' ? [...linked,...own] : [...given,...own.filter(s=>s.of&&(s.of===FREE||given.some(g=>g.id===s.of)||own.some(o=>o.id===s.of)))];
  if(!scripts.some(s=>s.id===scriptId) && scriptId!==FREE){ if(!loaded) return; scriptId = scripts[0]?.id || FREE }
  if(isFree() && !freeLines.length) freeLines = [{id:uid(),text:''}];
  if(!line()) lineId = (lines().find(l=>!chosen(scriptId,l.id)&&!sentOf(scriptId,l.id)) || lines()[0])?.id;
  mem.set('script',scriptId); mem.set('line',lineId);
}

function draw(){
  settle();
  const opts = [...scripts.map(s=>[s.id,s.title||'Untitled script']),[FREE,T('Something else')]], sel = $('script');
  if(sel.dataset.v !== JSON.stringify(opts)){ sel.replaceChildren(...opts.map(([v,t])=>new Option(t,v))); sel.dataset.v = JSON.stringify(opts) }
  sel.value = scriptId; sel.disabled = busy();
  $('write').hidden = dest!=='download'&&!own.some(s=>s.id===scriptId) || forFigma; $('script').hidden = !scripts.length; $('pick').hidden = !scripts.length && $('write').hidden;
  $('write').textContent = T(own.some(s=>s.id===scriptId) ? 'Edit script' : 'Write a script'); $('write').disabled = busy();
  $('paper').hidden = !writing; for(const id of ['stage','bar']) $(id).hidden = !!writing; if(writing) $('pick').hidden=true;
  const L = line(), all = lines(), i = all.indexOf(L), t = L && chosen(scriptId,L.id), s = L && sentOf(scriptId,L.id);
  const live = mode==='live';
  $('stage').className = live ? 'live' : '';
  $('where').textContent = live ? T('Recording') : mode==='paused' ? T('Paused') : isFree() ? '' : L ? (L.character?L.character+' · ':'')+T('Line {i} of {n}',{i:i+1,n:all.length}) : '';
  const fresh = !t&&!s&&mode!=='live'&&mode!=='paused'&&mode!=='saving', named = isFree()&&!!(t||L?.text);
  $('words').hidden = named; $('title').hidden = !named; $('stage').classList.toggle('fresh',fresh); $('stage').classList.toggle('on',mode!=='idle');
  say(L,t||s); $('words').className = L?.text?.length>80 ? 'long' : '';
  if(isFree() && document.activeElement!==$('name')) $('name').value = L?.text || '';
  $('note').textContent = notes[lineId] || notes.all || tooLong(t) || '';
  acts(L,t,s);
  const ts = L ? takesOf(scriptId,L.id) : [];
  $('takes').replaceChildren();
  if(t && mode==='idle' && ts.length>1){ const g = document.createElement('div'); g.className='seg'; g.setAttribute('role','group'); g.setAttribute('aria-label','Choose which take to use'); g.innerHTML='<span class="thumb"></span>';
    ts.forEach((x,n)=>{ const b = document.createElement('button'); b.textContent=T('Take {n}',{n:n+1}); b.setAttribute('aria-pressed',x===t); b.disabled = sending;
      b.onclick=()=>{ choice[key(scriptId,lineId)]=x.id; mem.set('choice',choice); quiet(); draw() }; g.append(b) }); $('takes').append(g); slide(g) }
  $('del').disabled = !t || isSent(t) || busy(); $('start').hidden = !fresh; $('swap').disabled = busy(); mics(fresh||!!notes[lineId]);
  list(all); drawWho(L,t,s,fresh);
  $('file').disabled = busy() || !L;
  const n = unsent().length;
  $('send').disabled = !n || busy();
  $('send').textContent = sending || verb(n); $('send').hidden = !n && !sending;
  drawSide(t,all); drawFx(t); drawClean(t); drawEdit(t); drawTongue(t);
  if(!live) $('stage').style.removeProperty('--lv');
  $('seek').hidden = mode!=='idle' || !(t||s);
  paint(); time(); Menu.sync();
}

/* The white pill behind the chosen option slides to it. */
const slide = g => { const on=g.querySelector('[aria-pressed=true],[aria-selected=true]'), p=g.querySelector('.thumb'); if(on&&on.offsetWidth) Object.assign(p.style,{width:on.offsetWidth+'px',height:on.offsetHeight+'px',translate:on.offsetLeft+'px '+on.offsetTop+'px'}) };
const NAMES = {child:'Child',narrator:'Narrator',story:'Storyteller',radio:'Radio host',podcast:'Podcast',promo:'Promo',trailer:'Movie trailer',stadium:'Stadium',cartoon:'Cartoon',giant:'Giant',whisper:'Whisper',phone:'Phone call',megaphone:'Megaphone',mine:'My voice',woman:'Woman',man:'Man',oldwoman:'Old woman',oldman:'Old man',robot:'Robot',tune:'Auto-tune'};
const ENDS = {speed:['Slower','Faster'],bass:['Thin','Full'],bright:['Soft','Crisp'],tune:['Natural','Robotic']};
const KNOBS = [['pitch','Pitch',-12,12,1],['size','Depth',-10,10,1],['bass','Bass',-6,12,1],['bright','Brightness',-10,10,1],['tune','Tuning',0,100,10],['speed','Speed',-10,10,1]];
let knobTimer;
/* The voices in three groups, with your own voice first. */
const KINDS = {'':['mine'],People:['woman','man','child','oldwoman','oldman'],Marketing:['narrator','story','radio','podcast','promo','trailer','stadium'],Characters:['robot','tune','cartoon','giant','whisper','phone','megaphone']};
$('fx').append(...Object.entries(KINDS).map(([k,vs])=>{ const s=document.createElement('section'), g=document.createElement('div'); if(k){ const h=document.createElement('h2'); tr(h,k); s.append(h) }
  g.setAttribute('role','group'); g.setAttribute('aria-label',k||'Your own voice'); g.append(...vs.map(v=>{ const b=document.createElement('button'); b.innerHTML=Face.of(v); b.append(label(NAMES[v])); b.dataset.v=v; b.onclick=()=>setFx({voice:v}); return b })); if(!k){ const c=document.createElement('button'); c.id='reface'; tr(c,'Change face'); c.onclick=()=>{ asking=true; quiet(); setFx({voice:'mine'},true) }; g.append(c) } s.append(g); return s }));
/* One panel, up to three tabs. A script opens on its lines, anything else on the voices. */
let tab = {script:'lines',free:'voice'};
const TABS = {lines:['Lines','script_'],voice:['Voice','fx'],edit:['Edit','change'],words:['Words','tongue']};
$('tabs').append(...Object.entries(TABS).map(([k,[n,id]])=>{ const b=document.createElement('button'); tr(b,n); b.dataset.k=k; b.id='tab-'+k; b.setAttribute('role','tab'); b.setAttribute('aria-controls',id); $(id).setAttribute('role','tabpanel'); $(id).setAttribute('aria-labelledby',b.id); b.onclick=()=>pickTab(k); return b }));
function pickTab(k){ tab[isFree()?'free':'script']=k; draw(); $('panel').scrollTop=0 }
$('tabs').onkeydown=e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key], bs=[...$('tabs').querySelectorAll('button:not([hidden])')], i=bs.indexOf(document.activeElement); if(!d||i<0) return; e.preventDefault(); const b=bs[(i+d+bs.length)%bs.length]; pickTab(b.dataset.k); b.focus() };
function drawSide(t,all){ const can={lines:all.length>1,voice:!!t,edit:!!t,words:!forFigma&&(isFree()?!!t&&(canWrite()||!!t.said):!!t||all.length>0)}, ks=Object.keys(can).filter(k=>can[k]); let on=tab[isFree()?'free':'script']; if(!can[on]) on=ks[0];
  $('side').hidden=!ks.length||!!writing; $('tabs').hidden=ks.length<2; $('desk').classList.toggle('wide',ks.length>0&&!writing); $('panel').inert=mode!=='idle';
  for(const b of $('tabs').querySelectorAll('button')){ b.hidden=!can[b.dataset.k]; b.disabled=mode!=='idle'; b.setAttribute('aria-selected',b.dataset.k===on); b.tabIndex=b.dataset.k===on?0:-1 }
  for(const k in TABS) $(TABS[k][1]).hidden=k!==on; slide($('tabs')) }
$('del').innerHTML=ICON.bin; $('del').append(label('Delete take')); $('del').onclick=()=>remove(); $('swap').onclick=()=>$('file').click();
$('knobs').append(...KNOBS.map(([k,n,lo,hi,step])=>{ const l=document.createElement('label'); l.innerHTML='<span></span><output></output><input type="range"><small></small><small></small>'; tr(l.children[0],n); const w=ENDS[k]; if(w){ tr(l.children[3],w[0]); tr(l.children[4],w[1]) } else { l.children[4].remove(); l.children[3].remove() }
  Object.assign(l.children[2],{min:lo,max:hi,step}); l.children[2].dataset.k=k;
  l.children[2].oninput=e=>{ show(l,+e.target.value); clearTimeout(knobTimer) }; l.children[2].onchange=e=>{ const v=+e.target.value; knobTimer=setTimeout(()=>setFx({[k]:v}),150) }; return l }));
const show = (l,v) => { l.children[1].textContent = l.children[2].min<0&&v>0 ? '+'+v : v };
/* Pitch and size sit on the pad: up is higher, right is bigger. The two sliders are still there underneath for the keyboard and for screen readers. */
{ const pad=$('pad'), ls=[...$('knobs').children], [pi,si]=['pitch','size'].map(k=>ls.find(l=>l.children[2].dataset.k===k).children[2]); for(const [i,n] of [[pi,'Pitch'],[si,'Depth']]){ i.parentNode.hidden=true; i.setAttribute('aria-label',T(n)); pad.append(i) }
  pad.append(pad.querySelector('.who')); const frac=i=>(+i.value-i.min)/(i.max-i.min)*2-1, place=()=>{ const w=pad.clientWidth/2-62, h=pad.clientHeight/2-46, f=pad.lastElementChild.style; f.setProperty('--px',frac(si)*w+'px'); f.setProperty('--py',-frac(pi)*h+'px'); f.setProperty('--ps',(1+frac(si)*.28).toFixed(2)) };
  pad.place=place; for(const i of [pi,si]) i.oninput=place; let from;
  pad.onpointerdown=e=>{ if(pi.disabled) return; const w=pad.lastElementChild.getBoundingClientRect(), b=pad.getBoundingClientRect(), on=Math.hypot(e.clientX-w.left-w.width/2,e.clientY-w.top-w.height/2)<w.width*.6; from={dx:on?e.clientX-w.left-w.width/2:0,dy:on?e.clientY-w.top-w.height/2:0}; pad.setPointerCapture(e.pointerId); pad.classList.add('held'); pad.onpointermove(e) };
  pad.onpointermove=e=>{ if(!from) return; const b=pad.getBoundingClientRect(), x=(e.clientX-from.dx-b.left-b.width/2)/(b.width/2-62), y=-(e.clientY-from.dy-b.top-b.height/2)/(b.height/2-46), c=v=>Math.max(-1,Math.min(1,v)); si.value=Math.round(c(x)*si.max); pi.value=Math.round(c(y)*pi.max); place() };
  pad.onpointerup=pad.onpointercancel=()=>{ if(!from) return; from=null; pad.classList.remove('held'); place(); setFx({pitch:+pi.value,size:+si.value}) } }
$('reset').onclick=()=>setFx(Voice.PLAIN);
function drawFx(t){ if(!t) return; const f={...Voice.PLAIN,...t.fx};
  $('reface').hidden=f.voice!=='mine'||Face.mine()===null; for(const b of $('fx').querySelectorAll('[data-v]')){ b.setAttribute('aria-pressed',b.dataset.v===f.voice); b.disabled=!!sending }
  for(const l of [...$('knobs').children,...['pitch','size'].map(k=>({children:[0,{},$('pad').querySelector('[data-k='+k+']')]}))]){ const i=l.children[2]; if(!i) continue; if(i!==document.activeElement||+i.value===f[i.dataset.k]||!t.fx) i.value=f[i.dataset.k]; i.disabled=!!sending; show(l,+i.value) }
  $('pad').place(); $('reset').disabled=!!sending||!KNOBS.some(([k])=>f[k]!==Voice.PLAIN[k]) }
/* Noise removal is on for new recordings and off for added files, which may be music. The recording itself is kept as it was, so it can be switched either way. */
function drawClean(t){ const b=$('clean'); b.disabled=busy()||working; b.setAttribute('aria-checked',t?!!t.clean:mem.get('clean',true)) }
$('clean').onclick=async()=>{ const t=chosen(scriptId,lineId), on=$('clean').getAttribute('aria-checked')!=='true'; if(!t||t.source!=='file') mem.set('clean',on); if(!t) return draw();
  t.clean=on; t.noisy=!on; $('said').textContent=''; $('tell').hidden=true; quiet(); draw(); idb('put',t); await play() };
/* Tighten pauses closes long gaps. Fit to length shows only when a line has a time and the take runs past it. Both leave the recording as it was. */
const spanOf = t => made?.id===stamp(t) ? made.length : (t.span||t.duration)/Voice.pace(t.fx);
function tooLong(t){ const goal=t&&mode==='idle'&&!working&&goalOf(t), s=goal&&spanOf(t); if(!goal||!over(s,goal)) return ''; const n=v=>+v.toFixed(1)+' s', head=ui==='en'?'This take is '+n(s)+' and the line has '+n(goal)+'.':T('This take is {a} s and the line has {b} s.',{a:+s.toFixed(1),b:goal});
  return s/(t.fit&&made?.id===stamp(t)?1:Edit.GENTLE)>goal*1.02+.05 ? head+(ui!=='en'?'':t.tight?' Record it again, a little faster or with fewer words.':' Tighten the pauses, or read it a little faster.') : head }
function drawEdit(t){ const goal=t?goalOf(t):0; for(const [id,on,hide] of [['tight',t?.tight,false],['fit',t?.fit,!goal]]){ const b=$(id); b.hidden=hide; b.disabled=!!sending||working; b.setAttribute('aria-checked',!!on) } $('fit').firstChild.textContent=T('Fit to {n} s',{n:goal});
  /* When a take runs past its time, the next thing that would help is offered right under the message. */
  const next=tooLong(t)&&$('note').textContent===tooLong(t)&&(!t.tight?'tight':!t.fit?'fit':''); $('fix').hidden=!next; if(next){ $('fix').textContent=next==='tight'?T('Tighten pauses'):T('Fit to {n} s',{n:goal}); $('fix').onclick=()=>$(next).click() } }
for(const id of ['tight','fit']) $(id).onclick=async()=>{ const t=chosen(scriptId,lineId); if(!t||busy()||working) return; t[id]=!t[id]; if(t.source!=='file') mem.set(id,t[id]); $('said').textContent=''; $('tell').hidden=true; quiet(); draw(); idb('put',t); await play() };

/* A character keeps one voice through the whole script: change it on one line and every line they say follows. */
const voiceOf = n => { n=String(n||'').trim().toLowerCase(); return Voice.VOICES[n] ? n : Object.keys(NAMES).find(k=>NAMES[k].toLowerCase()===n) };
const partOf = (s,l) => { const c=l?.character, v=voiceOf(l?.voice||(c&&s?.cast?.[c])); return (c&&cast[s.id+'~'+c]) || (v&&{...Voice.PLAIN,voice:v}) || null };
/* The face of whoever is speaking: the voice of the take, or before there is one, the voice this character will have. */
const faceAt = (sid,l) => { const t=chosen(sid,l.id); return (t?t.fx?.voice:partOf(scripts.find(s=>s.id===sid),l)?.voice)||'mine' };
const setFace = (box,v) => { const p=Face.person(v)?.who||'', k=v+' '+p; if(box.dataset.k===k) return; box.dataset.k=k; box.dataset.f=v; box.innerHTML=Face.of(v); Life.fresh() };
/* Nobody is given a face by guessing. The first time a take plays in a person's own voice, the page asks. */
let asking=false;
function drawWho(L,t,s,fresh){ const v=L?faceAt(scriptId,L):'mine', w=$('who'), ask=mode==='idle'&&audio.paused&&!working&&!!L&&!!t&&v==='mine'&&(asking||Face.mine()===null)&&Face.choices().length>0; $('ask').hidden=!ask; w.hidden=!L||fresh&&v==='mine'||ask; const was=w.dataset.k; setFace(w,v); if(was&&was!==w.dataset.k&&!w.hidden) Life.greet(w.firstChild); setFace($('pad').lastElementChild,v); if(mode!=='live'&&audio.paused) Life.hush() }
$('ask').lastElementChild.append(...[...Face.choices(),'none'].map(k=>{ const b=document.createElement('button'); b.innerHTML=Face.of(k); b.setAttribute('aria-label',k==='none'?T('No face'):T('Face {n}',{n:Face.choices().indexOf(k)+1})); if(k==='none') b.append(label('No face')); b.onclick=()=>{ mem.set('me',k); asking=false; for(const f of $('fx').querySelectorAll('[data-v=mine]')) f.firstChild.outerHTML=Face.of('mine'); draw(); $('acts').querySelector('.main')?.focus() }; return b }));
/* The man has a line of his own. Before there is a take to play, a press on him says hello, and his lips follow it. */
const hello=(()=>{ let greet=null; const quiet=()=>{ const n=greet?.node; greet=null; if(n){ n.onended=null; try{ n.stop() }catch{} } n&&Life.hush() };
return async()=>{ if(greet) return quiet(); const me=greet={}, x=new AudioContext(); try{ const b=await x.decodeAudioData(await (await fetch(new URL(Life.store+'hello.mp3',document.baseURI))).arrayBuffer()), rows=Lips.read(b.getChannelData(0),b.sampleRate); while(!rows.plan) await new Promise(r=>setTimeout(r,20)); if(greet!==me) return x.close();
  const n=me.node=x.createBufferSource(), t0=x.currentTime; n.buffer=b; n.connect(x.destination); n.onended=()=>{ quiet(); x.close().catch(()=>{}) }; n.start(); const go=()=>{ if(greet!==me) return x.close().catch(()=>{}); if(mode!=='idle'||!audio.paused) return quiet(); Life.say(rows.plan[Math.floor((x.currentTime-t0)*40+1.5)]||0); requestAnimationFrame(go) }; go() }catch{ if(greet===me) greet=null } }; })();
$('who').onclick=()=>{ if(mode!=='idle') return; if(current()) play(); else if(Life.store&&$('who').querySelector('[data-w=man]')) hello() };
/* The faces are alive. One loop moves every face in view: they breathe, look round, blink and turn to the pointer, and now and then one of them does something, like dropping into a hole and popping back out. Whoever is speaking stops playing about and speaks. */
const still = matchMedia('(prefers-reduced-motion:reduce)');
const Life = (() => {
  /* The mouth goes from shape to shape through the pictures in between: 0 to 2 are the full shapes, then three steps for shut to aah, shut to eee, shut to ooo, aah to eee, aah to ooo and eee to ooo. */
  let X=1, L=0, queue=[], want=0, talking=false, left=0;
  const cell=()=>L?L>3?X-1:X*3+L-1:-1, cross=(a,b)=>{ const o=a<b?[0,1,2]:[2,1,0], base={12:12,13:15,23:18}[Math.min(a,b)*10+Math.max(a,b)]; return o.map(i=>base+i) };
  let now=-1; const step=()=>{ const Y=want>>3, l=want&7; if(queue.length){ now=queue.shift(); if(queue.length||!L) return } else if(!want){ if(L) L-- } else if(Y===X) L+=Math.sign(l-L); else if(L>2&&l>2){ queue=cross(X,Y); X=Y; L=4; now=queue.shift(); return } else if(L>1) L--; else { X=Y; L=1 } now=cell() };
  const R=Math.random, TAU=2*Math.PI, ease=u=>u<.5?2*u*u:1-2*(1-u)*(1-u), bump=u=>Math.sin(Math.PI*Math.min(1,Math.max(0,u))), at=(u,a,b)=>ease(Math.min(1,Math.max(0,(u-a)/(b-a))));
  /* What a face can do. u runs from 0 to 1, and p is the pose: x y (share of the tile), turn, nod, tilt (degrees), size, smile (0 to 3), eyes (0 open, 1 shut, 2 wink). */
  const ACTS = {
    spin:[1700,(u,p)=>{ p.round=ease(u)*360; p.y-=bump(u)*4; p.smile=u>.8?3:0 }],
    peek:[3600,(u,p)=>{ const out=at(u,0,.2)-at(u,.32,.5), in2=at(u,.32,.5)*(1-at(u,.78,1)); p.x+=out*125; p.tilt+=u>.3?-16*in2:0; p.x+=in2*24; p.y+=in2*10; p.smile=u>.4?3:0; if(u>.55&&u<.64) p.eyes=2 }],
    wink:[1300,(u,p)=>{ p.smile=Math.round(3*bump(u*1.05)); p.tilt+=8*bump(u); if(u>.35&&u<.6) p.eyes=2 }],
    nod:[1200,(u,p)=>{ p.nod+=Math.sin(u*TAU*2)*12*bump(u); p.y+=Math.sin(u*TAU*2)*2*bump(u) }],
    shake:[1200,(u,p)=>{ p.turn+=Math.sin(u*TAU*2.5)*24*bump(u) }],
    hop:[900,(u,p)=>{ p.y-=Math.abs(Math.sin(u*TAU))*11*(1-u*.4); p.size*=1+.03*Math.sin(u*TAU*2); p.smile=2 }],
    look:[2200,(u,p)=>{ p.turn+=Math.sin(u*TAU)*26*bump(u); p.nod-=4*bump(u) }],
    hello:[1500,(u,p)=>{ p.y-=8*bump(Math.min(1,u*1.2)); p.size*=1+.08*bump(u); p.tilt+=Math.sin(u*TAU*1.5)*5*bump(u); p.smile=3; if(u>.4&&u<.55) p.eyes=2 }]};
  /* The same people as live 3D models, for the face that speaks and the one you point at. The code and the people are fetched only then. Without them, or without 3D, the pictures stay. */
  const store=window.recorderPeople||{at:/\.(github\.io|pages\.dev)$/.test(location.hostname)?'people/':location.protocol==='chrome-extension:'?'':'https://benard420.github.io/na-my-voice/people/'};
  let stage=store.at?null:false, asked=false; const real=(a,t)=>{ const big=a.b>110, n=a.real&&!a.f.closest('.pics')&&(big||a.on&&a.b>60||a.hover&&t-a.since>220)&&a.real; if(!n||stage===false) return null; if(!stage){ if(!asked){ asked=true; import(new URL(store.at+'people.js',document.baseURI).href).then(m=>{ m.setup({data:store.data,calm:still.matches}); stage=m },()=>{ stage=false }) } return null } const w=stage.want(n); return w.ready?n:null };
  const AS={hello:'wave',spin:'laugh',hop:'wink',peek:'corner',shake:'doubt'};
  let pull=null; const reach=(b,x,y)=>{ const r=b.canvas.getBoundingClientRect(); return [(x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2] };
  /* One person, on every tile that shows them. They look at you, their skin gives under the pointer, and their mouth takes the shape of the sound. */
  function live(a,group,t,on,near){ const dt=Math.min(.06,(t-(a.seen||t-16))/1000), act=group.find(b=>b.act)?.act, busy=on||act||pull?.a===a||near>.05||group.some(b=>b.hover)||stage.busy(a.real); if(!busy&&dt<.03&&a.shown) return; /* half as often when nothing happens */ for(const b of group){ b.seen=t; b.act=null }
    const ds=Math.min(2,devicePixelRatio||1), cs=group.map(b=>{ let c=b.canvas; if(!c){ c=b.canvas=document.createElement('canvas'); c.className='live3d'; b.f.querySelector('.well').append(c) } const w=Math.round(b.b*1.3*ds); if(c.width!==w) c.width=c.height=w; return c });
    if(act) stage.play(a.real,AS[act.name]||act.name); else if(!a.shown&&a.b>110&&!on&&!a.met){ a.met=true; stage.play(a.real,'corner') }
    const mine=pull?.a===a, hover=!mine&&a.hover&&a.shown&&a.b>110; if(mine) stage.skin.drag(a.real,...reach(a,px,py)); else if(a.b>110&&a.shown){ const skin=stage.skin.hover(a.real,...(hover?reach(a,px,py):[])); if(a.skin!==skin) a.f.classList.toggle('skin',a.skin=skin) }
    const go=v=>Math.max(-1,Math.min(1,v)); if(stage.draw(a.real,dt,{look:[go((px-a.cx)/260),go((a.cy-py)/260)],care:near,hover:a.hover||group.some(b=>b.hover),talking:on,code:on?want:0,dy:mine?go((pull.y-py)/90):0},cs)) for(const b of group) if(!b.shown){ b.shown=true; b.f.classList.add('real') } }
  const let_go=()=>{ if(!pull) return; stage.skin.free(pull.a.real); pull.a.f.classList.remove('pull'); pull=null };
  addEventListener('pointerdown',e=>{ const f=e.target.closest?.('#who')?.querySelector('.face.real'), a=f&&life(f); if(!a||e.button||!stage) return; if(stage.skin.hold(a.real,...reach(a,e.clientX,e.clientY))){ pull={a,id:e.pointerId,x:e.clientX,y:e.clientY,far:false}; f.classList.add('pull') } },{passive:true});
  addEventListener('pointermove',e=>{ if(pull&&e.pointerId===pull.id&&Math.hypot(e.clientX-pull.x,e.clientY-pull.y)>7) pull.far=true },{passive:true});
  /* A pull is not a press: letting go of a cheek never starts the sound. */
  let pulled=0; for(const k of ['pointerup','pointercancel']) addEventListener(k,e=>{ if(!pull||e.pointerId!==pull.id) return; if(pull.far) pulled=performance.now(); let_go() }); addEventListener('click',e=>{ if(performance.now()-pulled<60&&e.target.closest?.('#who')){ e.stopPropagation(); e.preventDefault() } },true);
  const lives=new WeakMap(); let faces=[], seen=0, px=-1e4, py=-1e4, moved=0, turn=0;
  const life=f=>{ let a=lives.get(f); if(!a){ a={f,s:R()*100,real:Face.person(f.dataset.f)?.real,next:performance.now()+1500+R()*9000,blink:performance.now()+R()*5000,act:null,hover:false,did:0,turns:Face.person(f.dataset.f)?.turns,talks:Face.person(f.dataset.f)?.talks,fig:f.querySelector('.fig'),body:f.querySelector('.body'),mouth:f.querySelector('.mouth'),eyes:f.querySelector('.eyes')}; lives.set(f,a) } return a };
  const start=(a,name)=>{ if(!a.fig||still.matches) return; if(name==='spin'&&!a.turns||name==='peek'&&!a.shown) name='look'; /* a flat picture never leaves its tile */ a.act={name,t:performance.now()} };
  const chosenOnes='#who .face,#fx [aria-pressed=true] .face,#lines [aria-current=true] .face,#pad .face';
  function find(t){ seen=t; faces=[...document.querySelectorAll('.face')].filter(f=>{ if(!f.offsetWidth) return false; const b=f.getBoundingClientRect(); const a=life(f); a.cx=b.left+b.width/2; a.cy=b.top+b.height/2; a.b=b.width; return b.bottom>-20&&b.top<innerHeight+20 }).map(life); for(const a of faces) a.on=a.f.matches(chosenOnes) }
  const put=(a,k,e,prop,v)=>{ if(a[k]!==v){ a[k]=v; prop.startsWith('--')?e.style.setProperty(prop,v):e.style[prop]=v } };
  function loop(t){ requestAnimationFrame(loop); if(t-seen>400) find(t); left=Math.min(100,left+t-(loop.t||t)); loop.t=t; while(left>=16){ step(); left-=16 }
    const groups=new Map(); for(const a of faces){ const n=real(a,t); if(n) groups.has(n)?groups.get(n).push(a):groups.set(n,[a]); else if(a.shown){ if(pull?.a===a) let_go(); a.shown=false; a.f.classList.remove('real'); a.canvas.remove(); a.canvas=null } }
    for(const g of groups.values()){ g.sort((a,b)=>b.b-a.b); const a=g[0], lead=g.find(b=>b.hover)||a, d=Math.hypot(px-lead.cx,py-lead.cy), near=t-moved<3000?Math.min(1,Math.max(0,1.5-d/600)):0; live(a,g,t,talking&&g.some(b=>b.on),near) }
    for(const a of faces){ const on=talking&&a.on; if(a.was!==on){ a.was=on; a.f.classList.toggle('talk',on) } if(a.shown) continue; if(!a.fig){ put(a,'h',a.f,'--h',on?(L/4*(.8+.2*Math.sin(t/60))).toFixed(2):'0'); continue }
      const calm=still.matches, s=a.s+t/1000, p={x:0,y:0,turn:0,nod:0,tilt:0,size:1,smile:0,eyes:0,round:0};
      if(!calm){ const k=on?.45:1; p.y=Math.sin(s*2.1)*1.5*k; p.turn=(Math.sin(s*.62)*13+Math.sin(s*.27)*6)*k; p.tilt=Math.sin(s*.83)*2.4*k; p.nod=Math.sin(s*1.1)*3*k; if(on){ p.y+=L*.35; p.nod-=L*.8 }
        const dx=px-a.cx, dy=py-a.cy, d=Math.hypot(dx,dy), near=t-moved<3000?Math.min(1,Math.max(0,1.5-d/600)):0; p.turn+=(dx/(d||1)*20*Math.min(1,d/60)-p.turn)*near*.8; p.nod+=(-dy/(d||1)*12*Math.min(1,d/60)-p.nod)*near*.8;
        if(a.act){ const [ms,go]=ACTS[a.act.name], u=(t-a.act.t)/ms; if(u>=1||on&&a.act.name!=='hello'){ a.act=null; a.next=t+6000+R()*12000 } else go(Math.max(0,u),p) } else if(a.hover) { p.smile=3; p.y-=4; p.size*=1.05 }
        else if(!on&&t>a.next&&t>turn&&near<.3){ turn=t+900; start(a,['peek','spin','wink','nod','look','hop','shake','peek','spin'][Math.floor(R()*9)]) }
        if(t>a.blink){ if(t>a.blink+130) a.blink=t+2200+R()*4200; else if(!p.eyes) p.eyes=1 } }
      /* Nothing snaps: the head eases to each new pose. */
      const q0=a.p||(a.p={...p}), f=calm?1:1-Math.pow(.72,Math.min(4,(t-(a.t||t))/16)); a.t=t; for(const k of ['x','y','turn','nod','tilt','size']){ q0[k]+=(p[k]-q0[k])*f; p[k]=q0[k] }
      let v=0, flip=1; if(p.round&&p.round<360){ const q=Math.round(p.round/45)%8, over=p.round-Math.round(p.round/45)*45; v=q>4?8-q:q; flip=q>4?-1:1; p.turn=over*.7*flip }
      put(a,'pose',a.fig,'transform',`perspective(${Math.round(a.b*3)}px) translate(${p.x.toFixed(1)}%,${p.y.toFixed(1)}%) scale(${(p.size*flip).toFixed(3)},${p.size.toFixed(3)}) rotateY(${p.turn.toFixed(1)}deg) rotateX(${p.nod.toFixed(1)}deg) rotateZ(${p.tilt.toFixed(1)}deg)`);
      put(a,'v',a.body,'--v',v); const c=v||!a.talks?-1:on?now:p.smile?p.smile+5:-1; put(a,'mo',a.mouth,'opacity',c<0?'0':'1'); if(c>-1) put(a,'c',a.mouth,'--c',c); put(a,'eo',a.eyes,'opacity',p.eyes&&!v?'1':'0'); if(p.eyes) put(a,'ec',a.eyes,'clipPath',p.eyes===2?'inset(0 50% 0 0)':'none') } }
  requestAnimationFrame(loop);
  addEventListener('pointermove',e=>{ px=e.clientX; py=e.clientY; moved=performance.now() },{passive:true}); addEventListener('pointerdown',e=>{ px=e.clientX; py=e.clientY; moved=performance.now() },{passive:true});
  /* Point at a face and it plays with you, with something different each time. */
  addEventListener('pointerover',e=>{ if(e.pointerType==='touch') return; const f=e.target.closest?.('#fx button,#who,#ask button,#lines button')?.querySelector('.face'); for(const a of faces) if(a.hover&&a.f!==f) a.hover=false; if(!f) return; const a=life(f); if(a.hover) return; a.hover=true; a.since=performance.now(); if(!a.act) start(a,['hello','spin','hop','peek'][a.did++%4]) });
  return {store:store.at,fresh:()=>{ seen=-1e4 }, say:w=>{ want=w; talking=true }, hush:()=>{ want=0; talking=false }, greet:f=>{ if(f) start(life(f),'hello') }, do:(f,n)=>start(life(f),n), mouth:()=>({cell:now,want})} })();

/* The words on the stage. While a take plays, the word being said turns red. */
let shown='', marks=[];
const heard = w => /[\p{L}\p{N}]/u.test(w);
function say(L,t){ const free=isFree(), lang=free?ui:scriptOf(scriptId)?.lang||langs()[scriptId]||''; $('from').hidden=free||!L?.from; $('from').textContent=L?.from||''; if(lang) $('words').lang=lang; else $('words').removeAttribute('lang'); $('words').dir='auto'; needFont(lang); const text=free?T('What do you want to say?'):L?L.text:loaded?'':'Loading your script'; if(shown===text) return; shown=text; marks=[]; const box=document.createElement('span'); box.append(...text.split(/(\s+)/).flatMap(w=>heard(w)?Edit.split(w):[w]).map(w=>{ if(!heard(w)) return w; const e=document.createElement('span'); e.textContent=w; marks.push(e); return e })); $('words').replaceChildren(box) }
function follow(){ const t=current(), ws=t&&(t.buf?made?.id===stamp(t)&&made.words:t.words), now=ws&&audioFor&&(audio.currentTime>0||!audio.paused)?ws.findLastIndex(w=>w.start<=audio.currentTime+.04):-1; marks.forEach((e,i)=>e.classList.toggle('now',i===now)) }

/* The Words tab: write down what was said in the language it was said in, and turn a script or a recording into another language. */
let hearing=null, turning=null, reading=null, askFor=null, wants=null;          // wants: the language to read the translation aloud in, once there is one
const langs = () => mem.get('langs',{});
const scriptOf = id => scripts.find(s=>s.id===id);
const langOf = t => isFree() ? t?.lang||mem.get('lang','en') : scriptOf(scriptId)?.lang||langs()[scriptId]||'en';
const heardIn = t => t?.said ?? (t&&lineOf(t)?.text);          // the words of a take: what was really said, or else its line
const canHear = () => dest!=='claude' && !host.ready && !forFigma && location.protocol!=='chrome-extension:' && typeof Worker==='function';
// Writing down needs a library that sits beside the page. Ask once if it is there, and offer the button only then.
let pen=null; const canWrite = () => { if(pen===null&&canHear()){ pen=false; fetch(Lang.from+'transformers.web.min.js',{method:'HEAD'}).then(r=>{ pen=r.ok; if(pen) draw() },()=>{}) } return !!pen&&canHear() };
const pickLang = (sel,v,skip) => { const k=skip||'all'; if(sel.dataset.k!==k){ sel.dataset.k=k; sel.replaceChildren(...Object.keys(Lang.ALL).filter(c=>c!==skip).map(c=>new Option(Lang.own(c)+(Lang.own(c)===Lang.english(c)?'':'  ·  '+Lang.english(c)),c))) } sel.value=v };
function drawTongue(t){ const c=langOf(t), e=canWrite()?Lang.ear(c):null, able=!!t&&canHear(); pickLang($('spoken'),c); $('spoken').disabled=!!hearing||!!turning||!!reading||busy();
  let to=mem.get('into',c==='en'?'fr':'en'); if(to===c) to=c==='en'?'fr':'en'; pickLang($('target'),to,c);
  $('hear').hidden=!able||!e||e.tooBig; tr($('hear'),hearing?'Cancel':t?.said==null?'Write down the words':'Write them down again'); $('hear').disabled=busy()||working||!!turning||!!wants||!!reading;
  const p=$('hearing'); if(!able) p.textContent=''; else if(!hearing&&!p.dataset.keep) p.textContent=e?.tooBig?T('This language is too big for a phone. Open this page on a computer.'):!e||mem.get('ears',[]).includes(e.id)?'':T('First time only: {n} MB to download. Your recording stays on this device.',{n:e.size});
  const box=$('heard'); box.hidden=!able||t.said==null; if(!box.hidden&&document.activeElement!==box){ box.value=t.said; box.lang=c } box.dir='auto';
  const s=scriptOf(scriptId), v=canHear()&&Lang.reads(to), mineToo=s?.of&&canHear()&&Lang.reads(c), going=wants&&(hearing||turning||reading), one=[mineToo,v].find(x=>x&&!mem.get('ears',[]).includes(x.id));
  $('into').hidden=isFree()&&!t?.said&&!(canHear()&&t&&e&&!e.tooBig); $('turn').hidden=isFree()&&!t?.said; $('aloud').hidden=!v; tr($('aloud'),going&&!reading?'Cancel':'Listen in {l}',{l:Lang.own(to)}); $('aloud').disabled=!going&&(busy()||working||!!hearing||!!turning||!!reading);
  $('read').hidden=!mineToo; tr($('read'),'Read this line in {l}',{l:Lang.own(c)}); $('read').disabled=busy()||working||!!wants||!!hearing||!!turning;
  $('reader').textContent=mineToo||v&&!$('into').hidden?T('A computer voice reads it, not your own.')+(one?' '+T('First time only: {n} MB to download.',{n:one.size}):''):canHear()&&!$('into').hidden?T('There is no free voice for {l} yet.',{l:Lang.own(to)}):'';
  tr($('turn'),turning?'Cancel':isFree()?'Translate these words':'Translate this script'); $('turn').disabled=busy()||!!hearing||!!wants&&!askFor||!!reading; $('target').disabled=!!turning||!!going; $('paste').hidden=!askFor }
const tellHear = (s,keep) => { const p=$('hearing'); p.textContent=s; p.dataset.keep=keep?'1':'' };
$('spoken').onchange=e=>{ const c=e.target.value, t=chosen(scriptId,lineId); tellHear(''); askFor=null; $('turning').textContent=''; if(isFree()){ mem.set('lang',c); if(t){ t.lang=c; idb('put',t) } } else { const o=own.find(s=>s.id===scriptId); if(o){ o.lang=c; mem.set('own',own) } else mem.set('langs',{...langs(),[scriptId]:c}); const g=scriptOf(scriptId); if(g) g.lang=c } draw() };
$('target').onchange=e=>{ mem.set('into',e.target.value); askFor=wants=null; $('turning').textContent=''; draw() };
$('hear').onclick=()=>hearNow();
async function hearNow(){ if(hearing) return hearing.abort(); const t=chosen(scriptId,lineId), c=langOf(t), e=Lang.ear(c); if(!t||!e||busy()) return; quiet(); hearing=new AbortController(); tellHear(T('Getting ready: {n}%',{n:0})); draw();
  try{ const a=await new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,16000).decodeAudioData(t.buf.slice(0)), x=a.getChannelData(0).slice(); for(let k=1;k<a.numberOfChannels;k++){ const y=a.getChannelData(k); for(let i=0;i<x.length;i++) x[i]+=y[i] } if(a.numberOfChannels>1) for(let i=0;i<x.length;i++) x[i]/=a.numberOfChannels;
    const said=await Lang.hear(x,c,(k,n)=>tellHear(k==='loading'?T('Getting ready: {n}%',{n}):T('Listening. This can take a minute or two.')),hearing.signal);
    mem.set('ears',[...new Set([...mem.get('ears',[]),e.id])]); if(takes.includes(t)){ t.said=said; t.lang=c; idb('put',t) } tellHear(T('Read it through and correct anything it got wrong.')+(e.rough?' '+T('The free tools are still learning this language, so expect more mistakes.'):''),true)
  }catch(x){ tellHear(x.message==='stopped'?'':T('That didn’t work. Check your internet and try again.'),x.message!=='stopped') }
  hearing=null; if(mode==='idle') draw() }
let saidTimer; $('heard').oninput=e=>{ const t=chosen(scriptId,lineId); if(!t) return; t.said=e.target.value; clearTimeout(saidTimer); saidTimer=setTimeout(()=>{ idb('put',t); if(mode==='idle') draw() },400) };

/* What is being translated: every line of a script, or the words of a free recording. */
const matter = () => { if(!isFree()) return lines().map(l=>l.text); const t=chosen(scriptId,lineId); return t?.said ? Lang.sentences(t.said,langOf(t)) : [] };
function takeTranslation(out,texts,to,src){ const s=scriptOf(src), old=s?.lines, title=(s?.title||line()?.text||T('My voice'))+' ('+Lang.own(to)+')', id='own-'+uid();
  const ls=numbered(out.map((text,i)=>({text,from:texts[i],...(old?.[i]?.character&&{character:old[i].character}),...(old?.[i]?.voice&&{voice:old[i].voice}),...(old?.[i]?.seconds&&{seconds:old[i].seconds})})));
  if(s) for(const k in cast) if(k.startsWith(src+'~')) cast[id+k.slice(src.length)]={...cast[k]}; mem.set('cast',cast);
  own=[{id,title,lang:to,of:src,...(s?.cast&&{cast:s.cast}),lines:ls},...own]; mem.set('own',own); askFor=null; $('turning').textContent=''; $('answer').value=''; tellHear(''); quiet(); scriptId=id; lineId=null; tab.script='lines'; settle(); draw(); $('stage').scrollIntoView({block:'nearest'}); if(wants===to) readAloud(lines()); else wants=null }
$('turn').onclick=()=>{ if(!turning) wants=null; return turnNow() };
async function turnNow(){ if(turning){ turning.abort(); return } const t=chosen(scriptId,lineId), a=langOf(t), b=$('target').value, texts=matter(), src=scriptId, note=s=>$('turning').textContent=s; if(!texts.length||busy()) return; const me=turning=new AbortController(); askFor=null; note(T('Getting ready: {n}%',{n:0})); draw();
  const off=()=>me.signal.aborted||turning!==me; let out=null, failed=false;
  try{ if(!(wants==='ar')&&await Lang.builtIn(a,b)) out=await Lang.translate(texts,a,b,(k,n)=>off()||note(k==='line'?T('Translating {i} of {n}',{i:n,n:texts.length}):T('Getting ready: {n}%',{n})));
    else if(dest==='claude'){ const sample=await window.claude.use('sample').catch(()=>null); if(sample){ note(T('Translating {i} of {n}',{i:1,n:texts.length})); const r=await sample(Lang.ask(texts,a,b,wants),{signal:me.signal}); out=Lang.answer(r.text,texts.length) } }
  }catch{ failed=true }
  if(off()){ turning=wants=null; note(''); return draw() } turning=null;
  if(out?.length===texts.length&&out.every(Boolean)) return takeTranslation(out,texts,b,src);
  note(failed?T('That didn’t work. Check your internet and try again.'):''); askFor={texts,a,b,src}; tr($('copyask'),'Copy the request'); draw() }
/* Arabic is only read well with its vowel marks, and Chrome's translator leaves them out, so Arabic to listen to always goes through an AI.
   Speak in one language, listen in another: write the words down if that has not been done, translate them, then read every line aloud. Each one is kept as a take, so voices, sliders and faces work on it too. */
$('aloud').onclick=async()=>{ if(wants&&(hearing||turning)){ wants=null; (hearing||turning).abort(); return } if(busy()||working) return;
  const to=$('target').value, t=chosen(scriptId,lineId); wants=to; if(isFree()&&!t?.said){ await hearNow(); if(!t?.said||wants!==to||chosen(scriptId,lineId)!==t){ wants=null; return draw() } } await turnNow() };
$('read').onclick=()=>readAloud([line()]);
const lowVoice = () => ['man','me2','me5','podcast','oldman','narrator'].includes(Face.mine());
const tellReader = s => { $('note').textContent=notes.all=s };
async function readAloud(ls){ if(reading||!ls.length) return; quiet(); const me=reading=new AbortController(), id=scriptId, c=langOf(), first=ls[0].id, own=wants; let why=''; tab.script='words';
  try{ for(const [i,l] of ls.entries()){ scriptId=id; lineId=l.id; delete notes[l.id]; mode='saving'; tellReader(T('Getting ready: {n}%',{n:0})); draw();
      const r=await Lang.speak(l.text,c,lowVoice(),(k,n)=>tellReader(k==='loading'?T('Getting ready: {n}%',{n}):T('Reading {i} of {n}',{i:i+1,n:ls.length})),me.signal);
      mem.set('ears',[...new Set([...mem.get('ears',[]),Lang.reads(c).id])]); await save(wav({getChannelData:()=>r.sound,sampleRate:r.rate}),r.sound.length/r.rate,'read'); if(r.missed.length) notes[l.id]=T('This voice can’t say {x}. Write it the way it sounds.',{x:r.missed.join(', ')}) }
  }catch(x){ why=x.message }
  mode='idle'; reading=wants=null; lineId=first; if(own&&!why) tab.script='lines'; delete notes.all; if(why&&why!=='stopped') notes[first]=T('That didn’t work. Check your internet and try again.'); draw(); if(!why) await play() }
$('copyask').onclick=async()=>{ const text=Lang.ask(askFor.texts,askFor.a,askFor.b,wants); try{ await navigator.clipboard.writeText(text) }catch{ const a=document.createElement('textarea'); a.value=text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove() } tr($('copyask'),'Copied.'); $('answer').focus() };
$('useask').onclick=()=>{ const q=askFor, out=Lang.answer($('answer').value,q.texts.length); if(!out){ $('turning').textContent=T('That answer should have {n} lines. Paste the whole answer.',{n:q.texts.length}); return $('answer').focus() } takeTranslation(out,q.texts,q.b,q.src) };

/* The recorder's own words. words/*.txt holds one list for each language, in the same order. */
$('tongues').replaceChildren(...Object.keys(UI).map(c=>{ const o=new Option(Lang.own(c),c); if(Lang.own(c)!==Lang.english(c)) o.dataset.en=Lang.english(c); return o })); $('tongues').value=ui;
Menu.wrap($('script'),{name:()=>$('script').getAttribute('aria-label'),pics:id=>{ const s=scripts.find(x=>x.id===id); return s?[...new Set(s.lines.filter(l=>l.character).map(l=>faceAt(id,l)))]:[] }});
Menu.wrap($('mics'),{name:()=>T('Microphone')}); Menu.wrap($('spoken'),{name:()=>T('Language'),find:'Find a language'}); Menu.wrap($('target'),{name:()=>T('Translate into'),find:'Find a language'}); Menu.wrap($('tongues'),{name:()=>T('Language'),find:'Find a language'});
$('tongues').onchange=e=>{ ui=e.target.value; mem.set('ui',ui); retext(); draw() };

async function setFx(o,hush){ const t=chosen(scriptId,lineId); if(!t||busy()) return; clearTimeout(knobTimer);
  t.fx={...Voice.PLAIN,...t.fx,...o,...(o===Voice.PLAIN&&{voice:t.fx?.voice||'mine'})}; const changedNow=[t], who=!isFree()&&line().character; $('said').textContent=''; $('tell').hidden=true;
  if(who){ cast[scriptId+'~'+who]=t.fx; mem.set('cast',cast); const ids=lines().filter(l=>l.character===who).map(l=>l.id); for(const x of takes) if(x!==t&&x.script===scriptId&&ids.includes(x.line)){ x.fx={...t.fx}; changedNow.push(x) } if(o.voice&&ids.length>1) $('said').textContent='Every line '+who+' says now uses '+(o.voice==='mine'?'your own voice.':'the voice “'+NAMES[o.voice]+'”.') }
  for(const x of changedNow){ if(o.voice&&o.voice!=='mine'&&!x.noisy) x.clean=true; idb('put',x) } quiet(); draw(); if(!hush) await play() }

function acts(L,t,s){
  const A = [];
  if(mode==='live') A.push(['Pause','pause',pause],['Stop','stop',stop,'main']);
  else if(mode==='paused') A.push(['Stop','stop',stop],['Continue','rec',resume,'main rec']);
  else if(mode==='asking') A.push(['Opening the microphone','rec',null,'main rec']);
  else if(mode==='saving') A.push(reading?['Stop','stop',()=>reading?.abort(),'main']:['Saving','stop',null,'main']);
  else if(t||s){ const more = lines().indexOf(L) < lines().length-1;
    A.push(['Record again','again',record],working?['Preparing','play',null,'main play']:audio.paused?['Play','play',play,'main play']:['Pause','pause',play,'main']);
    if(more) A.push(['Next line','next',next]); else if(isFree()) A.push(['New recording','plus',add]) }
  else A.push(['Record','rec',record,'main rec']);
  const box = $('acts'), had = box.contains(document.activeElement) ? [...box.children].indexOf(document.activeElement) : -1;
  box.replaceChildren(...A.map(([text,icon,fn,cls])=>{ const b=document.createElement('button'); b.className=cls||''; b.innerHTML='<i>'+ICON[icon]+'</i>'; b.append(T(text)); b.onclick=fn; b.disabled=!fn||!L||!!sending; return b }));
  if(had>-1) (box.children[Math.min(had,box.children.length-1)])?.focus();
}

function list(all){
  const ul = $('lines'), faces = all.some(l=>l.character); ul.hidden = all.length<2;
  while(ul.children.length>all.length) ul.lastChild.remove();
  all.forEach((l,i)=>{ let li = ul.children[i];
    if(!li){ li=document.createElement('li'); li.innerHTML='<button><span></span><span class="st"></span><i class="av" hidden></i></button>'; ul.append(li) }
    const b=li.firstChild, t=chosen(scriptId,l.id), s=sentOf(scriptId,l.id);
    b.children[0].replaceChildren(...(l.character?[Object.assign(document.createElement('b'),{textContent:l.character})]:[]),Object.assign(document.createElement('bdi'),{textContent:l.text||T('Recording')+' '+(i+1)}));
    b.children[1].textContent = t && !isSent(t) ? clock(view(t).duration) : s ? 'Sent' : '';
    b.children[2].hidden=!faces; if(faces) setFace(b.children[2],faceAt(scriptId,l));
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
    recorder.onstart = () => { startedAt=performance.now(); mode='live'; draw(); tick=setInterval(meter,60); mime() };
    recorder.onstop = keep;
    recorder.start(1000);
    listMics();
  }catch(e){
    release(); mode='idle';
    notes[lineId] = e.name==='NotFoundError' ? T('No microphone was found. Plug one in, or add an audio file you recorded elsewhere.')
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
/* While you record, the face says it with you. */
function mime(){ const say=Lips.live(), hold=Lips.steady(), d=new Float32Array(analyser.fftSize); let at=0;
  const go=now=>{ if(!analyser||!ctx||mode==='saving'||mode==='idle') return Life.hush(); requestAnimationFrame(go); if(mode!=='live'){ if(at) Life.hush(); at=0; return } if(now-at<24) return; at=now; analyser.getFloatTimeDomainData(d); Life.say(hold(say(d,ctx.sampleRate))) }; requestAnimationFrame(go) }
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
  const on = stream?.getAudioTracks()[0]?.getSettings().deviceId; if(on) $('mics').value=on; Menu.sync() }catch{} }
$('mics').onchange = e => mem.set('mic',e.target.value);

async function decode(buf){ const c=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,48000); return c.decodeAudioData(buf.slice(0)) }
/* How loud it is 30 times a second, for the mouths. Their shapes are read from the person's own sound, before the voice is changed, because a giant's or a megaphone's words are harder to hear. */
const loudOf = (d,sr) => { const w=Math.round(sr/30), loud=[]; for(let i=0;i<d.length;i+=w){ let m=0; const e=Math.min(d.length,i+w); for(let j=i;j<e;j+=4) m+=d[j]*d[j]; loud.push(Math.sqrt(m*4/(e-i))) } return {loud,top:loud.toSorted((a,b)=>a-b)[Math.floor(loud.length*.95)]||.05} };
const peaksOf = d => { const n=160, w=Math.max(1,Math.floor(d.length/n)), out=[]; for(let i=0;i<n;i++){ let m=0; for(let j=i*w,e=Math.min(d.length,j+w);j<e;j++) m=Math.max(m,Math.abs(d[j])); out.push(+m.toFixed(3)) } return out };
async function save(blob, secs, source){
  const L=line(), buf=await blob.arrayBuffer(); let peaks=[], max=0, span=0;
  try{ const a=await decode(buf), d=a.getChannelData(0), top=peaksOf(d); secs=a.duration; peaks=top; const q=Edit.speech(d,a.sampleRate).runs; if(q.length) span=(q.at(-1)[1]-q[0][0])/100; max=Math.max(...top);
    if(max<.004) notes[lineId]=T('No sound was picked up. Check that the right microphone is on, then record again.');
    else if(max<.05) notes[lineId]=T('This take is very quiet. Move closer to the microphone and record again.');
    else if(max>=.995 && source==='recorded') notes[lineId]=T('This take is too loud in places. Move back a little and record again.');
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
  const sr=a.sampleRate, {y,words,length,own,quick}=await Edit.render(a.getChannelData(0),sr,{tight:t.tight,fit:t.fit?goalOf(t):0,fx:f,text:heardIn(t)||''}); a={sampleRate:sr,duration:y.length/sr,getChannelData:()=>y};
  return made={id,blob:wav(a),duration:a.duration,length,words,peaks:peaksOf(y),...loudOf(y,sr),lips:Lips.read(own,sr),quick} }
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
/* The mouth needs a moment to get there, so it looks 60 ms ahead. */
let until; const step=()=>{ follow(); if(audio.paused) return Life.hush(); const l=made?.lips, i=Math.floor((audio.currentTime*(made?.quick||1)+.06)*40); if(l&&!l.plan&&until?.l!==l) until={l,f:Lips.steady(),i:0,w:0}; if(l&&!l.plan) while(until.i<=i&&l[until.i]) until.w=until.f(l[until.i++]); Life.say(l?l.plan?l.plan[i]||0:until.w:0); requestAnimationFrame(step) }; audio.addEventListener('play',step); audio.addEventListener('emptied',follow); audio.addEventListener('ended',follow);
audio.ontimeupdate=()=>{ follow(); if(audio.duration) $('seek').value=audio.currentTime/audio.duration*1000; paint(); time() };
$('seek').oninput=async e=>{ const v=e.target.value/1000; try{ await ready(); const set=()=>{ audio.currentTime=v*audio.duration; paint(); time() }; audio.duration?set():audio.onloadedmetadata=set }catch{} };

function time(){
  const L=line(), goal=L?.seconds, t=L&&current(), on=mode==='live'||mode==='paused'||mode==='saving';
  const [now,rest] = on||mode==='asking' ? [clock(spent()),goal&&T('of about {t}',{t:clock(goal)})] : t ? [clock(audioFor?audio.currentTime:0),T('of {t}',{t:clock(audioFor&&audio.duration||view(t).duration)})] : goal ? ['0:00',T('of about {t}',{t:clock(goal)})] : ['0:00'];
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
      const words=(w||heardIn(t)&&await sound(t).catch(()=>null)||{}).words;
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
const extras = (t,L,words) => ({...((t.said||langOf(t)!=='en')&&{language:langOf(t)}),...(t.said&&{said:t.said}),...(L.from&&{from:L.from}),...(L.character&&{character:L.character}),...(t.tight&&{tightened:true}),...(t.fit&&goalOf(t)&&{fitted:goalOf(t)}),...(words?.length&&{words,srt:Edit.srt(words)})});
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
  sending=false; draw(); $('said').textContent = dest==='project' ? 'Saved. Go back to your chat to carry on.' : T(captions ? 'Downloaded, with captions for each line.' : 'Downloaded.');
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
$('paper').onsubmit=e=>{ e.preventDefault(); const ls=parse($('ptext').value,(writing.lines||[]).map(l=>l.character)); if(!ls.length) return $('ptext').focus(); const was=writing.lines; if(was?.length===ls.length) ls.forEach((l,i)=>{ if(was[i].from) l.from=was[i].from }); const s={...(writing.of&&{of:writing.of}),...(writing.cast&&{cast:writing.cast}),...(writing.lang&&{lang:writing.lang}),id:writing.id||'own-'+uid(),title:$('ptitle').value.trim()||'My script',lines:ls}; own=[s,...own.filter(x=>x.id!==s.id)]; mem.set('own',own); writing=null; scriptId=s.id; lineId=null; draw() };
host.ready?.({write:(title,text)=>busy()||write(null,title,text),add:(title,text)=>{ const s=own.find(x=>x.title===title); if(s) write({...s,lines:[...s.lines,...parse(text)]}); else write(null,title,text) }});

$('script').onchange=e=>{ quiet(); scriptId=e.target.value; lineId=null; $('said').textContent=''; draw() };
$('name').oninput=e=>{ const L=line(); if(L){ L.text=e.target.value; mem.set('free',freeLines); list(lines()) } };
function add(){ const l={id:uid(),text:''}; freeLines.push(l); mem.set('free',freeLines); go(l.id) }
retext();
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
  if(dest==='download' && ['localhost','127.0.0.1'].includes(location.hostname)) try{ const q=await fetch('api/session'); if(q.ok){ const d=await q.json(); if(d.app==='na-my-voice'){ dest='project'; given=d.scripts; sent=d.recordings } } }catch{}
  if(dest==='download') fromLink();
  $('get').hidden = dest!=='download' || !!host.ready || forFigma;
  if(dest!=='claude'){ loaded=true; return draw() }
  const use = n => window.claude?.use ? window.claude.use(n).catch(()=>null) : Promise.resolve(null);
  use('comments').then(c=>comments=c);
  const late=setTimeout(()=>{ loaded=true; if(!given.length) notes.all='Your scripts could not be loaded. You can still record here.'; draw() },12000);
  const ok=()=>{ clearTimeout(late); loaded=true; delete notes.all };
  let user; [db,user]=await Promise.all([use('db'),use('user')]);
  if(!db){ ok(); return draw() }
  db.collection('scripts').onSnapshot(q=>{ if(!q.empty||!q.metadata.fromCache) ok();
    given=q.docs.map(d=>({id:d.id,...d.data()})).filter(s=>Array.isArray(s.lines)&&s.lines.length&&!s.archived).sort((a,b)=>(b.added||'').localeCompare(a.added||'')); if(mode==='idle') draw() },()=>{ ok(); draw() });
  uidMe = await user?.id();
  if(uidMe) home().onSnapshot(q=>{ if(sending) return; sent=q.docs.filter(d=>d.data().parts).map(d=>({...d.data(),id:d.id})); if(mode==='idle') draw() },()=>{});
})();
}
