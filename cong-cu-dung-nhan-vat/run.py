import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from build import *
from net import *
import os; OUT=os.environ.get('OUT','nhan-vat/'); os.makedirs(OUT,exist_ok=True)
MUSC={f'armslegs/{s}-{p}-muscle-incr':k for s in 'lr' for p,k in(('upperarm',.9),('upperarm-shoulder',.45),('lowerarm',.6),('upperleg',.7),('lowerleg',.8))}
MUSC.update({'torso/torso-muscle-pectoral-incr':.35,'torso/torso-muscle-dorsi-incr':.45,'torso/torso-vshape-incr':.12,'measure/measure-neck-circ-incr':.4,'stomach/stomach-tone-incr':.8})
CF={'nu':dict(g='female',macro=dict(muscle=.6,weight=.4,height=.6,prop=.85,cup=.30,firm=.55),shw=.150,mod={'buttocks/buttocks-volume-incr':.55,'breast/breast-point-decr':1.0,'expression/units/asian/mouth-corner-puller':.75,'expression/units/asian/mouth-retraction':.15,'expression/units/asian/eyebrows-left-inner-up':.35,'expression/units/asian/eyebrows-right-inner-up':.35,'head/head-oval':.35,'head/head-age-decr':.3,'eyes/l-eye-scale-incr':.3,'eyes/r-eye-scale-incr':.3},
      tee='female_sportsuit01',leg='female_sportsuit01',shorts=.60,om=True,curl=[.85,1.15,.75],thumb=1.3,csg=-1,aim=.9,side=.12,sleeveless=.148,tie=0x2f86e0,shoe='shoes05',hair='ponytail01',brow=os.environ.get('BROW','eyebrow010'),lash='eyelashes02',skin='skin_young_asian_female.jpg',teec=(84,132,116),legc=(72,116,102),trim=(44,78,68),stripe=(130,190,250),hairc=(22,26,24)),
    'nam':dict(g='male',tran=.46,macro=dict(muscle=.88,weight=.54,height=.6,prop=.9),shw=.176,mod={'expression/units/asian/mouth-corner-puller':.6,**{n:k for n,k in MUSC.items() if n in mh.TM['targets']}},
      tee='male_casualsuit06',leg='male_casualsuit04',sleeveless=None if os.environ.get('TEE') else .150,shorts=.80,rong=True,curl=[.85,1.15,.75],thumb=1.3,csg=-1,aim=.9,side=.12,shoe='shoes05',hair=os.environ.get('HAIR','short01'),brow='eyebrow009',lash='eyelashes01',skin='skin_young_asian_male.jpg',teec=tuple(map(int,os.environ.get('TEEC','30,34,34').split(','))),legc=(28,146,238),hairc=(20,24,22))}
def comp(p,pred):
    k=comps(p.tv,len(p.P)); ok=np.array([pred(p.P[k==k[i]]) for i in p.tv[:,0]]) if 0 else None
    u=np.unique(k); good={q for q in u if pred(p.P[k==q])}; return p.keep(np.array([k[a] in good for a in p.tv[:,0]]))
def weld(p,f): # đỉnh nằm rất sát đường cắt thì đẩy hẳn lên đường cắt, tránh tam giác vụn làm mép răng cưa
    P=p.P.copy(); g=np.zeros_like(P); used=np.zeros(len(P),bool); used[p.tv.ravel()]=True
    for a,b,c_ in p.tv:
        for i,j in((a,b),(b,c_),(c_,a)):
            if (f[i]>0)!=(f[j]>0):
                t=f[i]/(f[i]-f[j])
                if t<.3: g[i]=P[i]+(P[j]-P[i])*t; used[i]=False; f[i]=0 if False else f[i]
                elif t>.7: g[j]=P[i]+(P[j]-P[i])*t; used[j]=False
    m=(~used)&(np.abs(g).sum(1)>0); P[m]=g[m]; return P,p.tv,p.tu
def tint(img,col,gain=1.): a=np.asarray(img.convert('L')).astype(np.float32)/255*gain; return Image.fromarray(np.clip(a[:,:,None]*np.array(col),0,255).astype(np.uint8))
def raster(uvt,n):
    from PIL import ImageDraw; m=Image.new('L',(n,n)); d=ImageDraw.Draw(m)
    for t in uvt: d.polygon([(x*n,(1-y)*n) for x,y in t],fill=255,outline=255)
    return m
