import {knownToPlayer} from './connections.js';
import {forgetDecisionsBefore} from './decision-log.js';

export const strangerWindow=7*1440;
// Keep actual changes on the sheet. Personal details expire on the game
// clock even if the player never opened a card or left town for a week.
// Pins are an explicit player choice. The player's own transcript and
// handset are separate records and aren't part of NPC memory retrieval.
export function pruneStrangers(s){
 if(!s.config?.atlas||s.time<strangerWindow)return;
 const cutoff=s.time-strangerWindow+1;
 const recent=m=>m.time>=cutoff;
 for(const p of Object.values(s.people)){
   if(knownToPlayer(p))continue;
   if(p.album)p.album.entries=p.album.entries.filter(recent);
   for(const list of ['memories','important','older']){
     if(p[list]?.some(m=>!recent(m)))p[list]=p[list].filter(recent);
   }
   if(p.facts)p.facts=p.facts.filter(m=>recent(m)||m.topic==='nature'&&m.how!=='suspected');
   const l=p.life;
   if(!l)continue;
   if(l.encounters)l.encounters=l.encounters.filter(recent);
   if(l.facts)l.facts=l.facts.filter(m=>m.time==null||recent(m));
   forgetDecisionsBefore(l.decisions,cutoff);
 }
}
