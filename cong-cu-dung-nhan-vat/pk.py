import gzip,json,struct,numpy as np
import os; A=os.environ.get('ARA3D_ASSETS','ara3d-data/package/assets/') # npm pack ara3d-data rồi giải nén
def load(f):
    b=open(A+f,'rb').read()
    if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
    n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n; r={}
    T=dict(Uint32Array='<u4',Uint16Array='<u2',Uint8Array='u1',Float32Array='<f4',Int16Array='<i2')
    for a in h['arrays']: r[a['name']]=np.frombuffer(b,T[a['type']],a['length'],o+a['offset'])
    return h['meta'],r
