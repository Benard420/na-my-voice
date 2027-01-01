/* Edits a take the way a sound editor would, on this device: finds the words of the script in the sound, closes long
   pauses, takes out an "erm" that stands alone, and writes captions. No AI model and nothing is uploaded. */
const Edit = (() => {
  // Where there is speech, in slices of a hundredth of a second, and how hissy each slice is (an s or a t is, an "erm" is not).
  function speech(x, sr){ const F=Math.round(sr/100), n=Math.floor(x.length/F), e=new Float32Array(n), z=new Float32Array(n);
    for(let f=0;f<n;f++){ let s=0,c=0; for(let i=f*F;i<(f+1)*F;i++){ s+=x[i]*x[i]; if((x[i]>0)!==(x[i-1]>0)) c++ } e[f]=Math.sqrt(s/F); z[f]=c/F*sr/2 }
    const by=Array.from(e).sort((a,b)=>b-a), said=by[Math.floor(n*.15)]||0, floor=by[Math.floor(n*.92)]||0, line=Math.max(said*.05,Math.min(floor*2.5,said*.3),1e-4), runs=[];
    for(let f=0;f<n;f++) if(e[f]>line){ const last=runs.at(-1); if(last&&f-last[1]<=8) last[1]=f+1; else runs.push([f,f+1]) }
    return {F,e,z,runs:runs.filter(([a,b])=>b-a>3)} }
  // How long a word takes to say, roughly: its beats, then its letters.
  const BUNCHED=/[\u0e00-\u0eff\u3040-\u30ff\u3400-\u9fff]/;       // Thai, Chinese and Japanese are written without spaces
  const split = text => text.trim().split(/\s+/).flatMap(w=>{ if(!BUNCHED.test(w)||!Intl.Segmenter) return [w]; const out=[]; for(const {segment:s,isWordLike:k} of new Intl.Segmenter(undefined,{granularity:'word'}).segment(w)) if(k||!out.length) out.push(s); else out[out.length-1]+=s; return out });
  const LATIN=/\p{Script=Latin}/u;
  const weigh = w => { const s=w.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''), d=(s.match(/\p{N}/gu)||[]).length, beats=s&&!LATIN.test(s)?(BUNCHED.test(s)?s.length:s.length*(/\p{Script=Arabic}|\p{Script=Hebrew}/u.test(s)?.6:.9)):(s.normalize('NFC').replace(/e$/,'').match(/[aeiouyàáâãèéêẹìíòóôọùúụīǐūǔāǎēěōǒńǹ]+/g)||[]).length; return Math.max(1,beats)+d*.9+.13*s.length+(/[.,!?;:…。、，！？।؟،؛۔]$/.test(w)?.45:0) };
  // Shares the words out over the stretches of speech so that each stretch gets as many as it has time for, and sentences end where the voice stops.
  function align(x, sr, text){ const S=speech(x,sr), words=split(text).filter(w=>/[\p{L}\p{N}]/u.test(w)), W=words.map(weigh); if(!words.length||!S.runs.length) return {...S,words:[],stray:[]};
    W[W.length-1]+=.3; const B=[]; for(const [a,b] of S.runs){ const last=B.at(-1); if(last&&a-last.b<12){ last.b=b } else B.push({a,b}) }
    B.forEach((s,i)=>{ let hiss=0, all=0; for(let f=s.a;f<s.b;f++){ all+=S.e[f]; if(S.z[f]>2600) hiss+=S.e[f] } const before=i?s.a-B[i-1].b:99, after=i<B.length-1?B[i+1].a-s.b:99; s.d=(s.b-s.a)/100; s.hum=hiss<all*.06&&s.d<1.2&&s.d>.12&&before>17&&after>17 });
    const n=words.length, sum=[0]; W.forEach(w=>sum.push(sum.at(-1)+w)); const typical=B.reduce((t,s)=>t+s.d,0)/sum[n]; let unit, pick=null, least=1e9;
    for(const guess of [1,.85,.7]){ unit=typical*guess; for(let turn=0;turn<4;turn++){ const best=Array.from({length:B.length+1},()=>new Float64Array(n+1).fill(1e9)), from=best.map(()=>new Int32Array(n+1)); best[0][0]=0;
      for(let j=0;j<B.length;j++) for(let i=0;i<=n;i++){ const c=best[j][i]; if(c>1e8) continue; const s=B[j];
        const none=c+(s.hum?.5:.8+s.d*2); if(none<best[j+1][i]){ best[j+1][i]=none; from[j+1][i]=i }
        for(let k=i+1;k<=n;k++){ const want=(sum[k]-sum[i])*unit, off=(want-s.d)/Math.sqrt(want*.25+.02); if(want>s.d*3+1) break; const stops=/[.,!?;:…。、，！？।؟،؛۔]["”’)]*$/; let cost=off*off+(k<n&&!stops.test(words[k-1])?.6:0); for(let q=i;q<k-1;q++) if(/[.!?。！？।؟۔]["”’)]*$/.test(words[q])) cost+=.5;
          if(c+cost<best[j+1][k]){ best[j+1][k]=c+cost; from[j+1][k]=i } } }
      if(best[B.length][n]>1e8) break;
      const way=[]; for(let j=B.length,i=n;j;j--){ const p=from[j][i]; way[j-1]=[p,i]; i=p }
      if(best[B.length][n]<least){ least=best[B.length][n]; pick=way }
      const time=B.reduce((t,s,j)=>t+(way[j][0]<way[j][1]?s.d:0),0); if(Math.abs(time/sum[n]-unit)<1e-4) break; unit=time/sum[n] } }
    const out=[], stray=[]; if(!pick){ B.splice(0,B.length,{a:B[0].a,b:B.at(-1).b}); pick=[[0,n]] }
    B.forEach((s,j)=>{ const [i,k]=pick[j]; if(i===k){ if(s.hum) stray.push([s.a,s.b]); return }
      const total=sum[k]-sum[i], cut=[s.a]; for(let q=i+1;q<k;q++){ const at=s.a+(s.b-s.a)*(sum[q]-sum[i])/total, reach=Math.min(W[q-1],W[q])*(s.b-s.a)/total*.45; let low=1e9, to=at;
          for(let f=Math.max(cut.at(-1)+3,Math.round(at-reach));f<=Math.min(s.b-3,at+reach);f++){ const v=(S.e[f-1]+2*S.e[f]+(S.e[f+1]||0))/4, u=(f-at)/reach, c=v*(1+1.6*u*u)+1e-5; if(c<low){ low=c; to=f } } cut.push(to) } cut.push(s.b);
      for(let q=i;q<k;q++) out.push({text:words[q],start:cut[q-i]/100,end:cut[q-i+1]/100}) });
    return {...S,words:out,stray} }

  // Closes pauses longer than a breath and trims both ends. With the words known, a hum that is not one of them goes too.
  const BREATH=32, LEAVE=22;
  function tighten(x, sr, text, only){ const A=align(x,sr,text||''), keep=(text?A.runs.filter(([a,b])=>only||!A.stray.some(([c,d])=>a>=c&&b<=d)):A.runs); if(!keep.length) return {y:x,cut:0};
    const F=A.F, parts=[], add=(a,b)=>{ a=Math.max(0,Math.round(a*F)); b=Math.min(x.length,Math.round(b*F)); const last=parts.at(-1); if(last&&a<=last[1]) last[1]=Math.max(b,last[1]); else if(b>a) parts.push([a,b]) };
    let from=Math.max(0,keep[0][0]-8); for(let i=0;i<keep.length;i++){ const end=keep[i][1], nx=keep[i+1]; if(!nx){ add(from,end+18); break } const gap=nx[0]-end, clean=!A.runs.some(([a])=>a>=end&&a<nx[0]);
      if(only||(gap<=BREATH&&clean)) continue; const left=Math.min(LEAVE+Math.max(0,gap-BREATH)*.06,30); add(from,end+Math.min(gap,left*.6)); from=nx[0]-Math.min(gap,left*.4) }
    const X=Math.round(sr*.008), len=parts.reduce((s,[a,b])=>s+b-a,0)-X*(parts.length-1), y=new Float32Array(Math.max(0,len)); let o=0;
    parts.forEach(([a,b],p)=>{ for(let i=a;i<b;i++){ const u=i-a, v=b-1-i, g=Math.min(p&&u<X?(u+.5)/X:1,p<parts.length-1&&v<X?(v+.5)/X:1); y[o+u]+=x[i]*g } o+=b-a-X });
    return {y,cut:(x.length-y.length)/sr} }

  const clock=s=>{ const m=Math.max(0,Math.round(s*1000)), p=(v,n=2)=>String(v).padStart(n,'0'); return p(Math.floor(m/36e5))+':'+p(Math.floor(m/6e4)%60)+':'+p(Math.floor(m/1000)%60)+','+p(m%1000,3) };
  // Short captions that end where a sentence or a breath does. Opens in CapCut, Premiere Pro, YouTube and the rest.
  function srt(words, offset=0, first=1, most=34){ const said=[], cues=[]; words.forEach((w,i)=>{ const p=words[i-1]; if(!p||/[.!?…。！？।؟۔]["”’)]*$/.test(p.text)||w.start-p.end>.5) said.push([w]); else said.at(-1).push(w) });
    for(const ph of said){ const long=ph.reduce((n,w)=>n+w.text.length+1,-1), share=long/Math.ceil(long/most); let c=null, used=0;      // a long sentence is shared out evenly, so no word is left on its own
      ph.forEach((w,i)=>{ const p=ph[i-1]; if(!c||used+w.text.length/2>share*(c.nth)+(/[,;:]$/.test(p.text)?-6:0)||c.text.length+w.text.length+1>most+4) cues.push(c={start:w.start,end:w.end,text:w.text,nth:(c?.nth||0)+1}); else { c.text+=(BUNCHED.test(c.text.at(-1))&&BUNCHED.test(w.text[0])?'':' ')+w.text; c.end=w.end } used+=w.text.length+1 }) }
    cues.forEach((q,i)=>{ const nx=cues[i+1]; q.end=nx?(nx.start-q.end<.4?nx.start:q.end+.2):q.end+.2 });
    return cues.map((q,i)=>(first+i)+'\n'+clock(q.start+offset)+' --> '+clock(q.end+offset)+'\n'+q.text+'\n').join('\n') }
  // A cleaned take with everything the person asked for: pauses, length, voice, and the time of every word in the result.
  const GENTLE=1.2;                             // more than a fifth quicker starts to sound rushed
  async function render(x, sr, {tight, fit=0, fx=null, text=''}){
    let y=x, rate=1; if(tight||fit){ y=tighten(y,sr,text,!tight).y; if(fit) rate=Math.min(GENTLE,Math.max(1,y.length/sr/Voice.pace(fx)/fit)) }
    const quick=Voice.pace(fx)*rate, A=align(y,sr,text), runs=A.runs, at=v=>+(v/quick).toFixed(2);
    const length=!runs.length?0:(tight||fit?y.length/sr:(runs.at(-1)[1]-runs[0][0])/100)/quick, words=A.words.map(w=>({text:w.text,start:at(w.start),end:at(w.end)}));
    const own=y; if(fx||rate>1.005) y=await Voice.change(y,sr,{...fx,rate}); return {y,words,length,own,quick} }
  return {speech, split, align, tighten, srt, render, GENTLE};
})();
