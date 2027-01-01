/* Mouth shapes heard straight from the sound, so any language works: shut (m, b, p), aah, eee, ooo, as shares that add up to 1. A small net (5,000 numbers) that I trained on made-up speech in six languages. Nothing leaves the page. */
const Lips = (() => {
  const B=20, C=5, H=48, bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), q=new Int8Array(bytes('%b%').buffer), f=new Float32Array(bytes('%f%').buffer);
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
  /* A whole take: one answer every 25 ms. */
  function read(d,sr){ const hop=sr/40, n=Math.floor(d.length/hop), F=[]; for(let i=0;i<n;i++) F.push(hear(d,Math.round((i+.5)*hop),sr)); if(!n) return [];
    const top=Math.max(QUIET,F.map(b=>Math.max(...b)).sort((a,b)=>a-b)[Math.floor(n*.95)]); return F.map((_,i)=>shape([-3,-2,-1,0,1].map(k=>F[Math.max(0,Math.min(n-1,i+k))]),top)) }
  /* The microphone, moment by moment. */
  function live(){ let five=[], top=QUIET; return (d,sr)=>{ const b=hear(d,d.length-kit(sr).n/2,sr), m=Math.max(...b); top=Math.max(QUIET,m>top?top+(m-top)*.5:top-.0015); five.push(b); while(five.length<C) five.unshift(b); if(five.length>C) five.shift(); return shape(five,top) } }
  return {read,live};
})();
