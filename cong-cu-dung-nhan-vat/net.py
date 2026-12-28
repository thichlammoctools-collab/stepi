# Làm nét: chia nhỏ lưới da, khối và rãnh cơ, móng và khớp ngón.
from build import *
from PIL import ImageFilter
def subdiv(P,tv,tu,uv,n,giu=None):
    # chia mỗi cạnh làm đôi (uốn theo pháp tuyến), trừ cạnh nằm trọn trong vùng giu (mặt, đầu đã đủ dày)
    giu=np.zeros(len(P),bool) if giu is None else giu
    e=np.concatenate([tv[:,[0,1]],tv[:,[1,2]],tv[:,[2,0]]]); eu=np.unique(np.sort(e,1),axis=0); eu=eu[~(giu[eu[:,0]]&giu[eu[:,1]])]
    mid={tuple(x):len(P)+i for i,x in enumerate(eu.tolist())}
    a,b=eu[:,0],eu[:,1]; d=P[b]-P[a]; M=(P[a]+P[b])/2-((d*n[a]).sum(1,keepdims=True)*n[a]+(-d*n[b]).sum(1,keepdims=True)*n[b])/8
    P2=np.concatenate([P,M]); muv={}; U=[]; T=[]; S=[]
    def m(i,j,ui,uj):
        k=mid.get((min(i,j),max(i,j)))
        if k is None: return None
        q=(min(ui,uj),max(ui,uj))
        if q not in muv: muv[q]=len(uv)+len(U); U.append((uv[ui]+uv[uj])/2)
        return (k,muv[q])
    for t,u in zip(tv.tolist(),tu.tolist()):
        c=list(zip(t,u)); x=[m(t[i],t[(i+1)%3],u[i],u[(i+1)%3]) for i in range(3)]; k=sum(v is not None for v in x)
        if k==3: new=[(c[0],x[0],x[2]),(x[0],c[1],x[1]),(x[2],x[1],c[2]),(x[0],x[1],x[2])]
        elif k==0: new=[tuple(c)]
        else:
            r=next(i for i in range(3) if x[i] is not None and (k==1 or x[(i+1)%3] is not None))
            A,B,C=c[r],c[(r+1)%3],c[(r+2)%3]; m1,m2=x[r],x[(r+1)%3]
            new=[(A,m1,C),(m1,B,C)] if k==1 else [(m1,B,m2),(A,m1,m2),(A,m2,C)]
        for q in new: T.append([v[0] for v in q]); S.append([v[1] for v in q])
    return P2,np.array(T),np.array(S),np.concatenate([uv,np.array(U)]),eu
def ext(x,E): return np.concatenate([x,(x[E[:,0]]+x[E[:,1]])/2])
GR=['ua','fa','th','sh','tor','han']
def groups(W):
    g=lambda *n:sum(W[:,IX[k]] for k in n)
    r={}
    for s in 'RL': r['ua'+s]=g('ua'+s,'ub'+s); r['fa'+s]=g('fa'+s); r['th'+s]=g('th'+s,'ti'+s); r['sh'+s]=g('sh'+s); r['han'+s]=g('han'+s)
    r['tor']=g('pel','spi','che','claR','claL'); return np.stack([r[k] for k in sorted(r)],1),sorted(r)
