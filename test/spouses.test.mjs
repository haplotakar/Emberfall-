import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city,a,b,saved} from './decision-scene.mjs';
import {sceneCards,spouseLink,applyConnection,castKnowledge,playerKnowledge,connectionAnswer,linksOf,withLinks,validateLinks,related,familyConfig} from '../dist/cast-links.js';
import {addressFor} from '../dist/addressing.js';
import {contactId,reachableBy} from '../dist/visit-calls.js';
import {network,edge} from '../dist/relationship-map.js';
import {setGender} from '../dist/names.js';
import {generatePast,pastFacts,checkPast} from '../dist/shared-past.js';
import {generateRelative,familyDesign,addRelative,familyCards} from '../dist/family.js';
import {hasNumber} from '../dist/connections.js';
import {peerContext} from '../dist/peer-bonds.js';

const kid='guest2',kin=(from,to)=>({from,to,kind:'parent',quiet:false,shared:'',knows:'',knownBy:''});
function family(){
 let s=city({count:4,target:1000,numbers:false});
 for(const [id,gender,name,age] of [[a,'Female','Ayako Kuroda',47],[b,'Male','Toru Kuroda',48],[kid,'Female','Kaede Kuroda',21]]){
    Object.assign(s.config.cast[id],{name,age});
    setGender(s.config.cast[id],gender);
 }
 const [mom,dad,child]=sceneCards(s);
 for(const parent of [mom,dad])s=applyConnection(s,kin(parent.worldKey,child.worldKey));
 return s;
}
test('a marriage upgrades a connection without losing time, notes, trust, kin or ownership',()=>{
 let s=family();
 const [mom,dad]=sceneCards(s);
 const past=generatePast(s.config,dad,mom,22,'friends',11);
 const link={from:dad.worldKey,to:mom.worldKey,kind:'friends',shared:'They met at a dance.',knows:'Dad alone',knownBy:'Mom alone',quiet:false,past};
 s=applyConnection(s,link);
 s.people[a].life.contacts[b]=74;
 s.people[b].life.contacts[a]=69;
 for(const id of [a,b])s.people[id].life.connections[id===a?b:a].turns=21;
 const before=structuredClone(s);
 const pair=spouseLink(sceneCards(s),0,1);
 assert.deepEqual(pair.row,{...link,kind:'married'});
 const next=saved(applyConnection(s,pair.row));
 assert.deepEqual(s,before);
 for(const [id,to,title,trust,note] of [[a,b,'Husband',74,'Mom alone'],[b,a,'Wife',69,'Dad alone']]){
    const p=next.people[id],t=p.castTies[to];
    assert.equal(p.life.partnerId,to);assert.equal(p.life.connections[to].stage,7);
    assert.equal(p.life.contacts[to],trust);assert.equal(p.life.connections[to].turns,21);
    assert.equal(t.knows,note);assert.deepEqual(t.past,past);
    assert.equal(t.shared,link.shared);assert.equal(p.castTies[kid].kind,'parent');
    assert.equal(edge(next,id,to).label,title);assert.equal(network(next,id,false,'family').count,2);
    assert.equal(peerContext(next,id).title,title);
    const term=title.toLowerCase();
    assert.equal(addressFor(next,id,to).about,'my '+term);
    assert.equal(contactId(next,'invite your '+term+' over',id),to);
    assert.equal(contactId(next,'I called my spouse.',id,true),to);
    assert.match(connectionAnswer(next,id,'Who is your '+term+'?',true),new RegExp('my '+term));
    const knowledge=castKnowledge(next,{id,input:'Tell me about your '+term,witnesses:[id]})[0];
    assert.equal(knowledge.privateKnowledge,note);assert.equal(knowledge.toYou,'my '+term);
    assert.equal(hasNumber(next,id),false);
 }
 assert.equal(next.time,s.time);assert.equal(next.turn,s.turn);
 assert.throws(()=>spouseLink(sceneCards(next),1,3),/partner/);
});
test('private spouses stay private, and sharing a parent prevents inappropriate partner suggestions',()=>{
 const s=family(),cards=sceneCards(s),[mom,dad,child,bro]=cards;
 const married=saved(applyConnection(s,{...spouseLink(cards,0,1).row,quiet:true}));
 assert.equal(edge(married,a,b),undefined);assert.equal(edge(married,b,a,true).label,'Wife');
 assert.equal(peerContext(married,a,false),undefined);
 assert.equal(reachableBy(married,a,b),false);assert.equal(contactId(married,'invite your husband over',a),undefined);
 assert.equal(addressFor(married,a,b,false).role,undefined);
 assert.doesNotMatch(JSON.stringify(castKnowledge(married,{id:a,input:'your husband',witnesses:[a,kid]})),/Toru|husband/i);
 const siblings=applyConnection(s,kin(mom.worldKey,bro.worldKey));
 assert.equal(related(linksOf(sceneCards(siblings)),mom.worldKey,dad.worldKey),false);
 assert.throws(()=>spouseLink(sceneCards(siblings),2,3),/relatives/);
 assert.throws(()=>spouseLink(cards,0,0),/different/);
 assert.throws(()=>applyConnection(s,{...kin(mom.worldKey,child.worldKey),kind:'married'}),/relatives/);
 const invalid=withLinks(cards,[...linksOf(cards),spouseLink(cards,0,1).row,spouseLink(cards,0,3).row]);
 assert.throws(()=>validateLinks(invalid),/partner/);
 assert.throws(()=>applyConnection({...s,pending:{}},spouseLink(cards,0,1).row),/Finish/);
});
test('one day, one event, two private memories, plus a role through a child for the player',()=>{
 const s=city({count:1,numbers:false,target:1000}),cfg=s.config;
 const [anchor]=familyCards(cfg);
 Object.assign(cfg.player,{name:'Ren Aoki',age:21});
 Object.assign(cfg.cast[a],{age:21});
 anchor.age=21;
 const card=generateRelative(cfg,anchor,'mother','mom1');
 const past=generatePast(cfg,anchor,card,21,'parent',7);
 const through=generatePast(cfg,cfg.player,card,12,'friendParent',9,anchor);
 const other=[{key:'player',kind:'friendParent',past:through}];
 const next=saved(addRelative(s,{anchor:anchor.worldKey,card,past,other,role:'mother'}));
 const parent=next.config.cast[b],child=next.config.cast[a],tie=next.people[b].castTies[a];
 assert.equal(hasNumber(next,b),false);assert.equal(next.people[b].relation,'familiar');
 assert.match(parent.history,/Kaede’s mother/);
 assert.deepEqual(parent.playerPast.via,{name:'Kaede',age:21});
 assert.ok(through.events.every(e=>e.text.includes('Kaede')&&e.views.length===2));
 const role=playerKnowledge(next,{id:b,input:'How did we meet?',witnesses:[b]});
 assert.match(role.yourRole,/Kaede’s friend/);
 assert.match(role.memories[0].text,/talkative/);
 assert.doesNotMatch(JSON.stringify(role),/which peg/);
 assert.match(pastFacts(through,cfg.player,card,false,'When we first met?',1).memories[0].text,/which peg/);
 assert.match(connectionAnswer(next,b,'How did we meet?',true),/through Kaede/);
 assert.deepEqual(playerKnowledge(next,{id:b,input:'Our first memory',witnesses:[a,b]}).memories,[]);
 const ev=tie.past.events.find(e=>e.views);
 assert.ok(ev);
 const at=ev.ago+' years ago';
 const perspective=rev=>pastFacts(tie.past,parent,child,rev,at,1).memories[0];
 assert.equal(perspective(true).when,perspective(false).when);
 assert.notEqual(perspective(true).text,perspective(false).text);
 const orig=pastFacts(past,anchor,card,true,at,1).memories[0];
 assert.deepEqual(perspective(false),orig,'the parent viewpoint follows the parent when the pair is reversed');
 const bad=structuredClone(through);bad.events[0].views[1]='x'.repeat(201);
 assert.throws(()=>checkPast(bad,cfg.player,card));
 bad.events[0].views=[];assert.throws(()=>checkPast(bad,cfg.player,card));
 assert.throws(()=>generatePast(cfg,cfg.player,card,20,'friendParent',8,{name:'Ana',age:18}),/18 years/);
 const active=familyConfig(next);
 const father=generateRelative(active,child,'father','dad');
 const pair=familyDesign(active,{card:father,anchor:anchor.worldKey,role:'father',other:[{key:card.worldKey,kind:'kin:husband'}]});
 assert.equal(pair.links[1].kind,'married');assert.ok(!pair.links[1].familyRoles);
 assert.equal(linksOf(pair.cards).filter(t=>t.kind==='parent').length,2);
});
test('generating a husband or wife uses marriage stages and only adult wedding memories',()=>{
 for(const role of ['husband','wife']){
    const s=city({count:1,target:1000}),[anchor]=familyCards(s.config);
    const card=generateRelative(s.config,anchor,role,role);
    const past=generatePast(s.config,anchor,card,Math.min(anchor.age,card.age),'married');
    const next=saved(addRelative(s,{anchor:anchor.worldKey,card,role,past}));
    assert.equal(next.people[a].life.partnerId,b);
    assert.equal(next.people[b].life.connections[a].stage,7);
    assert.equal(edge(next,a,b,true).label.toLowerCase(),role);
    assert.ok(past.events.filter(e=>/wedding|married/.test(e.text)).every(e=>e.ago===0));
    assert.match(past.events.at(-1).text,/wedding|married/);
 }
});
