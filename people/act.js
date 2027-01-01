import {clamp,mix,soft,X,Y,Z,V} from './person.js';
/* One moment of a person: where they are, where they look, what the face does. Everything here is a number from 0 to 1, or an angle. */
export function actor(p){ const {B,turn,aim,set,cam,head,eyes}=p, FING=['thumb','index','middle','ring','pinky'];
  return s=>{ p.reset(); const t=s.t, away=1-s.in, br=Math.sin(t*1.5), side=s.side||1;
    p.root.position.set(side*(away*.42+(s.x||0))*(s.edge||1),-away*.62+br*.0012+(s.bob||0),0); const lean=side*(s.lean||0); p.root.position.x+=Math.sin(lean)*head.y*.0; p.root.rotation.z=lean; p.root.rotation.y=(s.body||0)-lean*.35; p.root.updateWorldMatrix(true,true);
    const near=side>0?'r':'l', far=near==='r'?'l':'r', o=near==='r'?-1:1, w=s.wave||0, ph=(s.wt||0)*Math.PI*2*1.75, sw=Math.sin(ph);
    aim('upperarm_'+far,'lowerarm_'+far,new V(-o*.2,-1,.02)); aim('lowerarm_'+far,'hand_'+far,new V(-o*.08,-1,.22));
    const arc=(a,b,k,bow)=>a.clone().lerp(b,k).addScaledVector(bow,Math.sin(k*Math.PI)).normalize(), fd=new V(o*.08,-1,.22), tuck=s.tuck||0, fu=new V(o*(.10-.02*tuck+.2*sw),1,.30);
    aim('upperarm_'+near,'lowerarm_'+near,arc(new V(o*.2,-1,.02),new V(o*mix(.62,.24,tuck),mix(-.62,-.72,tuck),mix(.42,.72,tuck)),w,new V(0,0,.25))); aim('lowerarm_'+near,'hand_'+near,arc(fd,fu,w,new V(0,0,1.1)));
    if(w>.01){ const h=B['hand_'+near].getWorldPosition(new V), i=B['index_01_'+near].getWorldPosition(new V).sub(h), k=B['pinky_01_'+near].getWorldPosition(new V).sub(h), palm=i.clone().cross(k).multiplyScalar(-o).normalize(), ax=i.add(k).normalize(); /* turn the forearm until the palm faces you */
      const want=new V(o*.1,.05,1), flat=v=>v.clone().addScaledVector(ax,-v.dot(ax)).normalize(), a=flat(palm), b=flat(want), an=Math.atan2(a.clone().cross(b).dot(ax),a.dot(b)); turn('lowerarm_'+near,ax,an*.45*w); turn('hand_'+near,ax,an*.55*w); aim('hand_'+near,'middle_01_'+near,arc(fd,new V(o*(.04+.34*Math.sin(ph-.7)),1,.12),w,new V(0,0,.8)),w) }
    for(const f of [far,near]) FING.forEach((n,i)=>{ if(!i) return; const curl=(f===near?mix(.32,.07,w):.32)*(.8+i*.12), a=B[n+'_01_'+f]; if(!a) return; const across=B['index_01_'+f].getWorldPosition(new V).sub(B['pinky_01_'+f].getWorldPosition(new V)).normalize().multiplyScalar(f==='r'?1:-1); for(const j of ['01','02','03']) turn(n+'_'+j+'_'+f,across,curl) });
    turn('spine_03',X,br*.004);
    const yaw=s.yaw||0,nod=s.nod||0,tilt=s.tilt||0; for(const [k,f] of [['neck_01',.4],['head',.6]]){ turn(k,Y,yaw*f); turn(k,X,nod*f); turn(k,Z,tilt*f) }
    const ex=clamp(s.eyeX||0,-1,1), ey=clamp(s.eyeY||0,-1,1), dart=s.dart||[0,0]; eyes.forEach((e,i)=>e.rotation.set(-ey*.34+dart[1],ex*.5+dart[0]+(i?.035:-.035),0));
    const m=s.mouth||{}, open=Math.max(m.aa||0,m.ee||0,m.oo||0), laugh=s.laugh||0, sm=Math.max((s.smile||0)*(1-.5*open),laugh), slit=clamp(laugh*.45+(s.squint||0)), bunch=clamp(sm*.95+laugh*.3+(s.squint||0)*.6), wide=Math.max(s.wide||0,ey*.35);
    for(const [k,w1,br1] of [['L',s.winkL||0,s.browL||0],['R',s.winkR||s.wink||0,s.browR||0]]){ const shut=clamp(Math.max(s.blink||0,w1,Math.max(0,-ey)*.42)); set('shut'+k,shut*(1.1-w1*.13)*(1-slit*.12)); set('slit'+k,slit*(1-shut)+w1*.85); set('wide'+k,wide*(1-shut)); set('brow'+k,clamp((s.brow||0)*.8+br1)); set('frown'+k,clamp((s.frown||0)+w1*.35)) }
    set('inner',clamp((s.brow||0)*.55+(s.worry||0))); set('smile',clamp(sm*1.05-(s.doubt||0)*.2)); set('part',clamp(Math.max(0,sm-.5)*1.1+(m.ee||0)*.35)); set('teeth',laugh*.08); set('cheek',bunch); set('open',clamp((m.aa||0)*.78+(m.ee||0)*.16+(m.oo||0)*.34+laugh*.42+(s.gasp||0)*.5));
    set('wide',clamp((m.ee||0)*.62+laugh*.35)); set('oo',clamp((m.oo||0)*.85+(s.gasp||0)*.3)); set('press',m.shut||0); set('low',clamp((m.ee||0)*.2+(s.sad||0))); set('sniff',clamp((s.ouch||0)*.6+laugh*.15)); set('lift',(m.aa||0)*.12+(s.ouch||0)*.25); set('flare',laugh*.3); set('up',(s.doubt||0)*.2);
    p.skin.u.uHeat.value=s.heat||0;
    const d=s.dist||1.75; cam.position.set(0,head.y+.02,head.z+d); cam.lookAt(0,head.y-(s.down??.1),head.z); cam.updateMatrixWorld() } }
/* Named feelings, each a small change on top of being alive. */
export const FEEL={ calm:{smile:.22}, listen:{smile:.12,brow:.30,tilt:.10,nod:.05,squint:.06}, smile:{smile:.78,squint:.10}, laugh:{laugh:.85,nod:-.12,brow:.25}, surprise:{brow:1,wide:.95,gasp:.75,nod:-.05}, doubt:{browL:1,frown:.15,doubt:.8,winkR:.22,tilt:-.11,yaw:.16,squint:.22,eyeX:-.35}, wink:{winkR:1,smile:.72,tilt:.12,browL:.35}, ouch:{ouch:1,winkL:.9,frown:.6,squint:.3}, sad:{worry:1,sad:.85,nod:.10,eyeY:-.3}, angry:{frown:1,squint:.4,sad:.2,ouch:.8,nod:.10} };