def bump(x,c,w): return np.exp(-((x-c)/w)**2)
def band(t,a,b,e=.07): return ss(a-e,a+e,t)*(1-ss(b-e,b+e,t))
def angd(a,b): return np.angle(np.exp(1j*(a-np.radians(b))))
def height(c,P,G,names,fem):
    N=c.N; h=np.zeros(len(P)); g={n:G[:,i] for i,n in enumerate(names)}
    for s,sx in(('R',1),('L',-1)):
        for seg,a,b in(('ua','ua','fa'),('fa','fa','han'),('th','th','sh'),('sh','sh','ft')):
            w=g[seg+s]; m=np.where(w>.02)[0]
            if not len(m): continue
            A,B=N[a+s],N[b+s]; L=np.linalg.norm(B-A); d=(B-A)/L; r=P[m]-A; t=r@d/L; q=r-np.outer(r@d,d); R_=np.linalg.norm(q,axis=1)
            fr=np.array([0,0,-1.]); fr=nz(fr-d*(fr@d)); out=np.array([sx,0,0.]); out=nz(out-d*(out@d)-fr*(out@fr))
            th=np.arctan2(q@out,q@fr)
            arc=lambda deg,wd:bump(angd(th,deg)*np.maximum(R_,.015),0,wd)  # rãnh dọc, bề rộng tính bằng mét
            blob=lambda deg,sd,tc,tw:bump(angd(th,deg),0,np.radians(sd))*bump(t,tc,tw)
            ln=lambda tt,wd:bump((t-tt)*L,0,wd)
            if seg=='ua':
                v_=np.abs(angd(th,90))/np.pi*2; edge=.43-.17*np.minimum(v_,1.2)
                v=5.5*blob(90,75,.17,.17)-3.6*ln(edge,.006)*band(th,0,np.pi,.3)+5*blob(-5,45,.63,.17)+4.5*blob(180,55,.52,.19)-3*(arc(82,.0055)+arc(-88,.0055))*band(t,.45,.86)-1.6*arc(178,.005)*band(t,.35,.62)
            elif seg=='fa':
                v=3.6*blob(60,55,.2,.16)+2.8*blob(-60,55,.24,.17)-2.4*arc(15,.0045)*band(t,.08,.55)-2.2*arc(112,.0045)*band(t,.12,.62)-1.5*arc(-115,.004)*band(t,.15,.6)+1.2*blob(-5,22,.9,.09)-1.2*arc(12,.0035)*band(t,.72,.95)
            elif seg=='th':
                v=(4*blob(5,32,.48,.2)+6*blob(-42,30,.82,.085)+4.5*blob(62,38,.55,.22)+3*blob(-105,35,.28,.17)+3.5*blob(180,55,.5,.22)
                   -3.4*arc(36,.007)*band(t,.3,.8)-3*bump(angd(th,-20+np.degrees(0)*t)*np.maximum(R_,.015)+(t-.62)*.075,0,.0065)*band(t,.52,.86)-2.6*arc(112,.007)*band(t,.3,.85)-2.4*arc(178,.007)*band(t,.3,.8)
                   +4*blob(0,26,.985,.045)-2*ln(.915,.006)*bump(angd(th,0),0,np.radians(32)))
            else:
                v=(8*blob(150,38,.24,.12)+8*blob(-148,38,.29,.13)-3.5*arc(180,.006)*band(t,.08,.45)-3*ln(.47-.05*bump(angd(th,180),0,.9)+.0,.008)*bump(angd(th,180),0,1.0)
                   -2*arc(105,.006)*band(t,.2,.7)+1.8*blob(32,25,.3,.2)-1.6*arc(-8,.005)*band(t,.18,.8)-2*(arc(155,.0045)+arc(-155,.0045))*band(t,.8,1.0,.05))
            h[m]+=v*ss(.25,.75,w[m])*band(t,.0 if seg!='ua' else -.2,1.05,.06)
    w=g['tor']; x=P[:,0]; y=P[:,1]; ax=np.abs(x); front=ss(.0,.04,-P[:,2]); back=ss(.0,.04,P[:,2])
    ab=-3.2*bump(x,0,.006)*band(y,.0,.235,.02)
    for y_ in(.055,.115,.175): ab-=2.6*bump(y-y_-.12*ax**2,0,.006)*band(ax,-1,.062,.012)
    ab-=2.6*bump(ax-.068-.05*(y-.12),0,.008)*band(y,.0,.21,.03)
    for y_ in(.025,.085,.145,.205): ab+=2*bump(ax,.033,.022)*bump(y,y_,.022)
    if not fem:
        pec=-3*bump(y-.262-1.6*np.maximum(ax-.055,0)**1.3,0,.015)*band(ax,-1,.145,.015)-2*bump(x,0,.01)*band(y,.27,.39,.02)+4*bump(ax,.075,.045)*bump(y,.318,.04)
    else: pec=0
    h+=(front*(ab+pec)+back*(-3.5*bump(x,0,.012)*band(y,.05,.42,.05)-2*bump(ax-.02-.55*np.maximum(y-.22,0),0,.012)*band(y,.2,.36,.03)))*ss(.3,.8,w)
    return h*.001*(.32 if fem else .65)
def raster_attr(uvt,att,n):
    # ảnh n x n: nội suy thuộc tính đỉnh của từng tam giác theo UV
    out=np.zeros((n,n,att.shape[2]),np.float32); mask=np.zeros((n,n),bool)
    xy=uvt.copy(); xy[:,:,1]=1-xy[:,:,1]; xy=xy*n-.5
    for p,a in zip(xy,att):
        x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int); x0=max(x0,0); y0=max(y0,0); x1=min(x1,n-1); y1=min(y1,n-1)
        if x1<x0 or y1<y0: continue
        T=np.array([[p[1,0]-p[0,0],p[2,0]-p[0,0]],[p[1,1]-p[0,1],p[2,1]-p[0,1]]]); det=T[0,0]*T[1,1]-T[0,1]*T[1,0]
        if abs(det)<1e-12: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); dx=X-p[0,0]; dy=Y-p[0,1]
        l1=(T[1,1]*dx-T[0,1]*dy)/det; l2=(-T[1,0]*dx+T[0,0]*dy)/det; l0=1-l1-l2; k=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)
        if not k.any(): continue
        out[Y[k],X[k]]=l0[k,None]*a[0]+l1[k,None]*a[1]+l2[k,None]*a[2]; mask[Y[k],X[k]]=True
    return out,mask
def nails(c,P,Nn,col,fem):
    # móng tay, nếp khớp trên bàn tay
    for (s,f),J in c.fing.items():
        d1=nz(J[1]-J[0]); d3=nz(J[3]-J[2]); dor=d1-d3; dor=nz(dor-d3*(dor@d3))
        near=np.linalg.norm(P-(J[2]+J[3])/2,axis=1)<.045
        i=np.where(near)[0]
        if len(i):
            L=np.linalg.norm(J[3]-J[2]); r=P[i]-J[2]; t=r@d3/L; lat=np.linalg.norm(r-np.outer(r@d3,d3)-np.outer(r@dor,dor),axis=1)
            wid=.0062 if f>1 else .0078
            e=((t-.66)/.36)**2+(lat/wid)**2; face=ss(.15,.5,Nn[i]@dor)*ss(0,.002,r@dor)
            k=(1-ss(.8,1.15,e))*face; nail=col[i]*np.array((1.05,.9,.92),np.float32)+10 if not fem else col[i]*np.array((1.02,.78,.8),np.float32)+8
            tip=ss(.9,1.0,t)[:,None]; nc=nail*(1-tip)+np.array((236,214,200))*tip
            col[i]=col[i]*(1-k[:,None]*.85)+nc*k[:,None]*.85
            rim=bump(e,1.15,.3)*face; col[i]*=(1-.09*rim)[:,None]
        for q in(1,2):
            i=np.where(np.linalg.norm(P-J[q],axis=1)<.02)[0]
            if not len(i): continue
            ax=nz(J[q+1]-J[q-1]); r=P[i]-J[q]; t=r@ax
            k=bump(t,0,.0017)*(1-ss(.008,.014,np.linalg.norm(r,axis=1)))
            col[i]*=(1-.09*k)[:,None]
    return col
