"""Rebuild geometric sources. GDAL, SciPy, NumPy, Pillow. Input: official GLO30 GeoTIFF, OSM-selected public POIs JSON, project docs. No external tiles."""
import json,math,sys,base64
from pathlib import Path
from osgeo import gdal
import numpy as np
from scipy.ndimage import gaussian_filter, median_filter, map_coordinates
from PIL import Image,ImageDraw
from collections import Counter
f,poipath=sys.argv[1:3]; out=Path(__file__).resolve().parents[1]/'docs'
d=json.loads((out/'geodata.json').read_text()); x0,z0,x1,z1=d['extent'];lo,la=d['origin'];west,south,east,north=d['bbox'];kx=(x1-x0)/(east-west);kz=(z1-z0)/(north-south)
ds=gdal.Open(f);gt=ds.GetGeoTransform();band=ds.GetRasterBand(1)
def grid(xmin,zmin,dx,nx,nz):
 x=xmin+np.arange(nx)*dx;z=zmin+np.arange(nz)*dx;lon=lo+x/kx;lat=la-z/kz
 cols=(lon-gt[0])/gt[1]-.5;rows=(lat-gt[3])/gt[5]-.5
 c0,r0=int(np.floor(cols.min()))-4,int(np.floor(rows.min()))-4
 c1,r1=int(np.ceil(cols.max()))+5,int(np.ceil(rows.max()))+5
 a=band.ReadAsArray(c0,r0,c1-c0,r1-r0).astype('float64')
 a=gaussian_filter(median_filter(a,size=3,mode='nearest'),.82,mode='nearest')
 yy,xx=np.meshgrid(rows-r0,cols-c0,indexing='ij');return map_coordinates(a,np.stack([yy,xx]),order=1,mode='nearest')
g=grid(-1392,-1200,24,117,101);far=grid(-7650,-7650,150,103,103);base=int(np.floor(g.min()))-3
def payload(a):return base64.b64encode(np.rint(a*10).astype('<u2').tobytes()).decode()
js="""/* Generated from Copernicus GLO-30, N49 E023, original heights in decimetres. See SOURCES.md. */
(()=>{const unpack=(s)=>{const bin=atob(s);return Uint16Array.from({length:bin.length/2},(_,i)=>bin.charCodeAt(i*2)+(bin.charCodeAt(i*2+1)<<8));};
const near=unpack('NEAR_PAYLOAD'),far=unpack('FAR_PAYLOAD'),base=BASE_H;
function sample(a,x,z,ox,oz,dx,nx,nz){const col=Math.max(0,Math.min(nx-1.000001,(x-ox)/dx)),row=Math.max(0,Math.min(nz-1.000001,(z-oz)/dx)),i=Math.floor(col),j=Math.floor(row),u=col-i,v=row-j,k=j*nx+i;return ((1-u)*(a[k]*(1-v)+a[k+nx]*v)+u*(a[k+1]*(1-v)+a[k+nx+1]*v))*.1-base;}
function h(x,z){if(x>=-1392&&x<=1392&&z>=-1200&&z<=1200)return sample(near,x,z,-1392,-1200,24,117,101);const f=sample(far,x,z,-7650,-7650,150,103,103),b=Math.min(1,Math.max(Math.abs(x)-1392,Math.abs(z)-1200,0)/180);return sample(near,x,z,-1392,-1200,24,117,101)*(1-b)+f*b;}
globalThis.RudkyTerrain=Object.freeze({h,datum:base,min:MIN_H,max:MAX_H});})();\n""".replace('NEAR_PAYLOAD',payload(g)).replace('FAR_PAYLOAD',payload(far)).replace('BASE_H',str(base)).replace('MIN_H',str(round(float(g.min()),1))).replace('MAX_H',str(round(float(g.max()),1)))
(out/'terrain.js').write_text(js); print('near elevation min/max',g.min(),g.max(),'datum',base)
# Static generated cartographic ground diffuse. All roofs, trees, furniture & aircraft are still real-time 3-D.
W,H=3072,round(3072*(z1-z0)/(x1-x0));img=Image.new('RGB',(W,H),'#abbc87');pen=ImageDraw.Draw(img)
def pt(x,z):return (round((x-x0)/(x1-x0)*(W-1)),round((z-z0)/(z1-z0)*(H-1)))
def pts(a):return [pt(x,z) for x,z in zip(a[::2],a[1::2])]
def line(a,fill,width):pen.line(pts(a),fill=fill,width=max(1,round(width*W/(x1-x0))),joint='curve')
def dashed(a,fill,w,mark,space):
 carry=0
 for i in range(0,len(a)-2,2):
  x,z,xx,zz=a[i:i+4];vx,vz=xx-x,zz-z;L=math.hypot(vx,vz)
  if L==0:continue
  j=-carry
  while j<L:
   b,e=max(0,j),min(L,j+mark)
   if e>b:line([x+vx*b/L,z+vz*b/L,x+vx*e/L,z+vz*e/L],fill,w)
   j+=mark+space
  carry=(carry+L)%(mark+space)
