import test from 'node:test';
import assert from 'node:assert/strict';
import {city,saved,a,b} from './decision-scene.mjs';
import {circle,connect} from './map-cast.mjs';
import {network,edge,sawPair} from '../dist/relationship-map.js';
import {linkPair} from '../dist/peer-bonds.js';
test('Public labels match the character card, private names and secret ties require an explicit view',()=>{
 const s=circle(),before=JSON.stringify(s);
 const n=network(s);
 assert.equal(n.pages,2);assert.equal(n.visible.length,6);
 assert.equal(n.visible[0].label,'Girlfriend');
 assert.equal(network(s,'player',false,'family').visible[0].label,'Sister');
 assert.equal(network(s,'player',false,'local').visible[0].id,'guest4');
 assert.equal(network(s,'player',false,'tension').visible[0].id,'guest2');
 assert.equal(network(s,'player',false,'all',7).visible.length,2);
 assert.ok(!n.all.includes('guest8'));
 assert.ok(network(s,'player',true).all.includes('guest8'));
 assert.equal(network(s,'guest8').focus,'player');
 assert.equal(edge(s,b,'guest8'),undefined);
 assert.equal(edge(s,'guest2','guest4'),undefined);
 assert.equal(edge(s,'guest2','guest4',true).quiet,true);
 assert.equal(edge(s,b,a).label,'Childhood friend');
 assert.equal(edge(s,b,'guest3').kind,'work');
 assert.doesNotMatch(JSON.stringify([n,network(s,a,true)]),/Never show/);
 assert.equal(JSON.stringify(s),before,'Looking at a map has no effects on any relationship.');
 s.people[a].engagedAt=s.time;assert.equal(edge(s,'player',a).label,'Fiancée');
 s.people[a].marriedAt=s.time;assert.equal(edge(s,'player',a).label,'Wife');
});
test('Witnessed exchanges only establish that a pair met, private relationship growth is not a public fact.',()=>{
 const s=city({target:1000,seed:992});linkPair(s,a,b,5);
 assert.equal(edge(s,a,b),undefined);
 assert.equal(edge(s,a,b,true).label,'Girlfriend');
 sawPair(s,a,b);sawPair(s,b,a);assert.equal(s.seenPairs.length,1);
 assert.equal(edge(saved(s),b,a).label,'Seen together');
 s.seenPairs[0].b='missing';assert.throws(()=>saved(s));
});
test('Viewpoints use the correct side of family connections. Unmet people do not expose names through public links.',()=>{
 const s=connect(city({target:1000}),a,b,'parent',{familyRoles:['my daughter','my mother']});
 assert.equal(edge(s,a,b).label,'Daughter');assert.equal(edge(s,b,a).label,'Mother');
 assert.equal(network(s,a,false,'family').count,1);
 const empty=city({target:1000,count:0});assert.equal(network(empty).count,0);
});
test('A 64-person map visits every character exactly once with six or fewer portraits per page.',()=>{
 const s=city({target:1000,count:64,seed:5}),all=new Set();
 for(let j=0;j<11;j++){
    const n=network(s,'player',false,'all',j);
    assert.ok(n.visible.length<=6);assert.equal(n.pages,11);
    for(const e of n.visible)all.add(e.id);
 }
 assert.equal(all.size,64);
});
