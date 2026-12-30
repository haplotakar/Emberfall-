import test from 'node:test';
import assert from 'node:assert/strict';
import {a,b,city,say,text,saved,context} from './decision-scene.mjs';
import {roles,playerRole,titleFor,roleNote,titleAnswer} from '../dist/relationship-titles.js';
import {setGender} from '../dist/names.js';
import {activate} from '../dist/settings.js';
import {playerStage,commitmentStage,setStartingCommitment} from '../dist/connections.js';
import {dial} from '../dist/phone.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {relationshipChanged} from '../dist/bonds.js';
import {peerContext,linkPair} from '../dist/peer-bonds.js';
import {memory} from '../dist/world.js';
import {recentDialogue} from '../dist/conversation.js';

function couple(stage='dating',player='Male',actor='Female',group=false){
 const s=city({relation:'partner',guests:group?[a,b]:[a],target:1000,seed:45});
 setGender(s.config.player,player);
 const c=s.config.cast[a];setGender(c,actor);c.commitment=stage;
 setStartingCommitment(s.people[a],c,0);activate(s.config);return s;
}
const stages={Dating:['Boyfriend','Girlfriend'],Engaged:['Fiancé','Fiancée'],Married:['Husband','Wife']};
const gender=['Male','Female'];
test('Twelve player/partner combinations use each person’s own card. The relationship stage is unchanged',()=>{
 for(const [stage,titles] of Object.entries(stages)){
   for(const [i,player] of gender.entries())for(const [j,character] of gender.entries()){
     const s=saved(couple(stage.toLowerCase(),player,character)),p=s.people[a];
     assert.equal(playerStage(p),stage);assert.equal(commitmentStage(p),stage);
     assert.equal(playerStage(p,s.config.cast[a]),titles[j]);
     assert.deepEqual(roles(s,a),{stage,character:titles[j],player:titles[i]});
     assert.equal(playerRole(s,a),'You’re '+(j?'her':'his')+' '+titles[i].toLowerCase());
     assert.equal(roleNote(s,a),'You are the player’s '+titles[j].toLowerCase()+'. The player is your '+titles[i].toLowerCase()+'.');
   }
 }
});
test('A live agreement, ceremony, rewind or breakup updates titles without editing historical memory',()=>{
 const s=couple(),p=s.people[a],c=s.config.cast[a];
 memory(s,a,'Traveler said: Meet me at the old café.','witnessed');
 const before=JSON.stringify(p.memories);
 const prior=structuredClone(s);
 p.engagedAt=0;assert.equal(playerStage(p,c),'Fiancée');
 p.marriedAt=0;assert.equal(playerStage(p,c),'Wife');
 setGender(c,'Male');assert.equal(playerStage(p,c),'Husband');
 assert.equal(playerStage(prior.people[a],prior.config.cast[a]),'Girlfriend');
 assert.equal(JSON.stringify(p.memories),before);
 assert.ok(recentDialogue(p,{label:c.name,id:a},null,true,{oneToOne:true,now:s.time}).some(m=>m.content==='Meet me at the old café.'));
 p.dating=false;relationshipChanged(s,a,'part');
 assert.equal(playerStage(p,c),'Former partner');assert.equal(roles(s,a),undefined);
 assert.equal(titleAnswer(s,a,'Who am I to you?'),undefined);
 assert.doesNotMatch(JSON.stringify(context(text(s,'Hello'))),/You are the player’s (?:husband|wife)/);
});
test('Older cards, voices and memories work without adding fields to a save',()=>{
 const s=couple('engaged','Female','Male');
 for(const c of [s.config.player,s.config.cast[a]])delete c.gender;
 delete s.config.cast[a].commitment;
 assert.equal(roles(saved(s),a).player,'Fiancée');
 assert.equal(roles(saved(s),a).character,'Fiancé');
 assert.equal(titleFor('Married',{}),'Spouse');
 assert.equal(titleFor('Dating',{gender:'Female',pronouns:'He / him'}),'Girlfriend');
 assert.equal(titleFor('Friend',s.config.cast[a]),undefined);
 const p=s.people[a];delete p.engagedAt;p.relationshipTalk={answers:{marriage:{status:'yes'}}};
 assert.equal(roles(s,a).stage,'Engaged');
});
test('The same reciprocal titles reach local and remote speech, texts and calls. Private relationships stay private',()=>{
 for(const [stage,[him,her]] of Object.entries(stages)){
    const s=couple(stage.toLowerCase()),call=saved(s);assert.ok(dial(call,a,true));
    const prompts=[say(s,'Who am I to you?'),text(s,'What are we?'),say(call,'How do you see us?')].map(context);
    assert.deepEqual(prompts.map(x=>x.kind),['speech','text','call']);
    for(const ctx of prompts){
      assert.equal(ctx.relationship,roleNote(s,a));
      assert.ok(ctx.relationship.includes(her.toLowerCase())&&ctx.relationship.includes(him.toLowerCase()));
      const compact=localDialogue(ctx,'').body;
      assert.ok(compact.with.includes(ctx.relationship));
      if(stage!=='Dating')assert.doesNotMatch(ctx.voice,/you are dating/i);
    }
 }
 const hidden=couple('married','Male','Female',true);
 hidden.scene.arcs[a]='Secret relationship';
 const shared=context(say(hidden,'Got a moment?'));
 assert.equal(shared.relationship,'Friendly');
 assert.doesNotMatch(JSON.stringify(shared),/player’s wife|your husband|you are married|Spouse|"status":"Married"/i);
 assert.equal(context(text(hidden,'Got a moment?')).relationship,roleNote(hidden,a));
 assert.doesNotMatch(say(hidden,'What are we?',false).requests[0].row.text,/wife|husband/i);
});
test('Direct questions have short built-in answers without changing relationship status',()=>{
 const s=couple('engaged','Female','Male');
 assert.equal(text(s,'Who am I to you?',false).requests[0].row.text,'You’re my fiancée.');
 assert.match(say(s,'What are you to me?',false).requests[0].row.text,/I’m your fiancé\./);
 assert.equal(titleAnswer(s,a,'Are you my husband?'),'I’m your fiancé.');
 assert.equal(titleAnswer(s,a,' “So, who am I to you right now?”  '),'You’re my fiancée.');
 assert.equal(titleAnswer(s,a,'Then, am I your fiancee?'),'Yes. You’re my fiancée.');
 assert.match(say(s,'*I lean in.* (He looks nervous.) What are we?',false).requests[0].row.text,/I’m your fiancé, and you’re my fiancée\./);
 assert.doesNotMatch(say(s,'(Who am I to you?) Nice weather.',false).requests[0].row.text,/fiancée/);
 assert.equal(titleAnswer(s,a,'What are we doing tonight?'),undefined);
 assert.equal(titleAnswer(s,a,'Can we get married?'),undefined);
 assert.equal(roles(s,a).stage,'Engaged');
});
test('Mutual connections also describe their own partner accurately',()=>{
 const s=city({target:1000,seed:32});
 setGender(s.config.cast[a],'Male');setGender(s.config.cast[b],'Female');
 linkPair(s,a,b,7,15);
 assert.equal(peerContext(s,a).title,'Wife');
 assert.equal(peerContext(s,b).title,'Husband');
 assert.equal(peerContext(s,a).relationship,'Married');
 assert.equal(roles(s,a),undefined);
});
