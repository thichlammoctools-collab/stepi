import pk,numpy as np,json
BM,B=pk.load('base.pack'); TM,T=pk.load('targets.pack')
def target(n):
    o,c,s=TM['targets'][n]; i=np.cumsum(T['idx'][o:o+c].astype(np.int64))
    d=[np.cumsum((T[a+'lo'][o:o+c].astype(np.uint16)|(T[a+'hi'][o:o+c].astype(np.uint16)<<8)).astype(np.int16).astype(np.int64)).astype(np.int64) for a in 'xyz']
    d=[((x+32768)%65536-32768)*s for x in d]; return i,np.stack(d,1)
def shape(w):
    v=B['positions'].reshape(-1,3).astype(float).copy()
    for n,k in w.items():
        if k: i,d=target(n); v[i]+=d*k
    return v
def macro(g,race='asian',muscle=.6,weight=.45,height=.6,prop=.6,cup=.5,firm=.5,race2=None,mix=0):
    w={}; add=lambda n,k: w.__setitem__(n,w.get(n,0)+k) if n in TM['targets'] and k>0 else None
    tri=lambda x:{'min':max(0,1-2*x),'average':1-abs(2*x-1),'max':max(0,2*x-1)}
    add(f'macrodetails/{race}-{g}-young',1-mix); race2 and add(f'macrodetails/{race2}-{g}-young',mix)
    for m,a in tri(muscle).items():
        for q,b in tri(weight).items():
            k=a*b
            add(f'macrodetails/universal-{g}-young-{m}muscle-{q}weight',k)
            add(f'macrodetails/height/{g}-young-{m}muscle-{q}weight-'+('maxheight' if height>.5 else 'minheight'),k*abs(2*height-1))
            add(f'macrodetails/proportions/{g}-young-{m}muscle-{q}weight-'+('idealproportions' if prop>.5 else 'uncommonproportions'),k*abs(2*prop-1))
            if g=='female':
                for c,x in tri(cup).items():
                    for f,y in tri(firm).items(): add(f'breast/{g}-young-{m}muscle-{q}weight-{c}cup-{f}firmness',k*x*y)
    return w
def joints(v): return {k:v[i].mean(0) for k,i in BM['joints'].items()}
def proxy(f,v):
    m,p=pk.load(f); r=p['refs'].reshape(-1,3); w=p['weights'].reshape(-1,3); s=np.ones(3)
    for a in range(3):
        q=m['scale'][a]
        if q: s[a]=abs(v[q[0]][a]-v[q[1]][a])/q[2]
    P=(v[r]*w[:,:,None]).sum(1)+p['offsets'].reshape(-1,3)*s
    fs=p['faceSizes']; o=np.concatenate([[0],np.cumsum(fs.astype(int))]).astype(int); fv=p['faceVerts'];fu=p['faceUVs']
    tv=[];tu=[]
    for i,n in enumerate(fs.astype(int)):
        for k in range(1,n-1): tv.append([fv[o[i]],fv[o[i]+k],fv[o[i]+k+1]]); tu.append([fu[o[i]],fu[o[i]+k],fu[o[i]+k+1]])
    return m,P,np.array(tv),np.array(tu),p['uvs'].reshape(-1,2),p.get('deleteVerts'),r,w
def tris(q): q=q.reshape(-1,4); return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
