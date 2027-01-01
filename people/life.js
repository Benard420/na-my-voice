/* What keeps a person alive: breathing, looking at you, blinking, talking, and the moves they play. Every frame it hands the actor one pose.
   const L=life({calm}); L.play('enter'); L.feel('laugh'); actor(L.step(dt,{...})) */
import {FEEL} from './act.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), TAU=2*Math.PI, R=Math.random, ease=u=>u<.5?2*u*u:1-2*(1-u)*(1-u), bump=u=>Math.sin(Math.PI*clamp(u)), at=(u,a,b)=>ease(clamp((u-a)/(b-a)));
const spring=t=>t<=0?0:1-Math.exp(-6.2*t)*(Math.cos(6.5*t)+.95*Math.sin(6.5*t));
/* In from a corner: the head comes round the edge first, the hand follows and waves, then they step into the middle. */
const enter=(t,p)=>{ const k=spring(t), come=at(t,2.85,3.9); p.in=(1-come)*k*.8+come; p.lean=.36*k*(1-come); p.x=.3*(1-come); p.wave=at(t,.5,1)*(1-at(t,2.5,3.05)); p.wt=t-.65; p.x-=.05*p.tuck*p.wave; p.smile=Math.max(p.smile,1-at(t,3.4,4.3)*.6); p.brow=.55*at(t,.45,.8)*(1-at(t,1.4,2)); p.tilt-=.2*k*(1-come); p.yaw*=come; p.far+=.62*(1-at(t,2.95,4.2)); p.down+=.02*(1-come) };
export const PLAYS={
  enter:[4.4,enter],
  corner:[6.1,(t,p,s)=>{ if(t<1.5){ const out=at(t,0,1.1); p.in=1-out*1.25; p.x=.42*out; p.lean=-.12*bump(out); p.yaw+=.3*bump(out)*s.side; if(t>1.25&&!s.turned){ s.turned=true; s.side=-s.side } } else enter(t-1.6,p) }],
  wave:[2.8,(t,p)=>{ const k=at(t,0,.5)*(1-at(t,2.05,2.7)); p.wave=k; p.wt=t-.1; p.far+=(.75-.45*p.tuck)*k; p.x=.145*p.tuck*k; p.down+=(.05-.03*p.tuck)*k; p.smile=1; p.tilt+=.08*bump(t/2.8) }],
  nod:[1.3,(t,p)=>{ p.nod+=Math.sin(t/1.3*TAU*2)*.13*bump(t/1.3); p.smile=.6 }],
  look:[2.6,(t,p)=>{ const k=Math.sin(t/2.6*TAU)*bump(t/2.6); p.eyeX+=k*.7; p.yaw+=k*.42 }]};
