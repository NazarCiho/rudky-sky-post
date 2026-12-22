"""Build a local public touring atlas; strips private, industrial/airfield/defence and adress/POI detail.
python (shapely>=2, mapbox-vector-tile>=2) tools/build-atlas.py <cache>. DEM built separately.
"""
import sys,json,math,gzip,struct,hashlib,collections,time,os
from pathlib import Path
import numpy as np
from shapely.geometry import LineString, Polygon, Point, box, shape
from shapely.affinity import affine_transform
from shapely.ops import unary_union,substring
from shapely import STRtree,make_valid
from mapbox_vector_tile import decode
from mapbox_vector_tile.Mapbox import vector_tile_pb2 as pb
src=Path(sys.argv[1]);out=Path(__file__).resolve().parents[1]/'docs';pkg=out/'atlas';pkg.mkdir(exist_ok=True)
d=json.loads((out/'geodata.json').read_text());lo,la=d['origin'];x0,z0,x1,z1=d['extent'];west,south,east,north=d['bbox'];kx=(x1-x0)/(east-west);kz=(z1-z0)/(north-south)
xy=lambda lon,lat:((lon-lo)*kx,(la-lat)*kz)
def tilell(x,y):return(x/16384*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/16384)))))
original=[Polygon(list(zip(r[3][0][::2],r[3][0][1::2]))).buffer(0) for r in d['b']];old=STRtree(original);core=box(x0,z0,x1,z1)
routeOS=json.loads((src/'postal-route.json').read_text())['routes'][0];route=LineString([xy(*p) for p in routeOS['geometry']['coordinates']]);lx,lz=xy(24.0303,49.8419)
rudBox=box(-4000,-3550,4200,3700);lvBox=box(lx-6600,lz-6600,lx+6550,lz+5700);cover=unary_union([route.buffer(1900),rudBox,lvBox]);C=960;K=4
cells={};names={};bitems=[];rsegments=[];aitems=[];forbidden=[];seen=set();publicMarks={};clnames=collections.Counter()
allowed={'building','transportation','water','landcover','landuse','place','aeroway','poi'}
def polys(g):
 if g.geom_type=='Polygon': yield g
 elif hasattr(g,'geoms'):
  for v in g.geoms: yield from polys(v)
def lines(g):
 if g.geom_type=='LineString':yield g
 elif hasattr(g,'geoms'):
  for v in g.geoms:yield from lines(v)
def oldover(poly):
 if not core.intersects(poly):return False
 for j in old.query(poly): 
  p=original[j]
  if p.intersection(poly).area>.3*min(p.area,poly.area):return True
 return False
def valid(p):
 if not p.is_valid:return p.buffer(0)
 return p
