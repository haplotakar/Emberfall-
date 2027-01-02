import {validTemperament} from './temperament.js';
// A portable character design. Relationships, schedules, world history,
// memories, private thoughts and credentials are never part of this format.
import {lineageQuestions} from './questions.js';
import {awarenessModes} from './identity.js';
import {origins,pools,speciesOf} from './magic.js';
import {styles,portraitKeys} from './settings.js';
import {fitKeys} from './design-options.js';
import {appearanceQuestions,clearSpeciesHistory} from './appearance.js';
import {dere} from './romance.js';
import {setGender,sexOf,genders} from './names.js';

export const maxCardBytes=12000000;
function expect(ok,message='Choose an Emberfall character card.'){
 if(!ok)throw Error(message);
}
function text(value,limit,required=false){
 if(value==null&&!required)return '';
 expect(typeof value==='string'&&value.length<=limit&&!value.includes('\0'));
 const out=value.trim();expect(!required||out,'Give the character a name, gender and species.');
 return out;
}
function artwork(value,asset=false){
 if(!value)return '';
 if(asset&&portraitKeys.includes(value))return value;
 expect(typeof value==='string'&&value.length<=8500000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),'The card must contain a local PNG, JPEG or WebP image.');
 return value;
}
function design(c){
 expect(c&&typeof c==='object'&&!Array.isArray(c));
 expect(genders.includes(sexOf(c)),'Choose Male or Female before saving a card.');
 expect(Number.isSafeInteger(c.age)&&c.age>=18&&c.age<=99999,'Cards must describe adults aged 18 or older.');
 expect(origins.includes(c.species),'Choose a valid race for the card.');
 const d={name:text(c.name,42,true),age:c.age,species:c.species,
   customSpecies:c.species==='Custom'?text(c.customSpecies,48,true):'',
   hidden:c.hidden===true,appearance:text(c.appearance,5000),trueLook:text(c.trueLook,3000),
   role:text(c.role,48),personality:text(c.personality,900),sample:text(c.sample,900),
   style:c.style||'Natural',dere:c.dere||'Natural',maxMana:c.maxMana??pools[c.species],
   portrait:artwork(c.portrait,true),illustration:artwork(c.illustration)};
 setGender(d,sexOf(c));
 for(const [field,limit] of [['interest',220],['mannerisms',360],['textStyle',360],['callStyle',360]])if(c[field])d[field]=text(c[field],limit);
 if(d.hidden&&Object.hasOwn(awarenessModes,c.awareness))d.awareness=c.awareness;
 if(c.roots){
   expect(typeof c.roots==='object'&&!Array.isArray(c.roots));
   d.roots={};
   for(const {key} of lineageQuestions())if(Object.hasOwn(c.roots,key))d.roots[key]=text(c.roots[key],220);
 }
 d.form=d.hidden?text(c.form,60,true):speciesOf(d);
 expect(Number.isSafeInteger(d.maxMana)&&d.maxMana>=0&&d.maxMana<=999999,'Check the character’s mana limit.');
 expect(styles.includes(d.style)&&typeof d.dere==='string'&&Object.hasOwn(dere,d.dere),'Check the personality and voice.');
 if(c.temperament!=null){expect(validTemperament(c.temperament),'Check the character’s inner life.');d.temperament={...c.temperament};}
 // Only appearance answers with defined questions travel with the character.
 if(c.look){
   expect(typeof c.look==='object'&&!Array.isArray(c.look));
   d.look={};
   const keys=appearanceQuestions({preset:'fantasy'},d).map(q=>q.key).concat(fitKeys);
   for(const key of keys){
     if(key!=='knows'&&Object.hasOwn(c.look,key))d.look[key]=text(c.look[key],900);
   }
   if(c.generatedAppearance&&d.appearance.includes(c.generatedAppearance))d.generatedAppearance=text(c.generatedAppearance,5000);
   if(c.generatedTrue&&d.trueLook.includes(c.generatedTrue))d.generatedTrue=text(c.generatedTrue,3000);
 }
 return d;
}
export function writeCharacter(person){
 const data=JSON.stringify({format:'Emberfall.character',version:1,character:design(person)});
 expect(new TextEncoder().encode(data).length<=maxCardBytes,'Choose a smaller portrait before exporting this character.');
 return data;
}
export function readCharacter(raw){
 expect(typeof raw==='string'&&raw.length<=maxCardBytes);
 let file;
 try{file=JSON.parse(raw);}catch{throw Error('This file could not be read as a character card.');}
 expect(file?.format==='Emberfall.character'&&file.version===1);
 return design(file.character);
}
// Decode only validated, embedded raster data, then use the same on-device
// normalization as importing a picture. No arbitrary image URLs or HTML.
export async function openCharacter(file,decode){
 expect(file.size<=maxCardBytes,'Choose a card under 12 MB.');
 const card=readCharacter(await file.text());
 try{
   const portrait=card.portrait,full=card.illustration;
   if(full){
     const picture=await decode(full);
     card.illustration=picture.source;
     if(!portrait||portrait===full)card.portrait=picture.avatar;
   }
   if(portrait.startsWith('data:image/')&&portrait!==full){
     const picture=await decode(portrait);
     card.portrait=picture.avatar;
     if(!full)card.illustration=picture.source;
   }
 }catch{throw Error('The card contains an unreadable portrait.');}
 return card;
}
export function useCharacter(target,card,player){
 const c=design(card);
 if(target.species!==c.species||target.species==='Custom'&&target.customSpecies!==c.customSpecies)clearSpeciesHistory(target);
 // Copy only portable fields. World-specific behavior and relationships are
 // chosen in the destination editor, never supplied by the imported file.
 for(const k of ['look','generatedAppearance','generatedTrue','knows','awareness','roots','interest','mannerisms','textStyle','callStyle','care','answers','temperament'])delete target[k];
 if(player){
   for(const k of ['role','personality','sample','style','dere','interest','mannerisms','textStyle','callStyle','temperament'])delete c[k];
 }else if(!c.role)c.role='Resident';
 Object.assign(target,c,{mana:c.maxMana});
 return target;
}