for key in (sys.argv[1:] or CF):
    cf=CF[key]; c=make(cf); sv=lambda im,n,q=86: im.save(OUT+f'{key}-{n}.webp',quality=q,method=6)
    q=mh.B['faceVerts'].reshape(-1,4).astype(int); k=(mh.B['regions'][q]!=255).all(1); body=Part('skin',c.v,mh.tris(q[k]),mh.tris(mh.B['faceUVs'].reshape(-1,4)[k].astype(int)),mh.B['uvs'].reshape(-1,2),c.RW)
    ft=mh.tris(q[k]); P1,tv1,tu1,uv1,E=subdiv(c.v,body.tv,body.tu,body.uv,vnorm(c.v,ft),c.RW[:,IX['hea']]>.6)
    body=Part('skin',P1,tv1,tu1,uv1,ext(c.RW,E)); fullP=P1.copy(); fulltv=tv1.copy()
    top=lambda Q:Q[:,1].max()>.35 and Q[:,1].min()>-.35; bot=lambda Q:Q[:,1].min()<-.6
    tee=comp(fit(c,find('outfits',cf['tee'])['file']),top); leg=comp(fit(c,find('outfits',cf['leg'])['file']),bot); shoe=fit(c,find('shoes',cf['shoe'])['file']); hair=fit(c,find('hair',cf['hair'])['file']); brow=fit(c,find('eyebrows',cf['brow'])['file']); lash=fit(c,find('eyelashes',cf['lash'])['file']); teeth=fit(c,'proxies/teeth_teeth_base.pack'); eyes=fit(c,'proxies/eyes_low-poly.pack')
    lr=c.raw; c.raw=c.rawb; lb=fit(c,find('eyelashes',cf['lash'])['file']); c.raw=lr
    hem(tee,8)
    if key=='nam': # tóc mái vuốt cao
        fz=np.sign(brow.P[:,2].mean()-c.O['hea'][2]); h_=hair.P; w_=np.clip((h_[:,1]-(h_[:,1].max()-.075))/.06,0,1); fr=np.clip((h_[:,2]-c.O['hea'][2])*fz/.08,0,1)
        hair.P=h_+np.stack([0*w_,w_*(.008+.030*fr),w_*fr*.006*fz],1)
    # áo phồng nhẹ, quần ôm
    bala=(key=='nam' and cf.get('sleeveless')) or cf.get('om')
    if bala: pass
    elif cf.get('sleeveless'): clip(tee,lambda P:np.where((key=='nam')&(P[:,1]<.27)&(np.abs(P[:,0])<.2),.05,cf['sleeveless']-np.abs(P[:,0])+np.clip(P[:,1]-.45,0,None)*.3))
    n=vnorm(tee.P,tee.tv); tee.P=tee.P+n*(.006 if key=='nu' else .005)
    if bala: tee=Part('ao',body.P[:1].copy(),body.tv[:0],body.tu[:0],body.uv[:1],body.W[:1])
    if cf.get('tran') or cf.get('om'): # quần bó: cắt từ chính bề mặt thân nên ôm sát
        tee=Part('ao',body.P[:1].copy(),body.tv[:0],body.tu[:0],body.uv[:1],body.W[:1])
        if cf.get('tran') and not os.environ.get('AO'): bala=False
        leg=Part('quan',body.P.copy(),body.tv.copy(),body.tu.copy(),body.uv.copy(),body.W.copy())
        def f(P,W):
            t_=np.zeros(len(P))
            for s_,sx in(('R',1),('L',-1)): h=c.O['th'+s_]; d=c.O['sh'+s_]-h; l=np.linalg.norm(d); m=P[:,0]*sx>=0; t_[m]=((P-h)@(d/l)/l)[m]
            arm=W[:,[IX[x+s_] for s_ in 'RL' for x in('ua','ub','fa','han')]].sum(1)
            return np.minimum.reduce([c.O['spi'][1]*.62+(.095 if cf.get('om') else 0)-P[:,1],(cf.get('tran',cf['shorts'])-t_)*.4,(.4-arm)*.2])
        fv=f(leg.P,leg.W); leg.keep((fv[leg.tv]>-.02).any(1))
        # cắt theo mép, trọng số đi cùng đỉnh mới
        clip(leg,lambda P:fv if len(P)==len(fv) else None)
        nv_=vnorm(body.P,body.tv); leg.P=leg.P+vnorm(leg.P,leg.tv)*(.0038+.004*ss(.0,.07,leg.P[:,1]))[:,None]
    elif cf.get('shorts'):
        def f(P):
            r=np.zeros(len(P))
            for s,sx in(('R',1),('L',-1)): h=c.O['th'+s]; d=c.O['sh'+s]-h; l=np.linalg.norm(d); t=(P-h)@(d/l)/l; m=P[:,0]*sx>=0; r[m]=cf['shorts']-t[m]
            return r
        clip(leg,f); n=vnorm(leg.P,leg.tv); leg.P=leg.P+n*(.004+.016*ss(.55,0,f(leg.P)))[:,None]
    if cf.get('rong'):
        cap=c.O['spi'][1]*.62
        leg.P=leg.P+vnorm(leg.P,leg.tv)*(.003*ss(cap,cap-.05,leg.P[:,1])+.007*ss(cap-.08,cap-.20,leg.P[:,1])+.0025*ss(cap-.036,cap-.028,leg.P[:,1]))[:,None]
    if cf.get('om'):
        cap=c.O['spi'][1]*.62+.095
        leg.P=leg.P+vnorm(leg.P,leg.tv)*(.0028*ss(cap-.046,cap-.038,leg.P[:,1]))[:,None]
    if cf.get('tran') or cf.get('om'): hem(leg,20)
    elif cf.get('shorts'): hem(leg,3)
    else: n=vnorm(leg.P,leg.tv); leg.P=leg.P+n*.002
    used=np.zeros(len(body.P),bool); used[body.tv.ravel()]=True; N0=vnorm(body.P,body.tv); cov=np.zeros(len(body.P),bool); ids=np.where(used&(body.P[:,1]<.62))[0]
    al=[leg,shoe] if bala else [tee,leg,shoe]; P=np.concatenate([p.P for p in al]); of=np.cumsum([0]+[len(p.P) for p in al[:-1]]); tv=np.concatenate([p.tv+o for p,o in zip(al,of)])
    near=np.abs(P[tv].mean(1)[:,1]); cov[ids]=hits(body.P[ids],N0[ids],P,tv,.075 if cf.get('shorts') else .05)
    hand=body.W[:,[IX[x+s] for s in 'RL' for x in(('ua','ub','fa','han') if cf.get('sleeveless') else ('fa','han'))]].sum(1)>.5; cov[hand]=False; toe=body.W[:,[IX[x+s] for s in 'RL' for x in('to',)]].sum(1)>.2; cov[toe]=True
    cv=erode(cov,body.tv,0,6); Nb=vnorm(body.P,body.tv); body.keep(~cv[body.tv].all(1)); body.P=body.P-Nb*(.009*cov)[:,None]
    if bala: # áo ba lỗ là chính bề mặt thân, cắt theo đường cổ và nách nên mép gọn, da không lòi qua
        tee=Part('ao',body.P.copy(),body.tv.copy(),body.tu.copy(),body.uv.copy(),body.W.copy()); tw=tee.W[:,[IX[b] for b in ('pel','spi','che','claR','claL','nec')]].sum(1)
        def tank(P):
            x=np.abs(P[:,0]); y=P[:,1]; xl=np.interp(y,[0,.25,.34,.40,.55],[.4,.4,.165,.14,.125]); neck=np.interp(P[:,2],[-.06,.02],[.378,.452])+22*x**2
            return np.minimum.reduce([y+.05,xl-x,neck-y,(tw-.2)*.2])
        if cf.get('om'):
            def tank(P):
                x=np.abs(P[:,0]); y=P[:,1]; z=P[:,2]
                top=np.interp(z,[-.06,.02],[.418,.392])+np.where(z<-.04,5.*np.clip(x-.0,0,.09)**2,0)
                than=np.minimum(top-y, np.interp(y,[0,.34,.38,.43,.6],[.4,.4,.148,.118,.11])-x)
                day=np.minimum(.0095-np.abs(x-(.082+.10*np.clip(y-.45,0,None))), y-.36)
                return np.minimum.reduce([y-.285, np.maximum(than,day), (tw-.2)*.2])
        fb=tank(body.P); body.keep(~(fb[body.tv]>0.004).all(1)); body.P=body.P-vnorm(body.P,body.tv)*(.0045*ss(.0,.012,fb))[:,None]; clip(tee,tank); hem(tee,4 if cf.get('om') else 14); tee.P=tee.P+vnorm(tee.P,tee.tv)*(.0035+.008*(0*tee.P[:,1] if cf.get('om') else ss(.16,.07,tee.P[:,1])))[:,None]
    if cf.get('om'):
        def phang(part,vung,it,day):
            _,iv=np.unique(np.round(part.P,5),axis=0,return_inverse=True); iv=iv.ravel(); n=iv.max()+1; t=iv[part.tv]
            Q=np.zeros((n,3)); Q[iv]=part.P
            e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); es=np.sort(e,axis=1); u,cnt=np.unique(es,axis=0,return_counts=True)
            mep=np.zeros(n,bool); mep[u[cnt==1].ravel()]=True
            w=vung(Q)*(~mep)
            for _ in range(it):
                acc=np.zeros((n,3)); deg=np.zeros(n)
                for i,j in((0,1),(1,0)): np.add.at(acc,u[:,i],Q[u[:,j]]); np.add.at(deg,u[:,i],1)
                Q=Q+(acc/np.maximum(deg,1)[:,None]-Q)*(.6*w)[:,None]
            part.P=Q[iv]; part.P=part.P+vnorm(part.P,part.tv)*(day*w[iv])[:,None]
        phang(tee,lambda Q:ss(-.05,-.09,Q[:,2])*ss(.285,.305,Q[:,1])*ss(.43,.40,Q[:,1]),220,.008)
        def dem(part):
            x=part.P[:,0]; y=part.P[:,1]; z=part.P[:,2]
            w=ss(-.045,-.085,z)*ss(.16,.135,np.abs(x))*ss(.283,.30,y)*ss(.44,.41,y)
            fit=(z<-.02)&(np.abs(x)<.175)&(y<.46)
            X=np.stack([x[fit],y[fit]],1); Z=z[fit]; moi=z.copy()
            for k in np.where(w>1e-3)[0]:
                d=X-(x[k],y[k]); g=np.exp(-(d**2).sum(1)/(2*.021**2)); A=np.c_[np.ones(len(d)),d]
                moi[k]=np.linalg.solve(A.T@(g[:,None]*A)+np.diag([0,1e-9,1e-9]),A.T@(g*Z))[0]
            moi=moi-.0025
            part.P[:,2]=z+(moi-z)*w
        dem(tee)
        phang(leg,lambda Q:ss(.085,.05,np.abs(Q[:,0]))*ss(.0,-.04,Q[:,1])*ss(-.03,-.06,Q[:,2]),50,.005)
    nl=vnorm(leg.P,leg.tv); lc=hits(leg.P,nl,tee.P,tee.tv,.05)&(leg.P[:,1]>-.25); le=erode(lc,leg.tv,0,1); leg.keep(~le[leg.tv].all(1)); leg.P=leg.P-nl*(.006*lc)[:,None]
    sk_=hits(shoe.P,vnorm(shoe.P,shoe.tv),leg.P,leg.tv,.05)&(shoe.P[:,1]>shoe.P[:,1].min()+.1); shoe.keep(~sk_[shoe.tv].all(1)); n_=shoe.P-c.O['ftR']; shoe.P=shoe.P-vnorm(shoe.P,shoe.tv)*(.01*sk_)[:,None]
    (key=='nu' or not cf.get('sleeveless')) and shell(tee,.004 if cf.get('om') else .012); shell(leg,.004 if cf.get('om') else .012)
    # tóc đuôi ngựa theo chuỗi xương
    tail=None
    if key=='nu':
        z=hair.P-c.O['hea']; kc=comps(hair.tv,len(hair.P)); back=np.zeros(len(z),bool)
        for u_ in np.unique(kc):
            m=kc==u_
            if z[m][:,1].min()<-.16: back|=m
        rt=np.array([0,z[back][:,1].max()-.01,z[back&(z[:,1]>z[back][:,1].max()-.03)][:,2].mean()]); print('tail',back.sum(),len(z),'root',rt,'end',z[back].min(0),z[back].max(0)); tail=(back,rt)
    hair.W=np.zeros((len(hair.P),len(BN))); hair.W[:,IX['hea']]=1
    parts=[body,tee,leg,shoe,hair,brow,lash,eyes,teeth];
    hb_=(body.W[:,IX['hea']]>.5)
    ems=[]
    for v_ in (c.vs,c.vt): d_=ext(v_-c.v,E); d_[~hb_]=0; ems.append(d_)
    dg=ext(c.vg-c.v,E); dg[body.W[:,[IX['hanR'],IX['hanL']]].sum(1)<.5]=0
    bl=ext(c.vb-c.v,E); hb=(body.W[:,IX['hea']]>.5); bl[~hb]=0; R=c.warp
    blw=R(body.P+bl,body.W)-R(body.P,body.W); emw=[R(body.P+d_,body.W)-R(body.P,body.W) for d_ in ems+[dg]]; lbw=R(lb.P,lb.W)-R(lash.P,lash.W)
    for p in parts: p.P=R(p.P,p.W)
    # đế giày chạm đúng sàn
    ya=c.N['ftR'][1]-shoe.P[:,1].min(); kf=.08/ya; print('ankle',round(ya,4),'scale',round(kf,3))
    for p in parts:
        for s in 'RL':
            m=p.W[:,[IX['ft'+s],IX['to'+s]]].sum(1)[:,None]; o=c.N['ft'+s]; t=o+(p.P-o)*[1,kf,1]; p.P=p.P+(t-p.P)*m
    for s in 'RL': c.N['to'+s]=c.N['ft'+s]+(c.N['to'+s]-c.N['ft'+s])*[1,kf,1]
    fem=key=='nu'; fW=ext(c.RW,E); Fp=R(fullP,fW)
    for s in 'RL':
        m=fW[:,[IX['ft'+s],IX['to'+s]]].sum(1)[:,None]; o=c.N['ft'+s]; Fp=Fp+(o+(Fp-o)*[1,kf,1]-Fp)*m
    Fn=vnorm(Fp,fulltv)
    def disp(p):
        G,gn=groups(p.W); return height(c,p.P,G,gn,fem)
    for p in ([body,leg] if cf.get('tran') else [body,tee] if bala else [body]):
        nn_=vnorm(p.P,p.tv) if p is tee else None
        Nb_=nn_ if nn_ is not None else None
        hh=disp(p)
        if p is body:
            G,gn=groups(fW); Fp2=Fp+Fn*height(c,Fp,G,gn,fem)[:,None]; p.P=p.P+Fn*hh[:,None]; fullN=vnorm(Fp2,fulltv)
        else: p.P=p.P+vnorm(p.P,p.tv)*hh[:,None]
    if tail:
        back,rt=tail; a=c.N['hea']+rt*np.array([1,1,1]); L=a[1]-hair.P[back][:,1].min(); t=(a[1]-hair.P[:,1])/L*5; W=np.zeros((len(t),len(BN))); W[:,IX['hea']]=1
        for i in np.where(back)[0]:
            x=np.clip(t[i],0,4.999); j=int(x); f_=x-j; w=np.zeros(len(BN)); g0=ss(0,.6,x); w[IX['tl%d'%j]]+=1
            if f_>.5 and j<4: b_=ss(.5,1.5,f_); w[IX['tl%d'%j]]-=b_; w[IX['tl%d'%(j+1)]]+=b_
            elif f_<.5 and j>0: b_=1-ss(-.5,.5,f_); w[IX['tl%d'%j]]-=b_; w[IX['tl%d'%(j-1)]]+=b_
            w*=g0; w[IX['hea']]+=1-g0; W[i]=w
        hair.W=W; c.tail=dict(root=(a-c.N['hea']).round(5).tolist(),len=round(L/5,5),z=[round(float(hair.P[back&(np.abs(t-i)<.5)][:,2].mean()-c.N['hea'][2]),4) for i in range(6)])
        for i in range(5): c.N['tl%d'%i]=np.array([0,a[1]-L*i/5,(c.tail['z'][i]+c.N['hea'][2])])
        print(c.tail)
    # ảnh
    sk=Image.open(TX+cf['skin']).convert('RGB').resize((1024,1024),Image.LANCZOS); mk=raster(body.uv[body.tu],1024); from PIL import ImageFilter; mk=mk.filter(ImageFilter.MaxFilter(9)); arr=np.asarray(sk); ma=np.asarray(mk)>0; mean=tuple(int(x) for x in arr[ma].mean(0)); S2=2048
    sk2=np.asarray(Image.composite(sk,Image.new('RGB',sk.size,mean),mk).resize((S2,S2),Image.LANCZOS)).astype(np.float32)
    G,gn=groups(body.W); nb_=fullN
    att=np.concatenate([body.P,nb_,G],1); A_,mask=raster_attr(body.uv[body.tu],att[body.tv],S2)
    idx=np.where(mask.ravel())[0]; V=A_.reshape(-1,A_.shape[2])[idx].astype(float); tp=V[:,:3]; tn=V[:,3:6]
    hh=np.zeros(S2*S2,np.float32)
    for i0 in range(0,len(idx),300000): j=slice(i0,i0+300000); hh[idx[j]]=height(c,tp[j],V[j,6:],gn,fem)
    col=sk2.reshape(-1,3).copy(); hv=hh[idx]; col[idx]*=np.clip(1+np.where(hv<0,hv*(15 if not fem else 24),hv*9),.85,1.07)[:,None]
    col[idx]=nails(c,tp,tn,col[idx],fem)
    if not fem:
        sock=tp[:,1]<c.N['ftR'][1]+(c.N['shR'][1]-c.N['ftR'][1])*.50; rib=1-.09*((tp[:,1]-c.N['ftR'][1])%.0125<.0035)[sock]
        top_=(tp[sock,1]>c.N['ftR'][1]+(c.N['shR'][1]-c.N['ftR'][1])*.50-.02); col[idx[sock]]=np.array((226,226,224))*np.where(top_,.93,rib)[:,None]
    skimg=Image.fromarray(col.reshape(S2,S2,3).clip(0,255).astype(np.uint8))
    skimg=skimg.filter(ImageFilter.UnsharpMask(2,60,2)); sv(skimg,'da',90)
    # bản đồ pháp tuyến từ độ cao
    H_=hh.reshape(S2,S2); Pm=A_[:,:,:3]; nmap=np.zeros((S2,S2,3),np.float32); nmap[:,:,2]=1
    for ax_,ch,sg in((1,0,-1.),(0,1,1.)):
        dp=np.linalg.norm(np.roll(Pm,-1,ax_)-np.roll(Pm,1,ax_),axis=2); dh=np.roll(H_,-1,ax_)-np.roll(H_,1,ax_)
        ok=mask&np.roll(mask,1,ax_)&np.roll(mask,-1,ax_)&(dp>1e-6)&(dp<.02)
        nmap[:,:,ch]=np.where(ok,sg*1.5*dh/np.where(ok,dp,1),0)
    nmap/=np.linalg.norm(nmap,axis=2,keepdims=True)
    nimg=Image.fromarray(((nmap*.5+.5)*255).clip(0,255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS); sv(nimg,'khoi',90)
    ot=find('outfits',cf['tee'])['material']; t0=Image.open(TX+('outfit_female_sportsuit01_dye.jpg' if key=='nu' else 'outfit_male_casualsuit06_solid.jpg')).resize((1024,1024),Image.LANCZOS); T=np.asarray(tint(t0,cf['teec'],1.1)).copy()
    if key=='nu': g_=np.asarray(t0.convert('L')).astype(float); d_=ss(205,180,g_)[:,:,None]; T=(T*(1-d_)+np.array(cf.get('trim',(120,52,170)))*d_).astype(np.uint8)
    nm=Image.open(TX+ot['normal']).convert('RGB').resize((1024,1024),Image.LANCZOS)
    l0=Image.open(TX+'outfit_female_sportsuit01_dye.jpg').resize((1024,1024),Image.LANCZOS); g_=np.asarray(l0.convert('L')).astype(float); s_=ss(200,235,g_)[:,:,None]; Lg=(np.array(cf['legc'])*(1-s_)+np.array(cf.get('stripe',(236,232,240)))*s_).astype(np.uint8)
    if cf.get('om'): Lg[:]=cf['legc']
    if key=='nam':
        Lg[:]=cf['legc']
        P_=leg.P[leg.tv].mean(1); o_=np.asarray(raster(leg.uv[leg.tu][np.abs(P_[:,0])>.135],1024).filter(ImageFilter.MaxFilter(5)))>0; Lg[~o_]=cf['legc']
    y0=int(1024*(1-.59)) if key=='nu' else int(1024*(1-.60)); A=T.copy(); inleg=np.zeros((1024,1024),bool); lm=np.asarray(raster(leg.uv[leg.tu],1024).filter(ImageFilter.MaxFilter(5)))>0; tm=np.asarray(raster(tee.uv[tee.tu],1024).filter(ImageFilter.MaxFilter(5)))>0; A[lm&~tm]=Lg[lm&~tm]; print('chồng UV',(lm&tm).sum()); nm_=np.asarray(nm).copy()
    if cf.get('om') or cf.get('rong'):
        from scipy import ndimage as nd_
        Q3,m3=raster_attr(leg.uv[leg.tu],leg.P[leg.tv],1024)
        near_=nd_.distance_transform_edt(~m3,return_distances=False,return_indices=True)
        Q3=Q3[near_[0],near_[1]]; m3=nd_.binary_dilation(m3,iterations=3)
        X,Y,Z=Q3[:,:,0],Q3[:,:,1],Q3[:,:,2]
        T_=np.zeros(X.shape)
        for s_,sx in(('R',1),('L',-1)):
            h_=c.O['th'+s_]; d_=c.O['sh'+s_]-h_; m_=X*sx>=0; T_[m_]=(((Q3-h_)@d_)/(d_@d_))[m_]
        base=A.astype(float)
        def to(vung,mau):
            A[m3&vung]=mau
        def dam(vung,k):
            A[m3&vung]=np.clip(base[m3&vung]*k,0,255).astype(np.uint8)
        side=np.abs(X)>.085
        if cf.get('om'):
            cap=c.O['spi'][1]*.62+.095
            dam(Y>cap-.072,.9)                                   # lung quan ban rong
            dam(np.abs(Y-(cap-.072))<.0028,.68)                  # duong may duoi lung
            dam((T_>cf['shorts']-.045),.9); dam(np.abs(T_-(cf['shorts']-.045))<.006,.7)
            zc=.0
            for dz in(-.042,.050):                               # hai duong may ben hong
                dam(side&(Y<cap-.075)&(np.abs(Z-(zc+dz+.10*np.clip(Y+.02,0,.2)*np.sign(dz)*-.3))<.0026),.68)
            tui=side&(Z>zc-.040)&(Z<zc+.048)
            dam(tui&(Y<-.075)&(Y>-.205),.93)                     # than tui
            dam(tui&(np.abs(Y+.075)<.004),.55); dam(tui&(np.abs(Y+.090)<.0018),1.35)
        else:
            cap=c.O['spi'][1]*.62
            dam(Y>cap-.034,.86)                                  # lung thun
            for k_ in(.009,.024): dam(np.abs(Y-(cap-k_))<.0016,.66)
            dam((Y>cap-.034)&(np.mod(X+Z*.7,.009)<.0022),.8)     # nep thun
            dam(np.abs(Y-(cap-.035))<.0024,.62)
            dam(np.abs(T_-(cf['tran']-.04))<.005,.72)            # may gau
            front=Z<-.03
            dam(front&(np.abs(X)<.0022)&(Y<cap-.036)&(Y>cap-.13),.72)
            def day(ax,ay,bx,by,r):
                vx,vy=bx-ax,by-ay; u=np.clip(((X-ax)*vx+(Y-ay)*vy)/(vx*vx+vy*vy),0,1)
                v_=front&(np.hypot(X-ax-u*vx,Y-ay-u*vy)<r)
                to(v_,(20,22,28)); to(v_&(np.mod(X*.8+Y,.016)<.0022),(232,236,240))
            ky=cap-.024
            day(-.006,ky,.006,ky,.0075)
            for sx in(-1,1):
                day(0,ky,sx*.030,ky+.004,.0036); day(sx*.030,ky+.004,sx*.022,ky-.016,.0036); day(sx*.022,ky-.016,0,ky,.0036)
                day(0,ky,sx*.017,ky-.062,.0036)
    # vải thun gần như phẳng: giảm nếp quần jean
    nm_[lm&~tm]=(128+(nm_[lm&~tm].astype(float)-128)*(.25 if key=='nu' else .55)).clip(0,255).astype(np.uint8); nm_[~(lm|tm)]=[128,128,255]
    if key=='nam':
        from PIL import ImageDraw
        from PIL import Image as _I, ImageDraw
        def clipT(U,F): # phần tam giác (trong ảnh) nơi F>0
            qq=[]
            for i in range(len(F)):
                j=(i+1)%len(F)
                if F[i]>0: qq.append(i)
                if (F[i]>0)!=(F[j]>0): qq.append((i,j,F[i]/(F[i]-F[j])))
            return qq
        mk=_I.new('L',(2048,2048)); dr=ImageDraw.Draw(mk)
        for sx,sd in((1,'R'),(-1,'L')):
            h0,h1=c.N['th'+sd],c.N['sh'+sd]
            t_=np.clip((leg.P[:,1]-h0[1])/(h1[1]-h0[1]),0,1.2); ax=h0+(h1-h0)*t_[:,None]; an=np.arctan2(leg.P[:,2]-ax[:,2],(leg.P[:,0]-ax[:,0])*sx)
            for t,u in zip(leg.tv,leg.tu):
                if (leg.P[t,0]*sx).mean()<0 or np.abs(an[t]).max()>1.2 or leg.P[t,1].min()>h0[1]-.02: continue
                for off in(-.17,0,.17):
                    a_=an[t]-off; pts=[leg.uv[k] for k in u]; val=list(a_)
                    for sign in(1,-1):
                        F=[.05+sign*v for v in val]; qq=clipT(pts,F); np_,nv=[],[]
                        for e_ in qq:
                            if isinstance(e_,tuple): i,j,w=e_; np_.append(pts[i]+(pts[j]-pts[i])*w); nv.append(val[i]+(val[j]-val[i])*w)
                            else: np_.append(pts[e_]); nv.append(val[e_])
                        pts,val=np_,nv
                    if len(pts)>2: dr.polygon([(x*2048,(1-y)*2048) for x,y in pts],fill=255,outline=255)
        st_=None
    if key=='nam': A[-12:,:12]=cf['teec']; nm_[-12:,:12]=(128,128,255)
    if bala: sv(Image.new('RGB',(8,8),cf['teec']),'ba-lo',95)
    sv(Image.fromarray(A),'do',84); sv(Image.fromarray(nm_).resize((512,512),Image.LANCZOS),'vai',82)
    if key=='nu':
        s0=np.asarray(Image.open(TX+'outfit_shoes05.jpg').convert('RGB').resize((512,512),Image.LANCZOS)).astype(float); g_=s0.mean(2); gr=np.clip((s0[:,:,1]-np.maximum(s0[:,:,0],s0[:,:,2]))/40,0,1)[:,:,None]; w_=ss(95,150,g_)[:,:,None]
        for nn,col in(('giay-phai',(235,40,28)),('giay-trai',(26,92,245))):
            base=np.array(col)*(np.clip(g_[:,:,None]/62,.45,1.25)); im=base*(1-w_)+np.clip(s0*1.18,0,255)*w_; im=im*(1-gr)+np.array([245,245,245])*gr; im[400:,400:]=np.clip(s0[400:,400:]*1.6,0,255); Image.fromarray(im.clip(0,255).astype(np.uint8)).save(OUT+nn+'.webp',quality=84,method=6)
    find_t=CAT['teeth'][0]['material']['diffuse']
    def rgba(f,n,col=None,mul=1.):
        im=Image.open(TX+f).convert('RGBA').resize((n,n),Image.LANCZOS); a=np.asarray(im).astype(float).copy()
        if col: a[:,:,:3]=np.clip(a[:,:,:3].mean(2,keepdims=True)/255*np.array(col)*mul,0,255)
        m=a[:,:,3]>8; a[~m,:3]=a[m,:3].mean(0); return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    hm=find('hair',cf['hair'])['material']; sv(rgba(hm['dye'],1024,cf['hairc'],1.35),'toc',84)
    sv(rgba(find('eyebrows',cf['brow'])['material']['diffuse'],256,(52,36,32),1.2),'may',88); sv(rgba(find('eyelashes',cf['lash'])['material']['diffuse'],256,(30,20,20)),'mi',88); sv(Image.open(TX+find_t).convert('RGB').resize((256,256),Image.LANCZOS),'rang',88); sv(Image.open(TX+'eyes_brown.png').convert('RGB').resize((256,256),Image.LANCZOS),'mat',92)
    res=[]; sR=np.array([p for p in range(len(shoe.tv)) if shoe.P[shoe.tv[p,0],0]>0]); import copy
    sh2=copy.copy(shoe); L_=shoe.P[shoe.tv[:,0],0]>0; s1=copy.copy(shoe).keep(L_); sh2.keep(~L_)
    res.append(out(c,body,dict(n='da',t=f'{key}-da',b=f'{key}-khoi',mus=1,r=.52,nr=fullN),[blw]+emw)); (len(tee.tv)>0) and res.append(out(c,tee,dict(n='ao',t=f'{key}-ba-lo' if bala else f'{key}-do',b=f'{key}-khoi' if bala else f'{key}-vai',mus=1,r=.62 if bala else .86,ds=1))); res.append(out(c,leg,dict(n='quan',t=f'{key}-do',b=f'{key}-khoi' if cf.get('tran') or cf.get('om') else f'{key}-vai',mus=1,r=.7 if key=='nu' else .85,ds=1)))
    res.append(out(c,s1,dict(n='giayP',t='giay-phai',r=.6))); res.append(out(c,sh2,dict(n='giayT',t='giay-trai',r=.6))); res.append(out(c,hair,dict(n='toc',t=f'{key}-toc',r=.5,al=1,ds=1))); res.append(out(c,brow,dict(n='may',t=f'{key}-may',r=.8,al=2))); res.append(out(c,lash,dict(n='mi',t=f'{key}-mi',r=.8,al=2,ds=1),lbw)); res.append(out(c,eyes,dict(n='mat',t=f'{key}-mat',r=.12))); res.append(out(c,teeth,dict(n='rang',t=f'{key}-rang',r=.35)))
    buf=b''; ps=[]
    for m,A_ in res:
        at={}
        for n_,ty,x in A_:
            buf+=b'\0'*(-len(buf)%4); x=np.asarray(x).astype('<'+ty if ty[1]=='2' else ty); at[n_]=[ty,x.shape[1],len(buf)]; buf+=x.tobytes()
        ps.append({**m,'at':at}); print(m['n'],m['nv'],m['nt'])
    if cf.get('om'): [m.pop('b', None) for m in ps if m['n'] in ('ao','quan')] # vai tron, khong mang chi tiet noi cua da
    d=dict(ten=key,shw=cf['shw'],bones=BN,N=[[round(float(x),5) for x in c.N[b]] for b in BN],tail=getattr(c,'tail',None),tie=cf.get('tie'),parts=ps); open(OUT+key+'.js','w').write('(window.NHANVAT||={}).'+key+'='+json.dumps(d,separators=(',',':'))[:-1]+',"data":"'+base64.b64encode(buf).decode()+'"};\n'); print(key,len(buf))
