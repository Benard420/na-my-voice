import sys,os,random,numpy as np,onnx,onnxruntime as o
from onnx import helper,TensorProto
import kokoro_onnx as k
P='/tmp/lip/k.onnx'
if not os.path.exists(P):
    m=onnx.load('/tmp/kok/kokoro-v1.0.onnx'); g=m.graph
    n=[x for x in g.node if x.name=='/encoder/Round'][0]
    g.output.append(helper.make_tensor_value_info(n.output[0],TensorProto.FLOAT,None)); onnx.save(m,P)
    if len(sys.argv)<2: sys.exit()
w,N=int(sys.argv[1]),int(sys.argv[2])
so=o.SessionOptions(); so.intra_op_num_threads=1
s=o.InferenceSession(P,so,providers=['CPUExecutionProvider'])
K=k.Kokoro.from_session(s,'/tmp/kok/voices-v1.0.bin'); T=K.tokenizer
V=np.load('/tmp/kok/voices-v1.0.bin')
import json
S=json.load(open('sent.json'));L={'a':'en-us','b':'en-gb','e':'es','f':'fr-fr','h':'hi','i':'it','p':'pt-br'}
jobs=[]
for v in V.keys():
    if v[0] not in L: continue
    r=random.Random(v); c='a' if v[0] in 'ab' else v[0]; xs=S[c][:]; r.shuffle(xs)
    for x in xs[:9 if c=='a' else 8]: jobs.append((v,L[v[0]],x,r.choice([.85,1,1.15,1.3])))
for i,(v,l,x,sp) in enumerate(jobs):
    if i%N!=w: continue
    ph=''.join(c for c in T.phonemize(x,l) if c in T.vocab)[:500]; t=T.tokenize(ph)
    a,d=s.run(None,{'tokens':[[0,*t,0]],'style':V[v][len(t)].reshape(1,256),'speed':np.array([sp],np.float32)})
    d=np.maximum(1,np.asarray(d).reshape(-1))
    assert len(d)==len(t)+2,(d.shape,len(t))
    np.savez(f'd/{i:03d}-{v}.npz',a=(np.asarray(a).reshape(-1)*32767).astype(np.int16),d=d.astype(int),p=' '+ph+' ')
print('done',w,len(jobs))
