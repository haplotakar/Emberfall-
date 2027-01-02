// The room decides locally. A person can volunteer without knowing the
// player. A different scene, an offstage friend or an overheard voice cannot.
import {addressFor} from './addressing.js';
import {seedOf} from './names.js';
import {fold} from './regions.js';

export const openCall=/^(?:(?:hey|hello|excuse me|please)[,!. ]+)?(?:(?:does |can |would |could |will |is |has )?any(?:one|body) (?:here|around|nearby|know|help|there|have|see|hear|speak)|can someone (?:please )?help)\b/i;
export const publicGroup=/\b(?:you (?:two|both|guys|all|three|four)|both of you|all of you|anyone|anybody|everyone|everybody|all together|what do we think|you lot|y'all|each of you)\b/i;
export const lowVoice=/\b(?:whisper\w*|murmur\w*|softly|quietly|privately|aside|under my breath|in (?:private|a low voice)|for your ears|lower my voice)\b/i;
export const aside=line=>lowVoice.test(line)||/\b(?:secret|password|keep this|between us|don.t tell|alone|confess|just you|only you)\b/i.test(line);

// Resolve only an address, never a third-person reference in the middle
// of a sentence. A shared first name or family title isn't enough.
export function addressed(s,from,ids,spoken){
 const choices=new Map();
 for(const id of ids){
    if(id===from)continue;
    const name=fold(s.config.cast[id].name);
    const title=addressFor(s,from,id,false);
    for(const token of new Set([name,name.split(' ')[0],fold(title.direct),...title.options.map(fold)])){
       if(token&&choices.get(token)!==id)choices.set(token,choices.has(token)?null:id);
    }
 }
 const keys=[...choices].filter(([,id])=>id).sort(([a],[b])=>b.length-a.length);
 const result=[];
 for(const sentence of spoken.split(/[.!?。！？\n]/)){
    let prefix=fold(sentence).replace(/^(?:hey|hi|hello|okay|so|listen|excuse me|well|and|what about|how about) /,'');
    for(let i=0;i<4;i++){
       const hit=keys.find(([key])=>prefix===key||prefix.startsWith(key+' '));
       if(!hit)break;
       if(!result.includes(hit[1]))result.push(hit[1]);
       prefix=prefix.slice(hit[0].length).trim().replace(/^(?:and|or|plus) /,'');
    }
    const end=sentence.split(/[,，]/);
    if(end.length>1){
       const id=choices.get(fold(end.at(-1)));
       if(id&&!result.includes(id))result.push(id);
    }
 }
 return result;
}

const filler=new Set('that this what about into also your where should would could like from have with here there being people things while after doing really very every little'.split(' '));
const keywords=line=>fold(line).split(' ').filter(w=>w.length>=4&&!filler.has(w)).map(w=>w.replace(/s$/,''));
const reserved=/^(?:A polite distance|Quiet attentiveness)$/;
const outgoing=/^(?:Taking charge|Quick jokes|Open enthusiasm)$/;
function willingness(s,id,speaker,topic,invited,question){
 const p=s.people[id],c=s.config.cast[id];
 const expertise=keywords([c.interest,c.role,c.temperament?.delight].join(' ')).some(word=>topic.has(word));
 const tie=p.castTies?.[speaker];
 const friends=tie&&tie.kind!=='aware'||p.life?.contacts?.[speaker]>=50;
 const close=p.dating||['friend','family','partner','ally'].includes(p.relation);
 const manner=c.temperament?.public;
 const outgoingScore=outgoing.test(manner)?12:reserved.test(manner)?-10:
   c.goal==='social'||c.dere==='Deredere'?8:['Dandere','Kuudere'].includes(c.dere)?-6:0;
 const tired=p.life?.energy<30;
 const chance=seedOf([s.config.populationSeed,id,s.turn,speaker].join('|'))%23;
 return (expertise?58:0)+(invited?56:0)+(question?19:0)+(friends?12:0)+
   (close?25:p.met?9:0)+(p.trust>=60?6:0)+outgoingScore+chance-(tired?20:0)-(p.anger>=15?35:0);
}

// Reconsider the whole listening group after each line. Someone may
// answer another character's question, or join when the topic changes.
export function volunteers(s,g,speaker,said,candidates){
 const named=addressed(s,speaker,g.audience,said);
 const topic=new Set(keywords(g.spoken+' '+said));
 const question=/[?？]/.test(g.spoken)||/\b(?:any ideas|any tips|what if|who wants|let.s|we could|shall we)\b/i.test(g.spoken);
 const open=g.wide||publicGroup.test(said);
 const ranked=[];
 for(const id of candidates){
    const p=s.people[id];
    if(!p||p.spaceRequested||p.life?.energy<12)continue;
    const asked=named.indexOf(id),invited=g.names.indexOf(id);
    const score=asked>=0?400-asked:invited>=0?300-invited:
      willingness(s,id,speaker,topic,open,question);
    if(score>=50)ranked.push({id,score});
 }
 return ranked.sort((a,b)=>b.score-a.score).map(x=>x.id);
}
