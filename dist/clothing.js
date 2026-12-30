import {currentTown} from './locality.js';
import {playerHome,placeKind,roleKey} from './map.js';
// Rules for visible clothing actions. A shop offer is an uncommitted preview.
import {cast,spots,add,memory,present,advance,note} from './world.js';
import {activate,canonical} from './settings.js';
import {personCard} from './identity.js';
import {formatMoney,fold} from './regions.js';
import {residence} from './residences.js';
import {automatic,atShop,priceFor,wear,makeOutfit,addOutfit,replacePerson,changeFor,outfits,garment,remainingChanges,wornKey} from './wardrobe.js';
const noun=(s,id)=>id==='player'?'You':cast[id].name;
export function showChange(s,id,next,why,seen=true){
 const message=noun(s,id)+(id==='player'?' change':' changes')+' into '+next.name+'.';
 if(seen){
   add(s,'event',message+' · '+why,{literal:true});
   for(const other of present(s))memory(s,other,message);
 }else if(id!=='player')memory(s,id,'I changed into '+next.name+'. '+why+'.');
}
export function manualChange(s,id,key){
 if(s.trip||s.invite||s.pendingCheck)return false;
 if(id!=='player'&&!present(s).includes(id))throw Error('Wait until you are together to choose an outfit.');
 if(wornKey(s,id)===key)return false;
 if(!remainingChanges(s,id))throw Error('No more outfit changes today.');
 if(!wear(s,id,key,'Chosen by hand'))return false;
 showChange(s,id,garment(s,id),'After a moment in private');
 advance(s,2);return true;
}
export function purchase(s,id,fields){
 if(!atShop(s)||s.trip||s.invite||s.pendingCheck)throw Error('Visit the local shops first.');
 if(id!=='player'&&!present(s).includes(id))throw Error('Choose someone shopping with you.');
 const c=personCard(s,id),item=makeOutfit(c,fields),amount=priceFor(item.kind);
 const own=id!=='player'&&fields.payer==='self';
 const cash=own?s.people[id].life.money:s.coins;
 if(own&&s.people[id].anger>=15)throw Error(c.name+' is not interested in shopping together.');
 if(cash<amount)throw Error((own?c.name+' needs ':'You need ')+formatMoney(s.config,amount)+' for this outfit.');
 const who=id==='player'?'yourself':c.name;
 if(own)s.people[id].life.money-=amount;else s.coins-=amount;
 item.source='shop';s.config=replacePerson(s.config,id,addOutfit(c,item));
 activate(s.config);
 const fact=own?c.name+' bought '+item.name+'.':'You bought '+item.name+' for '+who+'.';
 note(s,fact);add(s,'event',fact+' · −'+formatMoney(s.config,amount),{literal:true});
 if(id!=='player')memory(s,id,(own?'I bought myself ':'The traveler bought me ')+item.name+'.','important');
 advance(s,3);return true;
}
const swimming=/\b(?:go (?:for a )?swim(?:ming)?|go in(?:to)? the water|swim(?:ming)?(?: together)?|dive (?:in|into)|jump into the (?:pool|lake|sea)|put on (?:a |our |my )?swim(?:suit|wear| trunks))\b/;
const drying=/\b(?:dry (?:off|up)|towel off|get (?:back )?out of (?:the )?(?:water|pool|lake|sea)|finish (?:our |my )?swim(?:ming)?|after (?:our |my )?swim|put on dry clothes|change (?:back|into (?:something |a )?dry))\b/;
const clothingWords=/\b(?:suit|jacket|shawl|garment|dress|clothes|shorts|overalls|pants|outfit|pajamas|pyjamas|uniform|gown|hoodie|kimono|yukata|swimwear|swimsuit|top|jeans|costume|trousers|skirt|robe|tunic|coat|armor|blazer|shirt|sweater|cloak|boots)\b/i;
const swimmingPlace=(s)=>/\b(?:pool|swim(?:ming)?|lake|beach|ocean|seaside|sea|waterfall|cove|river|shore|lagoon|springs?|bay|baths?|onsen|resort|aquatic|lido)\b/i.test((s.config.locations?.[s.place]||spots[s.place]?.name||'')+' '+(s.config.atlas?.descriptions?.[s.place]||''));
function storeSuggestion(s,row){
 if(!/\b(?:buys?|purchases?|picks? out|get)\b/i.test(row.text)||!clothingWords.test(row.text))return false;
 const shopper=present(s).find(id=>canonical(row.text).startsWith(id+' ')&&/\b(?:buys?|purchases?|picks? out)\b/i.test(row.text));
 const match=row.text.match(/\b(?:buys?|purchases?|picks? out|get)\s+(?:a |an |some |the )?(.+?)(?:\s+for\s+([^.!?*]+))?[.!?*]*$/i);
 if(!match||!clothingWords.test(match[1]))return false;
 const name=match[1].replace(/\*+/g,'').trim().slice(0,60);
 if(!atShop(s)){
   const market=spots[roleKey(s.config,'market',currentTown(s))];
   add(s,'narrator',market?'You can shop for outfits at '+market.name+'.':'Add a shop or market in Places & scenery to buy outfits.',{literal:true});
   return true;
 }
 const target=match[2]?.toLowerCase();
 const id=shopper||(!target||/^(?:me|myself)$/.test(target)?'player':present(s).find(x=>fold(cast[x].name)===fold(target)));
 if(!id){add(s,'event','Choose a companion shopping with you.');return true;}
 const kind=/pyjamas|pajamas|sleep/i.test(name)?'sleep':/swim|bathing/i.test(name)?'swim':/suit|gown/i.test(name)?'formal':/uniform/i.test(name)?'work':'daily';
 add(s,'narrator','The shop has '+name+' available for '+formatMoney(s.config,priceFor(kind))+'.',{literal:true,shopOffer:{id,name,kind,detail:name,payer:shopper?'self':'player'}});
 return true;
}
export function dryParty(s,actors){
 for(const actor of actors){
   const next=changeFor(s,actor,'dry','After swimming',true);
   if(next)showChange(s,actor,next,'After swimming');
 }
}
export function prepareForTrip(s,actors,to,mode){
 // A reason and a place to change are both necessary. Avoid changing
 // straight from one chosen look to another on the same departure.
 const place=(s.config.locations?.[s.place]||spots[s.place]?.name||'');
 const privateNow=residence(s.config,s.place)?!!s.room&&s.room!=='main':
   s.place===playerHome(s.config)||/\b(?:inn|rooms?|hotel|lodging|camp|house|apartment|dorm)\b/i.test(place);
 for(const id of actors){
   if(garment(s,id).kind==='swim'){dryParty(s,[id]);continue;}
   const c=personCard(s,id);
   if(!c?.outfits||!automatic(c,id)||!privateNow||s.time-(s.attire?.[id]?.time??-1000)<20)continue;
   const location=s.config.locations?.[to]||spots[to].name,season=s.config.atlas?.season||'';
   const activity=s.scene?.kind,options=[];
   if(placeKind(s.config,to)==='work'||id!=='player'&&to===c.base&&/\b(?:work|office|campus|school|university|shop)\b/i.test(location))options.push(['work','Before work']);
   if(/\b(?:festival|carnival|matsuri)\b/i.test(location)||activity==='festival')options.push(['festival','Heading to the festival']);
   if(/\b(?:opera|banquet|palace|ballroom|reception|gala)\b/i.test(location))options.push(['formal','A formal outing']);
   if(activity==='date')options.push(['date','Going on a date']);
   if(/rain|monsoon/i.test(season)||activity==='rain')options.push(['rain','Heading out in the rain']);
   if(/winter|frost|snow/i.test(season))options.push(['winter','Heading out in the cold']);
   if(/horseback|carriage|airship/i.test(mode)||/\b(?:ruins|mountain|cave|dungeon|cliffs|forest|hike|trail)\b/i.test(location))options.push(['adventure','Ready for the journey']);
   if(['sleep','home','work','sport'].includes(garment(s,id).kind))options.push(['daily','Heading out']);
   for(const [kind,why] of options){
     if(!outfits(c).some(o=>o.kind===kind))continue;
     const next=changeFor(s,id,kind,why);if(next)showChange(s,id,next,why);
     break;
   }
 }
}
export function clothingTurn(s,row){
 if(!row.action||s.pendingCheck||s.trip||s.invite)return false;
 const text=canonical(row.segments?.filter(x=>x.kind==='do').map(x=>x.text).join(' ')||row.text).replaceAll('’',"'");
 if(/\b(?:do not|don'?t|never|refuse|avoid|think about|should|what if|maybe|suggest|want to|plan to)\b/.test(text))return false;
 if(storeSuggestion(s,{...row,text:row.segments?.filter(x=>x.kind==='do').map(x=>x.text).join(' ')||row.text}))return true;
 const here=present(s);
 const named=here.filter(id=>new RegExp('\\b'+id+'\\b').test(text));
 const actors=/\b(?:we|together|both|everyone|all of us)\b/.test(text)?['player',...(named.length?named:here)]:
    named.length&&/\b(?:with|and i)\b/.test(text)?['player',...named]:named.length?named:['player'];
 if(!actors.some(id=>personCard(s,id)?.outfits))return false;
 if(drying.test(text)){
   dryParty(s,actors);
   add(s,'narrator','There’s time to dry off and collect everything before moving on.',{literal:true});
   advance(s,5);return true;
 }
 if(swimming.test(text)){
   if(!swimmingPlace(s)&&!/\b(?:pool|beach|lake|river|sea|ocean|swimming hole|lagoon)\b/.test(text)){
     add(s,'narrator','Find a pool, lake or beach before going for a swim.',{literal:true});return true;
   }
   for(const actor of actors){
     if(actor!=='player'&&s.people[actor].anger>=15)continue;
     const next=changeFor(s,actor,'swim','Before swimming',true);
     if(next)showChange(s,actor,next,'In the changing room');
   }
   add(s,'narrator','The water ripples at the edge. There’s a dry spot nearby for bags and towels.',{literal:true});
   advance(s,5);return true;
 }
 const kinds=[
   [/\b(?:go to bed|turn in for the night|put on (?:my )?pajamas)\b/,'sleep','Getting ready for bed'],
   [/\b(?:start training|work out|hit the gym|go for a run|play (?:tennis|basketball|soccer))\b/,'sport','Before training'],
   [/\b(?:get ready|dress up|change) for (?:our |a |the )?date\b/,'date','Getting ready for a date'],
   [/\b(?:dress up|dress|prepare|get ready) for (?:the |a )?(?:ball|gala|banquet|wedding|ceremony)\b/,'formal','A formal occasion'],
   [/\b(?:dress|change|prepare|get ready) for (?:the |a )?(?:festival|matsuri)\b/,'festival','Getting ready for a festival'],
   [/\b(?:prepare|pack|change|gear up|get ready) for (?:a |our |the )?(?:quest|adventure|expedition|journey|hike)\b/,'adventure','Preparing for the road']
 ];
 for(const [re,kind,why] of kinds){
   if(!re.test(text))continue;
   if(['sleep','date','adventure','formal','festival'].includes(kind)&&s.place!==playerHome(s.config)&&!(residence(s.config,s.place)&&s.room&&s.room!=='main')&&!/inn|hotel|room|lodging|camp/i.test((s.config.locations?.[s.place]||spots[s.place]?.name||'')))return false;
   let changed=false;
   for(const actor of actors){
     const next=changeFor(s,actor,kind,why,true);
     if(next){showChange(s,actor,next,why);changed=true;}
   }
   if(changed){advance(s,4);return true;}
 }
 if(/\b(?:put on|change into|wear|try on|switch to)\b/.test(text)){
   for(const actor of actors){
     const item=outfits(personCard(s,actor)).find(x=>fold(row.text).includes(fold(x.name)));
     if(item){
       try{if(!manualChange(s,actor,item.key))add(s,'event',noun(s,actor)+(actor==='player'?' are':' is')+' wearing that already.');}
       catch(e){add(s,'event',e.message,{literal:true});}
       return true;
     }
   }
 }
 return false;
}
