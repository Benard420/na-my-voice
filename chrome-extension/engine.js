/* Changes a voice on this device: finds the pitch, then rebuilds the voiced sound from the shape of the
   mouth at a new pitch, head size and speed, and keeps the consonants as spoken. No AI model and nothing is uploaded. */
const Voice = (() => {
  // `to` is a typical pitch in Hz for that kind of voice, so the change depends on how the speaker already sounds.
  const VOICES = { mine:{},
    // People. Pitch, head size and pace each differ, so no two can be mistaken for each other.
    woman:{to:255,lift:1.12,head:1.8,range:1.2,bass:-4,bright:2}, man:{to:92,head:-.6,range:.9,bass:4}, child:{to:345,lift:1.45,head:3.8,range:1.3,speed:1.05,bass:-6,bright:1},
    oldwoman:{to:178,head:1.1,range:1.2,old:1,speed:.86,breath:.35,bass:-8,dull:1.5}, oldman:{to:122,head:-.2,range:1.15,old:1,speed:.82,breath:.3,dull:2},
    // Marketing. Podcast and Promo keep the speaker's own sound (`soft`); the others are different people.
    narrator:{to:150,head:.1,range:.95,speed:.92,bass:3,bright:2,press:.5}, story:{to:212,head:.6,range:1.5,speed:.86,bass:7,bright:-5,press:.4,room:.07,dull:2}, radio:{to:112,head:-.35,range:1.25,speed:1.07,bass:6,bright:5,press:1},
    podcast:{soft:1,semis:-2.5,bass:8,bright:1,press:.8}, promo:{soft:1,semis:3,speed:1.15,bass:-1,bright:5,press:1}, trailer:{to:76,head:-1.2,range:.7,speed:.8,bass:7,bright:5,press:.8,room:.1}, stadium:{soft:1,semis:1,speed:.9,bass:-2,bright:2,press:.8,room:.09,echo:[.36,.3]},
    robot:{robot:1}, tune:{tune:1,range:1.4,bass:-2,bright:4}, cartoon:{to:470,head:5.6,wild:1,range:1.6,speed:1.12,bass:-8,bright:3}, giant:{to:54,head:-4.5,wild:1,range:1.1,speed:.72,bass:8,bright:-6,room:.07,dull:5}, whisper:{whisper:1,bass:-9,bright:2,press:.5},
    phone:{band:[320,3300],press:.6,drive:2}, megaphone:{band:[520,3800],press:.8,drive:4,echo:[.085,.25]} };
  const PLAIN = {voice:'mine',pitch:0,size:0,bass:0,bright:0,tune:0,speed:0};
  const changed = o => !!o && Object.keys(PLAIN).some(k => (o[k] ?? PLAIN[k]) !== PLAIN[k]);
  const breathe = () => new Promise(r => setTimeout(r));

  function shelf(x, sr, hz, db, high){          // bass and treble
    if(!db) return; const A=10**(db/40), w=2*Math.PI*hz/sr, c=Math.cos(w)*(high?-1:1), a=Math.sin(w)*Math.SQRT1_2, q=2*Math.sqrt(A)*a, s=high?-1:1;
    const a0=(A+1)+(A-1)*c+q, b0=A*((A+1)-(A-1)*c+q)/a0, b1=s*2*A*((A-1)-(A+1)*c)/a0, b2=A*((A+1)-(A-1)*c-q)/a0, a1=s*-2*((A-1)+(A+1)*c)/a0, a2=((A+1)+(A-1)*c-q)/a0;
    let x1=0,x2=0,y1=0,y2=0; for(let i=0;i<x.length;i++){ const v=x[i], y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2; x2=x1; x1=v; y2=y1; y1=y; x[i]=y } }

  function band(x, sr, lo, hi){                 // only what a small speaker lets through
    for(const [hz,high] of [[lo,1],[lo,1],[hi,0],[hi,0]]){ const w=2*Math.PI*hz/sr, c=Math.cos(w), a=Math.sin(w)*Math.SQRT1_2, a0=1+a, b0=(high?1+c:1-c)/2/a0, b1=(high?-2:2)*b0, a1=-2*c/a0, a2=(1-a)/a0;
      let x1=0,x2=0,y1=0,y2=0; for(let i=0;i<x.length;i++){ const v=x[i], y=b0*(v+x2)+b1*x1-a1*y1-a2*y2; x2=x1; x1=v; y2=y1; y1=y; x[i]=y } } }

  function press(x, sr, amount){                // evens out loud and soft words, the way a studio does
    let r=0; for(const v of x) r+=v*v; const line=Math.sqrt(r/Math.max(1,x.length))*.7+1e-6, up=1-Math.exp(-1/(sr*.004)), down=1-Math.exp(-1/(sr*.12)), k=-.75*amount; let e=0;
    for(let i=0;i<x.length;i++){ const v=Math.abs(x[i]); e+=(v-e)*(v>e?up:down); if(e>line) x[i]*=(e/line)**k } }

  function space(x, sr, room, echo){            // echoes and a room, with time for them to fade out
    const out=new Float32Array(x.length+Math.round(sr*(echo?1.2:room>.2?1:.5))); out.set(x);
    if(echo){ const d=Math.round(echo[0]*sr); for(let i=d;i<out.length;i++) out[i]+=echo[1]*out[i-d] }
    if(room){ const wet=new Float32Array(out.length), hold=room>.2?.84:.72;
      for(const ms of [29.7,37.1,41.1,43.7]){ const L=Math.round(ms*sr/1000), z=new Float32Array(L); let d=0; for(let i=0;i<out.length;i++){ const w=z[i%L]; d+=.45*(w-d); z[i%L]=out[i]+hold*d; wet[i]+=w/4 } }
      for(const ms of [5,1.7]){ const L=Math.round(ms*sr/1000), z=new Float32Array(L); for(let i=0;i<wet.length;i++){ const w=z[i%L], v=wet[i]+.7*w; z[i%L]=v; wet[i]=w-.7*v } }
      for(let i=0;i<out.length;i++) out[i]+=room*3*wet[i] }
    const n=Math.round(sr*.2); for(let i=1;i<=n;i++) out[out.length-i]*=i/n; return out }

  async function pitch(x, sr){                  // Hz every 10 ms, 0 where there is no voiced sound
    const D=Math.max(1,Math.round(sr/8000)), r=sr/D, n=Math.floor(x.length/D), d=new Float32Array(n);
    for(let i=0;i<n;i++){ let s=0; for(let j=0;j<D;j++) s+=x[i*D+j]; d[i]=s/D }
    const hop=Math.round(r/100), W=Math.round(r*.035), lo=Math.floor(r/420), hi=Math.ceil(r/62), F=Math.max(0,Math.floor((n-W-hi-2)/hop));
    let loud=0; for(let i=0;i<n;i++) loud+=d[i]*d[i]; const floor=loud/Math.max(1,n)*.02*W;
    const cand=[], c=new Float32Array(hi+2);
    for(let f=0;f<F;f++){ if(f%2000===1999) await breathe();
      const o=f*hop, list=[[0,.46]]; let e0=0; for(let i=0;i<W;i++) e0+=d[o+i]**2;
      if(e0>floor){ let e=0; for(let i=0;i<W;i++) e+=d[o+lo-1+i]**2;
        for(let l=lo-1;l<=hi+1;l++){ let s=0; for(let i=0;i<W;i++) s+=d[o+i]*d[o+l+i]; c[l]=s/Math.sqrt(e0*e+1e-12); e+=d[o+l+W]**2-d[o+l]**2 }
        for(let l=lo;l<=hi;l++) if(c[l]>.4&&c[l]>=c[l-1]&&c[l]>c[l+1]){ const k=c[l-1]-2*c[l]+c[l+1]; list.push([r/(l+(k?(c[l-1]-c[l+1])/(2*k):0)), c[l]-.12*l/hi]) }
        list.sort((a,b)=>b[1]-a[1]); list.length=Math.min(list.length,6) }
      cand.push(list) }
    let score=[], back=[];                       // the smoothest path through the candidates
    cand.forEach((list,f)=>{ const now=[], from=[]; for(const [hz,s] of list){ let best=f?-1e9:0, k=0;
        if(f) cand[f-1].forEach(([p],j)=>{ const v=score[j]-(hz&&p?.9*Math.abs(Math.log2(hz/p)):hz||p?.14:0); if(v>best){ best=v; k=j } });
        now.push(best+s); from.push(k) } score=now; back.push(from) });
    const hz=new Float32Array(F); let k=score.indexOf(Math.max(...score)); for(let f=F-1;f>=0;f--){ hz[f]=cand[f][k][0]; k=back[f][k] }
    return hz }

  function marks(x, sr, hz){                    // one mark on every vocal beat, evenly spaced marks elsewhere
    const lp=Float32Array.from(x), g=1-Math.exp(-2*Math.PI*900/sr); let y=0, skew=0;
    for(let i=0;i<lp.length;i++) lp[i]=y+=g*(lp[i]-y); y=0; for(let i=lp.length-1;i>=0;i--){ lp[i]=y+=g*(lp[i]-y); skew+=y*y*y }
    const up=skew<0?-1:1, at=i=>hz[Math.max(0,Math.min(hz.length-1,Math.round(i/sr*100-1.75)))]||0, out=[], N=Math.round(sr*.005); let i=0, was=0;
    while(i<x.length){ const f=at(i), T=f?sr/f:N; let p=Math.round(i);
      if(f){ const a=Math.max(0,Math.round(was?i-.2*T:i)), b=Math.min(x.length-1,Math.round(was?i+.2*T:i+T)); let m=-1e9;
        for(let j=a;j<=b;j++){ const v=up*lp[j]-(was?Math.abs(j-i)/T*.15*Math.abs(lp[j]):0); if(v>m){ m=v; p=j } } }
      out.push({p,T,f}); was=f; i=Math.max(p,i-.2*T)+T }
    return out }

  function fft(re, im, inv){                    // in place, length a power of two
    const n=re.length; let t=fft['t'+n]; if(!t){ t=fft['t'+n]={c:new Float64Array(n/2),s:new Float64Array(n/2)}; for(let i=0;i<n/2;i++){ t.c[i]=Math.cos(2*Math.PI*i/n); t.s[i]=Math.sin(2*Math.PI*i/n) } }
    for(let i=1,j=0;i<n;i++){ let b=n>>1; for(;j&b;b>>=1) j^=b; j^=b; if(i<j){ let x=re[i]; re[i]=re[j]; re[j]=x; x=im[i]; im[i]=im[j]; im[j]=x } }
    for(let len=2;len<=n;len<<=1){ const h=len>>1, st=n/len; for(let i=0;i<n;i+=len) for(let k=0;k<h;k++){ const c=t.c[k*st], q=inv?t.s[k*st]:-t.s[k*st], a=i+k, b=a+h, x=re[b]*c-im[b]*q, y=re[b]*q+im[b]*c; re[b]=re[a]-x; im[b]=im[a]-y; re[a]+=x; im[a]+=y } }
    if(inv) for(let i=0;i<n;i++){ re[i]/=n; im[i]/=n } }

  // The shape the mouth gives the sound at one vocal beat, with the pitch taken out (after CheapTrick, M. Morise 2015).
  function mouth(x, m, sr, N){
    const re=new Float64Array(N), im=new Float64Array(N), h=Math.min(N/2-1,Math.round(1.5*m.T)), f0=sr/m.T; let e=0;
    for(let i=-h;i<=h;i++){ const w=.5+.5*Math.cos(Math.PI*i/h), v=(x[m.p+i]||0)*w; re[(i+N)%N]=v; e+=w*w }
    fft(re,im); const H=N/2, P=new Float64Array(N), C=new Float64Array(2*N+1), w=Math.max(1,f0*2/3/sr*N);
    for(let k=0;k<=H;k++) P[k]=(re[k]*re[k]+im[k]*im[k])/e; for(let k=1;k<H;k++) P[N-k]=P[k];
    const low=Math.round(f0/sr*N); for(let k=0;k<low/2;k++) P[k]=P[N-k||0]=Math.max(P[k],P[low-k]||0);
    for(let k=0;k<2*N;k++) C[k+1]=C[k]+P[k%N];                // running sum, centred on 0 Hz
    const at=u=>{ const j=Math.floor(u); return C[j]+(C[j+1]-C[j])*(u-j) };
    for(let k=0;k<N;k++){ const c=(k<=H?k:k-N)+N+.5; re[k]=Math.log((at(c+w/2)-at(c-w/2))/w+1e-12); im[k]=0 }
    fft(re,im,true);
    for(let q=0;q<N;q++){ const s=(q<=H?q:N-q)/sr*f0, k=s?Math.sin(Math.PI*s)/(Math.PI*s):1; re[q]*=k*(1.3-.3*Math.cos(2*Math.PI*s)); im[q]=0 }
    fft(re,im); return Float32Array.from(re.subarray(0,H+1)) }              // log power

  // How much of each band repeats from beat to beat; the rest is breath.
  function steadiness(x, sr, M){
    const cut=[1200,3200,6500], lows=cut.map(hz=>{ let y=x; for(let r=0;r<2;r++){ const g=1-Math.exp(-2*Math.PI*hz/sr), z=new Float32Array(x.length); let a=0; for(let i=0;i<x.length;i++) z[i]=a+=g*(y[i]-a); a=0; for(let i=x.length-1;i>=0;i--) z[i]=a+=g*(z[i]-a); y=z } return y });
    const band=(b,i)=>(b<3?lows[b][i]:x[i])-(b?lows[b-1][i]:0);
    const raw=M.map((m,k)=>{ if(!m.f) return null; return [0,1,2,3].map(b=>{ let best=0; for(const n of [M[k+1],M[k-1]]){ if(!n||!n.f) continue; const h=Math.round(m.T*.5), D=b>1?3:2;
        for(let d=-D;d<=D;d++){ let ab=0,aa=1e-12,bb=1e-12; for(let i=-h;i<h;i+=1){ const p=m.p+i, q=n.p+i+d; if(p<0||q<0||p>=x.length||q>=x.length) continue; const u=band(b,p), v=band(b,q); ab+=u*v; aa+=u*u; bb+=v*v } best=Math.max(best,ab/Math.sqrt(aa*bb)) } } return Math.min(1,Math.max(0,best)) }) });
    return raw.map((r,k)=>r&&r.map((v,b)=>{ let s=0,n=0; for(let j=k-2;j<=k+2;j++) if(raw[j]){ s+=raw[j][b]; n++ } return s/n })) }

  // Reads between two samples along a curve. A straight line would lose the sharpest part of the sound.
  const at=(x,u)=>{ const j=Math.floor(u); if(j<1||j+2>=x.length) return 0; const z=u-j, a=x[j-1], b=x[j], c=x[j+1], d=x[j+2]; return b+.5*z*(c-a+z*(2*a-5*b+4*c-d+z*(3*(b-c)+d-a))) };
  // The part above `hz`, where the edge of every word is.
  const edge=(x,sr,hz)=>{ const y=Float32Array.from(x), w=2*Math.PI*hz/sr, c=Math.cos(w); for(const back of [0,1]){ for(const Q of [.5412,1.3066]){ const a=Math.sin(w)/2/Q, a0=1+a, b0=(1+c)/2/a0, a1=-2*c/a0, a2=(1-a)/a0; let x1=0,x2=0,y1=0,y2=0; for(let i=0;i<y.length;i++){ const v=y[i], q=b0*(v-2*x1+x2)-a1*y1-a2*y2; x2=x1; x1=v; y2=y1; y1=q; y[i]=q } } y.reverse() } return y };

  const note=(scale,d)=>12*Math.floor(d/5)+scale[(d%5+5)%5];

  // Rebuilds the voiced sound from its mouth shape at a new pitch. The consonants and the crisp top of every vowel stay the speaker's own.
  async function rebuild(x, sr, M, o){
    const {up, size, range, mid, speed, old, tune, root, breath, harm=0, clear=0, whisper=0}=o, N=sr>50000?4096:2048, H=N/2, out=new Float32Array(Math.round(x.length/speed)+1), st=steadiness(x,sr,M), shape=new Map(), scale=[0,2,4,7,9], CUT=2600, crisp=whisper?null:edge(x,sr,CUT/size), real=Math.sqrt(1-breath*breath);
    let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647*2-1;
    const env=k=>{ let e=shape.get(k); if(!e){ e=mouth(x,M[k],sr,N); shape.set(k,e); if(shape.size>12) shape.delete(shape.keys().next().value) } return e };
    let t=0, k=0, wob=0, held=null, since=0, turn=Date.now(); if(!M.length) return out;
    while(t<out.length){
      if(Date.now()-turn>40){ await breathe(); turn=Date.now() }
      const src=t*speed; while(k<M.length-1&&Math.abs(M[k+1].p-src)<=Math.abs(M[k].p-src)) k++;
      const m=M[k];
      if(!m.f){ const h=m.T, a=Math.max(0,Math.ceil(t-h)), b=Math.min(out.length-1,Math.floor(t+h)), c=speed===1?m.p:Math.round(src); held=null;   // never the same slice twice, which would buzz
        for(let i=a;i<=b;i++) out[i]+=(.5+.5*Math.cos(Math.PI*(i-t)/h))*at(x,(i-t)*Math.sqrt(size)+c);
        t+=m.T; continue }
      let f=mid*up*(m.f/mid)**range;
      if(tune){ const n=69+12*Math.log2(f/440)-root;       // snaps to a note at once and stays on it, like a sung line
        if(held===null||(Math.abs(n-note(scale,held))>1.1&&t-since>.1*sr)){ let best=0; for(let d=-15;d<=15;d++) if(Math.abs(note(scale,d)-n)<Math.abs(note(scale,best)-n)) best=d; held=best; since=t }
        f=f**(1-tune)*(440*2**((note(scale,held+harm)+root-69)/12))**tune }
      if(old){ wob=.9*wob+.1*rnd(); f*=1+.03*Math.sin(t/sr*2*Math.PI*5.1)+.12*wob }
      f=Math.min(700,Math.max(50,f)); const P=sr/f;
      // mouth shape between this beat and the next, moved up or down for a smaller or larger head
      const nx=M[k+1]; let z=nx&&nx.f&&nx.p>m.p?Math.min(1,Math.max(0,(src-m.p)/(nx.p-m.p))):0; 
      const A=env(k), B=z?env(k+1):A, re=new Float64Array(N), im=new Float64Array(N), L=new Float64Array(H+1);
      for(let i=0;i<=H;i++){ let u=i/size; if(i>.55*H) u=i-(.55*H-.55*H/size)*Math.max(0,(H-i)/(.45*H)); u=Math.min(H-1e-3,Math.max(0,u)); const j=Math.floor(u), g=u-j, a=A[j]+(A[j+1]-A[j])*g; L[i]=(z?a+(B[j]+(B[j+1]-B[j])*g-a)*z:a)+4*Math.log(Math.min(1,Math.max(.03,i/H*sr/140))) }
      for(let i=0;i<N;i++) re[i]=L[i<=H?i:N-i]/2; fft(re,im,true);         // smallest delay that gives this shape
      for(let i=0;i<N;i++){ re[i]*=i===0||i===H?1:i<H?2:0; im[i]=0 } fft(re,im);
      const S=st[k]||[1,1,.6,.3], voiced=new Float64Array(H+1);
      for(let i=0;i<=H;i++){ const hz=i/H*sr/2, c=[500,2200,4800,9000]; let b=0; while(b<3&&hz>c[b+1]) b++; const g=b<3?Math.min(1,Math.max(0,(hz-c[b])/(c[b+1]-c[b]))):0, v=S[b]*(1-g)+(b<3?S[b+1]:S[3])*g; voiced[i]=whisper?0:Math.min(1,Math.max(clear||0,Math.max([.99,.95,.82,.55][b]*(1-g)+[.95,.82,.55,.55][b]*g,v*v)*(1-breath*Math.min(1,hz/3500)))) }
      const nr=new Float64Array(N), ni=new Float64Array(N), len=Math.min(N>>1,Math.round(P)); let mean=0; for(let i=0;i<len;i++){ nr[i]=Math.sqrt(-2*Math.log((rnd()+1)/2+1e-9))*Math.cos(Math.PI*rnd()); mean+=nr[i] } for(let i=0;i<len;i++) nr[i]-=mean/len; fft(nr,ni);
      const start=Math.floor(t), frac=t-start, amp=Math.sqrt(P);
      for(let i=0;i<=H;i++){ const hz=i/H*sr/2, top=crisp?1/(1+(hz/CUT)**8):1, g=Math.exp(re[i])*(top+(1-top)*breath), hr=g*Math.cos(im[i]), hi=g*Math.sin(im[i]), d=-2*Math.PI*i*frac/N, pv=amp*Math.sqrt(voiced[i]), pn=Math.sqrt(1-voiced[i]);
        const er=pv*Math.cos(d)+pn*nr[i], ei=pv*Math.sin(d)+pn*ni[i]; re[i]=hr*er-hi*ei; im[i]=hr*ei+hi*er }
      im[0]=im[H]=0; for(let i=1;i<H;i++){ re[N-i]=re[i]; im[N-i]=-im[i] } fft(re,im,true);
      const end=Math.min(H,out.length-start), gain=old?1+.12*Math.sin(t/sr*2*Math.PI*5.1+1)+.08*rnd():1; for(let i=0;i<end;i++) out[start+i]+=gain*re[i]*(i>H*.75?(H-i)/(H*.25):1);
      for(let i=1;i<=Math.min(240,start);i++) out[start-i]+=gain*re[N-i]*(.5+.5*Math.cos(Math.PI*i/241));   // the moment before the beat; cutting it off is what buzzed
      if(crisp){ const h=m.T/size, g=gain*real*Math.sqrt(P/m.T*size), a=Math.max(0,Math.ceil(t-h)), b=Math.min(out.length-1,Math.floor(t+h)); for(let i=a;i<=b;i++) out[i]+=g*(.5+.5*Math.cos(Math.PI*(i-t)/h))*at(crisp,(i-t)*size+m.p) }
      t+=P }
    return out }

  // Lays the speaker's own vocal beats closer or further apart, so a small change of pitch or pace keeps their real sound.
  function splice(x, sr, M, up, speed){
    const out=new Float32Array(Math.round(x.length/speed)+1); let t=0, k=0; if(!M.length) return out;
    while(t<out.length){ const src=t*speed; while(k<M.length-1&&Math.abs(M[k+1].p-src)<=Math.abs(M[k].p-src)) k++;
      const m=M[k], h=m.T, P=m.f?m.T/up:m.T, a=Math.max(0,Math.ceil(t-h)), b=Math.min(out.length-1,Math.floor(t+h)), c=(m.f||speed===1?m.p:Math.round(src))-Math.round(t);   // whole samples, so nothing is blurred
      for(let i=a;i<=b;i++) if(x[i+c]!==undefined) out[i]+=(m.f?P/h:1)*(.5+.5*Math.cos(Math.PI*(i-t)/h))*x[i+c];
      t+=P }
    return out }

  // Robot: every vocal beat laid back on one note, through a short metal echo.
  function robot(x, sr, M, f, size, speed){
    const out=new Float32Array(Math.round(x.length/speed)+1); let t=0, k=0;
    while(t<out.length){ const src=t*speed; while(k<M.length-1&&Math.abs(M[k+1].p-src)<=Math.abs(M[k].p-src)) k++;
      const m=M[k], P=m.f?sr/Math.min(600,Math.max(50,f)):m.T, h=m.T/size, a=Math.max(0,Math.ceil(t-h)), b=Math.min(out.length-1,Math.floor(t+h)), gain=Math.min(1.6,P/h);
      for(let i=a;i<=b;i++){ out[i]+=gain*(.5+.5*Math.cos(Math.PI*(i-t)/h))*at(x,(i-t)*size+m.p) }
      t+=P }
    const L=Math.round(sr*.0062), z=new Float32Array(L); for(let i=0;i<out.length;i++){ const w=z[i%L]; z[i%L]=out[i]+.55*w; out[i]=.6*out[i]+.6*w } shelf(out,sr,2500,4,true);
    return out }

  // How loud the speech itself is, and a gate that follows the speaker, so nothing is heard between words but the voice's own room.
  function levels(x, sr){ const F=Math.round(sr/100), e=new Float32Array(Math.ceil(x.length/F)); for(let f=0;f<e.length;f++){ let s=0; for(let i=f*F;i<(f+1)*F&&i<x.length;i++) s+=x[i]*x[i]; e[f]=Math.sqrt(s/F) } const by=Array.from(e).sort((a,b)=>b-a); return {F,e,said:by[Math.floor(by.length*.15)]||0} }
  function gate(out, sr, {F,e,said}, speed){ let q=0; const on=Float32Array.from(e,(_,f)=>{ for(let j=Math.max(0,f-14);j<=f+4&&j<e.length;j++) if(e[j]>said*.03) return 1; return 0 });
    for(let f=0;f*F<out.length;f++){ const to=on[Math.min(on.length-1,Math.round(f*speed))]?1:.02, was=q; q+=(to-q)*(to===1?.7:.2); for(let i=0;i<F&&f*F+i<out.length;i++) out[f*F+i]*=was+(q-was)*i/F } }
  function limit(x, sr, top){                    // catches the loudest peaks without turning the rest down
    const B=Math.round(sr/500), n=Math.ceil(x.length/B)+1, g=new Float32Array(n).fill(1); for(let i=0;i<x.length;i++){ const v=Math.abs(x[i]); if(v>top){ const b=i/B|0; for(let j=Math.max(0,b-1);j<=b+1&&j<n;j++) g[j]=Math.min(g[j],top/v) } }
    for(let i=1;i<n;i++) g[i]=Math.min(g[i],g[i-1]+.03); for(let i=n-2;i>=0;i--) g[i]=Math.min(g[i],g[i+1]+.25); for(let i=0;i<x.length;i++){ const b=i/B|0, u=i%B/B; x[i]=Math.max(-top,Math.min(top,x[i]*(g[b]*(1-u)+(g[b+1]??1)*u))) } }

  const pace = o => (VOICES[o?.voice]?.speed||1)*2**((o?.speed||0)/20)*(o?.rate||1);      // how many times quicker it comes out

  async function change(x, sr, o){
    if(!x.length) return x; o={...PLAIN,...o}; const v=VOICES[o.voice]||{}, hz=await pitch(x,sr), M=marks(x,sr,hz); await breathe();
    const sorted=Array.from(hz).filter(Boolean).sort((a,b)=>a-b), mid=sorted[sorted.length>>1]||150, semis=2**((o.pitch+(v.semis||0))/12), speed=pace(o), tune=Math.max(v.tune||0,o.tune/100);
    // The head size follows the voice asked for: a typical man is near 115 Hz, a typical woman near 205 Hz with a mouth about a sixth shorter.
    const own=Math.min(1,Math.max(0,Math.log2(mid/115)/Math.log2(205/115))), up=v.to?Math.max(v.to/mid,v.lift||0):1;
    const size=Math.min(v.wild?1.6:1.35,Math.max(v.wild?.58:.72,v.to?1.17**(v.head-own):1))*2**(-o.size/30), root=Math.round(69+12*Math.log2(mid*up*semis/440));
    const same=!v.to&&!v.robot&&!v.whisper&&!tune&&size===1&&speed===1&&semis===1, how={up:up*semis,size,range:v.range||1,mid,speed,old:v.old,tune,root,breath:v.breath||0,clear:v.tune?.6:0,whisper:v.whisper};
    let out=same?Float32Array.from(x):v.robot?robot(x,sr,M,Math.min(150,Math.max(85,mid*.8))*semis,size,speed):(v.soft||(!v.to&&!v.whisper&&semis===1))&&!tune&&size===1?splice(x,sr,M,semis,speed):await rebuild(x,sr,M,how);
    if(v.tune){                                  // two more singers on the notes above and below, and a short echo
      const hi=await rebuild(x,sr,M,{...how,harm:2,size:size*1.03}), lo=await rebuild(x,sr,M,{...how,harm:-2,size:size*.98}), a=Math.round(sr*.013), b=Math.round(sr*.019), e=Math.round(sr*.12);
      const dry=out; out=new Float32Array(dry.length); for(let i=0;i<out.length;i++) out[i]=dry[i]+.34*(hi[i-a]||0)+.26*(lo[i-b]||0)+.16*(out[i-e]||0) }
    if(v.band) band(out,sr,...v.band);
    if(v.bass) shelf(out,sr,200,v.bass); if(v.bright) shelf(out,sr,3000,v.bright,true);
    if(v.old) shelf(out,sr,4200,-5,true);
    if(v.press) press(out,sr,v.press);
    if(!same&&!v.band){ const top=y=>{ const p=z=>{ let s=1e-12; for(const q of z) s+=q*q; return s }; return 10*Math.log10(p(edge(y,sr,3000))/p(edge(y,sr,300))) }; let lost=1; for(let k=0;k<3&&lost>.5;k++){ lost=Math.min(9,top(x)-(v.dull||0)-top(out)); if(lost>.5) shelf(out,sr,2600,lost,true) } }   // as crisp as the recording it came from
    const from=levels(x,sr), even=()=>{ const g=Math.min(8,from.said/(levels(out,sr).said||1)); for(let i=0;i<out.length;i++) out[i]*=g };
    if(o.voice!=='mine') gate(out,sr,from,speed); even();
    if(v.drive){ const k=from.said*2.5+1e-6; for(let i=0;i<out.length;i++) out[i]=k*Math.tanh(out[i]/k*v.drive); band(out,sr,...v.band); even() }
    if(v.room||v.echo) out=space(out,sr,v.room||0,v.echo);
    shelf(out,sr,170,o.bass); shelf(out,sr,3500,o.bright,true); limit(out,sr,.95);
    return out }
  return {VOICES, PLAIN, changed, change, pitch, pace};
})();
