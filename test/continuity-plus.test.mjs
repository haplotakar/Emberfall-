import test from 'node:test';
import assert from 'node:assert/strict';
import {city,say,a,b,context,saved} from './decision-scene.mjs';
import {memory} from '../dist/world.js';
import {respond} from '../dist/provider.js';
import {perform} from '../dist/performance.js';
import {localDialogue} from '../dist/local-dialogue.js';
import {inspectAnswer,checkFacts,varyGestures} from '../dist/continuity.js';
import {chooseReview,reviewStatus,secondOpinion} from '../dist/reply-review.js';

const scene=()=>city({guests:[a],target:1000});
const session={type:'cloud',model:'mock/primary',key:'local-only'};
async function responses(turn,replies){
 const original=globalThis.fetch,requests=[];
 try{
   globalThis.fetch=async(url,opts)=>{
     requests.push(JSON.parse(opts.body));
     return new Response(JSON.stringify({choices:[{message:{content:replies.shift()}}]}));
   };
   await respond(session,turn.s,turn.requests[0],new AbortController().signal);
   return requests;
 }finally{globalThis.fetch=original;}
}
test('An old gesture in a remembered reply is removed independently of new speech',async()=>{
 const s=scene();
 memory(s,a,'Kaede: She tucks a strand of hair behind her ear. “I slept well.”');
 const next=say(s,'(hidden47) What time does class finish?');
 const ctx=context(next);assert.equal(ctx.focus.answerFirst,'time');
 assert.match(JSON.stringify(localDialogue(ctx,'').body),/recentGestures/);
 const requests=await responses(next,['*She tucks a strand of hair behind her ear.* “Three, unless the lab runs late.”']);
 assert.equal(requests.length,1);
 assert.doesNotMatch(JSON.stringify(requests),/hidden47/);
 const row=next.requests[0].row;
 assert.equal(row.text,'“Three, unless the lab runs late.”');
 assert.equal(row.source.trimmed,true);assert.equal(row.beats.length,1);
 assert.equal(saved(next.s).log.at(-1).text,row.text);
 const second=say(next.s,'When?');
 assert.match(context(second).focus.refersTo,/Three/);
 assert.throws(()=>varyGestures(perform('*She tucks a strand of hair behind her ear.*',s,a),ctx),/gesture/);
});
test('Soft concerns preserve refusals. False claims about a current location or an existing partner are rejected',()=>{
 const s=scene(),beats=t=>perform('“'+t+'”',s,a).beats;
 const ctx={focus:{answerFirst:'time'},kind:'text',place:'North Park',neighborhood:{market:'Ivy Market'}};
 assert.equal(inspectAnswer(ctx,beats('Why do you ask?')),'time');
 assert.equal(inspectAnswer(ctx,beats('I’d rather not say.')),undefined);
 assert.equal(inspectAnswer(ctx,beats('At noon.')),undefined);
 assert.throws(()=>checkFacts(ctx,beats('I’m at Ivy Market.')),/location/);
 assert.doesNotThrow(()=>checkFacts(ctx,beats('I was at Ivy Market.')));
 const dating={relationship:'You are the player’s girlfriend. The player is your boyfriend.'};
 assert.throws(()=>checkFacts(dating,beats('We aren’t dating.')),/relationship/);
 assert.doesNotThrow(()=>checkFacts({...dating,othersListening:true},beats('We aren’t dating.')));
});
test('A second opinion can hold a conflicting take before saving, has a hard allowance, and never sees private thoughts',async()=>{
 const s=scene();memory(s,b,'copper811 is private','private');
 assert.throws(()=>chooseReview('free',1,'mock/paid'),/free/);
 chooseReview('free',1,'mock/reviewer:free');
 try{
    const first=say(s,'(I remember red951.) What time do we meet?');
    await assert.rejects(responses(first,['“Maybe the seaside?”','question']),/Second opinion/);
    assert.ok(!first.requests[0].row.text);assert.equal(reviewStatus().remaining,0);
    assert.doesNotMatch(JSON.stringify(first.s.people[a].memories),/seaside/);
    const requests=await responses(first,['“I need to check the calendar.”']);
    assert.equal(requests.length,1);
    chooseReview('free',5);
    const second=say(first.s,'(red951) Where is your class?');
    const pair=await responses(second,['“The pottery studio.”','OK']);
    assert.equal(pair.length,2);assert.equal(pair[1].model,'openrouter/free');
    assert.doesNotMatch(JSON.stringify(pair[1]),/red951|copper811|local-only/);
    assert.equal(second.requests[0].row.source.review,'checked');
    assert.equal(await secondOpinion(()=>assert.fail(),{type:'local'},context(second),'Yes',true,{}),undefined);
    assert.equal(reviewStatus().remaining,4);
 }finally{chooseReview('off');}
});
