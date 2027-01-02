import {themes,tales,playable,validThread} from './anime-stories.js';
import {tones,tropes,mixFor,promptMix,validMix} from './anime-genres.js';
import {seedOf} from './names.js';
import {areaKey,areas} from './rooms.js';
import {placeKeys,roleKey,storyKey} from './map.js';
import {hasSchool} from './school.js';

export const natural=()=>({genres:[],tropes:[],tone:'slice'});
export const direction=(cfg,sc)=>sc?.anime||cfg.anime;
export const validDirection=d=>validMix(d)&&Object.keys(d).every(k=>['genres','tropes','tone'].includes(k));
export const validBook=s=>s.episodes==null||typeof s.episodes==='object'&&
  Array.isArray(s.episodes.active)&&s.episodes.active.length<=3&&s.episodes.active.every(t=>validThread(t)&&t.stage<3&&playable(t.id,s.config.preset))&&
  new Set(s.episodes.active.map(t=>t.id)).size===s.episodes.active.length&&
  !!s.episodes.done&&typeof s.episodes.done==='object'&&!Array.isArray(s.episodes.done)&&
  Object.entries(s.episodes.done).every(([k,n])=>Object.hasOwn(tales,k)&&Number.isSafeInteger(n)&&n>=0)&&
  (s.episodes.daily==null||Number.isSafeInteger(s.episodes.daily)&&s.episodes.daily>=0);
export const summary=d=>d?[...d.genres.map(id=>themes[id]),...d.tropes.map(id=>tropes[id][0]),tones[d.tone][0]].join(' · '):'Mix genres, recurring tropes and atmosphere';
export const storySeed=(cfg,d)=>({...d,seed:cfg.populationSeed??seedOf(cfg.title)});
export function writingStyle(cfg,sc,time){
 const d=direction(cfg,sc);
 if(!d)return;
 // A trope is a writing cue, never testimony of another person's secret.
 const style=promptMix(storySeed(cfg,d),time);
 if(!style)return;
 return {...style,guidance:'Use small, expressive details and distinct voices. '+style.guidance};
}
export function openingColor(cfg,sc){
 const d=direction(cfg,sc);
 if(!validMix(d))return '';
 const [h]=String(sc.time==='same'?Math.floor((sc.since||0)%1440/60):sc.time).split(':').map(Number);
 const daylight=h>=6&&h<18;
 const beat=mixFor(storySeed(cfg,d),Math.floor((sc.since||0)/1440));
 const atmospheric={
    slice:daylight?'A patch of sunlight slides slowly across the ground.':'A pool of warm light spills out of a window.',
    shojo:'For a heartbeat the background noise falls away. A single petal turns in the air.',
    journey:'A gust of wind sweeps past, carrying the distant sound of cheering.',
    wistful:'For a few seconds, the whole place seems suspended in an old memory.',
    wild:'Something clatters out of sight. A very deliberate silence follows.',
    suspense:'A faint tap sounds twice, then once more. Nothing moves.'
 };
 // The first cue is optional and local. No ending or character decision is
 // inferred. The playable activity has its own location in the journal.
 const color={daily:'Two cups stand side by side, one still warm.',comedy:'A very small mishap draws a surprisingly large audience.',
  romcom:'A folded note waits under a stray ribbon.',school:'The corner of a timetable flutters in the breeze.',
  music:'A familiar tune carries from somewhere nearby.',sport:'A whistle cuts through the noise.',mystery:'An envelope lies half hidden under a loose page.',
  spirit:'For a moment a shadow seems to move on its own.',quest:'A notice pinned up in a hurry bears a red seal.',
  fantasy:'A painted crest catches the light.',isekai:'Something here feels strangely close to home.',battle:'The crowd leaves a space open for a challenger.',
  science:'A faint pulse of blue light repeats every five seconds.',food:'The smell of fresh bread drifts past.',healing:'The air smells faintly of tea.',
  court:'Two voices fall silent at the sound of footsteps.',journey:'A folded map lies open to a route marked in pencil.',drama:'A familiar name comes up in a hurried conversation.'
 };
 const trope=beat.trope&&tropes[beat.trope][1];
 // One hook at a time. A custom opening or an active mission already has one.
 const hint=sc.kind==='local'&&!sc.premise?.trim()&&
   (trope||d.genres.length&&(color[beat.genre]||beat.line));
 return [atmospheric[d.tone],hint].filter(Boolean).join(' ');
}
const roles={main:'landmark',corridor:'work',lecture:'work',classB:'work',library:'work',cafe:'tavern',lab:'work',club:'work',
 gym:'work',office:'work',courtyard:'park',studio:'work',music:'work',roof:'landmark'};
export function objectivePlace(s,room){
 const c=s.config;
 if(!c.atlas)return {place:['work','tavern'].includes(roles[room])?'tavern':roles[room]==='park'?'market':'docks',room:'main'};
 const school=placeKeys(c).find(k=>hasSchool(c,k));
 const place=school||roleKey(c,roles[room])||storyKey(c,'landmark');
 const list=areas(s,place);
 const match=list.find(row=>row[0]===room);
 return {place,room:match?.[0]||'main'};
}
export const atBeat=(s,b)=>{
 const loc=objectivePlace(s,b.room);
 return !s.trip&&s.place===loc.place&&(!s.config.atlas||areaKey(s)===loc.room);
};
export function dailyBeat(s){
 const d=direction(s.config,s.scene);
 if(!d||!d.genres.length&&!d.tropes.length)return;
 const day=Math.floor(s.time/1440);
 if(s.episodes?.daily===day)return;
 return mixFor(storySeed(s.config,d),day);
}
