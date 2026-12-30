// Keep identity separate from the printable byline. The director can see
// the player card. An actor can use only a name they've actually learned.
const clean=value=>typeof value==='string'?value.trim():'';
export const playerName=s=>clean(s.config?.player?.name)||clean(s.name)||'Player';
export const heardName=p=>clean(p?.knownName)||'The other person';

// New records carry the label used at the time, including multi-word names,
// punctuation and nicknames. Older saves used a fixed prefix for the player.
// Never parse a name out of the words someone said or an NPC's own message.
export function playerLine(m){
 const text=m.text;
 if(m.speaker||(m.literal&&!m.playerLabel)||typeof text!=='string')return;
 const label=clean(m.playerLabel)||'Traveler';
 if(!text.startsWith(label+' '))return;
 const match=/^ (said over the phone|texted|acted|said): /.exec(text.slice(label.length));
 if(match)return {verb:match[1],words:text.slice(label.length+match[0].length)};
}

export function memoryText(m,name){
 const line=playerLine(m);
 if(line)return name+' '+line.verb+': '+line.words;
 const text=m.text;
 if(m.speaker||m.partner||m.literal||typeof text!=='string')return text;
 // Only match the engine's own event templates, not dialogue, adventure
 // descriptions, shop items or references to an unrelated traveler.
 const object=name==='The other person'?'the other person':name;
 if(text.startsWith('Traveler attempted to '))return name+text.slice('Traveler'.length);
 if(/^The traveler (?:paid the debt\.|found proof of payment\.|bought me |privately revealed their true nature as |transformed into their true form, )/.test(text))return name+text.slice('The traveler'.length);
 if(/^(?:Met the traveler at |You saw the traveler use magic\.$|I told the traveler the truth about their nature\. |I chose to reveal my true nature to the traveler in private\. |You hid a sealed letter, then offered the traveler a drink or a little trouble\.$)/.test(text))
    return text.replace('the traveler',()=>object);
 if(/^(?:I know .+ from before we met the traveler\.$|I went to .+ with the traveler\. |.+ cast (?:a healing spell|a light spell) at the traveler’s request\.$)/.test(text)){
   const at=text.lastIndexOf('the traveler');
   return text.slice(0,at)+object+text.slice(at+'the traveler'.length);
 }
 return text;
}
export const asRemembered=(p,m)=>memoryText(m,heardName(p));
