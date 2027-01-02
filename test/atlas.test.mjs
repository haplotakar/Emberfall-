import test from 'node:test';
import assert from 'node:assert/strict';
import {city,saved} from './decision-scene.mjs';
import {addTown} from '../dist/towns.js';
import {registerSite} from '../dist/discovery.js';
import {placeKeys} from '../dist/map.js';
import {addressOf} from '../dist/grid.js';
import {travelTime,routeLabel} from '../dist/geography.js';
import {streetPages} from '../dist/streets.js';
import {visiblePins,camera} from '../dist/atlas.js';
import {streetArt,routePath,unit} from '../dist/atlas-art.js';

test('A classic three-stop world keeps its historic fares and key order',()=>{
 const cfg={title:'The Port',locations:{tavern:'Inn',market:'Shops',docks:'Pier'}};
 const [plan]=streetPages(cfg);
 assert.equal(plan.name,cfg.title);
 assert.deepEqual(plan.pins.map(({key,x,y})=>[key,x,y]),[['tavern',2,3],['market',4,3],['docks',6,3]]);
 assert.equal(travelTime(cfg,'tavern','market'),6);
 assert.equal(travelTime(cfg,'tavern','docks'),12);
 assert.equal(travelTime(cfg,'market','market'),0);
 assert.equal(routeLabel(cfg,'docks','market'),'on foot');
});
test('A saved town and renamed addresses project onto the existing travel coordinates',()=>{
 const s=city({seed:44,target:2000}),{cfg,town,arrival}=addTown(s.config,{name:'Yokohama',focus:'campus',target:4000,minutes:48});
 s.config=cfg;
 const before=JSON.stringify(s);
 const [local,west]=streetPages(cfg);
 assert.equal(JSON.stringify(s),before);
 assert.equal(west.key,town);
 assert.equal(west.name,'Yokohama');
 assert.deepEqual([...local.pins,...west.pins].map(p=>p.key).sort(),placeKeys(cfg).sort());
 assert.equal(travelTime(cfg,'tavern',arrival),48);
 assert.equal(routePath(local.pins[0],undefined),'');
 const history=saved(s);
 assert.deepEqual(streetPages(history.config),[local,west]);
 const coords={home:[1,2],tavern:[2,1],market:[3,1],work:[6,5],park:[2,4],docks:[4,1],landmark:[6,3],veil:[4,4]};
 for(const [key,point] of Object.entries(coords))assert.deepEqual(addressOf(cfg,key),point);
 const original=addressOf(cfg,arrival),minutes=travelTime(cfg,arrival,west.pins.at(-1).key);
 cfg.locations[arrival]='New <station> & café';
 const next=streetPages(cfg)[1].pins.find(p=>p.key===arrival);
 assert.equal(next.name,cfg.locations[arrival]);
 assert.deepEqual([next.x,next.y],original);
 assert.equal(travelTime(cfg,arrival,west.pins.at(-1).key),minutes);
 cfg.atlas.removed=['market'];delete cfg.locations.market;
 assert.ok(!streetPages(cfg)[0].pins.some(p=>p.key==='market'));
});
test('All 64 discovered places remain selectable in dense neighborhoods and on small screens',()=>{
 let cfg=city({target:2000}).config;
 for(let i=0;i<64;i++)cfg=registerSite(cfg,{name:'Amber House '+i,kind:'tavern'}).cfg;
 cfg.atlas.extra.site1={...cfg.atlas.extra.site1,x:1,y:2};
 cfg.atlas.extra.site2={...cfg.atlas.extra.site2,x:1,y:2};
 const [{pins}]=streetPages(cfg);
 assert.equal(pins.filter(p=>p.key.startsWith('site')).length,64);
 const snap=JSON.stringify(pins);
 for(const [w,h] of [[274,180],[374,348],[496,300]]){
   const {scale,x,y}=camera(pins,w,h);
   assert.ok(pins.every(p=>Math.abs(p.x-x)*unit*scale+22<=w/2&&Math.abs(p.y-y)*unit*scale+22<=h/2));
   for(const zoom of [scale,.8,1.5]){
     const grouped=visiblePins(pins,'home','site2',zoom);
     assert.equal(grouped[0].key,'site2');
     assert.ok(['home','site1','site2'].every(key=>grouped[0].keys.includes(key)));
     assert.deepEqual(grouped.flatMap(g=>g.keys).sort(),pins.map(p=>p.key).sort());
     for(const a of grouped)for(const b of grouped)if(a!==b){
       assert.ok(Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))*zoom*unit>=44);
     }
   }
 }
 assert.equal(JSON.stringify(pins),snap);
 assert.ok(Number.isFinite(camera(pins.slice(0,1),320,220).scale));
});
test('Illustrations depend on the town and genre. Draw paths to blocks and never interpolate labels into SVG',()=>{
 const a={x:1,y:2,kind:'park',name:'<any text>'},b={x:4,y:4,kind:'landmark'};
 const model={pins:[a,b],theme:'city',seed:'66'};
 const svg=streetArt(model);
 assert.ok(svg.startsWith('<svg'));
 assert.doesNotMatch(svg,/any text|undefined|NaN|script|https?:/);
 assert.equal(svg,streetArt({...model,pins:[b,a]}));
 assert.notEqual(svg,streetArt({...model,seed:'77'}));
 for(const theme of ['dusk','campus','realm'])assert.notEqual(svg,streetArt({...model,theme}));
 assert.equal(routePath(a,b),'M120 240V300H540V480H480');
 assert.equal(routePath(a,b,'campus'),'M120 240V300H420V480H480');
 assert.equal(routePath(a,{...a,name:'Other'}),'');
 assert.equal(routePath(undefined,b),'');
});
