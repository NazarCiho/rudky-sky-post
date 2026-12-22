"""Build the regional height surface from the adjacent public Copernicus GLO-30 tiles N49 E023 and E024; run with system GDAL/NumPy."""
import json,sys,base64,math
from pathlib import Path
import numpy as np
from osgeo import gdal
from scipy.ndimage import median_filter,gaussian_filter
o=Path(__file__).resolve().parents[1]/'docs';g=json.loads((o/'geodata.json').read_text());lo,la=g['origin'];wx,sz,ex,nz=g['bbox'];x0,z0,x1,z1=g['extent'];kx=(x1-x0)/(ex-wx);kz=(z1-z0)/(nz-sz)
ox,oz,step,nx,ny=-6500,-29900,130,424,282
lons=lo+(ox+np.arange(nx)*step)/kx;lats=la-(oz+np.arange(ny)*step)/kz
bounds=(lons[0]-step/kx/2,lats[-1]-step/kz/2,lons[-1]+step/kx/2,lats[0]+step/kz/2)
res=gdal.Warp('',sys.argv[1:3],format='MEM',width=nx,height=ny,outputBounds=bounds,dstSRS='EPSG:4326',resampleAlg='average');a=np.array(res.ReadAsArray(),dtype=float);a=gaussian_filter(median_filter(a,size=3),.55);assert np.min(a)>180 and np.max(a)<800;a=np.rint(a).astype(int);buf=bytearray()
for row in a:
 last=0
 for v in row:
  dv=int(v)-last;last=int(v);u=2*dv if dv>=0 else (-2*dv-1)
  while u>=128:buf.append((u&127)|128);u>>=7
  buf.append(u)
data=base64.b64encode(buf).decode();s="""/* Copernicus GLO-30 terrestrial surface; see sources. Datum and Rudky's high detail centre preserved. */
(()=>{const old=RudkyTerrain,nx=NX,ny=NY,ox=OX,oz=OZ,step=STEP,src=atob('DATA'),a=new Int16Array(nx*ny);let p=0;
for(let j=0;j<ny;j++){let last=0;for(let i=0;i<nx;i++){let v=0,k=0,b;do{b=src.charCodeAt(p++);v+=(b&127)*2**k;k+=7;}while(b&128);last+=v%2?-(v+1)/2:v/2;a[j*nx+i]=last;}}
function raw(x,z){const fx=Math.max(0,Math.min(nx-1.000001,(x-ox)/step)),fz=Math.max(0,Math.min(ny-1.000001,(z-oz)/step)),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*nx+i;return (a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+nx]*(1-u)+a[k+nx+1]*u)*v-old.datum;}
const h=(x,z)=>{let w=Math.min(1,Math.max(0,Math.max(Math.abs(x)-1392,Math.abs(z)-1200)/360));return w===0?old.h(x,z):w===1?raw(x,z):old.h(x,z)*(1-w)+raw(x,z)*w;};globalThis.RudkyTerrain=Object.freeze({...old,h,regionMin:MIN,regionMax:MAX});})();""";o.joinpath('atlas-dem.js').write_text(s.replace('NX',str(nx)).replace('NY',str(ny)).replace('OX',str(ox)).replace('OZ',str(oz)).replace('STEP',str(step)).replace('DATA',data).replace('MIN',str(a.min())).replace('MAX',str(a.max())));print('Regional grid',nx,ny,'min/max',a.min(),a.max(),'m.')
