import os
# Dựng nhân vật: hình người MakeHuman (CC0) -> khung xương của Pose, quần áo, tóc, vùng cơ, xuất tệp gọn.
import mh,pk,numpy as np,json,base64,io,sys
from PIL import Image
CAT=json.load(open(pk.A+'catalog.json')); TX=pk.A+'textures/'
find=lambda k,i: next(x for x in CAT[k] if x['id']==i)
nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
BN=['pel','spi','che','nec','hea']+[n+s for s in 'RL' for n in ['cla','ua','ub','fa','han','th','ti','sh','ft','to']]+['tl%d'%i for i in range(5)]
IX={n:i for i,n in enumerate(BN)}
def bmap(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''; b=n[:-2] if s else n
    if b in('root','pelvis'): return [('pel',1)]
    if b=='spine05': return [('pel',.5),('spi',.5)]
    if b=='spine04': return [('spi',1)]
    if b=='spine03': return [('spi',.4),('che',.6)]
    if b in('spine01','spine02','breast'): return [('che',1)]
    if b in('clavicle','shoulder01'): return [('cla'+s,1)]
    if b=='upperarm01': return [('ua'+s,1)]
    if b=='upperarm02': return [('ub'+s,1)]
    if b.startswith('lowerarm'): return [('fa'+s,1)]
    if b=='wrist' or b.startswith('finger') or b.startswith('metacarpal'): return [('han'+s,1)]
    if b=='upperleg01': return [('th'+s,1)]
    if b=='upperleg02': return [('ti'+s,1)]
    if b.startswith('lowerleg'): return [('sh'+s,1)]
    if b=='foot': return [('ft'+s,1)]
    if b.startswith('toe'): return [('to'+s,1)]
    if b=='neck01': return [('che',.25),('nec',.75)]
    if b.startswith('neck'): return [('nec',1)]
    return [('hea',1)]
def rot(ax,a):
    ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
class Char: pass
def make(cfg):
    g=cfg['g']; w=mh.macro(g,**cfg['macro']); w.update(cfg.get('mod',{})); v0=mh.shape(w)
    eye={f'expression/units/asian/eye-{s}-closure':1. for s in('left','right')}; vb=mh.shape({**w,**eye}); ex='expression/units/asian/'
    plus=lambda d:mh.shape({**w,**{ex+k:w.get(ex+k,0)+x for k,x in d.items()}})
    vs=plus({'mouth-corner-puller':.7,'mouth-elevation':.25,'eyebrows-left-extern-up':.5,'eyebrows-right-extern-up':.5,'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'eye-left-slit':.25,'eye-right-slit':.25})
    vt=plus({'mouth-open':.45,'mouth-parling':.25}); raw,rawb=v0,vb
    J=mh.joints(v0); H={b['name']:J[b['head']] for b in mh.BM['bones']}; Tl={b['name']:J[b['tail']] for b in mh.BM['bones']}
    nb=len(mh.BM['bones']); W=np.zeros((len(v0),nb)); o=mh.B['wOff'].astype(int); vi=np.repeat(np.arange(len(v0)),np.diff(o)); np.add.at(W,(vi,mh.B['wBone'].astype(int)),mh.B['wVal']); W/=np.maximum(W.sum(1,keepdims=True),1e-9)
    names=[b['name'] for b in mh.BM['bones']]; par={b['name']:b['parent'] for b in mh.BM['bones']}
    # ngón tay thả lỏng
    M={n:np.eye(4) for n in names}
    def chain(n): return M[n] if par[n] is None or n==par[n] else M[n]
    order=[]
    def visit(n):
        order.append(n); [visit(m) for m in names if par[m]==n]
    [visit(n) for n in names if par[n] is None]
    def poser(curl,close):
        G={}
        for n in order:
            P=G[par[n]] if par[n] else np.eye(4); L=np.eye(4)
            if n.startswith('finger'):
                f,k=int(n[6]),int(n[8]); s=n[-1]; d=nz(Tl[n]-H[n]); kn=H['finger2-1.'+s]-H['finger5-1.'+s]; ax=nz(kn)
                cu=curl[f] if isinstance(curl,dict) else curl
                a=cu[k-1]*(.9+.05*f) if f>1 else [.14,.34,.34][k-1]*cfg.get('thumb',1)*(cu[0]>0 if isinstance(curl,dict) else 1)
                wd=nz(H['finger3-1.'+s]-H['wrist.'+s]); sg=1 if s=='L' else -1
                R=rot(ax,a*cfg.get('csg',1)*sg)
                if k==1 and f!=3: # khép các ngón lại
                    to=nz(Tl['finger3-1.'+s]-H['finger3-1.'+s]) if f>1 else nz(Tl['finger2-1.'+s]-H['finger2-1.'+s])
                    c_=np.cross(d,to); ang=np.arctan2(np.linalg.norm(c_),d@to)
                    if ang>1e-4: R=R@rot(c_,ang*((close*1.3 if f==5 else close) if f>1 else .5))
                if f==1 and cfg.get('aim') and a: # ngón cái tựa lên đốt giữa ngón trỏ
                    R=np.eye(3)
                    R1=rot(ax,(curl[2] if isinstance(curl,dict) else curl)[0]*(.9+.05*2)*cfg.get('csg',1)*sg); p0=H['finger2-1.'+s]
                    tgt=p0+R1@(H['finger2-2.'+s]-p0)
                    kv=nz(H['finger2-1.'+s]-H['finger5-1.'+s]); tgt=tgt+kv*cfg.get('side',0.)
                    d0=nz(Tl['finger1-3.'+s]-H['finger1-1.'+s]); d1=nz(tgt-H['finger1-1.'+s]); c_=np.cross(d0,d1); ang=np.arctan2(np.linalg.norm(c_),d0@d1)
                    if k==1 and ang>1e-4: R=rot(c_,ang*cfg['aim'])
                    elif k>1 and ang>1e-4: R=rot(c_,.14)
                L[:3,:3]=R; L[:3,3]=H[n]-R@H[n]
            G[n]=P@L
        poser.G=G
        GM=np.stack([G[n] for n in names])
        def pose(v):
            A=np.einsum('vb,bij->vij',W,GM); return np.einsum('vij,vj->vi',A[:,:3,:3],v)+A[:,:3,3]
        return pose
    pose=poser(cfg.get('curl',[.5,.78,.5]),2.1); G_=poser.G
    pt=lambda n,p:(G_[n]@np.append(p,1))[:3]
    fing={(s,f):[pt(f'finger{f}-{k}.{s}',H[f'finger{f}-{k}.{s}']) for k in (1,2,3)]+[pt(f'finger{f}-3.{s}',Tl[f'finger{f}-3.{s}'])] for s in 'LR' for f in range(1,6)}
    G1=os.environ.get('GRIP'); o=[-.28,-.38,-.26]; c_=[1.0,1.25,.85]
    vg=(poser({f:o for f in range(1,6)},-1.1) if G1=='xoe' else poser({1:c_,2:o,3:c_,4:c_,5:c_},.95) if G1=='chi' else poser(c_,.95))(v0)
    v0=pose(v0); vb=pose(vb); vs=pose(vs); vt=pose(vt)
    f=np.array([-1,1,-1.]); v0=v0*f; vb=vb*f; vs=vs*f; vt=vt*f; vg=vg*f; H={k:x*f for k,x in H.items()}; Tl={k:x*f for k,x in Tl.items()}
    hip=(H['upperleg01.L']+H['upperleg01.R'])/2; leg=np.mean([np.linalg.norm(H['lowerleg01.'+s]-H['upperleg01.'+s])+np.linalg.norm(H['foot.'+s]-H['lowerleg01.'+s]) for s in 'LR']); S=.87/leg
    X=lambda p:(p-hip)*S; v0=X(v0); vb=X(vb); vs=X(vs); vt=X(vt); vg=X(vg)
    if os.environ.get('GRIP') in('xoe','chi'): vg=v0+(vg-v0)*.25
    H={k:X(x) for k,x in H.items()}; Tl={k:X(x) for k,x in Tl.items()}
    # khớp cũ -> khớp mới theo đúng số đo của Pose
    old={},{}; O={}; N={}; O['pel']=N['pel']=np.zeros(3); shy=np.mean([H['upperarm01.'+s][1] for s in 'LR']); ts=.46/shy
    O['spi']=H['spine04']; N['spi']=O['spi']*[1,ts,1]; O['che']=np.array([0,.34/ts,H['spine02'][2]]); N['che']=np.array([0,.34,O['che'][2]]); 
    O['nec']=H['neck01']; N['nec']=O['nec']*[1,ts,1]; hs=cfg.get('head',1.)
    hc=H['head']+np.array([0,.055,-.012]); O['hea']=hc; N['hea']=hc*[1,ts,1]; print(g,'S',round(S,4),'torso',round(ts,3),'hipw',H['upperleg01.R'][0],'sho',H['upperarm01.R'],'headY',hc,'neck',O['nec'],'len',{k:[round(np.linalg.norm(H[b+'.R']-H[a+'.R']),3)] for k,a,b in [('th','upperleg01','lowerleg01'),('sh','lowerleg01','foot'),('ua','upperarm01','lowerarm01'),('fa','lowerarm01','wrist'),('ft','foot','toe2-1')]})
    A={n:np.eye(3) for n in BN}; ax={}
    ds=np.diag([1,ts,1.]); 
    for n in('pel','spi','che'): A[n]=ds
    A['nec']=ds; A['hea']=np.eye(3)*hs
    st=lambda d,k:np.eye(3)+(k-1)*np.outer(d,d); shw=cfg['shw']
    for s,sx in(('R',1),('L',-1)):
        h=H['upperleg01.'+s];k=H['lowerleg01.'+s];a=H['foot.'+s];b=(H['toe2-1.'+s]+H['toe3-1.'+s])/2
        d=k-h; l=np.linalg.norm(d); d/=l; N['th'+s]=np.array([sx*.092,0,0.]); O['th'+s]=h; O['ti'+s]=H['upperleg02.'+s]; N['ti'+s]=N['th'+s]+(O['ti'+s]-h)*.44/l; A['th'+s]=A['ti'+s]=st(d,.44/l)
        N['sh'+s]=N['th'+s]+d*.44; O['sh'+s]=k; e=a-k; m=np.linalg.norm(e); e/=m; A['sh'+s]=st(e,.43/m); N['ft'+s]=N['sh'+s]+e*.43; O['ft'+s]=a; O['to'+s]=b
        O['cla'+s]=H['clavicle.'+s]; N['cla'+s]=O['cla'+s]*[1,ts,1]; u=H['upperarm01.'+s]; q=H['lowerarm01.'+s]; r=H['wrist.'+s]; tgt=np.array([sx*shw,.46,u[2]]); O['ua'+s]=u; N['ua'+s]=tgt
        c=O['cla'+s]; A['cla'+s]=np.diag([(tgt[0]-N['cla'+s][0])/(u[0]-c[0]),ts,1.])
        d=q-u; l=np.linalg.norm(d); d/=l; A['ua'+s]=A['ub'+s]=st(d,.27/l); O['ub'+s]=H['upperarm02.'+s]; N['ub'+s]=tgt+(O['ub'+s]-u)*.27/l; N['fa'+s]=tgt+d*.27; O['fa'+s]=q; e=r-q; m=np.linalg.norm(e); e/=m; A['fa'+s]=st(e,.25/m); N['han'+s]=N['fa'+s]+e*.25; O['han'+s]=r
    for i in range(5): O['tl%d'%i]=O['hea']; N['tl%d'%i]=N['hea']; A['tl%d'%i]=A['hea']
    RW=np.zeros((len(v0),len(BN)))
    for i,n in enumerate(names):
        for b,k in bmap(n): RW[:,IX[b]]+=W[:,i]*k
    # bàn chân: giữ hướng thẳng, mắt cá cao 8 cm so với đế
    fd={}
    for s in 'RL':
        d=O['to'+s]-O['ft'+s]; yaw=np.arctan2(d[0],-d[2]); R=rot(np.array([0,1.,0]),yaw); fd[s]=yaw; k=cfg.get('foot',1.)
        A['ft'+s]=A['to'+s]=R*k; O['to'+s]=O['to'+s]; N['to'+s]=N['ft'+s]+A['ft'+s]@(O['to'+s]-O['ft'+s])
    def warp(v,RW):
        r=np.zeros_like(v)
        for n,i in IX.items():
            m=RW[:,i]>0
            if m.any(): r[m]+=RW[m,i][:,None]*(N[n]+(v[m]-O[n])@A[n].T)
        return r
    c=Char(); c.raw=raw; c.rawb=rawb; c.tf=lambda p:X(p*f); c.v=v0; c.vb=vb; c.vs=vs; c.vt=vt; c.vg=vg; c.RW=RW; c.warp=warp; c.N=N; c.O=O; c.g=g; c.fing={k:[X(p*f)+N['han'+k[0]]-O['han'+k[0]] for p in v] for k,v in fing.items()}; c.S=S; c.vm=v0; return c

# ---------- lắp đồ ----------
def comps(tv,n):
    p=np.arange(n)
    def fnd(a):
        while p[a]!=a: p[a]=p[p[a]]; a=p[a]
        return a
    for a,b,d in tv:
        x=fnd(a)
        for y in(b,d):
            y=fnd(y); 
            if y!=x: p[y]=x
    return np.array([fnd(i) for i in range(n)])
def vnorm(P,tv):
    n=np.zeros_like(P); f=np.cross(P[tv[:,1]]-P[tv[:,0]],P[tv[:,2]]-P[tv[:,0]])
    for k in range(3): np.add.at(n,tv[:,k],f)
    return nz(n)
def smooth(P,tv,it,k=.5,keep=None):
    e=np.concatenate([tv[:,[0,1]],tv[:,[1,2]],tv[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); d=np.bincount(e.ravel(),minlength=len(P))[:,None].clip(1)
    for _ in range(it):
        q=np.zeros_like(P); np.add.at(q,e[:,0],P[e[:,1]]); np.add.at(q,e[:,1],P[e[:,0]]); n=P+(q/d-P)*k; P=n if keep is None else P+(n-P)*keep[:,None]
    return P
def hits(O,D,P,tv,far):
    # tia từ O theo D có gặp lưới trong khoảng far
    a=P[tv[:,0]];e1=P[tv[:,1]]-a;e2=P[tv[:,2]]-a; mid=a+(e1+e2)/3; r=np.zeros(len(O),bool)
    for i in range(0,len(O),400):
        o=O[i:i+400,None];d=D[i:i+400,None]; h=np.cross(d,e2[None]); det=(e1[None]*h).sum(-1); ok=np.abs(det)>1e-12; f=1/np.where(ok,det,1); s=o-a[None]; u=f*(s*h).sum(-1); q=np.cross(s,e1[None]); v=f*(d*q).sum(-1); t=f*(e2[None]*q).sum(-1)
        r[i:i+400]=(ok&(u>=-.02)&(v>=-.02)&(u+v<=1.02)&(t>-.012)&(t<far)).any(1)
    return r
def fit(c,f):
    m,P,tv,tu,uv,dv,r,w=mh.proxy(f,c.raw)
    W=(c.RW[r]*np.abs(w)[:,:,None]).sum(1); W/=W.sum(1,keepdims=True); return Part(m['id'],c.tf(P),tv,tu,uv,W)
class Part:
    def __init__(s,name,P,tv,tu,uv,W): s.n=name;s.P=P;s.tv=tv;s.tu=tu;s.uv=uv;s.W=W
    def keep(s,f): s.tv=s.tv[f];s.tu=s.tu[f]; return s
def erode(vis_v,tv,n,it):
    # bỏ mặt bị che hẳn, chừa lại vài vòng sát mép
    cov=vis_v.copy()
    for _ in range(it):
        bad=~cov[tv].all(1); c=cov.copy(); c[tv[bad].ravel()]=False; cov=c
    return cov
def clip(p,f):
    # cắt lưới theo f(P)>0, mép cắt phẳng
    val=f(p.P); P=list(p.P);uv=list(p.uv);W=list(p.W);tv=[];tu=[];cv={};cu={}
    def cut(a,b,ua,ub):
        t=val[a]/(val[a]-val[b]); k=(min(a,b),max(a,b)); 
        if k not in cv: cv[k]=len(P);P.append(p.P[a]+(p.P[b]-p.P[a])*t);W.append(p.W[a]+(p.W[b]-p.W[a])*t)
        k2=(k,min(ua,ub),max(ua,ub))
        if k2 not in cu: cu[k2]=len(uv);uv.append(p.uv[ua]+(p.uv[ub]-p.uv[ua])*t)
        return cv[k],cu[k2]
    for a,b in zip(p.tv,p.tu):
        q=[]
        for i in range(3):
            j=(i+1)%3
            if val[a[i]]>0: q.append((a[i],b[i]))
            if (val[a[i]]>0)!=(val[a[j]]>0): q.append(cut(a[i],a[j],b[i],b[j]))
        for k in range(1,len(q)-1): tv.append([q[0][0],q[k][0],q[k+1][0]]);tu.append([q[0][1],q[k][1],q[k+1][1]])
    p.P=np.array(P);p.uv=np.array(uv);p.W=np.array(W);p.tv=np.array(tv);p.tu=np.array(tu); return p
def shell(p,th):
    # viền gấp: thêm mặt trong ở mép hở để vải có bề dày
    e=np.concatenate([p.tv[:,[0,1]],p.tv[:,[1,2]],p.tv[:,[2,0]]]); eu=np.concatenate([p.tu[:,[0,1]],p.tu[:,[1,2]],p.tu[:,[2,0]]]); S=set(map(tuple,e)); n=vnorm(p.P,p.tv); nv=len(p.P); mp={};P=[];W=[];tv=[];tu=[]
    def inn(a):
        if a not in mp: mp[a]=nv+len(P);P.append(p.P[a]-n[a]*th);W.append(p.W[a])
        return mp[a]
    for (a,b),(ua,ub) in zip(e,eu):
        if (b,a) not in S: c,d=inn(a),inn(b); tv+=[[b,a,c],[b,c,d]];tu+=[[ub,ua,ua],[ub,ua,ub]]
    if P: p.P=np.concatenate([p.P,P]);p.W=np.concatenate([p.W,W]);p.tv=np.concatenate([p.tv,tv]);p.tu=np.concatenate([p.tu,tu])
    return p
def muscle(c,P,W):
    N=c.N; m=np.zeros((len(P),9)); g=lambda p,s:np.exp(-(((P-np.array(p))/np.array(s))**2).sum(1)); w=lambda *n:sum(W[:,IX[k]] for k in n)
    for s,sx in(('R',1),('L',-1)):
        own=(P[:,0]*sx>-.004); h,k,a=N['th'+s],N['sh'+s],N['ft'+s]; d=nz(k-h); r=P-h; t=r@d/.44; q=r-np.outer(r@d,d); fr=np.array([0,0,-1.]); fr=nz(fr-d*(fr@d)); lt=np.cross(d,fr)*1; an=np.arctan2(q@lt,q@fr); th=ss(.25,.7,w('th'+s,'ti'+s,'sh'+s,'pel'))*own
        fa=np.abs(an); m[:,0]+=th*ss(.10,.26,t)*(1-ss(.84,.97,t))*(1-ss(.95,1.35,fa)); m[:,1]+=th*ss(.17,.32,t)*(1-ss(.84,1.,t))*ss(1.85,2.25,fa)
        d=nz(a-k); r=P-k; t=r@d/.43; q=r-np.outer(r@d,d); fr=np.array([0,0,-1.]); fr=nz(fr-d*(fr@d)); an=np.abs(np.arctan2(q@np.cross(d,fr),q@fr)); m[:,2]+=ss(.4,.8,w('sh'+s))*ss(.05,.17,t)*(1-ss(.46,.66,t))*ss(1.35,1.85,an)*own
        m[:,3]+=own*ss(.35,.62,g([sx*.082,-.045,.13],[.085,.095,.115]))*ss(.0,.05,P[:,2]); m[:,4]+=own*ss(.3,.62,g([sx*.17,.02,.0],[.07,.085,.085])); m[:,5]+=own*ss(.35,.65,g([sx*.085,-.035,-.13],[.05,.06,.09]))*ss(0,.03,-P[:,2])
        sh=N['ua'+s]; m[:,6]+=own*ss(.35,.65,g(sh+np.array([sx*.035,-.02,0]),[.085,.105,.1])); m[:,7]+=own*ss(.3,.62,g([sx*.082,.355,-.14],[.085,.062,.11]))*ss(.0,.04,-P[:,2])
    m[:,8]=ss(.3,.62,g([0,.175,-.13],[.075,.12,.1]))*ss(0,.03,-P[:,2])+.8*ss(.3,.6,g([0,.12,.12],[.07,.10,.09]))*ss(0,.03,P[:,2]); arm=sum(W[:,IX[n+s]] for s in 'RL' for n in('fa','han')); return np.clip(m,0,1)*(1-ss(.3,.6,arm))[:,None]
def out(c,p,meta,bl=None):
    nr=meta.pop('nr',None); n=vnorm(p.P,p.tv) if nr is None else nr
    key=p.tv.ravel().astype(np.int64)*1000000+p.tu.ravel(); u,ix=np.unique(key,return_inverse=True); a=(u//1000000).astype(int); b=(u%1000000).astype(int)
    W=p.W[a]; o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); wi=np.floor(w*255+.5).astype(int); wi[:,0]+=255-wi.sum(1)
    m=muscle(c,p.P,p.W)[a] if meta.get('mus') else None; A=[('p','i2',np.round(p.P[a]/1.3*32767)),('n','i1',np.round(n[a]*127)),('u','u2',np.round(np.clip(p.uv[b],0,1)*65535)),('j','u1',o),('w','u1',wi)]
    if m is not None: side=ss(-.012,.012,p.P[a][:,0]); A+=[('a','u1',np.round(m[:,:4]*255)),('b','u1',np.round(m[:,4:8]*255)),('c','u1',np.round(np.stack([m[:,8],side],1)*255))]
    if bl is not None:
        for nm_,x in zip('defg',bl if isinstance(bl,list) else [bl]): A.append((nm_,'i2',np.round(np.clip(x[a]/.05,-1,1)*32767)))
    A.append(('i','u2' if len(a)<65536 else 'u4',ix.reshape(-1,3))); return {**meta,'nv':len(a),'nt':len(p.tv)},A

def hem(p,it):
    # làm trơn các đường mép hở
    e=np.concatenate([p.tv[:,[0,1]],p.tv[:,[1,2]],p.tv[:,[2,0]]]); S=set(map(tuple,e.tolist())); nb={}
    for a,b in e.tolist():
        if (b,a) not in S: nb.setdefault(a,[]).append(b); nb.setdefault(b,[]).append(a)
    ks=[k for k in nb if len(nb[k])==2]; A=np.array(ks); L=np.array([nb[k][0] for k in ks]); Rr=np.array([nb[k][1] for k in ks])
    for _ in range(it): p.P[A]=p.P[A]*.5+(p.P[L]+p.P[Rr])*.25