colors={'town':'#b9bd95','field':'#bfbb7a','meadow':'#a5b57d','paved':'#c8bd9e','wood':'#819d70','wet':'#8ba78c','park':'#9fb17b','water':'#659da3','pitch':'#82a370'}
for k,clr in colors.items():
 for i,(ty,rings) in enumerate(d['a']):
  if ty!=k:continue
  mask=Image.new('1',img.size,0);draw=ImageDraw.Draw(mask);draw.polygon(pts(rings[0]),fill=1)
  for ring in rings[1:]:draw.polygon(pts(ring),fill=0)
  img.paste(clr,(0,0,W,H),mask)
  if ty=='pitch' and len(rings[0])==8:
   a,b,c,v=pts(rings[0]);dist=lambda p,q:math.hypot(p[0]-q[0],p[1]-q[1]);b,v=(v,b) if dist(a,b)>dist(a,v) else (b,v)
   def pp(u,t):return (round(a[0]+u*(b[0]-a[0])+t*(v[0]-a[0])),round(a[1]+u*(b[1]-a[1])+t*(v[1]-a[1])))
   for j in range(0,10,2):pen.polygon([pp(.04,j/10+.02),pp(.96,j/10+.02),pp(.96,(j+1)/10+.02),pp(.04,(j+1)/10+.02)],'#9eb17c')
   pen.line([pp(.05,.05),pp(.95,.05),pp(.95,.95),pp(.05,.95),pp(.05,.05)],'#dfdfb7',2);pen.line([pp(.05,.5),pp(.95,.5)],'#dfdfb7',2)
   cx,cy=pp(.5,.5);r=9;pen.ellipse([cx-r,cy-r,cx+r,cy+r],outline='#dfdfb7',width=2)
for w,p in d['w']:line(p,'#95ac86',w+4);line(p,'#669fa6',w)
widths=[10.5,8.3,6.3,4.4,3.7,2]
for type_,a,name,bridge in sorted(d['r'],key=lambda rr:-rr[0]):
 width=widths[type_];line(a,'#c1baa6' if type_<3 else '#bab28e',width+(3.2 if type_<3 else 1.1));line(a,['#888a81','#94948a','#a3a095','#afa991','#bcb396','#c7bc9a'][type_],width)
 if type_<2:dashed(a,'#e7d59b',.37,4.6,8.25)
for a in d['rail']:line(a,'#9d9787',4.6);dashed(a,'#655e51',3.3,.9,3.3);line(a,'#a4a094',1.3)
img.save(out/'ground.webp',quality=88,method=5)
items=json.loads(Path(poipath).read_text());items.append({'id':'avrora-rudky','type':'operator','lon':23.486976,'lat':49.65301,'tags':{'name':'Аврора','shop':'variety_store','addr:street':'вул. Самбірська','addr:housenumber':'1/1'}})
def inside(x,z,r):
 v=False
 for i in range(0,len(r),2):
  x1,z1=r[i-2:i] if i else r[-2:];x2,z2=r[i:i+2]
  if (z1>z)!=(z2>z) and x1+(x2-x1)*(z-z1)/(z2-z1)>x:v=not v
 return v
def distance(x,z,r):
 best=1e10
 for i in range(0,len(r),2):
  ax,az=r[i:i+2];bx,bz=(r[i+2:i+4] or r[:2]);vx,vz=bx-ax,bz-az;t=max(0,min(1,((x-ax)*vx+(z-az)*vz)/max(.0001,vx*vx+vz*vz)));best=min(best,math.hypot(x-ax-vx*t,z-az-vz*t))
 return best
priority={'Рудківська ратуша':1,'Костел Успіння Пресвятої Діви Марії':2,'Храм Пресвятої Євхаристії':3,'Погруддя Івана Франка':4,'Рукавичка':5,'Аврора':6,'Копійочка':7,'Подорожник':8,'Нова Пошта №1':9,'Поштове відділення Рудки':10,'Церква Різдва Пресвятої Богородиці':11}
named=set();records=[]
for p in sorted(items,key=lambda p:priority.get(p['tags']['name'],50)):
 tg=p['tags'];name=tg['name'];x=(p['lon']-lo)*kx;z=(la-p['lat'])*kz
 if name in named or name in ['Аптека Подорожник','Рудківська міська рада','Каплиця'] or len(name)>55:continue
 k='культура' if tg.get('historic') or tg.get('amenity') in ['place_of_worship','townhall','library'] else 'пошта' if tg.get('amenity')=='post_office' else 'крамниці'
 # Pick the containing outline or its closest edge (up to 3 m for boundary digitization). Never invent a footprint.
 hits=[]
 for i,b in enumerate(d['b']):
  r=b[3][0]
  if x<min(r[::2])-3 or x>max(r[::2])+3 or z<min(r[1::2])-3 or z>max(r[1::2])+3:continue
  if inside(x,z,r):hits.append((0,i))
  else:
   dist=distance(x,z,r)
   if dist<=3:hits.append((dist,i))
 matches=sorted(hits);bi=matches[0][1] if matches else -1
 if tg.get('historic'):bi=-1
 url='https://avrora.ua/vul.-sambirska-1-1-napivcokol/' if p['type']=='operator' else 'https://www.openstreetmap.org/'+p['type']+'/'+p['id']
 records.append({'n':name.strip('"'),'k':k,'x':round(x,1),'z':round(z,1),'b':bi,'u':url,'a':(tg.get('addr:street','')+' '+tg.get('addr:housenumber','')).strip(),'featured':name in priority});named.add(name)
(out/'places.js').write_text('/* OSM/ODbL public points + operator locations; see SOURCES.md. */\nglobalThis.RudkyPlaces='+json.dumps(records,ensure_ascii=False,separators=(',',':'))+';\n')
print('places',len(records),'matched',sum(i['b']>=0 for i in records));print([(i['n'],i['b'],i['x'],i['z']) for i in records[:13]])
