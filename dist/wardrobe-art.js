// Standalone outfit briefs describe what is visible. No scene, dialogue,
// original costume, wallet or private character history belongs in the request.
import {outfitFeatureText} from './wardrobe.js';
import {directionText,defaultStyle} from './portrait-card.js';
import {presets} from './settings.js';
import {sexOf} from './names.js';

export const frames=Object.freeze({'9:16':'Tall · 9:16','2:3':'Classic · 2:3'});
export const summerOutfit=Object.freeze({
 name:'Summer in town',
 detail:'Cream puff-sleeve tucked blouse with tiny embroidered wildflowers at the neckline, high-waisted peacock-teal knee-length flared skirt with a narrow cream embroidered border and little golden star motifs, slim caramel leather belt, small leather cross-body cartographer’s satchel with a rolled map, simple tan open-toe flat sandals with slim ankle straps.'
});

export function outfitPrompt(cfg,c,item,{ratio='9:16',reference=false,style=defaultStyle}={}){
 if(!Object.hasOwn(frames,ratio))throw Error('Choose a standing frame.');
 const sex=sexOf(c)==='Female'?'woman':sexOf(c)==='Male'?'man':'person';
 const identity=[c.name,c.age?'age '+c.age:'',c.hidden?c.form:c.customSpecies||c.species,c.role].filter(Boolean).join(', ');
 let art=directionText(style);
 if(style?.mode!=='custom')art=art.replace('a candid gesture','a relaxed standing pose').replace('Fill the canvas edge to edge.','Extend the background to the edges.');
 const lines=[
  'A single vertical '+ratio+' wardrobe illustration, full body from head to toes. One fully clothed adult '+sex+' standing upright in a relaxed, balanced pose. Wide, pulled-back view, level camera at waist height, straight horizon, normal lens.',
  'Keep the entire silhouette inside the frame at about 78% of image height. Leave clear space above the hair and visible ground with a contact shadow below both feet. Face nearly forward, both legs visible, feet flat and slightly apart, arms relaxed.',
  reference?'Use the reference only for identity, face, hair and eye color. Replace the original pose, crop, background and clothing.':'',
  'Current outfit — '+item.name+'. '+(item.detail||''),
  identity+'.',
  null,
  'Setting — '+(presets[cfg.preset]?.title||'a setting appropriate to the character')+'. Keep the foreground clear around the feet.',
  art,
  'One continuous illustration. No sitting, kneeling, cropped limbs, frames, text or inset images.'
 ];
 // Always leave room for the new clothing, framing and chosen style.
 const slot=lines.indexOf(null);
 const space=Math.max(0,4000-lines.join('\n').length);
 lines[slot]=outfitFeatureText(c).slice(0,space);
 return lines.filter(Boolean).join('\n');
}
