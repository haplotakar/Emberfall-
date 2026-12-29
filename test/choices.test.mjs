import test from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson,activate,sceneFile,canonical} from '../dist/settings.js';
import {generateWorld,fillWorld,placeKeys,travelTime} from '../dist/geography.js';
import {buildScene,sceneDefaults} from '../dist/scenes.js';
import {makeSite,registerSite,offerSite,destination,siteLimit} from '../dist/discovery.js';
import {play} from '../dist/engine.js';
import {decide,propose,stepTrip,travelOptions,estimate,dragon} from '../dist/journey.js';
import {memory,add,advance,activity,present,awayMinutes,spots} from '../dist/world.js';
import {investigate} from '../dist/heritage.js';
import {selfAware,apparentNature,visibleToPlayer,belief} from '../dist/identity.js';
import {replaceLine,portraitPrompt,imagePayload} from '../dist/provider.js';
import {readSave} from '../dist/store.js';
import {readCharacter,writeCharacter} from '../dist/card-file.js';
import {applyLook,eyeColors} from '../dist/appearance.js';
import {setGender} from '../dist/names.js';
import {environmentPrompt} from '../dist/environment.js';
import {lineageQuestions,speciesQuestions,castQuestions,resolveChoices} from '../dist/questions.js';
import {stripCard,reattachArt} from '../dist/save-extras.js';
import {makeOutfit,addOutfit,replacePerson,garment,inCostume,dressed,remainingChanges,wear,wearLimit,dressForDay} from '../dist/wardrobe.js';
import {manualChange,purchase} from '../dist/clothing.js';
const start=(player={},friend={},addOns={})=>{
 const cfg=blankConfig(addOns.type||'fantasy');cfg.magic=addOns.magic??true;
 cfg.encounters='off';cfg.laws.cost=addOns.cost||'mana';
 Object.assign(cfg.player,{name:'Flint'},player);setGender(cfg.player,'Male');
 cfg.cast.guest0={...extraPerson(0),name:'Mira',relation:'friend',...friend};
 cfg.cast.guest1={...extraPerson(1),name:'Jon',relation:'stranger'};
 generateWorld(cfg,fillWorld(cfg.preset,{country:'Japan',city:'Tokyo',district:'Ginza',transport:'On foot',land:'A sea port',tension:'A growing mystery',magic:cfg.magic?'Yes':'No'}));
 return buildScene(cfg,{...sceneDefaults(cfg),guests:['guest0','guest1'],time:addOns.time||'07:00',place:addOns.place||'home'});
};
const secret={species:'Dragon',form:'Human',hidden:true,knows:'Nobody',awareness:'unaware',mana:5000,maxMana:5000,trueLook:'A sapphire dragon.',abilities:'Fire breath',roots:{beginnings:'Abandoned and raised by humans',guardians:'Human foster parents',truth:'They never knew',memory:'A small kitchen',token:'A locket',clue:'A familiar song'}};
const chat=(s,text,target='guest0')=>play(s,{text,target});
const act=(s,text,target=null)=>play(s,{text,target,mode:'do'}).s;
const restore=s=>readSave(JSON.stringify(s));
const data='data:image/webp;base64,YWJj';
const contains=(t,what)=>assert.ok(t.includes(what),what+' missing in '+t.slice(-180));
const prompt=r=>JSON.parse(r.requests[0].prompt[1].content);
const dress=(c,kind,name=kind,art=false)=>{
 const o=makeOutfit(c,{name,kind,detail:'A soft '+name+' layer'});
 return addOutfit(c,{...o,...(art?{illustration:data,portrait:data}:{})});
};
test('The color selector, free text, and childhood work across origins and through character card transfer',()=>{
 assert.equal(Object.keys(eyeColors).length,32);assert.ok(eyeColors.Teal&&eyeColors['Deep teal']);
 for(const species of ['Kitsune','Dragon','Elf','Custom','Spirit']){
   for(const questions of [speciesQuestions(species),castQuestions(species,'Mira')]){
     assert.ok(resolveChoices(questions[0],{}).includes(secret.roots.beginnings));
   }
 }
 assert.equal(lineageQuestions().length,7);
 for(const color of ['Teal','Midnight teal with a thin ring of gold','One teal and one lavender']){
   const s=start({},secret),c=s.config.cast.guest0;
   applyLook(c,{eyes:color,vessel:'Human',outfit:'Blue travel coat',trait0:'Two horns'});
   const copy=readCharacter(writeCharacter(c));
   assert.equal(copy.look.eyes,color);assert.equal(copy.awareness,'unaware');assert.deepEqual(copy.roots,c.roots);
   for(const full of [false,true]){
     const brief=portraitPrompt(s.config,copy,full);
     contains(brief,color);assert.doesNotMatch(brief,/horns|Dragon|abandoned|kitchen|foster/i);
   }
 }
});
test('A concealed identity survives a reload. Clues and discovery change only this timeline and the relevant memory',()=>{
 let s=start(secret,{...secret,personality:'A reserved dragon',background:{origin:'Sealed dragon egg'},answers:{past:'dragon'}});
 assert.equal(apparentNature(s),'Human');assert.equal(apparentNature(s,'guest0'),'Human');
 assert.equal(dragon(s,'guest0'),undefined);assert.equal(selfAware(s,'guest0'),false);
 const r=chat(s,'Tell me about your childhood.');
 contains(r.s.log.at(-1).text,'A small kitchen');
 const body=prompt(r);assert.equal(body.characterCard.species,'Human');
 assert.equal(body.visiblePlayer.nature,'Human');
 assert.doesNotMatch(JSON.stringify(body.characterCard),/dragon|egg|Abandoned|familiar song/i);
 assert.equal(body.characterCard.childhood.token,'A locket');
 const prev=structuredClone(s);
 s=act(s,'Transform');assert.equal(s.transformed,false);assert.equal(s.mana,5000);
 s=act(s,'Investigate my origins');assert.equal(belief(s),'suspects');contains(s.log.at(-1).text,'familiar song');
 s=restore(s);assert.ok(investigate(s,'player'));assert.equal(apparentNature(s),'Dragon');
 assert.equal(s.people.guest0.knowsForm,false);assert.equal(s.people.guest1.knowsForm,false);
 assert.equal(belief(prev),'unaware');assert.equal(belief(s,'guest0'),'unaware');
 assert.ok(investigate(s,'guest0'));assert.ok(!selfAware(s,'guest0'));assert.ok(investigate(s,'guest0'));
 assert.ok(visibleToPlayer(s,'guest0'));assert.ok(selfAware(restore(s),'guest0'));
 assert.ok(s.people.guest0.important.some(m=>m.text.includes('sapphire dragon')));
 assert.ok(!s.people.guest1.memories.some(m=>/sapphire dragon|familiar song/i.test(m.text)));
 assert.equal(prompt(chat(s,'Hello.')).characterCard.species,'Dragon');
});
test('A human guardian can know, suspect, or have no knowledge of the player’s origins',()=>{
 for(const truth of ['They knew and kept it secret','They suspected something','They never knew']){
   const s=start({...secret,roots:{...secret.roots,truth}},{relation:'family',guardian:true});
   const knows=truth.startsWith('They knew');
   assert.equal(s.people.guest0.knowsForm,knows);
   const r=chat(s,'*I whisper* What am I really?');
   assert.equal(selfAware(r.s),knows);
   assert.equal(s.people.guest1.knowsForm,false);
   assert.ok(!r.s.people.guest1.memories.some(m=>/you’re a dragon/i.test(m.text)));
   if(knows)contains(r.s.journal[0].text,'Dragon');else assert.doesNotMatch(r.s.log.at(-1).text,/Dragon/);
 }
});
test('A new place from a message is a suggestion. A private thought, a refusal, or a mention cannot trigger a trip',()=>{
 let s=start();
 const text='We visited Moonbeam Park. (I miss the Silver Forest Café.)';
 let r=chat(s,text);
 assert.equal(r.s.log.find(row=>row.who==='you').placeOffer.name,'Moonbeam Park');
 assert.equal(r.s.invite,undefined);assert.equal(r.s.place,s.place);
 assert.equal(chat(s,'(Let’s go to Red Ribbon Inn.)').s.log.at(-1).placeOffer,undefined);
 for(const a of ["I don’t want to go to the park.","I went to the market with you yesterday.","Let's go to the market tomorrow."]){
   assert.equal(chat(s,a).s.invite,undefined);
 }
 const site=destination(s.config,'The Moonlit Café is lovely.');
 assert.equal(site.name,'Moonlit Café');assert.equal(site.kind,'tavern');
 r=chat(s,'Hello, Mira.');let request=r.requests[0];
 replaceLine(r.s,request,'“Have you seen the sign at Firefly Hollow Garden?”');
 assert.equal(request.row.placeOffer.name,'Firefly Hollow Garden');assert.ok(!r.s.invite);
 replaceLine(r.s,request,'“Want to go to Firefly Hollow Garden with me?”');
 assert.equal(r.s.invite.source,'npc');
 replaceLine(r.s,request,'“Actually, I’d like to stay here.”');
 assert.ok(!r.s.invite);assert.ok(!request.row.placeOffer);
 let proposed=chat(s,'Where should we go?').s;assert.equal(proposed.invite.source,'npc');
 const time=proposed.time,before=structuredClone(proposed.config);
 proposed=restore(proposed);assert.ok(decide(proposed,false));assert.equal(proposed.time,time);assert.equal(proposed.place,s.place);assert.deepEqual(proposed.config,before);
});
test('Either speaker can propose shared travel. Travel takes time with only the companion present, then both arrive',()=>{
 for(const [line,mode] of [["Let's ride horses to Moonrise Cove.",'On horseback'],['Mira, want to drive to Silver Lantern Café?','By car'],['*I ask Mira to walk to the market with me.*','On foot'],['Shall we take the train to the park?','By train'],['Can we go to Emerald Lake by magic carpet?','By magic carpet']]){
   const old=start();let s=chat(old,line).s;
   assert.ok(s.invite,line);assert.equal(s.invite.mode,mode);assert.equal(s.place,old.place);assert.ok(!s.trip);
   const name=s.invite.site.name,expected=estimate(s,mode).duration;
   const copies=Object.keys(old.config.locations).length;
   assert.equal(awayMinutes({...s,away:'live',savedAt:0}),0);
   s=restore(s);assert.ok(decide(s,true));assert.equal(s.trip.mode,mode);assert.equal(s.place,old.place);
   assert.ok(s.log.some(r=>r.placeOffer&&r.who==='narrator'));assert.deepEqual(present(s),['guest0']);
   assert.equal(activity('guest0',s.time,s)[1],null);
   assert.equal(s.trip.due,old.time+expected);
   assert.equal(Object.keys(old.config.locations).length,copies);
   s=restore(s);
   const r=chat(s,'Tell me about this view. (Private word marmalade.)','guest1');
   assert.equal(r.requests[0].id,'guest0');assert.equal(prompt(r).travel.method,mode);
   assert.equal(prompt(r).travel.destination,name);assert.doesNotMatch(JSON.stringify(prompt(r)),/marmalade/);
   s=r.s;assert.ok(!s.people.guest1.memories.some(m=>m.text.includes('this view')));
   if(s.trip)stepTrip(s,true);
   assert.equal(s.time,old.time+expected);assert.equal(s.config.locations[s.place],name);assert.ok(present(s).includes('guest0'));assert.ok(!s.trip);
   assert.ok(s.people.guest0.important.some(m=>m.text.includes(name)));
   activate(s.config);assert.equal(canonical(name),s.place);restore(s);
 }
});
test('Flight requires awareness and informed disclosure. It charges once, only on Yes, and notifies no bystanders',()=>{
 let s=start(secret);
 assert.ok(!travelOptions(s,'guest0').includes('Dragon flight'));
 assert.ok(investigate(s,'player')&&investigate(s,'player'));
 assert.ok(travelOptions(s,'guest0').includes('Dragon flight'));
 s=chat(s,'Mira, should we fly to the park?').s;
 const plan=estimate(s,'Dragon flight');contains(plan.details.warning,'Mira');
 assert.equal(plan.details.mp,100);assert.equal(s.mana,5000);
 const no=structuredClone(s);decide(no,false);assert.equal(no.mana,5000);assert.equal(no.people.guest0.knowsForm,false);
 assert.ok(decide(s,true,'Dragon flight'));assert.equal(s.mana,4900);assert.equal(s.people.guest0.knowsForm,true);assert.equal(s.people.guest1.knowsForm,false);
 assert.equal(s.trip.flyer,'player');assert.ok(!decide(s,true));s=restore(s);stepTrip(s,true);assert.equal(s.transformed,false);
 assert.equal(s.people.guest1.knowsForm,false);
 const other=start({},{...secret,awareness:'aware'});
 assert.equal(dragon(other,'guest0'),undefined);assert.ok(investigate(other,'guest0'));assert.equal(dragon(other,'guest0'),'guest0');
 const withFriend=chat(other,"Let's go to the park!").s;
 decide(withFriend,true,'Dragon flight');assert.equal(withFriend.people.guest0.mana,4900);assert.equal(withFriend.mana,100);
 const poor=start({...secret,mana:1,awareness:'aware'});const waiting=chat(poor,'Want to go to the park?').s;
 assert.throws(()=>decide(waiting,true,'Dragon flight'),/Requires 100/);assert.ok(waiting.invite);assert.equal(waiting.mana,1);
 const fake=chat(start(),'Want to go to the market?').s;assert.throws(()=>decide(fake,true,'by dragon'),/no available dragon/);
});
test('World-specific new places keep names, travel times, art and private setting answers separate',()=>{
 const s=start({},{},{type:'modern',magic:false}),cfg=s.config;
 const candidate=offerSite(cfg);assert.equal(candidate.kind,'tavern');
 const item=registerSite(cfg,makeSite(cfg,'Misty Observatory','landmark','A brass dome above a wooded hill.'));
 assert.equal(placeKeys(item.cfg).length,placeKeys(cfg).length+1);assert.equal(item.key,'site1');
 assert.equal(registerSite(item.cfg,{name:'misty observatory'}).key,item.key);
 assert.equal(travelTime(item.cfg,'home',item.key,'By car')<=travelTime(item.cfg,'home',item.key,'On foot'),true);
 const extra=item.cfg;extra.player.bio='Private396';extra.answers.arrival='Private535';extra.lore+=' Private285';extra.placeImages={[item.key]:data};
 const brief=environmentPrompt(extra,item.key);
 assert.match(brief,/Misty Observatory/);assert.match(brief,/Tokyo/);assert.match(brief,/brass dome/);assert.match(brief,/modern soft cel shading/i);
 assert.doesNotMatch(brief,/Private|eye catchlights|Flint/);
 assert.equal(imagePayload({model:'krea/krea-2-medium',framing:'landscape',prompt:brief}).aspect_ratio,'16:9');
 assert.equal(sceneFile(extra,item.key),data);
 generateWorld(extra,extra.answers);assert.ok(extra.locations.site1);
 const here=restore({...s,config:extra});assert.equal(spots.site1.name,'Misty Observatory');
 assert.equal(act(here,'Go to Misty Observatory').place,'site1');
 for(const value of ['https://example.org/a','javascript:prompt()','<b>','##'])assert.throws(()=>makeSite(extra,value));
 let full=cfg;
 for(let i=0;i<siteLimit;i++)full=registerSite(full,makeSite(full,'Gallery '+i)).cfg;
 assert.throws(()=>registerSite(full,makeSite(full,'Last Pool')),/limit/);
});