def near(x,y):return cover.contains(Point(x,y))
for ii,path in enumerate(sorted((src/'tiles').glob('*.pbf'))):
 tx,ty=map(int,path.stem.split('-'));a,b=xy(*tilell(tx,ty));c,dz=xy(*tilell(tx+1,ty+1));tilebox=box(a,b,c,dz);data=path.read_bytes();data=gzip.decompress(data) if data[:2]==b'\x1f\x8b' else data
 full=pb.tile();full.ParseFromString(data);want=pb.tile()
 for l in full.layers:
  if l.name in allowed:want.layers.add().CopyFrom(l)
 layers=decode(want.SerializeToString(),default_options={'y_coord_down':True});del full,want
 for layer,layerdata in layers.items():
  size=layerdata['extent'];matrix=[(c-a)/size,0,0,(dz-b)/size,a,b]
  for f in layerdata['features']:
   prop=f['properties'];cl=str(prop.get('class',''));sub=prop.get('subclass','');name=prop.get('name:uk') or prop.get('name','')
   if layer=='place' and (cl not in ('city','town','village','hamlet') or not name):continue
   if layer=='poi' and name not in ('Львівська ратуша','Львівський національний академічний театр опери та балету імені Соломії Крушельницької','Латинський катедральний собор','Латинський кафедральний собор','Площа Ринок','Великий Любінь'):continue
   if layer=='aeroway' and cl not in ('aerodrome','runway','apron'):continue
   if layer=='transportation' and cl not in ('motorway','trunk','primary','secondary','tertiary','minor','residential','unclassified','living_street','path','service'):continue
   if layer=='transportation' and (cl=='service' or cl=='path' and sub not in ('pedestrian','footway','cycleway')):continue
   if layer=='landuse' and cl not in ('residential','commercial','retail','cemetery','grass','park','industrial','military','airport','railway','aerodrome'):continue
   if layer=='landcover' and cl not in ('wood','farmland','grass','wetland','park','scrub'):continue
   g=affine_transform(shape(f['geometry']),matrix)
   if g.is_empty:continue
   if layer in ('place','poi'):
    p=g.representative_point()
    if not cover.intersects(p):continue
    if layer=='place' and (route.distance(p)<1700 or rudBox.contains(p) or name=='Львів'):
     if name not in names:names[name]=[round(p.x),round(p.y),cl]
    elif layer=='poi' and lvBox.intersects(p):publicMarks[name]=[round(p.x),round(p.y)]
    continue
   if layer in ('aeroway','landuse') and (layer=='aeroway' or cl in ('industrial','military','airport','railway','aerodrome')):
    v=valid(g)
    if not v.is_empty:forbidden.append(v.buffer(120 if layer=='aeroway' or cl in ('military','airport','aerodrome') else 4))
    continue
   if layer=='building':
    for ring in polys(g):
     p=valid(ring);pos=p.representative_point();area=p.area
     if not (14<=area<=17500) or not tilebox.contains(pos) or not cover.intersects(pos) or oldover(p):continue
     key=(round(pos.x/2),round(pos.y/2),round(area/5))
     if key in seen:continue
     seen.add(key);h=prop.get('render_height') or prop.get('height') or 0
     bitems.append((p,min(68,max(3,round(h))) if h>2 else (4 if area<100 else 7 if area<290 else 11),0))
   elif layer=='transportation':
    t=0 if cl in ('motorway','trunk') else 1 if cl=='primary' else 2 if cl in ('secondary','tertiary') else 4 if cl=='path' else 3
    for segment in lines(valid(g).intersection(tilebox).intersection(cover)):
     if segment.length>4:rsegments.append((segment,t))
   else:
    t=0 if layer=='water' else {'wood':1,'farmland':2,'grass':3,'wetland':4,'residential':5,'commercial':6,'retail':6,'park':7,'scrub':3,'cemetery':7}.get(cl)
    if t is None:continue
    for pol in polys(valid(g).intersection(tilebox).intersection(cover)):
     if pol.area>460:aitems.append((pol,t))
 if (ii+1)%50==0:print('Features processed:',ii+1,flush=True)
fr=STRtree(forbidden);defcount=0
def mask(p):return bool(len(fr.query(p,predicate='intersects'))) if len(forbidden) else False
bitems=[(p,h,s) for p,h,s in bitems if not mask(p)]
msTrees=STRtree([p for p,h,s in bitems]);osmBuildings=[p for p,h,s in bitems]
for path in sorted(src.glob('ms-*.geojsonl.gz')):
 with gzip.open(path,'rt') as f:
  for ln in f:
   j=json.loads(ln);co=j['geometry']['coordinates'];g=shape(j['geometry']);c=g.representative_point();xx,zz=xy(c.x,c.y)
   if not rudBox.contains(Point(xx,zz)):continue
   p=valid(affine_transform(g,[kx,0,0,-kz,-lo*kx,la*kz]));area=p.area
   if not 16<=area<=6000 or mask(p) or oldover(p):continue
   if any(osmBuildings[k].intersection(p).area>.23*min(p.area,osmBuildings[k].area) for k in msTrees.query(p.buffer(1.5))):continue
   bitems.append((p,4 if area<155 else 6 if area<500 else 9,1))
def cell(ix,iz):
 return cells.setdefault((ix,iz),{'b':[],'r':[],'a':[]})
def coords(v,ox,oz,tol=1.0,ring=False):
 if len(v)<2:return []
 out=[];last=None
 for x,z in v:
  c=(round(x-ox),round(z-oz))
  if c!=last:out.extend(c);last=c
 if ring and out[:2]==out[-2:]:out=out[:-2]
 return out
