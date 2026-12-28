# Thêm biến dạng bàn tay (xòe, chỉ ngón trỏ) vào nhan-vat/<key>.js. python3 cu_dong.py <nhan-vat đích> <bout> <key>
import sys,re,json,base64,numpy as np
def doc(p):
    t=open(p).read(); i=re.search(r'\)\.\w+=',t).end(); d=json.loads(t[i:].rstrip().rstrip(';')); return t[:i],d,base64.b64decode(d['data'])
dst,bout,key=sys.argv[1:]
head,d,raw=doc(f'{dst}/{key}.js'); da=d['parts'][0]; buf=bytearray(raw)
def mang(dd,rw,name):
    p=dd['parts'][0]; a=p['at'][name]; n=p['nv']*a[1]*int(a[0][1]); return a,rw[a[2]:a[2]+n]
_,g,gr=doc(f'{bout}/nam/{key}.js'); assert g['parts'][0]['nv']==da['nv']
print('nam trùng với bản đang dùng:', mang(g,gr,'g')[1]==mang(d,raw,'g')[1], 'p trùng:', mang(g,gr,'p')[1]==mang(d,raw,'p')[1])
for k,ten in(('xoe','h'),('chi','k')):
    _,g,gr=doc(f'{bout}/{k}/{key}.js'); a,b=mang(g,gr,'g')
    buf+=b'\0'*(-len(buf)%4); da['at'][ten]=[a[0],a[1],len(buf)]; buf+=b
d['data']=base64.b64encode(bytes(buf)).decode(); open(f'{dst}/{key}.js','w').write(head+json.dumps(d,separators=(',',':'))+';\n'); print(da['at'].keys())
