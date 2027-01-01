/* The live 3D people. One drawing surface is shared by every face on the page: each person is drawn once a frame and copied to wherever they appear.
   Built into people.js by tools/people3d.mjs. */
import {studio} from './person.js';
import {make} from './made.js';
import {actor} from './act.js';
import {life} from './life.js';
const got=new Map(), base=new URL('./',import.meta.url).href, KEEP=5; let room=null, fine=1.5, slow=0, last=0, turn=0, kind='.bin', still=false, making=Promise.resolve();
/* data: how the people are stored, .bin or, where a site refuses those, .data.js. calm: the person asked for less motion. */
export function setup({data,calm}={}){ if(data) kind=data; still=!!calm }
/* Fetch a person. They are built one at a time, and their paint is mixed before they are shown, so the page never stops. */
export function want(name){ const was=got.get(name); if(was){ was.used=++turn; return was } const slot={ready:null,used:++turn}; got.set(name,slot);
  if(room===null) try{ room=studio(new OffscreenCanvas(8,8)) }catch{ room=false } if(!room){ slot.failed=true; return slot }
  making=making.then(async()=>{ const p=await make(room,base,name,{kind,coils:6400}); p.root.visible=false; p.near=1.5*(p.look.near||1); p.life=life({calm:still,near:p.near}); p.act=actor(p); p.touch.step(0);
    room.aim(p.head); p.act(p.life.step(0)); await room.R.compileAsync(p.root,room.cam,room.S); slot.ready=p; tidy() }).catch(e=>{ slot.failed=true; console.warn(name,e) }); return slot }
/* Only the last few people stay in memory. */
function tidy(){ const old=[...got].filter(([,s])=>s.ready).sort((a,b)=>b[1].used-a[1].used).slice(KEEP); for(const [n,s] of old){ got.delete(n); s.ready.root.removeFromParent(); s.ready.root.traverse(o=>{ o.geometry?.dispose(); for(const m of [o.material].flat()) m?.dispose(); o.skeleton?.dispose() }) } }
export const play=(name,n)=>{ const p=got.get(name)?.ready; if(p) p.life[['enter','corner','wave','nod','look'].includes(n)?'play':'feel'](n) }, busy=name=>got.get(name)?.ready?.life.busy;
/* Draw one person into every canvas given. The canvas is wider and taller than the tile, so a head or a hand can pass its edge. */
export function draw(name,dt,now,canvases){ const s=got.get(name), p=s?.ready; if(!p) return false; let w=0; for(const c of canvases) w=Math.max(w,c.width); s.used=++turn;
  for(const o of got.values()) if(o.ready) o.ready.root.visible=o===s;
  /* Drawn larger than shown, so hair has soft edges. A slow computer gets fewer dots. */
  const t=performance.now(), gap=t-last; last=t; if(gap<300&&gap>4) slow+=(gap-slow)*.06; if(slow>42&&fine>1){ fine-=.25; slow=16 } w=Math.min(1000,Math.round(w*fine)); if(room.w!==w) room.resize(room.w=w,w,1);
  const h=p.touch.held; p.touch.step(dt); room.aim(p.head); p.act(p.life.step(dt,{...now,edge:p.near*.53,tuck:1,low:p.low,held:h&&{side:h.side,much:h.much,dy:now.dy||0}})); p.from=[room.cam.position.clone(),room.cam.quaternion.clone()];
  room.R.render(room.S,room.cam); for(const c of canvases){ const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.clearRect(0,0,c.width,c.height); x.drawImage(room.R.domElement,0,0,c.width,c.height) } return true }
/* A finger on the face. x and y run from -1 to 1 across the canvas. */
const facing=name=>{ const p=got.get(name)?.ready; if(!p?.from) return null; room.cam.position.copy(p.from[0]); room.cam.quaternion.copy(p.from[1]); room.cam.updateMatrixWorld(); return p.touch };
export const skin={at:(n,x,y)=>!!facing(n)?.at(x,y),hold:(n,x,y)=>!!facing(n)?.hold(x,y),drag:(n,x,y)=>facing(n)?.drag(x,y),free:n=>got.get(n)?.ready?.touch.free(),hover:(n,x,y)=>!!facing(n)?.hover(x,y),held:n=>!!got.get(n)?.ready?.touch.held};
export const people=()=>[...got.keys()];