/* How long a feeling stays before they settle. */
const STAY={laugh:2.6,wink:1.15,surprise:1.8,smile:3,doubt:2.8,ouch:1.2,sad:3,angry:2.6};
const KEYS=['yaw','nod','tilt','eyeX','eyeY','smile','laugh','brow','browL','browR','frown','squint','worry','sad','ouch','doubt','gasp','wide','winkL','winkR','heat','far','down','bob'];
export function life({calm=false,near=1.42,quiet=false}={}){
  const s={side:R()<.5?1:-1,turned:false}, m={aa:0,ee:0,oo:0,shut:0}, q={}; let clock=0, act=null, mood=null, next=7+R()*5, blink=1.6, dart=[0,0], dartAt=0, sore=0, gx=0, gy=0;
  const fire=n=>{ if(calm&&PLAYS[n]) return; s.turned=false; act={n,t:clock} }, feel=n=>{ mood={n,t:clock} };
  return {play:fire,feel,get busy(){ return act?.n||mood?.n||null },
    /* look: where you are, from -1 to 1 both ways, and how much they care (0 to 1). code: the mouth, shape times 8 plus how far open. held: a pinch on the skin. */
    step(dt,{look=[0,0],care=0,hover=false,talking=false,code=0,held=null,edge=1,wide=1,tuck=0,low=.45}={}){ dt=Math.min(dt,.06); clock+=dt; const t=clock, p={t,side:s.side,in:1,lean:0,x:0,wave:0,wt:0,edge,tuck}; for(const k of KEYS) p[k]=0; p.nod=.02; p.smile=.3; p.far=0; p.down=.03;
      if(!calm){ p.yaw=Math.sin(t*.9)*.05+Math.sin(t*.37)*.04; p.tilt=Math.sin(t*1.1+1)*.026; if(talking){ p.yaw+=Math.sin(t*2.3)*.03; p.nod+=Math.sin(t*2.9)*.03+m.aa*.06; p.brow=.3*Math.max(0,Math.sin(t*1.7)); p.smile=.36 } }
      /* The eyes jump to you first and the head follows, so the eyes come back to the middle as it arrives. */
      if(held) care*=.35;
      gx+=(look[0]*care-gx)*(1-Math.exp(-dt*16)); gy+=(look[1]*care-gy)*(1-Math.exp(-dt*16)); p.yaw+=gx*.44; p.nod-=gy*.24; p.eyeX=clamp(gx*1.05-(q.yaw||0)*1.25,-1,1)*.85; p.eyeY=clamp(gy*.95+(q.nod||0)*1.5,-1,1)*.75; if(hover) p.smile=.6;
      if(mood){ const u=t-mood.t, n=mood.n, F=FEEL[n]||{}; if(u>(STAY[n]||2.4)) mood=null; else { for(const k in F){ if(k==='smile'||k==='laugh') p[k]=Math.max(p[k],F[k]); else p[k]+=F[k] } if(['surprise','sad','angry','ouch','doubt'].includes(n)) p.smile=F.smile||0; if(n==='laugh'&&!calm){ const k=bump(u/2.6); p.bob=Math.abs(Math.sin(u*11))*.0045*k; p.nod+=Math.sin(u*11)*.022*k } } }
      if(act){ const [len,go]=PLAYS[act.n], u=t-act.t; if(u>=len){ act=null; next=t+8+R()*10 } else go(u,p,s) } else if(!calm&&!quiet&&!talking&&!mood&&!held&&care<.3&&t>next){ next=t+9; R()<.45?fire(['look','nod'][Math.floor(R()*2)]):feel(['smile','wink','doubt'][Math.floor(R()*3)]) }
      /* A pinch: they lean the way they are pulled, and it hurts more the further it goes. Let go and they laugh it off. */
      if(held){ act=null; mood=null; const h=held.much; sore=Math.max(sore,h); p.yaw+=held.side*.07*h; p.tilt-=held.side*.16*h; p.ouch=h*.8; p.frown=h*.45; p.squint=.12+h*.3; p[held.side<0?'winkR':'winkL']=clamp((h-.35)*1.6)*.9; p.smile=.15*(1-h); p.nod+=held.dy*.06*h } else if(sore>0){ if(sore>.55) feel('laugh'); else if(sore>.2) feel('smile'); sore=0 }
      p.side=s.side;
      const slow=1-Math.exp(-dt*7.5), quick=1-Math.exp(-dt*22), face=1-Math.exp(-dt*11); for(const k of KEYS){ if(q[k]===undefined) q[k]=p[k]; q[k]+=(p[k]-q[k])*(k==='eyeX'||k==='eyeY'||k==='bob'?quick:['yaw','nod','tilt','far','down'].includes(k)?slow:face); p[k]=q[k] }
      if(t>dartAt){ dartAt=t+.5+R()*1.7; dart=[(R()-.5)*.05,(R()-.5)*.03] } p.dart=calm?[0,0]:dart;
      if(t>blink+.17){ blink=t+1.6+R()*3.6; if(R()<.15) blink=t+.15 } p.blink=calm?0:bump((t-blink)/.17);
      const Y=talking?code>>3:0, l=code&7, aim={aa:0,ee:0,oo:0,shut:0}; if(Y) aim[['aa','ee','oo'][Y-1]]=(.22+.19*l)*(Y===1?.85:.8); else if(talking&&m.aa+m.ee+m.oo>.05) aim.shut=.4; for(const k in aim) m[k]+=(aim[k]-m[k])*(1-Math.exp(-dt*(aim[k]>m[k]?26:19))); p.mouth=m;
      p.dist=Math.min((near+p.far)*wide,(low-.02-p.down)/.1763); /* never far enough to see where the body ends */ return p } } }