cnt=collections.Counter();simpleSeen=set()
for pp,ht,s in bitems:
 for poly in polys(pp):
  poly=poly.simplify(.72,preserve_topology=True)
  if poly.area<16:continue
  cn=poly.representative_point();k=(int(cn.x//C),int(cn.y//C));ox,oz=k[0]*C,k[1]*C;ring=coords(poly.exterior.coords,ox,oz,ring=True)
  if len(ring)<6:continue
  key=(round(cn.x),round(cn.y),round(poly.area))
  if key in simpleSeen:continue
  simpleSeen.add(key);rec=[ht,s,ring];holes=[coords(r.coords,ox,oz,ring=True) for r in poly.interiors if Polygon(r).area>26]
  if holes:rec.append(holes)
  cell(*k)['b'].append(rec);cnt['buildings']+=1;cnt['ml']+=s;cnt['rudkyOutskirts']+=int(rudBox.intersects(cn));cnt['coreAdded']+=int(core.intersects(cn));cnt['lviv']+=int(lvBox.intersects(cn))
def pieces(g,typ,kind):
 minx,minz,maxx,maxz=g.bounds; lx=int(minx//C);lz=int(minz//C);rx=int(maxx//C);rz=int(maxz//C)
 for ix in range(lx,rx+1):
  for iz in range(lz,rz+1):
   ox,oz=ix*C,iz*C
   part=g if lx==rx and lz==rz else g.intersection(box(ox,oz,ox+C,oz+C))
   if part.is_empty:continue
   if kind=='r':
    for v in lines(part):
     if v.length<3:continue
     arr=coords(v.simplify(1.25).coords,ox,oz)
     if len(arr)>=4:cell(ix,iz)['r'].append([typ,arr]);cnt['roads']+=1
   else:
    for v in polys(part):
     if v.area<150:continue
     q=v.simplify(2.5,preserve_topology=True)
     arr=coords(q.exterior.coords,ox,oz,ring=True)
     if len(arr)>=6:cell(ix,iz)['a'].append([typ,arr]);cnt['areas']+=1
for g,k in rsegments:
 if core.contains(g):continue
 if mask(g):
  for j in fr.query(g,predicate='intersects'):g=g.difference(forbidden[j])
 if not g.is_empty:pieces(g.difference(core),k,'r') if not core.disjoint(g) and not g.difference(core).is_empty else pieces(g,k,'r')
for g,k in aitems:
 if core.contains(g):continue
 if mask(g):
  for j in fr.query(g,predicate='intersects'):g=g.difference(forbidden[j])
 if not g.is_empty and not g.difference(core).is_empty:pieces(g.difference(core),k,'a')
packs=collections.defaultdict(dict);index={}
for (i,j),c in cells.items():
 key=f'{i//K}_{j//K}';packs[key][f'{i},{j}']=c
for key,p in packs.items():
 b=json.dumps(p,separators=(',',':')).encode();z=gzip.compress(b,compresslevel=8,mtime=0);(pkg/(key+'.gz')).write_bytes(z);index[key]=[len(z),len(p)]
# The route is a cartographic itinerary, not navigation directions; named civic stops only.
pts=[[round(a),round(b)] for a,b in route.simplify(3).coords];stops=[]
for n,(x,z,cl) in sorted(names.items(),key=lambda q:route.project(Point(q[1][0],q[1][1]))):
 dist=route.distance(Point(x,z));along=route.project(Point(x,z));p=route.interpolate(along)
 if n=='Рудки':p=route.interpolate(0);along=0
 if n=='Львів':p=route.interpolate(route.length);along=route.length
 if dist>1450 and n not in ('Рудки','Львів'):continue
 stops.append({'name':n,'x':x,'z':z,'sx':round(p.x),'sz':round(p.y),'km':round(along/route.length*routeOS['distance']/1000,1),'class':cl})
if not any(p['name']=='Рудки' for p in stops):stops.insert(0,{'name':'Рудки','x':0,'z':0,'sx':round(pts[0][0]),'sz':round(pts[0][1]),'km':0,'class':'town'})
if not any(p['name']=='Львів' for p in stops):stops.append({'name':'Львів','x':round(lx),'z':round(lz),'sx':pts[-1][0],'sz':pts[-1][1],'km':47.9,'class':'city'})
stops.sort(key=lambda a:(a['km'],a['name']));meta={'v':4,'source':json.loads((src/'openfreemap.json').read_text())['tiles'][0].split('/')[4],'origin':[lo,la],'scale':[kx,kz],'c':C,'k':K,'extent':[-4600,-28100,46300,4300],'route':pts,'km':routeOS['distance']/1000,'stops':stops,'total':dict(cnt),'packs':index,'built':len(cells),'landmarks':publicMarks,'lvivBox':[round(x) for x in lvBox.bounds]}
(out/'atlas-index.js').write_text('/* © OpenStreetMap contributors, OpenFreeMap / OpenMapTiles. Microsoft footprints. SOURCES.md */\nglobalThis.PostAtlas='+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+';\n')
print(json.dumps({k:meta[k] for k in ('source','km','total','built','landmarks')},ensure_ascii=False),flush=True);print('stops:',[s['name'] for s in stops]);print('packs',len(index),'size',sum(k[0] for k in index.values()),'max',max(k[0] for k in index.values()))