import test from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {portraitFields,portraitPrompt,imagePayload} from '../dist/provider.js';
import {exampleCard,softParts,cardPortrait,directionText} from '../dist/portrait-card.js';
import {readCharacter,writeCharacter,useCharacter,openCharacter} from '../dist/card-file.js';
import {preferredArt,styleProblem} from '../dist/art-direction.js';
import {completeLook,applyLook} from '../dist/appearance.js';

test('The test and world portraits share the exact approved default and Krea request shape',()=>{
 const cfg=blankConfig();
 assert.deepEqual(cfg.cast,{});
 const prompt=portraitPrompt(cfg,exampleCard,true);
 assert.equal(prompt,cardPortrait(exampleCard,exampleCard.appearance,'Fantasy',true));
 assert.ok(prompt.includes('Modern soft cel shading')&&prompt.includes('Two crisp white catchlights in each eye'));
 for(const word of ['Liora','Half-elf','sapphire-blue eyes','red ribbon','Traveling cartographer','leather traveling boots'])assert.ok(prompt.includes(word),word);
 const model='krea/krea-2-medium';
 assert.deepEqual(imagePayload({model,prompt,framing:'full'}),{model,prompt,resolution:'1K',aspect_ratio:'2:3'});
 assert.match(portraitPrompt(cfg,exampleCard,true,true),/white eye catchlights/);
 assert.equal(Object.keys(cfg.cast).length,0);
});
test('Custom style keeps visible traits, changes no card and never sends an unchosen form or world history',()=>{
 const cfg=blankConfig('modern'),parts=[...softParts];parts[1]='Glossy eyes with warm highlights.';
 const c={...exampleCard,species:'Dragon',form:'Human',hidden:true,trueLook:'A gigantic purple dragon.',appearance:'A tall person in a green coat.',history:'private923',memories:['private814']};
 const before=structuredClone(c),custom={mode:'custom',parts};
 const prompt=portraitPrompt(cfg,c,false,false,false,custom);
 assert.match(prompt,/Glossy eyes/);assert.match(prompt,/Human/);assert.match(prompt,/green coat/);
 assert.doesNotMatch(prompt,/Dragon|purple|private|white catchlights/);
 assert.match(portraitPrompt(cfg,c,true,false,true,custom),/gigantic purple dragon/);
 assert.match(portraitPrompt(cfg,c,true,true,false,custom),/Glossy eyes/);
 assert.deepEqual(c,before);assert.ok(!Object.hasOwn(portraitFields(c),'history'));
 assert.equal(directionText('unknown'),directionText('soft'));assert.equal(preferredArt().mode,'soft');
 assert.ok(styleProblem({mode:'custom',parts:[' ']}));
 assert.ok(styleProblem({mode:'custom',parts:['x'.repeat(1801)]}));
 assert.ok(styleProblem({mode:'custom',parts:['sk-or-placeholder-only']}));
});
test('Export is an allowlist and import keeps relationships and history local',()=>{
 const raw=writeCharacter({...exampleCard,relation:'ex',history:'privateA',look:{eyes:'Sapphire blue',other:'privateB',knows:'privateC'},
   memories:['privateD'],apiKey:'privateE',pins:['privateF'],base:'privateG',key:'privateH',mainCharacter:true});
 assert.doesNotMatch(raw,/private|mainCharacter/);
 const d=readCharacter(raw);assert.equal(d.look.eyes,'Sapphire blue');
 assert.equal(d.maxMana,200);assert.equal(d.gender,'Female');
 const c=extraPerson(0);c.history='We met at the library.';c.relation='friend';c.mainCharacter=false;
 useCharacter(c,d,false);
 assert.equal(c.name,exampleCard.name);assert.equal(c.history,'We met at the library.');assert.equal(c.relation,'friend');assert.equal(c.mainCharacter,false);
 const pc=blankConfig().player;
 useCharacter(pc,d,true);assert.equal(pc.mana,200);assert.equal(pc.gender,'Female');assert.equal(pc.role,undefined);
 const cfg=blankConfig('fantasy');
 applyLook(c,completeLook(cfg,c,{},()=>.1));const copy=readCharacter(writeCharacter(c));
 assert.equal(copy.look.eyes,c.look.eyes);assert.equal(copy.appearance,c.appearance);
});
test('Reject malformed or unsafe cards before decoding artwork and distinguish avatar from full illustration',async()=>{
 const data=JSON.parse(writeCharacter(exampleCard));let calls=0;
 const decode=async src=>{calls++;return {avatar:'crop-'+src,source:'art-'+src};};
 for(const bad of [{age:13},{name:''},{portrait:'https://example.invalid/portrait.png'},{illustration:'data:image/svg+xml;base64,AAAA'},{style:'unsupported'},{dere:'__proto__'},{maxMana:-1}]){
  const text=JSON.stringify({...data,character:{...data.character,...bad}});
  await assert.rejects(openCharacter(new Blob([text]),decode));
 }
 assert.equal(calls,0);
 const raw=writeCharacter({...exampleCard,portrait:'data:image/png;base64,AAAA',illustration:'data:image/png;base64,BBBB'});
 const c=await openCharacter(new Blob([raw]),decode);
 assert.equal(calls,2);assert.match(c.portrait,/crop-.*AAAA/);assert.match(c.illustration,/art-.*BBBB/);
});
