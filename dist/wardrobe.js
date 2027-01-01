import {playerHome,placeKind,isAddress} from './map.js';
// Clock-driven outfit changes. This module never imports an image provider,
// spends money or draws a picture. An outfit can always exist without art.
import {homeOf} from './residences.js';
import {personCard} from './identity.js';
import {describeLook} from './appearance.js';
import {clothesLabels} from './design-options.js';
import {sexOf} from './names.js';
import {townInfo,townOf} from './locality.js';
import {modernWorld,fold} from './regions.js';
export const occasions={
 daily:'Everyday',work:'Work or study',home:'Relaxing at home',sleep:'Bedtime',swim:'Swimming',sport:'Training or sports',
 formal:'Formal occasions',date:'A date',adventure:'Travel or adventure',rain:'Rain',winter:'Cold weather',festival:'Festival',custom:'Only when requested'
};
export const maxChanges=5;
export const outfitLimit=48;
export const everyday={key:'base',name:'Everyday clothes',kind:'daily',detail:'The clothes in the original portrait.'};
export function everydayLook(c){
 const a=c.look||{};
 return Object.keys(clothesLabels).map(k=>a[k]).filter(v=>v&&v!=='None'&&v!=='Nothing else').join(', ')||everyday.detail;
}
export function outfits(c,includeArchived=false){
 return [{...everyday,detail:everydayLook(c)},...Object.values(c.outfits||{}).filter(item=>includeArchived||!item.archived)];
}
export function wearLimit(c){return Math.min(maxChanges,Math.max(1,c.changesPerDay||maxChanges));}
export const automatic=(c,id)=>c.autoDress??(id!=='player');
export const wornKey=(s,id)=>s.attire?.[id]?.key||'base';
export function garment(s,id,key=wornKey(s,id)){
 const c=personCard(s,id);
 return c?.outfits?.[key]||everyday;
}
export function dressed(s,id,key=wornKey(s,id)){
 const c=personCard(s,id),item=garment(s,id,key);
 if(!c||item===everyday||!item.portrait)return c;
 return {...c,portrait:item.portrait,illustration:item.illustration||''};
}
export function remainingChanges(s,id){
 const c=personCard(s,id),current=s.attire?.[id];
 return Math.max(0,wearLimit(c)-(current?.day===Math.floor(s.time/1440)?current.count:0));
}
export function outfitFeatureText(c){
 if(c.features)return c.features;
 const a=c.look;
 let portrait='',authored=c.appearance||'';
 if(a&&c.generatedAppearance&&authored.includes(c.generatedAppearance)){
   const features={...a};
   for(const key of Object.keys(clothesLabels))delete features[key];
   portrait=describeLook(c,features).portrait;
   authored=authored.replace(c.generatedAppearance,'').trim();
 }
 // For freeform cards keep physical features, discarding clothing clauses.
 // The user can edit this result before drawing if the prose was ambiguous.
 const clothes=/\b(?:wear(?:ing|s)?|dressed|outfit|clothes|dress|tunic|bodice|boots?|blouse|shirts?|uniform|shoes?|sandals?|sneakers?|trainers?|loafers?|heels?|socks?|footwear|slippers?|flats|pumps|clogs?|jackets?|armor|armour|skirts?|pants|trousers|robes?|leggings|stockings|hoodie|coats?|overcoat|cloak|cardigan|jeans|sweater|vest|blazer|swimsuit|pajamas?|tights|yukata|jumpsuit|shorts|gown|suit|legwear)\b/i;
 const traits=authored.split(/(?<=[.!?])\s+|,\s+|\s+(?=(?:wear(?:ing|s)?|dressed)\b)/i).filter(x=>!clothes.test(x)).join(', ').replace(/([.!?]), /g,'$1 ');
 return [portrait,traits].filter(Boolean).join(' ').slice(0,1500);
}
export function inCostume(c,item){
 if(!item||item.key==='base')return c;
 const appearance=[outfitFeatureText(c),'Current outfit — '+item.name+'. '+item.detail].filter(Boolean).join(' ');
 return {...c,appearance,generatedAppearance:'',look:undefined};
}
export function makeOutfit(c,data,key){
 const name=String(data.name||'').trim().slice(0,60),detail=String(data.detail||'').trim().slice(0,620);
 if(!fold(name)||/sk-or-|[<>]/i.test(name+detail))throw Error('Choose a name and description without keys or markup.');
 const kind=Object.hasOwn(occasions,data.kind)?data.kind:'custom';
 const all=outfits(c,true);
 if(all.some(x=>x.key!==key&&!x.archived&&fold(x.name)===fold(name)))throw Error('An outfit already has that name.');
 if(!key){
   if(all.length>outfitLimit)throw Error('This wardrobe already has '+outfitLimit+' saved outfits.');
   key='wear'+(1+Math.max(0,...all.slice(1).map(x=>+x.key.slice(4))));
 }
 if(!/^wear[1-9]\d?$/.test(key))throw Error('Choose a valid outfit.');
 return {...c.outfits?.[key],key,name,kind,detail};
}
export function addOutfit(c,item){return {...c,outfits:{...c.outfits,[item.key]:item}};}
export function replacePerson(cfg,id,card){
 return id==='player'?{...cfg,player:card}:{...cfg,cast:{...cfg.cast,[id]:card}};
}
export function wear(s,id,key,reason='Chosen by hand'){
 const c=personCard(s,id),item=key==='base'?everyday:c?.outfits?.[key];
 if(!item||item.archived||wornKey(s,id)===key||!remainingChanges(s,id)||s.trip&&(id==='player'||id===s.trip.id)||s.pendingCheck||s.invite)return false;
 const day=Math.floor(s.time/1440),old=s.attire?.[id];
 if(s.physical?.poses?.[id])delete s.physical.poses[id].wear;
 const count=(old?.day===day?old.count:0)+1;
 s.attire={...s.attire,[id]:{key,count,day,time:s.time,reason,previous:wornKey(s,id)}};
 return true;
}
const dryKinds=['daily','home','adventure','work'];
export function pickClothes(s,id,kind,dry=false,refresh=false){
 const c=personCard(s,id);
 if(!c?.outfits||!remainingChanges(s,id))return;
 const current=garment(s,id);
 if(!dry&&current.kind===kind&&kind!=='daily')return;
 let available=outfits(c).filter(item=>item.kind===kind&&item.key!==current.key);
 if(dry){
   const earlier=s.attire?.[id]?.previous;
   const dryOptions=outfits(c).filter(item=>dryKinds.includes(item.kind)&&item.key!==current.key);
   available=dryOptions.filter(item=>item.kind==='daily'&&item.key!==earlier);
   if(!available.length)available=dryOptions;
 }else if(kind==='daily'&&current.kind==='daily'&&!refresh)return;
 if(!available.length)return;
 if(available.length>1&&available[0].key==='base')available.shift();
 const index=(Math.floor(s.time/1440)+id.length+(s.attire?.[id]?.count||0))%available.length;
 return available[index];
}
export function changeFor(s,id,kind,reason,allowPlayer=false){
 const c=personCard(s,id);
 if(!c?.outfits||!automatic(c,id)&&!(allowPlayer&&id==='player')||s.trip&&(id==='player'||id===s.trip.id)||s.invite)return;
 if(kind==='swim'&&remainingChanges(s,id)<2)return;
 const dry=kind==='dry';
 if(dry&&garment(s,id).kind!=='swim')return;
 const refresh=reason==='Starting the day'&&s.attire?.[id]?.day!==Math.floor(s.time/1440);
 const next=pickClothes(s,id,dry?'daily':kind,dry,refresh);
 if(next&&wear(s,id,next.key,reason))return next;
}
// Called from clock ticks in world.advance. Look ahead from home to the
// next commitment. An evening out or a journey keeps the day outfit intact.
export function dressForDay(s,activity,report){
 if(!s.config)return;
 const m=s.time%1440;
 if(![390,465,480,510,785,1020,1120,1280,1380].includes(m))return;
 for(const id of ['player',...Object.keys(s.people)]){
   const c=personCard(s,id);if(!c?.outfits||!automatic(c,id))continue;
   if((s.trip||s.invite)&&(id==='player'||s.trip?.id===id||s.invite?.id===id))continue;
   if(s.attire?.[id]?.time!=null&&s.time-s.attire[id].time<30)continue;
   const player=id==='player',here=player?s.place:activity(id,s.time,s)[1],current=garment(s,id);
   if(current.kind==='swim')continue;
   const home=homeOf(s.config,id);
   const atHome=player?here===playerHome(s.config):here===home||!here&&!home;
   const work=placeKind(s.config,here)==='work'||!player&&here===c.base&&/work|shift|duty/i.test(activity(id,s.time,s)[2]);
   const nightShift=!player&&c.routine==='late';
   let kind,why;
   if(atHome&&(m>=1280&&!nightShift||m===390&&nightShift)){
     kind='sleep';why='Settling in for the night';
   }else if(atHome&&(m===390&&!nightShift||m===785&&nightShift||m===465&&!nightShift)){
     const upcoming=player?null:activity(id,s.time+Math.max(0,510-m),s);
     kind=upcoming&&upcoming[1]&&/working|study|shift|duty/i.test(upcoming[2])&&outfits(c).some(o=>o.kind==='work')?'work':'daily';
     why=kind==='work'?'Getting ready for work':'Starting the day';
   }else if(work&&[510,785,1120].includes(m)){
     if(!outfits(c).some(o=>o.kind==='work'))continue;
     kind='work';why='Starting a shift';
   }else if(atHome&&[1020,1120].includes(m)&&(!nightShift||m===1020)){
     kind=outfits(c).some(o=>o.kind==='home')?'home':'daily';why='Home for the evening';
   }else continue;
   if(kind==='daily'&&m===465&&(current.kind==='work'||current.kind==='daily'&&s.attire?.[id]?.day===Math.floor(s.time/1440)))continue;
   const item=changeFor(s,id,kind,why);
   if(item)report(id,item,why);
 }
}
// Outfits are chosen by the player at the shop. No simulated NPC spending
// or automatic art requests are attached to the clock.
export const atShop=s=>placeKind(s.config,s.place)==='market'||!isAddress(s.config,s.place)&&/\b(boutique|clothing store|mall|outfitter)\b/i.test(s.config.locations?.[s.place]||'');
export const priceFor=kind=>({formal:5,adventure:4,work:3,festival:4,winter:3})[kind]||2;
export function rack(cfg,c){
 const modern=modernWorld(cfg.preset);
 return [
  {name:modern?'Weekend denim':'Market-day layers',kind:'daily',detail:modern?'Soft white tee, blue denim jacket, dark jeans and canvas shoes.':'An ivory linen shirt with a short green vest, russet trousers and ankle boots.'},
  {name:modern?'After hours':'Lantern evening',kind:'daily',detail:modern?'Sage overshirt, cream slacks and low brown loafers.':'A belted midnight-blue tunic with fine gold edging, dark trousers and soft leather shoes.'},
  {name:'Sleepy stars',kind:'sleep',detail:'Soft navy cotton pajama set with small embroidered stars and cozy slippers.'},
  {name:'Tide pool',kind:'swim',detail:'A teal long-sleeve rash guard, matching swim shorts and a white towel.'},
  {name:'On duty',kind:'work',detail:modern?'A tailored charcoal suit over a pale blue shirt with clean dress shoes.':'A white shirt, dark waistcoat, brass buttons, utility belt and sturdy boots.'},
  {name:'Trail gear',kind:'adventure',detail:'A short weatherproof hooded cloak, sturdy walking trousers, canvas pack and laced boots.'},
  ...outfitIdeas(cfg,c)
 ];
}

