import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from build import *
import os; OUT=os.environ.get('OUT','nhan-vat/'); os.makedirs(OUT,exist_ok=True)
CF={'nu':dict(g='female',macro=dict(muscle=.6,weight=.4,height=.6,prop=.85,cup=.42,firm=.7),shw=.158,mod={'expression/units/asian/mouth-corner-puller':.75,'expression/units/asian/mouth-retraction':.15,'expression/units/asian/eyebrows-left-inner-up':.35,'expression/units/asian/eyebrows-right-inner-up':.35,'head/head-oval':.35,'head/head-age-decr':.3,'eyes/l-eye-scale-incr':.3,'eyes/r-eye-scale-incr':.3},
      tee='female_sportsuit01',leg='female_sportsuit01',sleeveless=.148,tie=0x2f86e0,shoe='shoes05',hair='ponytail01',brow=os.environ.get('BROW','eyebrow010'),lash='eyelashes02',skin='skin_young_asian_female.jpg',teec=(82,152,236),legc=(62,126,214),trim=(28,70,140),stripe=(130,190,250),hairc=(22,26,24)),
    'nam':dict(g='male',macro=dict(muscle=.92,weight=.5,height=.6,prop=.85),shw=.186,mod={'expression/units/asian/mouth-corner-puller':.6},
      tee='male_casualsuit06',leg='male_casualsuit04',shoe='shoes05',hair="short01",brow='eyebrow009',lash='eyelashes01',skin='skin_young_asian_male.jpg',teec=(30,38,32),legc=(28,34,32),hairc=(20,24,22))}
def comp(p,pred):
    k=comps(p.tv,len(p.P)); ok=np.array([pred(p.P[k==k[i]]) for i in p.tv[:,0]]) if 0 else None
    u=np.unique(k); good={q for q in u if pred(p.P[k==q])}; return p.keep(np.array([k[a] in good for a in p.tv[:,0]]))
def tint(img,col,gain=1.): a=np.asarray(img.convert('L')).astype(np.float32)/255*gain; return Image.fromarray(np.clip(a[:,:,None]*np.array(col),0,255).astype(np.uint8))
def raster(uvt,n):
    from PIL import ImageDraw; m=Image.new('L',(n,n)); d=ImageDraw.Draw(m)
    for t in uvt: d.polygon([(x*n,(1-y)*n) for x,y in t],fill=255,outline=255)
    return m
