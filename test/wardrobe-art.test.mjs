import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exampleCard} from '../dist/portrait-card.js';
import {frames,outfitPrompt,summerOutfit} from '../dist/wardrobe-art.js';
import {applyLook} from '../dist/appearance.js';
import {imagePayload,referenceSource} from '../dist/provider.js';
import {defaultImage} from '../dist/router.js';
import {krea,turbo,flux,seedream,gpt,drawingModels,drawingQuote} from '../dist/drawing-models.js';

const cfg={preset:'fantasy',lore:'lore-private',coins:937,log:['my-words']};
const c={...exampleCard,portrait:'ribbon',memories:['memory104']};
test('A new outfit is standing, centered and clear of the edges. Only its description supplies footwear',()=>{
 const prompt=outfitPrompt(cfg,c,summerOutfit);
 assert.match(prompt,/^A single vertical 9:16.*head to toes.*standing upright/);
 for(const phrase of ['78%','waist height','below both feet','above the hair','tan open-toe flat sandals','sapphire-blue eyes','red ribbon','Modern soft cel shading','Two crisp white catchlights in each eye'])assert.ok(prompt.includes(phrase),phrase);
 assert.doesNotMatch(prompt,/boot|reference|lore-private|my-words|memory104|stocking|bodice|pleated skirt|edge to edge|candid gesture|\.,/i);
 const rainy=outfitPrompt(cfg,c,{name:'Rainy day',detail:'Red raincoat, green rubber boots.'},{ratio:'2:3',reference:true});
 assert.match(rainy,/2:3.*head to toes/);assert.match(rainy,/Replace the original pose/);
 assert.equal(rainy.match(/boots/g).length,1);
 const barefoot=outfitPrompt(cfg,{...c,appearance:'A silver braid. Teal eyes, sandals, socks, running sneakers, blue heels.'},{name:'Summer',detail:'A sundress.'});
 assert.match(barefoot,/silver braid/);assert.doesNotMatch(barefoot,/sandal|sock|heel|sneaker|boot|barefoot|shoe/i);
 assert.throws(()=>outfitPrompt(cfg,c,summerOutfit,{ratio:'16:9'}));
});
test('Visible features persist with custom direction, concealed lineage and a long character description',()=>{
 const card={...c,species:'Dragon',hidden:true,form:'Human',trueLook:'A giant purple dragon.',personality:'Secret dragon',roots:{past:'buried egg'}};
 applyLook(card,{hair:'Silver',eyes:'Deep teal',vessel:'Human',outfit:'Yellow dress',shoes:'Gold boots',trait0:'Obsidian horns'});
 const style={mode:'custom',parts:['Black ink on paper.','A candid gesture and a patterned background.']};
 const before=structuredClone(card);
 const result=outfitPrompt(cfg,card,summerOutfit,{style});
 assert.match(result,/Deep teal/);assert.match(result,/Black ink on paper\. A candid gesture/);
 assert.doesNotMatch(result,/dragon|egg|purple|horns|dress|boots|secret|soft cel/i);
 assert.deepEqual(card,before);
 const long=outfitPrompt(cfg,{...card,features:'L'.repeat(1500)},{name:'Night',detail:'Blue'+'x'.repeat(616)},
    {style:{mode:'custom',parts:['a'.repeat(600),'b'.repeat(600),'d'.repeat(590)+'LAST']},reference:true});
 assert.ok(long.length<=4000&&long.includes('Night')&&long.includes('Blue')&&long.includes('LAST')&&long.includes('inset images.'));
});
test('Only a chosen local avatar or full picture can become a reference',()=>{
 assert.equal(referenceSource(c,true),'./art/ribbon.webp');assert.equal(referenceSource(c),'./art/ribbon-traveler.webp');
 const bad={portrait:'https://example.org/portrait',illustration:'file:///private.png'};
 assert.equal(referenceSource(bad),'');assert.equal(referenceSource(bad,true),'');
 const own={portrait:'data:image/webp;base64,FACE',illustration:'data:image/webp;base64,FULL'};
 assert.equal(referenceSource(own),own.illustration);assert.equal(referenceSource(own,true),own.portrait);
});
test('All drawing options support both standing ratios without changing square or landscape pictures',()=>{
 assert.deepEqual(Object.keys(drawingModels),[krea,turbo,flux,seedream,gpt,defaultImage]);
 for(const model of Object.keys(drawingModels))for(const ratio of Object.keys(frames)){
   const o={model,framing:'full',wardrobe:true,aspectRatio:ratio,prompt:'test'};
   const pic=imagePayload(o);
   assert.equal(pic.aspect_ratio,ratio);assert.equal(pic.model,model);
   assert.equal(pic.resolution,model===gpt?undefined:'1K');assert.equal(pic.quality,model===gpt?'medium':undefined);
   assert.ok(!pic.input_references);
   assert.equal(imagePayload({...o,framing:'head'}).aspect_ratio,'1:1');
   assert.equal(imagePayload({...o,framing:'landscape'}).aspect_ratio,'16:9');
   assert.equal(imagePayload({...o,wardrobe:false}).aspect_ratio,'2:3');
 }
});
const parameters={resolution:{values:['1K']},quality:{values:['medium']},aspect_ratio:{values:['9:16','2:3','16:9']},input_references:{max:1}};
const charge=(cost_usd,variant,unit='image',billable='output_image')=>({billable,unit,cost_usd,variant});
const rate=(id,...pricing)=>({id,endpoints:[{pricing,supported_parameters:parameters}]});
test('Exact live rates account for Krea style references and the FLUX 1K tier',()=>{
 const sheet=rate(krea,charge(.03),charge(.035,'style_references'),charge(.04,'moodboards'));
 const first=drawingQuote(sheet,krea,'9:16');
 assert.match(first.label,/\$0\.03$/);
 assert.match(drawingQuote(sheet,krea,'9:16',true).label,/\$0\.035$/);
 assert.notEqual(first.signature,drawingQuote(sheet,krea,'2:3').signature);
 const list=rate(flux,charge(.008,'768'),charge(.009,'1k'),charge(.036,'4k'));
 assert.match(drawingQuote(list,flux,'9:16').label,/\$0\.009$/);
 const seed=rate(seedream,charge(.018),charge(0,null,'image','input_image'));
 assert.match(drawingQuote(seed,seedream,'9:16',true).label,/\$0\.018$/);
});
test('Token prices are variable and inconsistent or unavailable rates stop generation',()=>{
 const openai=rate(gpt,charge(.00003,null,'token'),charge(.000005,null,'token','input_text'),charge(.000008,null,'token','input_image'));
 const quote=drawingQuote(openai,gpt,'9:16',true);
 assert.match(quote.label,/variable/);assert.match(quote.note,/million tokens.*\$5\.00 text input.*\$8\.00 image input.*\$30\.00 image output/);
 const nano=rate(defaultImage,charge(.00006,null,'token'));
 nano.endpoints.push(structuredClone(nano.endpoints[0]));
 assert.match(drawingQuote(nano,defaultImage,'9:16').note,/\$60.00 image output/);
 nano.endpoints[1].pricing[0].cost_usd=.001;
 assert.throws(()=>drawingQuote(nano,defaultImage,'9:16'));
 for(const invalid of [rate(krea,charge(.01),charge(.01)),rate(krea,charge(-1)),rate(krea,charge(1,null,'token')),rate(krea,charge(NaN)),rate(gpt,charge(.03)),null]){
   assert.throws(()=>drawingQuote(invalid,krea,'9:16'));
 }
 assert.throws(()=>drawingQuote(rate(krea,charge(.03)),krea,'9:16',true));
 assert.throws(()=>drawingQuote(rate(krea,charge(.03)),krea,'1:1'));
 assert.throws(()=>drawingQuote(rate(flux,charge(.03,'2k')),flux,'9:16'));
});