export function outfitIdeas(cfg,c){
 const sex=c&&sexOf(c);
 if(!sex)return [];
 const modern=modernWorld(cfg.preset);
 const female=sex==='Female';
 const japan=modern&&/^(?:JP|Japan)$/i.test(townInfo(cfg,townOf(cfg,c))?.country||cfg.answers?.country||'');
 const rows=[
  ...modern?[
  ['daily','City light','A cream ribbed knit top with a navy pleated midi skirt, cropped jacket, ankle socks and tan loafers.',
    'An open indigo overshirt over a white tee, tapered charcoal trousers, steel watch and canvas sneakers.'],
  ['work','First meeting','A fitted charcoal blazer, ivory blouse, high-waisted trousers and polished flats.',
    'A single-breasted charcoal suit with a pale linen shirt, forest green tie and leather Oxfords.'],
  ['date','Late reservation','A midnight wrap dress with a narrow sash, pearl earrings and low heels.',
    'A fine-knit turtleneck, long camel coat, pressed black trousers and dark Chelsea boots.'],
  ]:[
  ['daily','Market morning','A laced saffron vest over a long cream dress, woven bag and soft leather shoes.',
    'A rust-colored doublet, linen undershirt, brown breeches, braided belt and calf-high boots.'],
  ['work','At the guild','A tucked linen blouse, reinforced leather apron, practical trousers and closed leather shoes.',
    'A linen shirt with rolled sleeves, sturdy canvas apron, belted dark trousers and work boots.'],
  ['date','Lantern walk','A forest green gown with a draped collar, narrow gold belt and embroidered slippers.',
    'An embroidered midnight tunic, cream riding breeches, a brushed wool mantle and polished boots.'],
  ],
  ['home','Quiet morning','A soft cotton tunic, drawstring lounge pants, a long cardigan and wool socks.',
    'A loose henley, comfortable cotton trousers and warm slippers.'],
  ['sleep','Moon garden','A lavender pajama shirt with pearl buttons, matching loose trousers and a sleep ribbon.',
    'A navy pajama shirt with fine white piping, matching trousers and soft slippers.'],
  ['swim','Tidal blue','A sapphire one-piece swimsuit with a white border, sheer blue sarong and beach sandals.',
    'Navy board shorts with a pale stripe, a short-sleeve rash guard and slip-on beach sandals.'],
  modern?['sport','Morning practice','A teal training jacket, fitted athletic trousers, high ponytail tie and running shoes.',
    'A breathable training shirt, mesh shorts over compression leggings, ankle socks and running shoes.']:
    ['sport','At the training yard','A quilted vest, divided riding skirt over breeches, padded arm guards and leather boots.',
       'A belted training tunic, rough-spun trousers, leather bracers and light sparring boots.'],
  ['formal','Winter ball','An off-shoulder velvet ball gown, pearl comb, matching gloves and satin shoes.',
    'A tailored evening coat with a satin lapel, crisp white shirt, formal trousers and polished dress shoes.'],
  ['adventure','Wind on the ridge','A short hooded cape, fitted leather vest, long-sleeved tunic, riding trousers and tall boots.',
    'A weathered hooded cloak over a quilted jacket, reinforced trousers, a utility belt and trail boots.'],
  modern?['rain','Rain on glass','A belted ochre raincoat, straight-leg trousers, waterproof ankle boots and a clear umbrella.',
    'An olive hooded rain jacket, dark chinos, crossbody pouch and waterproof lace-up shoes.']:
    ['rain','Mist in the pass','A waxed traveling cape over a wool tunic, thick leggings and oiled leather boots.',
       'A hooded oilskin cloak, heavy wool shirt, patched breeches and waterproof traveling boots.'],
  ['winter','First snow','A long plum wool coat, cable-knit scarf, fleece-lined trousers and fur-lined boots.',
    'A thick navy wool coat, gray scarf, lined dark trousers, leather gloves and sturdy winter boots.'],
  japan?['festival','Summer lanterns','A floral indigo yukata, coral obi, small drawstring pouch and wooden sandals.',
        'A striped charcoal yukata, indigo obi, folded fan tucked into the belt and wooden sandals.']:
    ['festival','Harvest lights','A flowing embroidered dress, red sash, a crown of flowers and ribboned flats.',
       'A festive linen shirt, brocade vest, dark trousers, a bright sash and soft leather shoes.']
 ];
 return rows.map(([kind,name,one,two])=>({kind,name,detail:female?one:two}));
}
