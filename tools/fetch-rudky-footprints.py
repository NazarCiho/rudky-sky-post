"""Get the public, country-partitioned Microsoft footprint file for Rudky only (no personal address data)."""
import sys,csv,io,urllib.request
from pathlib import Path
base='https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv'
out=Path(sys.argv[1]);out.mkdir(exist_ok=True);rows=csv.DictReader(io.StringIO(urllib.request.urlopen(base,timeout=45).read().decode('utf-8-sig')))
for r in rows:
 if r['Location']=='Ukraine' and r['QuadKey']=='120302221':
  p=out/('ms-'+r['QuadKey']+'.geojsonl.gz')
  if not p.exists():urllib.request.urlretrieve(r['Url'],p)
  print(p,p.stat().st_size)
