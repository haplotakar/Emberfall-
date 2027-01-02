import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {setGender,diceFor} from '../dist/names.js';
import {appearanceQuestions,completeLook,applyLook,applyFit,clearHeritage,lookAnswers} from '../dist/appearance.js';
import {speciesQuestions,castQuestions,hiddenOrigins} from '../dist/questions.js';
import {residentFace} from '../dist/resident-look.js';
import {readCharacter,writeCharacter,useCharacter} from '../dist/card-file.js';
import {portraitPrompt} from '../dist/provider.js';

test('Human creation stays human in all four settings, including magic worlds and custom answers',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai'])for(const gender of ['Male','Female']){
    const cfg=blankConfig(preset);
    for(const c of [cfg.player,extraPerson(1)]){
       setGender(c,gender);c.name='Ren';
       const qs=appearanceQuestions(cfg,c);
       assert.deepEqual(qs.slice(0,3).map(x=>x.key),['brows','nose','smile']);
       assert.equal(qs[9].key,'eyes');assert.equal(qs[24].key,'trait0');
       assert.doesNotMatch(JSON.stringify(qs),/true form|everyday form|vessel|disguise|scales|glow|illusion|horns|"A tail"|heritage|another species/i);
       const bg=c===cfg.player?speciesQuestions('Human'):castQuestions('Human','Ren');
       assert.ok(bg.find(q=>q.key==='abilities').options.includes('Playing music by ear'));
       assert.ok(bg.find(q=>q.key==='origin').options.length>=10);
       assert.ok(!bg.some(q=>q.options.some(option=>hiddenOrigins.includes(option))));
       const draft={vessel:'An illusion',publicTrait:'Just the eyes',knows:'Everyone',eyes:'Teal',smile:'A grin with one dimple'};
       const look=completeLook(cfg,c,draft,diceFor(gender+preset));
       assert.equal(draft.vessel,'An illusion');
       assert.deepEqual(lookAnswers(c,look),look);
       for(const k of ['vessel','publicTrait','knows'])assert.ok(!(k in look));
       applyLook(c,look);assert.ok(!c.hidden);
       assert.match(c.appearance,/A grin with one dimple/);
       const readable=readCharacter(writeCharacter(c));
       assert.equal(readable.look.smile,look.smile);
       const prompt=portraitPrompt(cfg,readable,true);
       assert.match(prompt,/A grin with one dimple/);assert.match(prompt,/Teal eyes/);
       assert.ok(prompt.includes(look.brows)&&prompt.includes(look.nose));
       assert.doesNotMatch(prompt,/An illusion|Just the eyes|A streak of scales/);
    }
 }
});

test('Changing race retires generated traits and keeps common and authored details',()=>{
 const c={...extraPerson(0),species:'Dragon',appearance:'A blue pin.',trueLook:'Ivory wings.'};
 applyLook(c,{vessel:'My true form',publicTrait:'All natural traits',knows:'Everyone',skin:'Lavender',mark:'A streak of scales',eyeShape:'Glowing irises',trait0:'Gleaming claws',eyes:'Hazel'});
 c.species='Human';clearHeritage(c);
 assert.deepEqual(c.look,{eyes:'Hazel'});
 assert.equal(c.trueLook,'');assert.match(c.appearance,/Hazel eyes/);assert.match(c.appearance,/A blue pin/);
 assert.doesNotMatch(c.appearance,/claws|scales|Lavender|wings|Glowing/);
 applyLook(c,{...c.look,nose:'An angular nose',trait0:'A coastal upbringing'});
 c.species='Kitsune';clearHeritage(c);assert.deepEqual(c.look,{eyes:'Hazel'});
 const fox=completeLook(blankConfig('fantasy'),c,{vessel:'Human',publicTrait:'None',trait0:'Nine tails'},diceFor(4));
 applyLook(c,fox);assert.ok(c.hidden);assert.match(c.trueLook,/Nine tails/);
 assert.doesNotMatch(c.appearance,/Nine tails|An angular nose|coastal upbringing/);
 const bare={species:'Human',trueLook:'Wings'};clearHeritage(bare);assert.equal(bare.trueLook,'');
});

test('Finishing an old appearance draft cannot turn a human into an illusion. Preserve authored older disguises',()=>{
 const c={...extraPerson(1),species:'Human',form:'Human',hidden:false};
 applyLook(c,{vessel:'An illusion',knows:'Everyone',eyes:'Deep teal'});
 assert.equal(c.form,'Human');assert.equal(c.hidden,false);assert.deepEqual(c.look,{eyes:'Deep teal'});
 Object.assign(c,{hidden:true,form:'Masked scholar',trueLook:'A handwritten detail.'});
 applyFit(c,{...c.look,brows:'Thick brows',vessel:'My usual appearance'});
 assert.equal(c.form,'Masked scholar');assert.ok(c.hidden);assert.equal(c.trueLook,'A handwritten detail.');
});

test('Card imports retire old automatic species history and retain a handwritten bio',()=>{
 const card={...extraPerson(1),species:'Human',form:'Human'};
 for(const [bio,kept] of [['A mountain clutch. A mentor',''],['I run a bakery by the sea.','I run a bakery by the sea.']]){
    const target={species:'Dragon',bio,abilities:'Fire breath',background:{origin:'A mountain clutch',upbringing:'A mentor',abilities:'Fire breath'}};
    useCharacter(target,card,true);
    assert.equal(target.bio,kept);assert.equal(target.abilities,'');assert.equal(target.background,undefined);
    assert.equal(target.species,'Human');assert.equal(target.form,'Human');
 }
 const c={species:'Human'};
 const old={vessel:'A second form',mark:'A streak of scales',skin:'Pale blue',eyeShape:'Glowing irises',eyes:'Sea green'};
 assert.deepEqual(lookAnswers(c,old,true),{eyes:'Sea green'});
 assert.equal(lookAnswers(c,{mark:'A hand-painted dragon'},true).mark,'A hand-painted dragon');
});

test('Small local portraits render new colors independently of seeded palettes',()=>{
 const face=look=>residentFace({look,gender:'Female',age:21});
 const choices=[...['Indigo','Dark auburn','Strawberry blonde','Teal tips','Ash brown'].map(hair=>({hair})),
    ...['Warm tan','Golden brown','Light brown','Deep umber'].map(skin=>({skin}))];
 assert.equal(new Set([{},...choices].map(face)).size,choices.length+1);
});