test('Custom travel phrasing is consistent across punctuation and different mounts',()=>{
 const s=start();
 for(const [tail,want] of [['by magic carpet','By magic carpet'],['by a magic carpet?','By magic carpet'],['on my broomstick!','By broomstick'],['on a flying griffin.','By flying griffin'],['by helicopter?','By helicopter']]){
   const a=chat(s,'Shall we go to the market '+tail).s;assert.equal(a.invite?.mode,want,tail);
 }
});
const withCloset=(who={})=>{
 let c={...who};for(const [type,name] of [['daily','Spring linen'],['daily','Fresh cotton'],['swim','Tide pool'],['sleep','Star pajamas'],['work','Barista'],['sport','Club kit']])c=dress(c,type,name,name==='Tide pool');
 return c;
};
test('A swim with a companion can change clothes twice, keep chat art, and return to dry clothes. Just visiting never starts a swim',()=>{
 let s=start(withCloset({autoDress:true}),withCloset());
 const map=registerSite(s.config,makeSite(s.config,'Starlight Pool','park'));
 s.config=map.cfg;activate(s.config);
 assert.equal(wearLimit(s.config.cast.guest0),5);
 assert.ok(propose(s,'guest0',{name:'Starlight Pool',key:map.key}));decide(s,true);stepTrip(s,true);
 assert.equal(garment(s,'guest0').key,'base');
 const old=s;s=act(s,'We go swimming');
 assert.equal(garment(s,'guest0').name,'Tide pool');assert.equal(garment(s,'player').name,'Tide pool');
 assert.equal(garment(old,'guest0').name,'Everyday clothes');
 const r=chat(s,'How’s the water?');const talk=r.requests[0].row;
 assert.equal(talk.outfit,'wear3');assert.equal(prompt(r).characterCard.currentOutfit,'Tide pool');
 assert.match(prompt(r).visiblePlayer.visible,/Tide pool/);
 s=act(r.s,'We dry off');assert.equal(remainingChanges(s,'guest0'),3);
 assert.equal(garment(s,'guest0').kind,'daily');assert.notEqual(garment(s,'guest0').key,'base');
 assert.equal(dressed(s,'guest0',talk.outfit).portrait,data);assert.notEqual(dressed(s,'guest0').portrait,data);
 assert.equal(garment(restore(s),'guest0').name,garment(s,'guest0').name);
 assert.equal(s.config.cast.guest0.outfits.wear3.illustration,data);
});
test('Work, pajamas, private places, maximum count, oversized wait and midnight resets',()=>{
 let s=start({},{...withCloset(),resides:true,base:'work',routine:'day'},{time:'06:00'});
 const one=structuredClone(s);
 advance(s,1540);for(let i=0;i<1540;i+=10)advance(one,10);
 assert.deepEqual(s.attire,one.attire);
 const atHome=start({},withCloset({resides:true,base:'work'}),{time:'21:00'});
 advance(atHome,21);assert.equal(garment(atHome,'guest0').kind,'sleep');
 advance(atHome,569);assert.notEqual(garment(atHome,'guest0').kind,'sleep');
 const night=start({},withCloset({resides:true}),{time:'21:00',place:'market'});
 advance(night,21);assert.notEqual(garment(night,'guest0').kind,'sleep');
 const cap=start({},withCloset());
 for(const k of ['wear1','wear2','wear3','wear4','wear2'])assert.ok(manualChange(cap,'guest0',k));
 assert.equal(remainingChanges(cap,'guest0'),0);assert.throws(()=>manualChange(cap,'guest0','wear1'),/No more/);
 advance(cap,1440-cap.time+1);assert.equal(remainingChanges(cap,'guest0'),5);
 const fixed=start({},{...withCloset(),autoDress:false});
 advance(fixed,4*1440);assert.equal(garment(fixed,'guest0').key,'base');
 const idle=start({},withCloset());const before=JSON.stringify(idle.attire);
 advance(idle,30);assert.equal(JSON.stringify(idle.attire),before);
});
test('Shop preview never purchases or draws. Explicit purchase adds the right item only once',()=>{
 let s=start({},withCloset(),{place:'market'});const orig=s.config;
 const money=s.coins;
 s=act(s,'I buy a red jacket for Mira.');
 const offer=s.log.find(r=>r.shopOffer)?.shopOffer;
 assert.equal(offer.id,'guest0');assert.equal(offer.name,'red jacket');assert.equal(s.coins,money);
 assert.ok(purchase(s,offer.id,offer));assert.equal(s.coins,money-2);assert.equal(s.config.cast.guest0.outfits.wear7.name,'red jacket');
 assert.equal(s.config.cast.guest0.outfits.wear7.portrait,undefined);assert.equal(orig.cast.guest0.outfits.wear7,undefined);
 assert.throws(()=>purchase(s,'guest0',offer),/already/);assert.equal(s.coins,money-2);
 s.coins=0;assert.throws(()=>purchase(s,'player',{name:'Long boots',kind:'daily'}),/need/);
 assert.ok(!s.config.player.outfits);restore(s);
});
test('An outfit brief retains physical traits, discards old clothing and never includes private facts',()=>{
 const s=start({},withCloset(secret));const c=s.config.cast.guest0;
 applyLook(c,{vessel:'Human',eyes:'Teal',hair:'Brunette',outfit:'An old green coat',trait0:'Unseen talons'});
 const alternate=inCostume(c,c.outfits.wear1);
 const text=portraitPrompt(s.config,alternate,true);
 assert.match(text,/Teal/);assert.match(text,/Spring linen/);assert.doesNotMatch(text,/green coat|talons|Dragon|foster|kitchen/);
 const retained=stripCard(c);assert.doesNotMatch(JSON.stringify(retained),/base64/);
 const past={...s.config,cast:{guest0:retained}};reattachArt(past,s.config);
 assert.equal(past.cast.guest0.outfits.wear3.portrait,data);
});
test('Invalid extra data in a save cannot introduce scripts, illegal trips, or forged people',()=>{
 let s=start({},withCloset());s=chat(s,'Would you like to go to the market?').s;
 assert.ok(s.invite);
 for(const damage of [
   d=>d.invite.id='guest5',d=>d.invite.site.key='__proto__',d=>d.config.atlas.extra={out:{kind:'park',x:1,y:1}},
   d=>d.config.placeImages={home:'data:image/svg+xml;base64,c2NyaXB0'},d=>d.nature={unknown:'aware'},d=>d.nature={player:'false'},
   d=>d.config.cast.guest0.outfits.wear1.portrait='https://example.org/evil',d=>d.config.cast.guest0.changesPerDay=1000,
   d=>d.log[0].outfit='wear99',d=>d.config.player.awareness='maybe',d=>d.trip={...d.invite}
 ]){
    const broken=structuredClone(s);damage(broken);assert.throws(()=>restore(broken));
 }
 const valid=restore(s);decide(valid,true);restore(valid);
 assert.throws(()=>restore({...valid,trip:{...valid.trip,due:1e8}}));
});

