# Ảnh giải phẫu cho vùng cơ: thớ cơ đỏ, mạc và gân trắng, tính từ toạ độ 3D của lưới nhân vật.
import sys,json,base64,re,numpy as np
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build import *
from net import *
def decode(path):
    s=open(path).read(); d=json.loads(s[re.search(r'\)\.\w+=',s).end():s.rindex('}')+1]); raw=base64.b64decode(d['data']); return d,raw
def get(raw,p,k):
    ty,w,o=p['at'][k]; t={'i2':'<i2','u2':'<u2','i1':'i1','u1':'u1','u4':'<u4'}[ty]; n=p['nt'] if k=='i' else p['nv']
    return np.frombuffer(raw,t,n*w,o).reshape(n,w)
class C: pass
def stripes(u,per=.0085): s=np.cos(2*np.pi*u/per); return np.sign(s)*np.abs(s)**.8
def shapes(c,P,G,names):
    # khoảng cách có dấu (mét, dương là trong cơ) và toạ độ thớ cho 9 nhóm: đùi trước, đùi sau, bắp chân, mông, dạng, gập hông, vai, ngực, bụng
    N=c.N; g={n:G[:,i] for i,n in enumerate(names)}; m=len(P); sd=np.full((m,11),-1.); ph=P[:,0]+.35*P[:,1]; white=np.zeros(m)
    def put(i,k,v,u=None,w=None):
        hit=v>sd[i,k]; sd[i,k]=np.where(hit,v,sd[i,k])
        if u is not None:
            h2=(v>-.004)&hit; ph[i[h2]]=u[h2]
        if w is not None:
            h2=(v>-.004)&hit; white[i[h2]]=np.maximum(white[i[h2]],w[h2])
    x=P[:,0]; y=P[:,1]; z=P[:,2]; ax=np.abs(x)
    leg=g['thR']+g['thL']+g['shR']+g['shL']; arm=sum(g[n+s] for n in('ua','fa','han') for s in 'RL'); tor=g['tor']
    for s_,sx in(('R',1),('L',-1)):
        own=P[:,0]*sx>-.001
        for seg,a,b in(('th','th','sh'),('sh','sh','ft'),('ua','ua','fa')):
            A,B=N[a+s_],N[b+s_]; L=np.linalg.norm(B-A); d=(B-A)/L; r=P-A; t=r@d/L; q=r-np.outer(r@d,d); R_=np.linalg.norm(q,axis=1)
            near=own&(t>-.3)&(t<1.1)&(R_<.14)
            if seg=='th': near&=(leg+tor)>.5
            elif seg=='sh': near&=leg>.5
            else: near&=(arm+tor)>.3
            i=np.where(near)[0]
            fr=np.array([0,0,-1.]); fr=nz(fr-d*(fr@d)); out=np.array([sx,0,0.]); out=nz(out-d*(out@d)-fr*(out@fr))
            t=t[i]; R_=np.maximum(R_[i],.025); th=np.arctan2(q[i]@out,q[i]@fr); x_=t*L
            def patch(cen,hw,t0,t1,cap=.35):
                k=np.clip((t-t0)/(t1-t0),0,1); wid=np.radians(hw)*(cap+(1-cap)*np.sqrt(np.clip(np.sin(np.pi*k),0,1)))
                return np.minimum((wid-np.abs(angd(th,cen)))*R_, np.minimum(t-t0,t1-t)*L)
            if seg=='th':
                rf=patch(2,27,.08,.9); vl=patch(68,36,.14,.9); vm=patch(-42,27,.5,.95,.15)
                put(i,0,rf,np.abs(angd(th,2))*R_+x_*.55,ss(.83,.9,t)); put(i,0,vl,angd(th,68)*R_+x_*.4,ss(.83,.9,t)); put(i,0,vm,angd(th,-42)*R_-x_*.6)
                add_=patch(-95,30,.1,.6); put(i,0,add_-.004,angd(th,-95)*R_+x_*.7)
                put(i,1,patch(148,31,.14,.86),angd(th,148)*R_+x_*.15,ss(.78,.86,t)); put(i,1,patch(-148,31,.14,.86),angd(th,-148)*R_-x_*.15,ss(.78,.86,t))
            elif seg=='sh':
                for cen,sg,t1 in((148,1,.52),(-146,-1,.57)):
                    put(i,2,patch(cen,36,.03,t1,.3),angd(th,cen)*R_-sg*x_*.55)
                sol=np.minimum((np.radians(72)*np.sqrt(np.clip(1-((t-.5)/.3)**2,0,1))-np.abs(angd(th,180)))*R_, np.minimum(t-.45,.74-t)*L)
                put(i,2,sol,angd(th,180)*R_*.3+x_,None)
                ach=np.minimum((np.radians(30)*np.clip(1-(t-.55)*1.6,0.35,1)-np.abs(angd(th,180)))*R_, np.minimum(t-.53,.9-t)*L); put(i,2,ach,x_*.05,ss(.55,.68,t))
            else:
                v_=np.clip(np.abs(angd(th,90))/(np.pi/2),0,1.3); edge=.46-.2*v_
                delt=np.minimum.reduce([(edge-t)*L,(t+.2)*L,(np.radians(125)-np.abs(angd(th,90)))*R_])
                put(i,6,delt,np.arctan2(angd(th,90)*R_,np.maximum(.5-t,.04)*L)*.09)
                put(i,9,patch(0,68,.36,.9,.3),angd(th,0)*R_+x_*.08,ss(.82,.9,t)); put(i,10,patch(180,82,.3,.92,.35),angd(th,180)*R_+x_*.12,ss(.74,.84,t))
    front=z<0; back=~front; body=(tor>.45)
    i=np.where(body&front)[0]; X=ax[i]; Y=y[i]
    low=.262+9*np.maximum(X-.085,0)**2+2.2*np.maximum(.045-X,0)**2*4; up=.394-1.6*np.maximum(X-.085,0)**2-9*np.maximum(.03-X,0)**2
    put(i,7,np.minimum.reduce([Y-low,up-Y,X-.006,.165-X]),np.arctan2(Y-.335,.2-X)*.11,ss(.135,.162,X)*.6)
    hw=np.interp(Y,[-.03,.02,.12,.24,.25],[.018,.052,.066,.062,.05])
    rect=np.minimum.reduce([hw-X,X-.004,Y+.02,.242-Y]); lines=np.zeros(len(i))
    for y_ in(.055,.115,.175): lines=np.maximum(lines,bump(Y-y_-.12*X**2,0,.0028))
    put(i,8,rect,X,lines)
    obl=np.minimum.reduce([X-hw-.008,.075+.3*Y+.25*np.maximum(Y-.1,0)-X+.02,Y-.02-(X-.06)*.6,.2+(X-.07)*.5-Y]); put(i,8,obl,(X*.75+Y*.66))
    j=np.where(body&front)[0]; put(j,5,np.minimum.reduce([.05-np.abs(ax[j]-.085-.25*np.maximum(-y[j],0)*0+(y[j]+.03)*.45),.045-y[j],y[j]+.11]),(ax[j]+y[j]*.45))
    i=np.where(back&((tor+g['thR']+g['thL'])>.5))[0]; X=ax[i]; Y=y[i]
    # mông lớn: hình quả đậu, mép dưới chếch xuống ngoài
    e=((X-.088)/.082)**2+((Y+.055+.25*(X-.088))/.095)**2
    put(i,3,np.minimum((1-np.sqrt(e))*.08,X-.004),(Y+.8*X))
    put(i,4,np.minimum((1-np.sqrt(((X-.135)/.05)**2+((Y-.045)/.055)**2))*.05,(np.sqrt(e)-1)*.08),np.arctan2(X-.14,Y+.06)*.09)
    j=np.where(back&body)[0]; X=ax[j]; Y=y[j]
    put(j,8,np.minimum.reduce([.052-X,X-.008,Y-.03,.23-Y]),X*.9+Y*.12,ss(.07,.03,Y))
    return sd,ph,white
