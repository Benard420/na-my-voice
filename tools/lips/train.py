import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import numpy as np,glob,json,sys
SH=float(os.environ.get('SH',2));ST=int(os.environ.get('ST',1));LA=int(os.environ.get('LA',2));CX=int(os.environ.get('CX',5))
SR=24000;N=1024;H=600;B=20
lo,hi=100,7500;mel=lambda f:2595*np.log10(1+f/700);im=lambda m:700*(10**(m/2595)-1)
ed=im(np.linspace(mel(lo),mel(hi),B+2));fr=np.arange(N//2+1)*SR/N
FB=np.maximum(0,np.minimum((fr[None]-ed[:-2,None])/(ed[1:-1]-ed[:-2])[:,None],(ed[2:,None]-fr[None])/(ed[2:]-ed[1:-1])[:,None]))
FB/=FB.sum(1,keepdims=True)+1e-9
win=.5-.5*np.cos(2*np.pi*np.arange(N)/N)
def feats(a):
    n=len(a)//H; pad=np.pad(a,(N//2,N)); I=np.arange(n)[:,None]*H+H//2+np.arange(N)[None]
    P=np.abs(np.fft.rfft(pad[I]*win,axis=1))**2/N
    return np.log10(P@FB.T+1e-7)
# m a e o
T={}
def t(s,*w):
    for c in s:T[c]=w
t('mbp',1,0,0,0);t('aɑæɐʌɒa',0,1,0,0);t('ɛ',0,.5,.5,0);t('əɜɚ',.1,.4,.4,.1);t('iɪeyj',0,.1,.9,0)
t('oɔø',0,.25,0,.75);t('uʊwɯ',.05,0,0,.95);t('œ',0,.4,0,.6);t('szʦɕ',.1,0,.9,0);t('ʃʒʧʤ',.05,0,.35,.6);t('ɹ',.1,.1,.3,.5)
t('tdnlɾrθðʈɖɳçʂ',.2,.15,.65,0);t('kɡɣxŋɲʎh',.15,.35,.4,.1);t('fvʋβ',.55,0,.45,0);t('AI',0,.8,.2,0);t('OQ',0,.3,0,.7);t('WY',0,.5,0,.5);t(' .,!?;:—…“”"()¡¿',1,0,0,0)
def lab(d,p,n):
    Y=np.zeros((n,4));K=np.zeros(n,int);prev=np.array([1,0,0,0.]);i=0
    for q,(c,k) in enumerate(zip(p,d)):
        if ST and c in 'ˈˌ' and p[q+1] in T: w=np.array(T[p[q+1]])
        elif c in 'ˈˌːʰʲ̃ˑᵊᵻ' or c not in T: w=prev
        else: w=np.array(T[c])
        if c==' ' and k<=3 and 0<q<len(p)-1: w=prev
        Y[i:i+k]=w;K[i:i+k]=ord(c);prev=w;i+=k
    return Y,K
def run(fs,seed,aug):
    r=np.random.default_rng(seed);X=[];Y=[]
    for f in fs:
        z=np.load(f);a=z['a']/32768.;d=z['d'];p=str(z['p']);n=len(a)//H;y,_=lab(d,p,int(d.sum()));y=y[np.clip(np.arange(len(y))+int(SH),0,len(y)-1)]
        if aug:
            q=2**r.uniform(-.35,.35)  # other sizes of mouth and pitch
            m=int(len(a)/q);a=np.interp(np.arange(m)*q,np.arange(len(a)),a);yy=y;idx=np.minimum((np.arange(m//H)+.5)*q,len(y)-1).astype(int);y=yy[idx]
        F=feats(a);n=min(len(F),len(y));F=F[:n];y=y[:n];top=np.quantile(F.max(1),.95)
        if aug:
            x=np.linspace(-1,1,B);eq=r.uniform(-.7,.7)*x+r.uniform(-.4,.4)*np.sin(x*3*r.uniform(.5,2)+r.uniform(0,6))
            fl=top-r.uniform(2.2,5)+r.uniform(-.5,.3)*(x+1)
            P=10**(F+eq)+10**(fl)*r.exponential(1,F.shape)
            if r.random()<.5: # room
                k=r.uniform(.05,.3)
                for i in range(1,n):P[i]+=k*P[i-1]
            F=np.log10(P);top=np.quantile(F.max(1),.95)
        F=np.clip(F-top,-4,.6)
        F=np.concatenate([F[:1]]*(CX-1)+[F]);C=np.concatenate([F[i:len(F)-CX+1+i] for i in range(CX)],1)
        X.append(C[LA:]);Y.append(y[:len(y)-LA])  # answers for one step ago
    return np.concatenate(X).astype(np.float32),np.concatenate(Y).astype(np.float32)
if __name__=='__main__':
    fs=sorted(glob.glob('d/*.npz'));V=sorted({f.split('-')[-1] for f in fs});hold={'af_heart.npz','am_michael.npz','bm_george.npz','hf_beta.npz','em_alex.npz','if_sara.npz','ff_siwis.npz'}
    tr=[f for f in fs if f.split('-')[-1] not in hold];te=[f for f in fs if f.split('-')[-1] in hold]
    from concurrent.futures import ProcessPoolExecutor as PE
    with PE(4) as ex: xs=list(ex.map(run,[tr]*7+[te]*2,[0,1,2,3,4,5,6,0,99],[False]+[True]*6+[False,True]))
    A,D=xs[7];A2,D2=xs[8];X=np.concatenate([x[0] for x in xs[:7]]);Y=np.concatenate([x[1] for x in xs[:7]]);print(len(X),len(A))
    mu=X.mean(0);sd=X.std(0);X=(X-mu)/sd;r=np.random.default_rng(1);HU=48;f=np.float32
    W=[(r.normal(0,1,(HU,CX*B))/np.sqrt(CX*B)).astype(f),np.zeros(HU,f),(r.normal(0,1,(4,HU))*.1).astype(f),np.zeros(4,f)];M=[np.zeros_like(w) for w in W];S2=[np.zeros_like(w) for w in W]
    def fw(X):
        h=np.tanh(X@W[0].T+W[1]);z=h@W[2].T+W[3];z=np.exp(z-z.max(1,keepdims=True));return h,z/z.sum(1,keepdims=True)
    cw=1/Y.mean(0);cw=((cw/cw.mean())**float(os.environ.get('CW',.5))).astype(f)
    def rep(n,A,D):
        P=fw((A-mu)/sd)[1];g=D.max(1)>.85;a=P[g].argmax(1);b=D[g].argmax(1);c=np.zeros((4,4))
        np.add.at(c,(b,a),1);print(n,'acc',round((a==b).mean(),3),'m a e o',(c.diagonal()/c.sum(1)).round(2));return c
    BS=1024;E=14;st=E*(len(X)//BS);k=0
    for e in range(E):
        q=r.permutation(len(X))
        for i in range(0,len(X)-BS,BS):
            j=q[i:i+BS];x=X[j];h,p=fw(x);y=Y[j]*cw;g=(p*y.sum(1,keepdims=True)-y)/BS;gh=(g@W[2])*(1-h*h)
            G=[gh.T@x,gh.sum(0),g.T@h,g.sum(0)];k+=1;lr=8e-3*min(1,k/300)*.5*(1+np.cos(np.pi*min(1,k/st)))+1e-5
            for w,m,s,gr in zip(W,M,S2,G):
                m+=.1*(gr-m);s+=.001*(gr*gr-s);w-=lr*((m/(1-.9**k))/(np.sqrt(s/(1-.999**k))+1e-8)+(1e-4*w if w.ndim>1 else 0))
    print(rep('unseen voices',A,D).astype(int));rep('unseen, noisy',A2,D2)
    w0=W[0]/sd;np.savez('net.npz',w0,W[1]-w0@mu,W[2],W[3])