test('Trips can prompt an appropriate outfit at home, while a short errand never forces a change',()=>{
 const c=dress(dress({},'adventure','Hiking gear'),'winter','Snow cloak');
 for(const [season,mode,place,want] of [['Winter','On foot','home','Snow cloak'],['Spring','On horseback','home','Hiking gear'],['Spring','On foot','home','Everyday clothes'],['Winter','On foot','market','Everyday clothes']]){
   const s=start({},c,{place});s.config.atlas.season=season;
   assert.ok(propose(s,'guest0',{name:s.config.locations.park,key:'park'}));
   assert.ok(decide(s,true,mode));
   assert.equal(garment(s,'guest0').name,want);
 }
});
test('A companion can pay out of their own funds after confirmation',()=>{
 let s=start({},{},{place:'market'});
 const funds=s.coins,theirs=s.people.guest0.life.money;
 s=act(s,'Mira buys a blue dress.');
 const offer=s.log.at(-1).shopOffer;
 assert.equal(offer.id,'guest0');assert.equal(offer.payer,'self');
 assert.equal(s.people.guest0.life.money,theirs);
 assert.ok(purchase(s,offer.id,offer));assert.equal(s.coins,funds);
 assert.equal(s.people.guest0.life.money,theirs-2);assert.equal(s.config.cast.guest0.outfits.wear1.name,'blue dress');
 restore(s);
});