def anat(c,P,G,names,fem):
    sd,ph,white=shapes(c,P,G,names); best=sd.max(1)
    st=stripes(ph+.0012*np.sin(P[:,1]*120+P[:,0]*80))
    col=np.array((176,30,28.))+np.array((24,16,12.))*st[:,None]+np.array((40,18,10.))*ss(.004,.03,best)[:,None]
    ivory=np.array((238,220,200.))
    k=white[:,None]*.9; col=col*(1-k)+ivory*k
    rim=(1-ss(.0016,.0042,best))[:,None]; col=col*(1-rim*.85)+ivory*rim*.85
    return np.concatenate([col,(255*ss(-.0012,.0012,best))[:,None]],1)
if __name__=='__main__':
    path,outdir=sys.argv[1],sys.argv[2]; d,raw=decode(path); key=d['ten']; fem=key=='nu'
    buf=bytearray(raw); c=C(); c.N={b:np.array(v) for b,v in zip(d['bones'],d['N'])}
    for p in d['parts']:
        if not p.get('mus'): continue
        pos=get(raw,p,'p')/32767*1.3; uv=get(raw,p,'u')/65535; j=get(raw,p,'j'); w=get(raw,p,'w')/255; tri=get(raw,p,'i').astype(int)
        W=np.zeros((len(pos),len(BN)))
        for k in range(4): np.add.at(W,(np.arange(len(pos)),j[:,k]),w[:,k])
        G,gn=groups(W); att=np.concatenate([pos,G],1).astype(float)
        sd=shapes(c,pos,G,gn)[0]; z_=np.round(ss(-.014,-.003,sd)*255).astype(np.uint8)
        for nm_,cols in(('a',z_[:,:4]),('b',z_[:,4:8]),('c',np.stack([z_[:,8],get(raw,p,'c')[:,1]],1))):
            o=p['at'][nm_][2]; buf[o:o+cols.size]=cols.tobytes()
        if 'bp' not in p['at']: buf+=bytes(-len(buf)%4); p['at']['bp']=['u1',2,len(buf)]; buf+=z_[:,9:11].tobytes()
        else: o=p['at']['bp'][2]; buf[o:o+2*len(z_)]=z_[:,9:11].tobytes()
        n=1024; A,mask=raster_attr(uv[tri],att[tri],n); idx=np.where(mask.ravel())[0]; V=A.reshape(-1,A.shape[2])[idx].astype(float)
        img=np.zeros((n*n,4),np.float32); img[:]=(170,36,32,0)
        for i0 in range(0,len(idx),200000): s=slice(i0,i0+200000); img[idx[s]]=anat(c,V[s,:3],V[s,3:],gn,fem)
        im=Image.fromarray(img.reshape(n,n,4).clip(0,255).astype(np.uint8))
        # nới viền đảo UV để mép không lộ nền
        a=np.asarray(im).copy(); m=mask.copy()
        for _ in range(4):
            for ax_,sh in((0,1),(0,-1),(1,1),(1,-1)):
                mm=np.roll(m,sh,ax_)&~m; a[mm]=np.roll(a,sh,ax_)[mm]; m|=mm
        Image.fromarray(a).save(f"{outdir}/{key}-gp-{p['n']}.webp",quality=82,method=6); print(key,p['n'],len(idx))
    t=open(path).read(); d['data']=base64.b64encode(bytes(buf)).decode()
    open(path,'w').write(t[:re.search(r'\)\.\w+=',t).end()]+json.dumps(d,separators=(',',':'))+';\n')
