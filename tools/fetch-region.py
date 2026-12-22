"""Fetch a dated OSM public basemap snapshot and civilian postal route into a build cache, never at play time.
Usage: python tools/fetch-region.py CACHE ; deps shapely. Local source cache is not tracked.
"""
import math,json,sys,gzip,os,concurrent.futures,urllib.request,time
from pathlib import Path
from shapely.geometry import LineString,box
from shapely.ops import unary_union
src=Path(sys.argv[1]);out=Path(__file__).resolve().parents[1]/'docs'
d=json.loads((out/'geodata.json').read_text());lo,la=d['origin'];x0,z0,x1,z1=d['extent'];west,south,east,north=d['bbox'];kx=(x1-x0)/(east-west);kz=(z1-z0)/(north-south)
def xy(lon,lat):return (round((lon-lo)*kx),round((la-lat)*kz))
def ll(x,z):return (lo+x/kx,la-z/kz)
def to_tile(lon,lat,n=16384):return (int((lon+180)/360*n),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n))
def from_tile(x,y,n=16384):return ((x/n)*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n)))))
def fetch(url,p):
 if p.exists():return p
 for attempt in range(3):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Rudky-Civic-Atlas/4 (+https://github.com/NazarCiho/rudky-sky-post)'})
   with urllib.request.urlopen(req,timeout=26) as r:v=r.read()
   p.write_bytes(v);return p
  except (OSError,ValueError) as e:
   if attempt==2:raise
   time.sleep(1+attempt)
src.mkdir(exist_ok=True);saved=Path(__file__).resolve().parents[1]/'data/postal-route.geojson'
if saved.exists() and not (src/'postal-route.json').exists():
 j=json.loads(saved.read_text());(src/'postal-route.json').write_text(json.dumps({'routes':[{'geometry':j['geometry'],'distance':j['properties']['lengthMeters']}]}))
routefile=fetch('https://router.project-osrm.org/route/v1/driving/23.4872,49.6546;24.0303,49.8419?overview=full&geometries=geojson&steps=false',src/'postal-route.json');meta=json.loads(fetch('https://tiles.openfreemap.org/planet/latest',src/'openfreemap.json').read_text());template='https://tiles.openfreemap.org/planet/20261220_080001_pt/{z}/{x}/{y}.pbf';meta['tiles']=[template];(src/'openfreemap.json').write_text(json.dumps(meta));route=json.loads(routefile.read_text())['routes'][0];route=LineString([xy(*v) for v in route['geometry']['coordinates']])
lx,lz=xy(24.0303,49.8419);cover=unary_union([route.buffer(1900),box(-4000,-3550,4200,3700),box(lx-6600,lz-6600,lx+6550,lz+5700)])
L,T,R,B=cover.bounds;minx,miny=to_tile(*ll(L,T));maxx,maxy=to_tile(*ll(R,B));tiles=[]
for y in range(miny,maxy+1):
 for x in range(minx,maxx+1):
  a=xy(*from_tile(x,y));b=xy(*from_tile(x+1,y+1))
  if cover.intersects(box(*a,*b)):tiles.append((x,y))
print('OpenFreeMap',template,'coverage tiles',len(tiles),flush=True);(src/'tiles').mkdir(exist_ok=True)
def task(k):
 x,y=k;fetch(template.format(z=14,x=x,y=y),src/'tiles'/f'{x}-{y}.pbf')
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:list(ex.map(task,tiles))
print('Fetched',len(tiles),'public map tiles, bytes:',sum(p.stat().st_size for p in (src/'tiles').glob('*.pbf')),flush=True)