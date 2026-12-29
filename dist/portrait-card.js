// A disposable portrait example. Never included in a world's starting cast.
export const exampleCard=Object.freeze({
 name:'Liora',age:28,gender:'Female',pronouns:'She / her',species:'Half-elf',
 role:'Traveling cartographer',hidden:false,
 appearance:'Pointed ears, long blonde hair in a high ponytail tied with a bright red ribbon, and sapphire-blue eyes. Full bust, fitted black bodice with red trim over a white blouse, black and red mid-thigh pleated skirt, sheer black thigh-high stockings and sturdy brown leather traveling boots.',
 personality:'A warm, self-assured smile and a curious gaze.'
});
export const defaultStyle='soft';
export const softParts=Object.freeze([
 "Shōjo anime illustration. Natural proportions, a candid gesture and a subtle, believable expression.",
 "Luminous, expressive eyes with fine upper lashes, a sharp dark iris rim, a clearly defined pupil, fine radial iris detail and a lighter lower crescent. Two crisp white catchlights in each eye, one larger dot and one tiny dot, reflecting the same light source in both eyes.",
 "Modern soft cel shading with distinct shapes of light and shadow, gently feathered edges on skin, clean shadow shapes in the hair and clothing, and a subtle warm glow along sunlit edges. Keep fine warm linework and luminous shōjo eyes crisp.",
 "Late-afternoon light through loose strands of hair, a light breeze, textured fabrics and a softly painted landscape with airy depth. Fill the canvas edge to edge.",
 ""
]);
export const portraitStyles=Object.freeze({
 soft:'Soft cel shōjo',
 sunlit:'Sunlit shōjo',
 classic:'Clean cel anime'
});
export const stylePrompts=Object.freeze({
 soft:softParts.join(' ').trim(),
 sunlit:'Shōjo anime illustration. Natural proportions, a candid gesture and a subtle, believable expression. Luminous, expressive eyes with fine upper lashes, dark iris rims, layered translucent color, a lighter lower crescent and tiny reflected highlights. Fine warm line art and soft modern cel shading. Late-afternoon light through loose strands of hair, a light breeze, textured fabrics and a softly painted landscape with airy depth. Fill the canvas edge to edge.',
 classic:'Shōjo anime illustration with crisp clean line art, modern cel shading, expressive eyes and soft pastel rim light.'
});
export const portraitStyle=stylePrompts[defaultStyle];
export function directionText(style){
 const mode=typeof style==='string'?style:style?.mode;
 if(mode==='custom'&&Array.isArray(style?.parts))return style.parts.map(t=>t.trim()).filter(Boolean).join(' ');
 return Object.hasOwn(stylePrompts,mode)?stylePrompts[mode]:portraitStyle;
}
export function cardPortrait(card,look,setting,full=false,species=card.species,style=portraitStyle){
 const who=card.pronouns==='She / her'?'woman':card.pronouns==='He / him'?'man':'person';
 return [
   style,
   full?'One fully clothed adult, full body from head to toes, both feet visible, vertical 2:3 composition.':'One fully clothed adult, centered head and shoulders, facing the viewer, square image.',
   [card.name,'age '+card.age,[(species||'').trim(),who].filter(Boolean).join(' '),card.role].filter(Boolean).join(', ')+'.',
   look,card.personality?'Expression and personality: '+card.personality.slice(0,290):'',
   setting?'Setting: '+setting+'.':'','No text, borders or watermarks.'
 ].filter(Boolean).join('\n');
}
export function kreaPayload(model,prompt,framing){
 return {model,prompt,resolution:'1K',aspect_ratio:framing==='full'?'2:3':'1:1'};
}
