import numpy as np,base64,json
W=np.load('net.npz');W=[W[k] for k in W.files]
q=[];s=[]
for w in (W[0],W[2]):
    m=np.abs(w).max(1,keepdims=True)/127;q.append(np.round(w/m).astype(np.int8).tobytes());s.append(m[:,0])
b=base64.b64encode(q[0]+q[1]).decode()
f=np.concatenate([s[0],W[1],s[1],W[3]]).astype('<f4').tobytes()
json.dump({'b':b,'f':base64.b64encode(f).decode()},open('net.json','w'));print(len(b),len(f)*4//3)