for key in (sys.argv[1:] or CF):
    cf=CF[key]; c=make(cf); sv=lambda im,n,q=86: im.save(OUT+f'{key}-{n}.webp',quality=q,method=6)
    q=mh.B['faceVerts'].reshape(-1,4).astype(int); k=(mh.B['regions'][q]!=255).all(1); body=Part('skin',c.v,mh.tris(q[k]),mh.tris(mh.B['faceUVs'].reshape(-1,4)[k].astype(int)),mh.B['uvs'].reshape(-1,2),c.RW)
    top=lambda Q:Q[:,1].max()>.35 and Q[:,1].min()>-.35; bot=lambda Q:Q[:,1].min()<-.6
    tee=comp(fit(c,find('outfits',cf['tee'])['file']),top); leg=comp(fit(c,find('outfits',cf['leg'])['file']),bot); shoe=fit(c,find('shoes',cf['shoe'])['file']); hair=fit(c,find('hair',cf['hair'])['file']); brow=fit(c,find('eyebrows',cf['brow'])['file']); lash=fit(c,find('eyelashes',cf['lash'])['file']); teeth=fit(c,'proxies/teeth_teeth_base.pack'); eyes=fit(c,'proxies/eyes_low-poly.pack')
    lr=c.raw; c.raw=c.rawb; lb=fit(c,find('eyelashes',cf['lash'])['file']); c.raw=lr
    hem(tee,8)
    # áo phồng nhẹ, quần ôm
    if cf.get('sleeveless'): clip(tee,lambda P:cf['sleeveless']-np.abs(P[:,0])+np.clip(P[:,1]-.45,0,None)*.3)
    n=vnorm(tee.P,tee.tv); tee.P=tee.P+n*(.006 if key=='nu' else .005)
    if cf.get('shorts'):
        def f(P):
            r=np.zeros(len(P))
            for s,sx in(('R',1),('L',-1)): h=c.O['th'+s]; d=c.O['sh'+s]-h; l=np.linalg.norm(d); t=(P-h)@(d/l)/l; m=P[:,0]*sx>=0; r[m]=cf['shorts']-t[m]
            return r
        clip(leg,f); n=vnorm(leg.P,leg.tv); leg.P=leg.P+n*(.004+.016*ss(.55,0,f(leg.P)))[:,None]
    if cf.get('shorts'): hem(leg,3)
    else: n=vnorm(leg.P,leg.tv); leg.P=leg.P+n*.002
    used=np.zeros(len(body.P),bool); used[body.tv.ravel()]=True; N0=vnorm(body.P,body.tv); cov=np.zeros(len(body.P),bool); ids=np.where(used&(body.P[:,1]<.62))[0]
    al=[tee,leg,shoe]; P=np.concatenate([p.P for p in al]); of=np.cumsum([0]+[len(p.P) for p in al[:-1]]); tv=np.concatenate([p.tv+o for p,o in zip(al,of)])
    near=np.abs(P[tv].mean(1)[:,1]); cov[ids]=hits(body.P[ids],N0[ids],P,tv,.075 if cf.get('shorts') else .05)
    hand=body.W[:,[IX[x+s] for s in 'RL' for x in(('ua','ub','fa','han') if cf.get('sleeveless') else ('fa','han'))]].sum(1)>.5; cov[hand]=False; toe=body.W[:,[IX[x+s] for s in 'RL' for x in('to',)]].sum(1)>.2; cov[toe]=True
    cv=erode(cov,body.tv,0,3); Nb=vnorm(body.P,body.tv); body.keep(~cv[body.tv].all(1)); body.P=body.P-Nb*(.009*cov)[:,None]
    nl=vnorm(leg.P,leg.tv); lc=hits(leg.P,nl,tee.P,tee.tv,.05)&(leg.P[:,1]>-.25); le=erode(lc,leg.tv,0,1); leg.keep(~le[leg.tv].all(1)); leg.P=leg.P-nl*(.006*lc)[:,None]
    sk_=hits(shoe.P,vnorm(shoe.P,shoe.tv),leg.P,leg.tv,.05)&(shoe.P[:,1]>shoe.P[:,1].min()+.1); shoe.keep(~sk_[shoe.tv].all(1)); n_=shoe.P-c.O['ftR']; shoe.P=shoe.P-vnorm(shoe.P,shoe.tv)*(.01*sk_)[:,None]
    shell(tee,.012); shell(leg,.012)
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
    for v_ in (c.vs,c.vt): d_=v_-c.v; d_[~hb_]=0; ems.append(d_)
    dg=c.vg-c.v; dg[body.W[:,[IX['hanR'],IX['hanL']]].sum(1)<.5]=0
    bl=c.vb-c.v; hb=(body.W[:,IX['hea']]>.5); bl[~hb]=0; R=c.warp
    blw=R(body.P+bl,body.W)-R(body.P,body.W); emw=[R(body.P+d_,body.W)-R(body.P,body.W) for d_ in ems+[dg]]; lbw=R(lb.P,lb.W)-R(lash.P,lash.W)
    for p in parts: p.P=R(p.P,p.W)
    # đế giày chạm đúng sàn
    ya=c.N['ftR'][1]-shoe.P[:,1].min(); kf=.08/ya; print('ankle',round(ya,4),'scale',round(kf,3))
    for p in parts:
        for s in 'RL':
            m=p.W[:,[IX['ft'+s],IX['to'+s]]].sum(1)[:,None]; o=c.N['ft'+s]; t=o+(p.P-o)*[1,kf,1]; p.P=p.P+(t-p.P)*m
    for s in 'RL': c.N['to'+s]=c.N['ft'+s]+(c.N['to'+s]-c.N['ft'+s])*[1,kf,1]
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
    sk=Image.open(TX+cf['skin']).convert('RGB').resize((1024,1024),Image.LANCZOS); mk=raster(body.uv[body.tu],1024); from PIL import ImageFilter; mk=mk.filter(ImageFilter.MaxFilter(9)); arr=np.asarray(sk); ma=np.asarray(mk)>0; mean=tuple(int(x) for x in arr[ma].mean(0)); sv(Image.composite(sk,Image.new('RGB',sk.size,mean),mk),'da',88)
    ot=find('outfits',cf['tee'])['material']; t0=Image.open(TX+('outfit_female_sportsuit01_dye.jpg' if key=='nu' else 'outfit_male_casualsuit06_solid.jpg')).resize((1024,1024),Image.LANCZOS); T=np.asarray(tint(t0,cf['teec'],1.1)).copy()
    if key=='nu': g_=np.asarray(t0.convert('L')).astype(float); d_=ss(205,180,g_)[:,:,None]; T=(T*(1-d_)+np.array(cf.get('trim',(120,52,170)))*d_).astype(np.uint8)
    nm=Image.open(TX+ot['normal']).convert('RGB').resize((1024,1024),Image.LANCZOS)
    l0=Image.open(TX+'outfit_female_sportsuit01_dye.jpg').resize((1024,1024),Image.LANCZOS); g_=np.asarray(l0.convert('L')).astype(float); s_=ss(200,235,g_)[:,:,None]; Lg=(np.array(cf['legc'])*(1-s_)+np.array(cf.get('stripe',(236,232,240)))*s_).astype(np.uint8)
    if key=='nam':
        Lg[:]=cf['legc']
        P_=leg.P[leg.tv].mean(1); o_=np.asarray(raster(leg.uv[leg.tu][np.abs(P_[:,0])>.135],1024).filter(ImageFilter.MaxFilter(5)))>0; Lg[~o_]=cf['legc']
    y0=int(1024*(1-.59)) if key=='nu' else int(1024*(1-.60)); A=T.copy(); inleg=np.zeros((1024,1024),bool); lm=np.asarray(raster(leg.uv[leg.tu],1024).filter(ImageFilter.MaxFilter(5)))>0; tm=np.asarray(raster(tee.uv[tee.tu],1024).filter(ImageFilter.MaxFilter(5)))>0; A[lm&~tm]=Lg[lm&~tm]; print('chồng UV',(lm&tm).sum()); nm_=np.asarray(nm).copy()
    # vải thun gần như phẳng: giảm nếp quần jean
    nm_[lm&~tm]=(128+(nm_[lm&~tm].astype(float)-128)*(.25 if key=='nu' else .55)).clip(0,255).astype(np.uint8); nm_[~(lm|tm)]=[128,128,255]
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
    fullN=np.zeros_like(c.v); q_=mh.tris(q[k]); fullN=vnorm(R(c.v,c.RW),q_)
    res.append(out(c,body,dict(n='da',t=f'{key}-da',mus=1,r=.56,nr=fullN),[blw]+emw)); res.append(out(c,tee,dict(n='ao',t=f'{key}-do',b=f'{key}-vai',mus=1,r=.86,ds=1))); res.append(out(c,leg,dict(n='quan',t=f'{key}-do',b=f'{key}-vai',mus=1,r=.7 if key=='nu' else .85,ds=1)))
    res.append(out(c,s1,dict(n='giayP',t='giay-phai',r=.6))); res.append(out(c,sh2,dict(n='giayT',t='giay-trai',r=.6))); res.append(out(c,hair,dict(n='toc',t=f'{key}-toc',r=.5,al=1,ds=1))); res.append(out(c,brow,dict(n='may',t=f'{key}-may',r=.8,al=2))); res.append(out(c,lash,dict(n='mi',t=f'{key}-mi',r=.8,al=2,ds=1),lbw)); res.append(out(c,eyes,dict(n='mat',t=f'{key}-mat',r=.12))); res.append(out(c,teeth,dict(n='rang',t=f'{key}-rang',r=.35)))
    buf=b''; ps=[]
    for m,A_ in res:
        at={}
        for n_,ty,x in A_:
            buf+=b'\0'*(-len(buf)%4); x=np.asarray(x).astype('<'+ty if ty[1]=='2' else ty); at[n_]=[ty,x.shape[1],len(buf)]; buf+=x.tobytes()
        ps.append({**m,'at':at}); print(m['n'],m['nv'],m['nt'])
    d=dict(ten=key,shw=cf['shw'],bones=BN,N=[[round(float(x),5) for x in c.N[b]] for b in BN],tail=getattr(c,'tail',None),tie=cf.get('tie'),parts=ps); open(OUT+key+'.js','w').write('(window.NHANVAT||={}).'+key+'='+json.dumps(d,separators=(',',':'))[:-1]+',"data":"'+base64.b64encode(buf).decode()+'"};\n'); print(key,len(buf))
