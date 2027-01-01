import {modernWorld} from './regions.js';
import {local,townInfo} from './locality.js';

// Relative weights for students, faculty, offices or workshops, trade,
// service, transport, care, culture and outdoor jobs. Out of 1,000.
const mixes={
 mixed:[156,20,205,154,120,78,93,84,90],
 campus:[323,42,135,110,106,58,74,96,56],
 countryside:[66,9,58,151,75,57,82,64,438],
 harbor:[96,13,94,206,113,250,67,55,106],
 market:[101,14,123,312,187,70,67,72,54],
 arts:[145,19,97,130,135,52,70,289,63],
 business:[102,14,382,116,97,86,80,73,50],
 guild:[101,13,168,223,110,78,95,76,136],
 frontier:[68,9,132,123,87,139,97,58,287],
 crossing:[103,14,155,138,129,185,82,91,103]
};
export const districtTypes={mixed:'Mixed neighborhoods',campus:'University district',countryside:'Countryside',harbor:'Harbor',
 market:'Market district',arts:'Arts district',business:'Business district',guild:'Guild town',frontier:'Frontier',crossing:'Crossroads'};
export const tradeLimits=Object.fromEntries(Object.entries(mixes).map(([name,weights])=>{
 let n=0;const limits=weights.map(w=>n+=w);
 if(n!==1000)throw Error('Invalid occupation weights for '+name);
 return [name,limits];
}));
function district(cfg,town){
 const place=townInfo(cfg,town)||{};
 if(town!==local&&Object.hasOwn(mixes,place.focus))return place.focus;
 const land=[place.land,place.district].join(' ');
 if(/university|academy|college|archives/i.test(land))return 'campus';
 if(/seaside|port\b|waterfront|coast|archipelago|harbou?r|island/i.test(land))return 'harbor';
 if(place.rural||/village|countryside|farming|forest|farmstead/i.test(land))return 'countryside';
 if(/market|shopping|trading|commerce/i.test(land))return 'market';
 if(/art[s ]|creative|music/i.test(land))return 'arts';
 if(/high-rise|business|office/i.test(land))return 'business';
 if(/frontier|ruin|dungeon|monsters|border|empire|wild/i.test(land))return 'frontier';
 if(cfg.preset==='isekai')return 'crossing';
 return modernWorld(cfg.preset)?'mixed':'guild';
}
export function worldProfile(cfg,town=local){
 const a=cfg.answers||{},place=townInfo(cfg,town)||{},tension=a.tension||'';
 const season=place.season||cfg.atlas?.season||a.season||'';
 const modern=modernWorld(cfg.preset);
 const arcane=!!cfg.magic&&cfg.magicAnswers?.users!=='Only the player';
 const secrecy=arcane&&['hidden','banned'].includes(cfg.laws?.visibility);
 return {kind:district(cfg,town),modern,arcane,secrecy,
   sheltered:/winter|rain|snow/i.test(season),scarce:/scarce|shortage|famine/i.test(tension),
   festival:/festival|celebration|competition/i.test(tension),
   danger:!modern&&/beasts|dungeons|war|monster|danger/i.test([a.wild,a.ageOf,a.land].join(' ')),
   arrivals:/newcomer|immigration/i.test(tension)?7:14,
   fare:/on foot|bicycle|horseback|gates/i.test(place.transport||cfg.atlas?.transport)?0:1};
}
const localFields={mixed:[],campus:[6,9,16,19],countryside:[4,8,15,20],harbor:[7,13,16,17],arts:[1,2,12,21],
 market:[3,5,13],business:[9,13,19,22],guild:[2,23,24],frontier:[8,14,23],crossing:[7,16,24]};
export function fieldWeight(profile,field){
 if(!profile)return 0;
 const n=field.id;
 return (localFields[profile.kind].includes(n)?9:0)+(profile.festival&&[5,12,14].includes(n)?7:0)+
    (profile.scarce&&field.goal==='income'?8:0)+(profile.arcane&&n===25?profile.secrecy?2:9:0);
}
export function validProfile(p){
 return !!p&&Object.hasOwn(tradeLimits,p.kind)&&['modern','arcane','secrecy','sheltered','scarce','festival','danger'].every(k=>typeof p[k]==='boolean')&&
    [7,14].includes(p.arrivals)&&[0,1].includes(p.fare);
}
