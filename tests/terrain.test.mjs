import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../docs/terrain.js';import '../docs/streets.js';import '../docs/places.js';
const d=JSON.parse(readFileSync(new URL('../docs/geodata.json',import.meta.url)));const {h,datum}=globalThis.RudkyTerrain;
test('DEM is metre-valued, not flat, correctly oriented and grounded under real streets',()=>{
 assert.ok(Math.abs(h(9,-8)+datum-269.92)<.2);
 assert.ok(RudkyTerrain.max-RudkyTerrain.min>30);assert.ok(RudkyTerrain.max<320&&RudkyTerrain.min>245);
 let sample=0,names=new Set(),peak=0;for(const [name,a] of RudkyStreets.roads){names.add(name);for(let i=0;i<a.length-2;i+=2){const [x,z,X,Z]=a.slice(i,i+4),len=Math.hypot(X-x,Z-z);if(len<15||len>140)continue;const rise=Math.abs(h(X,Z)-h(x,z));if(rise>1&&rise/len<.12)sample++;peak=Math.max(peak,rise);}}assert.ok(sample>=30);assert.ok(peak>1);assert.ok(names.size>=50);assert.ok(RudkyStreets.cross.length>=10);
});
test('public POIs link to a genuine source and unconfirmed storefront is not assigned to a house',()=>{
 const ps=RudkyPlaces;assert.ok(ps.length>=65);for(const p of ps){assert.ok(p.x>=d.extent[0]-25&&p.x<=d.extent[2]+25);assert.match(p.u,/^https:\/\//);if(p.b!==-1)assert.ok(p.b>=0&&p.b<d.b.length);}
 assert.equal(ps.find(p=>p.n==='Рукавичка').b,13);assert.equal(ps.find(p=>p.n==='Аврора').b,-1);
});