test('Everyday questions never reveal a secret identity or force a reply about species',()=>{
 const player=start({...secret,roots:{...secret.roots,truth:'They knew and kept it secret'}},{relation:'family',guardian:true});
 const other=start({},secret);
 for(const model of [true,false]){
    for(const text of ['What am I supposed to bring?','What am I to you?', 'What am I doing wrong?', 'Tell me what I am missing.', 'She asked “What am I?” in class.']){
       const r=play(player,{text,target:'guest0'},Math.random,model);
       assert.equal(selfAware(r.s),false,text);
       assert.equal(prompt(r).outcome,undefined,text);
    }
    for(const text of ['What are you doing after class?', 'What are you looking at?', 'What are you wearing?', 'What are you going to tell me?', 'What are you afraid of?']){
       const r=play(other,{text,target:'guest0'},Math.random,model);
       assert.equal(prompt(r).outcome,undefined,text);
       assert.equal(selfAware(r.s,'guest0'),false);
    }
    const ask=play(player,{text:'*I whisper* What am I really?',target:'guest0'},Math.random,model);
    assert.equal(selfAware(ask.s),true);
    assert.match(prompt(ask).outcome,/dragon/i);
    const direct=play(other,{text:'What are you, really?',target:'guest0'},Math.random,model);
    assert.match(prompt(direct).outcome,/human/i);
 }
});
