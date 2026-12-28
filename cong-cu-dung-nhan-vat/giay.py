# Vẽ giày chạy theo mẫu: thân lưới xám, ba sọc chéo, đế giữa trắng chuyển màu ở gót. Màu nhấn: phải đỏ, trái xanh.
# python3 giay.py <thư mục nhan-vat>   (dùng hình dạng giày trong nam.js, ghi giay-phai/trai.webp; nới đế cho nam.js và nu.js)
import sys,re,json,base64,numpy as np
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from anat import decode,get
from net import raster_attr,ss
from PIL import Image,ImageFilter
D=sys.argv[1]; n=1024
def frame(P):
    y0=P[:,1].min(); low=P[P[:,1]<y0+.11]; z1=low[:,2].max(); L=z1-low[:,2].min()
    u=(z1-P[:,2])/L; b=np.linspace(0,1,13); c=(b[:-1]+b[1:])/2; xs=[]; ys=[]
    lu=(z1-low[:,2])/L
    for a,bb in zip(b[:-1],b[1:]):
        m=(lu>=a-.02)&(lu<=bb+.02); xs.append((low[m,0].min()+low[m,0].max())/2); ys.append(low[m,1].min())
    return u,L,np.interp(u,c,xs),np.interp(u,c,ys)
d,raw=decode(D+'/nam.js')
for p in d['parts']:
    if p['n'] not in('giayP','giayT'): continue
    P=get(raw,p,'p')/32767*1.3; N=get(raw,p,'n').astype(float); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
    uv=get(raw,p,'u')/65535; tri=get(raw,p,'i').astype(int)
    name=p['t']; acc=np.array((222,48,38.)) if name=='giay-phai' else np.array((44,108,214.))
    old=np.asarray(Image.open(os.environ.get('GOC',D)+f'/{name}.webp').convert('RGB').resize((n,n),Image.LANCZOS)).astype(float)
    gray=Image.fromarray(old.mean(2).astype(np.uint8)); hp=old.mean(2)-np.asarray(gray.filter(ImageFilter.GaussianBlur(7))).astype(float)
    u,L,cx,yb=frame(P)
    sock=(uv[tri,0].mean(1)>.75)&(uv[tri,1].mean(1)<.17); T=tri[~sock]
    att=np.stack([u,(P[:,1]-yb)/L,(P[:,0]-cx)/L,N[:,0],N[:,1],P[:,0],P[:,1],P[:,2]],1)
    A,mask=raster_attr(uv[T],att[T],n); i=np.where(mask.ravel())[0]
    U,h,lat,nx,ny,x,y,z=A.reshape(-1,8)[i].astype(float).T; H=hp.ravel()[i]; m=len(i)
    def paint(col,k,c): k=np.clip(k,0,1)[:,None]; return col*(1-k)+np.asarray(c,float)*k
    line=lambda v,w:ss(w,w*.5,np.abs(v))
    knit=(np.sin(x*1250+y*400)*np.sin(z*1250-y*700))
    col=np.tile((166,169,180.),(m,1))*(1+.055*knit+.0012*H)[:,None]
    top=np.interp(U,[0,.25,.5,.75,.92,1],[.175,.158,.148,.135,.10,.075])
    side=ss(.25,.5,np.abs(nx))
    col=paint(col,ss(.215,.19,U)*ss(.45,.3,U*0+h*1.0)+0,(98,102,118))
    col=paint(col,line(U-.215+(h-.2)*.25,.006)*(h<.36),(232,233,237))
    for k in range(3):
        ub=.245+.15*k; hi=.325-.028*k
        e=.043-np.abs(U-(ub+(h-.16)*1.35))
        col=paint(col,ss(-.004,.004,e)*ss(hi+.004,hi-.004,h)*side,acc*.97)
    col=paint(col,line(h-(.318-np.maximum(U-.605,0)*1.5),.0075)*ss(.545,.56,U)*ss(.665,.65,U)*side,(214,44,40))
    lace=ss(.45,.65,ny)*ss(.075,.055,np.abs(lat))*ss(.38,.41,U)*ss(.72,.69,U)
    col=paint(col,lace,(150,154,166))
    bar=line(((U-.42+np.abs(lat)*.35)%.072)-.036,.019)*lace*ss(.064,.05,np.abs(lat))
    col=paint(col,bar,(244,245,248))
    col=paint(col,ss(.355,.37,h)*ss(.11,.09,np.abs(lat)),(70,73,84))
    mid=ss(top+.004,top-.004,h)
    white=np.tile((214,216,222.),(m,1))
    g=ss(.55,.25,U)*ss(top*.50,top*.62,h)*ss(top*.93,top*.80,h)
    white=paint(white,g,acc)
    white=paint(white,line(h-top*.52,.006)*.55,(160,164,176)); white=paint(white,line(h-top+.012,.006)*.5,(150,154,166))
    col=col*(1-mid[:,None])+white*mid[:,None]
    sole=np.maximum(ss(.038,.028,h),ss(-.55,-.75,ny)*(h<.08))
    col=paint(col,sole,(42,45,56)); col+=(H*.8*sole)[:,None]
    img=old.reshape(-1,3).copy(); img[i]=col.clip(0,255); img=img.reshape(n,n,3)
    a=img.copy(); mm=mask.copy()
    for _ in range(5):
        for ax,sh in((0,1),(0,-1),(1,1),(1,-1)):
            new=np.roll(mm,sh,ax)&~mm; a[new]=np.roll(a,sh,ax)[new]; mm|=new
    Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((768,768),Image.LANCZOS).save(f'{D}/{name}.webp',quality=88,method=6)
    print(name,m)
# đế giữa dày dặn hơn: nới phần dưới ra ngoài (không hạ thấp để giày vẫn chạm đúng sàn)
for key in('nam','nu'):
    path=f'{D}/{key}.js'; d,raw=decode(path)
    if d.get('giay'): continue
    buf=bytearray(raw)
    for p in d['parts']:
        if p['n'] not in('giayP','giayT'): continue
        P=get(raw,p,'p')/32767*1.3; u,L,cx,yb=frame(P); h=(P[:,1]-yb)/L
        k=ss(.2,.13,h)*ss(.0,.03,h); Q=P.copy()
        Q[:,0]+=(P[:,0]-cx)*.11*k; Q[:,2]+=(P[:,2]-(P[:,2].max()-L/2))*.035*k
        o=p['at']['p'][2]; b=np.round(Q/1.3*32767).astype('<i2').tobytes(); buf[o:o+len(b)]=b
    # bàn chân nằm trọn trong giày thì bỏ, khỏi lòi da dưới đế
    y0=min(get(raw,p,'p')[:,1].min() for p in d['parts'] if p['n'].startswith('giay'))/32767*1.3
    for p in d['parts']:
        if p['n']!='da': continue
        Y=get(raw,p,'p')[:,1]/32767*1.3; T=get(raw,p,'i').copy(); hide=Y[T.astype(int)].max(1)<y0+.05; T[hide]=T[hide][:,:1]
        o=p['at']['i'][2]; b=T.tobytes(); buf[o:o+len(b)]=b; print(key,'bỏ',int(hide.sum()),'tam giác bàn chân')
    d['giay']=2; d['data']=base64.b64encode(bytes(buf)).decode(); t=open(path).read()
    open(path,'w').write(t[:re.search(r'\)\.\w+=',t).end()]+json.dumps(d,separators=(',',':'))+';\n')
