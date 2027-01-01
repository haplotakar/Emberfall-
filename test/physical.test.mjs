import test from 'node:test';
import assert from 'node:assert/strict';
import {city,say,text,context,saved,a,b} from './decision-scene.mjs';
import {replaceLine} from '../dist/provider.js';
import {perform} from '../dist/performance.js';
import {advance,present,partWays,moveRoom} from '../dist/world.js';
import {areas} from '../dist/rooms.js';
import {observeBody,setPose,physicalFacts} from '../dist/physical.js';
const room=()=>city({guests:[a],target:1000,seed:33});
function take({s,requests:[r]},line){
 const m=perform(line,s,r.id);
 replaceLine(s,r,m.text,{backend:'openrouter'},m.beats);
 return s;
}
test('An old room starts blank. Speech and thoughts cannot move people, while action beats survive a save and another turn',()=>{
 const s=saved(room());assert.equal(s.physical,undefined);
 const first=say(s,'I sit beside the window. (I hold his hand.)');
 assert.equal(context(first).visibleRoom,undefined);
 const next=say(s,'*I sit beside Kaede and pick up a red cup.* How was today? (I stand up.)');
 assert.deepEqual(context(next).visibleRoom,[{person:'Ren',posture:'sitting',beside:'Kaede',holding:'red cup'}]);
 const after=saved(take(next,'*She sits by the window and starts drawing a map.* “It was quiet.”'));
 assert.equal(after.physical.poses[a].posture,'sitting');
 assert.equal(after.physical.poses[a].doing,'drawing a map');
 const again=say(after,'*I put down the cup* Can I see it?');
 assert.ok(!again.s.physical.poses.player.holding);assert.match(JSON.stringify(context(again).visibleRoom),/drawing a map/);
 const end=take(again,'*She finishes the map and smiles.* “Here you go.”');
 assert.equal(end.physical.poses[a].doing,undefined);
 assert.ok(end.physical.poses[a].face);
 advance(end,6);assert.ok(!end.physical.poses[a]?.face);
});
test('Discarded takes restore earlier movements and privacy, hand contact ends on release, parting or changing rooms',()=>{
 const s=room(),next=say(s,'*I take Kaede’s hand.* Did you hear that?');
 assert.equal(next.s.physical.poses.player.touch,a);
 const end=take(next,'*She lets go and stands up.* “What?”');
 assert.ok(!end.physical.poses.player?.touch);
 take(next,'*She picks up a lantern.* “Which way?”');
 assert.equal(end.physical.poses[a].holding,'lantern');
 assert.equal(end.physical.poses.player.touch,a);
 assert.match(JSON.stringify(context(text(end,'Are you free?',true,a)).visibleRoom),/lantern/);
 assert.equal(context(text(end,'Are you free?',true,b)).visibleRoom,undefined);
 const split=saved(end);partWays(split,a);assert.equal(physicalFacts(split,present(split)),undefined);
 assert.ok(moveRoom(end,{room:areas(end)[1][0]}));assert.equal(end.physical,undefined);
});
test('A correction can be cleared. Tentative, quoted, third-party actions and remote replies do not change the room',()=>{
 const s=room(),here=present(s);
 observeBody(s,here,'player',['I might sit down','I don’t sit down','I say “I stand up”','Kaede leans against me','I reach for Kaede’s hand'],a);
 assert.equal(s.physical,undefined);
 setPose(s,here,a,{posture:'standing',holding:'peonies',touch:'player',wear:'Jacket open'});
 assert.ok(saved(s).physical);
 const turn=text(s,'Good morning',true,b);
 replaceLine(turn.s,turn.requests[0],'Hey!',undefined,[{kind:'action',text:'She stands up.'}]);
 assert.deepEqual(s.physical,turn.s.physical);
 s.physical.poses[a].near='absent';assert.throws(()=>saved(s));
 setPose(s,here,a,{});assert.equal(s.physical,undefined);
});
