import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {origins} from '../dist/magic.js';
import {setGender,diceFor} from '../dist/names.js';
import {appearanceQuestions,completeLook,applyLook,switchLook,applyFit} from '../dist/appearance.js';
import {designOptions,fitKeys,clothesLabels} from '../dist/design-options.js';
import {readCharacter,writeCharacter} from '../dist/card-file.js';
import {portraitPrompt} from '../dist/provider.js';
import {everydayLook,outfitFeatureText,outfitIdeas,rack,makeOutfit,addOutfit} from '../dist/wardrobe.js';
import {outfitPrompt} from '../dist/wardrobe-art.js';

test('all races receive both choices, covering body and costume without shifting the 30-question wizard',()=>{
 for(const preset of ['modern','arcane','fantasy','isekai'])for(const species of origins)for(const gender of ['Male','Female']){
    const cfg=blankConfig(preset);
    const c={...extraPerson(1),age:24,species,customSpecies:'Dawn spirit'};
    setGender(c,gender);
    const q=appearanceQuestions(cfg,c),female=gender==='Female';
    assert.equal(q[9].key,'eyes');assert.equal(q[24].key,'trait0');
    assert.equal(q.length,30);
    const choices=designOptions(cfg,c);
    for(const k of fitKeys)assert.ok(choices[k].length>=4);
    const look=completeLook(cfg,c,{height:'177 cm',proportions:'Long torso and short arms',layer:'Shell with embroidery',grooming:'My own style'},diceFor(gender+preset+species));
    assert.equal(look.layer,'Shell with embroidery');assert.equal(look.height,'177 cm');
    assert.equal(look.proportions,'Long torso and short arms');
    assert.equal(look.grooming,'My own style');
    assert.ok(choices.outfit.includes(look.outfit));
    assert.equal('bust' in look,female);assert.equal('shoulders' in look,!female);
    for(const key of fitKeys)assert.ok(look[key]);
    applyLook(c,look);
    const card=readCharacter(writeCharacter(c));
    assert.equal(card.gender,gender);assert.match(card.appearance,/177 cm/);
    for(const k of fitKeys)assert.equal(card.look[k],look[k]);
    assert.match(portraitPrompt(cfg,card,true),/Shell with embroidery/);
    assert.match(everydayLook(card),/Shell with embroidery/);
    assert.match(look.outfit+look.accessory,/./);
    if(!female)assert.doesNotMatch(look.outfit,/skirt|dress|bodice|gown/i);
    if(['modern','arcane'].includes(preset))assert.doesNotMatch(look.outfit,/armor|breeches|surcoat/);
    else assert.doesNotMatch(look.outfit,/jeans|sneakers|bomber/);
 }
});
test('a new outfit preserves visible body details, leaves the entire old costume behind and respects a disguise',()=>{
 for(const gender of ['Male','Female']){
    const cfg=blankConfig('arcane'),c={...extraPerson(0),species:'Kitsune',name:'Kai',age:25};
    setGender(c,gender);
    const old=Object.fromEntries(Object.keys(clothesLabels).map(k=>[k,'former-'+k]));
    applyLook(c,{...old,trait0:'Nine silver tails',vessel:'Human',publicTrait:'None',eyes:'Teal',hips:'Broad hips',grooming:'Fine gold dust'});
    const first=portraitPrompt(cfg,c,true);
    assert.match(first,/former-legwear/);assert.match(first,/former-cut/);
    assert.match(first,/Teal eyes/);assert.doesNotMatch(first,/Kitsune|silver tails/);
    assert.doesNotMatch(outfitFeatureText(c),/former-/);
    const stock=outfitIdeas(cfg,c);
    assert.equal(stock.length,12);assert.equal(new Set(stock.map(o=>o.kind)).size,12);
    assert.ok(rack(cfg,c).length>rack(cfg).length);
    let withClothes=c;
    for(const look of stock){
       const item=makeOutfit(withClothes,look);
       withClothes=addOutfit(withClothes,item);
       const text=outfitPrompt(cfg,c,item);
       assert.match(text,/head to toes/);assert.ok(text.includes(item.detail));
       assert.match(text,/Teal eyes/);assert.match(text,/Broad hips/);assert.match(text,/Fine gold dust/);
       assert.doesNotMatch(text,/Kitsune|silver tails|former-/);
    }
    assert.equal(Object.keys(withClothes.outfits).length,12);assert.ok(!c.outfits);
 }
});
test('switching the selected gender drops stale presets and keeps custom writing and identity',()=>{
 const cfg=blankConfig('modern'),c={...extraPerson(0),gender:'Female',species:'Dragon',age:25,appearance:'A hand-drawn compass on one wrist.'};
 applyLook(c,{vessel:'Human',publicTrait:'None',bust:'Full',outfit:'A summer dress',grooming:'Subtle blush',layer:'Midnight custom cape',eyes:'Teal'});
 c.hidden=true;c.form='Passing as an elf';c.trueLook='Wings of blue glass.';c.knows='Nobody';
 setGender(c,'Male');switchLook(cfg,c,'Female');
 assert.ok(!c.look.bust&&!c.look.outfit&&!c.look.grooming);
 assert.doesNotMatch(c.appearance,/bust|summer dress|blush/);
 assert.match(c.appearance,/compass/);assert.match(c.appearance,/custom cape/);
 applyFit(c,{...c.look,shoulders:'Broad shoulders',grooming:'Short boxed beard'});
 assert.equal(c.form,'Passing as an elf');assert.equal(c.trueLook,'Wings of blue glass.');
 assert.equal(c.knows,'Nobody');assert.ok(c.hidden);
 setGender(c,'Female');switchLook(cfg,c,'Male');
 assert.ok(!c.look.shoulders&&!c.look.grooming);
 assert.equal(c.look.layer,'Midnight custom cape');
 const text=c.appearance;
 applyFit(c,c.look);assert.equal(c.appearance,text);
 const long={...c,appearance:'L'.repeat(4998)};
 assert.throws(()=>applyFit(long,{waist:'Strong'}),/5,000/);
 assert.equal(long.appearance.length,4998);
});
test('a new disguise or change of clothes preserves visible personal details without restoring old ones',()=>{
 const cfg=blankConfig('arcane');
 const c={...extraPerson(0),gender:'Female',species:'Dragon',age:28,appearance:'A compass tattoo on her wrist. A red sweater and tights.'};
 applyLook(c,{vessel:'My true form',publicTrait:'All natural traits',trait0:'Silver wings',eyes:'Deep teal',outfit:'A summer dress'});
 assert.match(c.appearance,/Silver wings/);
 c.hidden=true;c.form='Human';c.knows='Nobody';
 assert.doesNotMatch(portraitPrompt(cfg,c,true),/Silver wings/);
 applyFit(c,{...c.look,grooming:'Natural look'});
 assert.match(c.trueLook,/Silver wings/);assert.doesNotMatch(c.appearance,/Silver wings/);
 const detail=outfitFeatureText(c);
 assert.doesNotMatch(detail,/wings|sweater|tights|dress/);
 assert.match(detail,/compass tattoo/);assert.match(detail,/Deep teal/);
 assert.equal(outfitFeatureText({...c,features:'Deliberate override'}),'Deliberate override');
 const idea=(world,kind)=>outfitIdeas(world,c).find(o=>o.kind===kind).detail;
 assert.match(idea({...cfg,atlas:{country:'Japan'}},'festival'),/yukata/);
 assert.doesNotMatch(idea({...cfg,atlas:{country:'France'}},'festival'),/yukata/);
 assert.match(idea(blankConfig('fantasy'),'sport'),/padded arm guards/);
});
