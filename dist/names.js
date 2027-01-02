import {countryInfo,modernWorld} from './regions.js';
import {townInfo,townOf} from './locality.js';
import {nameData} from './name-data.js';
export const genders=['Male','Female'];
export const sexOf=c=>genders.includes(c.gender)?c.gender:c.pronouns==='She / her'?'Female':c.pronouns==='He / him'?'Male':'';
export function setGender(c,g){
 c.gender=genders.includes(g)?g:'';
 c.pronouns=c.gender==='Female'?'She / her':c.gender==='Male'?'He / him':'';
}
export function seedOf(s){
 let value=17;
 for(const ch of String(s))value=(Math.imul(value,31)+ch.codePointAt(0))>>>0;
 return value;
}
export function diceFor(key){
 let n=seedOf(key);
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
// This order reproduces every name generated through 0.3.35.
const pools={
 JP:['Japanese','Ren Haruto Kaito Daichi Takumi Haruki Hiroshi Shota Hayato Sota Ryota Kenji Kazuki Akira Minato Riku Itsuki Masaru Taichi Shin','Yui Hana Aoi Akari Kaede Nanami Misaki Hina Yuna Sakura Yuki Mio Ayane Rin Asuka Natsuki Reina Mei Emi Rina Koharu Saori','Takahashi Fujimoto Mori Sato Ishikawa Watanabe Nakamura Akiyama Ito Kuroda Hayashi Suzuki Kitagawa Shimizu Hoshino Tanaka Nishimura Shibata Kobayashi Saito Mizuno Kato Sakurai'],
 US:['English','Miles Ethan Noah Lucas Elliot James Marcus Caleb Henry Nathan Andre Blake Theo Tyler Arthur Finn Owen Logan David Leo Aaron Isaiah Kai','Maya June Lily Ruby Eve Grace Claire Rosa Ivy Violet Sophie Olivia Aria Naomi Leah Audrey Hazel Isabel Daisy Melody Tess Amara','Ward Parker Morgan Carter Bennett Rivers Torres Hart Ellis Clark Wells Foster Jameson Reed Brooks Johnson Archer Miller Taylor Nguyen Wilson Ford Stone Green'],
 KR:['Korean','Min-jun Ji-ho Seo-jun Hyun-woo Do-yun Si-woo Tae-hyun Jin-woo Jun-ho Ji-sung Dong-hyun Ji-hoon Seung-hyun Jae-min','Seo-yeon Ji-eun Yu-jin Ha-eun Su-bin Hye-jin Na-ri Min-seo Da-eun Ji-min Ye-jin Soo-jin Eun-ji Ji-ah','Kim Lee Park Choi Jung Kang Yoo Lim Han Song Shin Kwon Yoon Seo Cho Oh Moon Jang'],
 CN:['Chinese','Wei Jun Ming Hao Jian Lei Yuchen Zhihao Haoran Zhen Yu Bo Kai Feng Liang Tao','Mei Ling Xinyi Yuting Xiaoyu Lan Jing Li Yan Fei Lian Na Yuxin Fang Hui Yue','Li Wang Chen Zhang Wu Yang Huang Zhou Sun Liu Han Xu Zhao Lin Gao He Tang Zhu'],
 MX:['Spanish','Diego Mateo Gabriel Daniel Lucas Antonio Andrés Luis Alejandro Javier Carlos Hugo Martín Fernando Nicolás','Lucía Valeria Clara Elena Alma Mariana Sofía Isabel Camila Rosa Luz Teresa Julia Inés Alba','García Torres Cruz Flores Vega Márquez Rivera López Molina Pérez Ramos Castillo Díaz Soto Herrera'],
 FR:['French','Louis Gabriel Théo Maxime Jules Antoine Raphaël Paul Adrien Julien Léon Mathis Baptiste Émile Luc','Léa Camille Chloé Alice Manon Élise Inès Lucie Lou Claire Anaïs Jeanne Audrey Marine Zoé','Martin Moreau Dubois Roux Leroy Simon Laurent Blanc Mercier Bernard Durand Fontaine Vincent Chevalier'],
 IT:['Italian','Matteo Marco Luca Davide Giorgio Carlo Andrea Paolo Alessio Pietro Leonardo Enzo Federico Antonio','Giulia Sofia Viola Beatrice Chiara Emma Sara Martina Elena Anna Elisa Francesca Bianca Aurora','Rossi Bianchi Romano Esposito Ricci Marino Gallo Conti Costa Fontana Bruno Leone DeLuca Rizzo'],
 DE:['German','Jonas Leon Lars Jan Felix Max Lukas Ben Erik Paul Finn Timo Tim Nils Moritz','Lena Hannah Lea Anna Clara Sofia Mia Greta Laura Marie Emma Nora Ida Paula Lotte','Müller Schmidt Weber Fischer Wagner Becker Klein Hoffmann Wolf Richter Schmitt König Schäfer Braun'],
 IN:['Indian','Arjun Rohan Kabir Vikram Aarav Dev Rahul Kiran Aditya Raj Ishan Naveen Amit Siddharth Pranav','Anika Zara Kavya Diya Riya Priya Neha Meera Ishita Asha Nisha Ananya Maya Leela Tara','Sharma Kapoor Singh Rao Das Patel Joshi Sen Verma Bose Shah Kumar Mehta Gupta Roy Iyer'],
 BR:['Portuguese','João Miguel Pedro Rafael Gabriel Lucas Felipe André Caio Luiz Guilherme Enzo Paulo Bruno Tiago','Ana Beatriz Helena Letícia Lara Isabela Sofia Elisa Luísa Clara Maria Júlia Gabriela Alice Bianca','Silva Santos Costa Souza Oliveira Ferreira Pereira Almeida Ribeiro Lima Martins Rocha Gomes Castro'],
 TH:['Thai','Niran Kiet Anan Krit Chai Thana Arun Preecha Somchai Nawin Phan Nattapong Surin','Mali Kanya Arisa Chompoo Lada Kulap Suda Ploy Nisa Sasithorn Dara Lalita Vanya','Srisai Saelim Wongsa Charoen Thongchai Kittisak Panya Khamdee Boonmee Saengchan'],
 VN:['Vietnamese','Minh Nam Quang Duy Huy Khoa Phong Hoàng Bảo Đức An Long Bình','Linh Lan Hương Mai Trang Ngọc Phương Vy Thảo Chi Hà Như Hoa','Nguyễn Trần Lê Phạm Hoàng Phan Vũ Bùi Đỗ Hồ Ngô Dương'],
 realm:['Fantasy','Alden Riven Caius Zephyr Lucan Jasper Rowan Evander Kieran Orion Sol Cedric Cassian Tristan Fen Alric Ash Corin Jorin Dorian','Aria Ilyra Nyssa Serin Lyra Eira Mara Seren Isolde Mira Lumi Astrid Vivienne Arwenna Junia Neris Freya Livia Selene Iona','Ashford Moonveil Thornmere Hawthorne Briar Duskwood Embervale Fairwind Solmere Dawnfell Vale Starling Redfern Blackbriar Frost Vesper Greybrook Suncrest Wildrose'],
 spirit:['Spirit courts','Aurel Eryndor Faelan Lior Aeron Caelin Aster Sylvan Elion Vael Kalen Elian Sorin Lucien Azel Oren','Seraphine Elowen Ysolde Amaris Liora Aelia Lys Sylva Faela Celeste Iriel Nyra Alara Oriel Veyra Astra','Silverleaf Starbrook Dawnsong Larkspur Cloudwater Snowfall Everglade Nightbloom Solstice Wisp Goldwing Meadowfall'],
 ancient:['Ancient clans','Draven Rael Kyran Zarek Rhogar Rurik Varric Lucius Kael Voren Orin Taran Darian Magnus Calder Zev','Rivenna Azura Elara Ember Vespera Saphira Auria Maelis Thalia Valka Sylvara Rhea Aurelia Calla Skye','Stormwing Ironvale Flint Winterfang Starfire Redscale Ashenfall Blackthorn Sunstone Cinderbloom Firebrand Frostcrest']
};
const allied={GB:'US',AU:'US',NZ:'US',CA:'US',IE:'US',PH:'US',SG:'US',ZA:'US',ES:'MX',CO:'MX',CL:'MX',AR:'MX',PE:'MX',VE:'MX',CU:'MX',UY:'MX',EC:'MX',TW:'CN',HK:'CN',PT:'BR',AT:'DE',CH:'DE'};
const languages={
 ...allied,DO:'MX',CR:'MX',PR:'MX',PA:'MX',GT:'MX',BO:'MX',HN:'MX',SV:'MX',NI:'MX',PY:'MX',
 AO:'BR',MZ:'BR',BE:'FR',LU:'FR',MC:'FR',LI:'DE',CY:'GR',NO:'SE',DK:'SE',IS:'SE',
 SA:'EG',AE:'EG',QA:'EG',KW:'EG',LB:'EG',JO:'EG',BH:'EG',OM:'EG',IQ:'EG',LY:'EG',SD:'EG',
 DZ:'EG',MA:'EG',TN:'EG',PS:'EG',SY:'EG',YE:'EG',MY:'ID',BY:'RU',SK:'CZ'
};
const catalog={};
for(const code of new Set([...Object.keys(pools),...Object.keys(nameData)])){
 const original=pools[code],extra=nameData[code];
 const [male,female,last]=[1,2,3].map(i=>[original?.[i],extra?.[i]].filter(Boolean).join(' ').split(/\s+/));
 catalog[code]={label:(original||extra)[0],male,female,last};
}
// Reuse the world builder's dictionaries for informal speech. Build the
// index once on first use, without changing seeded name generation.
// Include familiar short forms and additional Japanese names for dialogue
// only. Appending them to the seeded population lists would rename residents.
const conversationalNames={
 JP:{male:'Hiro Masa Nobu Yoshi Kazu Hideo Kenzo Seiji Hide Toshi Taichi Kenjiro Koichi Fuku Renzo Keiji Eiji'.split(' '),
     female:'Aiko Satoko Keika Keiko Chieko Natsuko Hoshiko Kanna Mirai Niko Natsue Shizue Kimie Tomie Mariya Misa Yuka Naoe Natsumi'.split(' ')}
};
let givenNames;
export function canonicalGiven(word){
 if(!givenNames){
    givenNames=new Map();
    for(const {female,male} of [...Object.values(catalog),...Object.values(conversationalNames)])
       for(const name of [...female,...male])givenNames.set(name.toLowerCase(),name);
 }
 return givenNames.get(word.toLowerCase());
}
// A spoken name can already exist in the current regional bank. Only use
// an unambiguous entry as a hint. All generated details remain editable.
export function nameHint(cfg,anchor,name){
 const style=styleFor(cfg,anchor),bank=catalog[style],extra=conversationalNames[style];
 const parts=name.trim().split(/\s+/);
 const given=bank.last.includes(parts[0])&&parts.length>1?parts[1]:parts[0];
 const female=bank.female.includes(given)||!!extra?.female.includes(given);
 const male=bank.male.includes(given)||!!extra?.male.includes(given);
 return female!==male?(female?'Female':'Male'):undefined;
}
function originFor(race){
 if(['Oni','Kitsune'].includes(race))return 'JP';
 if(['Elf','Dark elf','Half-elf','Spirit','Fae','Angel','Merfolk','Celestial'].includes(race))return 'spirit';
 if(['Dragon','Vampire','Demon','Werewolf','Dwarf','Orc','Phoenix'].includes(race))return 'ancient';
 return 'realm';
}
function homeStyle(cfg,region,bank,aliases,race){
 if(region)return Object.hasOwn(bank,region)?region:aliases[region]||'US';
 return modernWorld(cfg.preset)?'US':originFor(race);
}
export function styleFor(cfg,c={},origin='world'){
 if(origin==='ancestry')return originFor(c.species);
 if(Object.hasOwn(catalog,origin))return origin;
 const place=townInfo(cfg,townOf(cfg,c));
 const region=countryInfo(origin==='earth'?cfg.answers?.earth:place?.country||cfg.atlas?.country||cfg.answers?.country)?.[0];
 return homeStyle(cfg,region,catalog,languages,c.species);
}
export const nameStyles=(cfg,c)=>({world:'World setting · '+catalog[styleFor(cfg,c)].label,ancestry:'Heritage',...(cfg.preset==='isekai'?{earth:'Life on Earth'}:{}),...Object.fromEntries(Object.entries(catalog).map(([k,v])=>[k,v.label]))});
// Keep the existing order if a family was entered surname first.
export function familyOrder(cfg,c,gender){
 const parts=c.name.trim().split(/\s+/);
 const code=styleFor(cfg,c),last=catalog[code].last;
 if(parts.length<2){
    if(!gender)return;
    // A single given name remains untouched. Its generated family uses one surname.
    const family=last[seedOf([cfg.populationSeed??cfg.title,c.name,code].join('|'))%last.length];
    return {first:false,family:familyFor(code,family,gender==='Female')};
 }
 const first=last.includes(parts[0])&&!last.includes(parts.at(-1));
 const family=first?parts[0]:parts.at(-1);
 if(!gender)return {first,family};
 const stem=last.find(name=>name===family||familyFor(code,name,true)===family);
 return {first,family:stem?familyFor(code,stem,gender==='Female'):family};
}
function familyFor(code,value,female){
 if(!female)return value;
 if(code==='RU')return value+'a';
 if(code==='PL')return value.replace(/ki$/,'ka');
 if(code==='CZ')return /ý$/.test(value)?value.slice(0,-1)+'á':value.replace(/a$/,'').replace(/ec$/,'c').replace(/ek$/,'k')+'ová';
 if(code==='GR')return value.replace(/os$/,'ou').replace(/is$/,'i');
 return value;
}
const visitors={JP:['KR','CN','US','VN','PH'],KR:['JP','CN','US','VN'],CN:['JP','KR','US','TH'],US:['MX','JP','KR','CN','IN','PH','FR'],
 realm:['spirit','ancient'],spirit:['realm','ancient'],ancient:['realm','spirit']};
export function localStyle(code,bits){
 if(bits%20!==0)return code;
 const others=visitors[code]||['US','MX','FR','JP','IN','DE'];
 return others[(bits>>>9)%others.length];
}
export function nameIdeas(cfg,c,style='world',form='given',random=Math.random,n=6){
 const code=styleFor(cfg,c,style),bank=catalog[code],female=sexOf(c)==='Female';
 const taken=new Set([cfg.player,...Object.values(cfg.cast)].map(x=>x.name?.toLowerCase()));
 const first=female?bank.female:bank.male,suggestions=new Set();
 const pick=xs=>xs[Math.floor(random()*xs.length)%xs.length];
 for(let i=0;i<150&&suggestions.size<n;i++){
    const a=pick(first),b=familyFor(code,pick(bank.last),female);
    const value=form==='family'?b+' '+a:form==='full'||i>78&&form==='given'?a+' '+b:a;
    if(!taken.has(value.toLowerCase()))suggestions.add(value);
 }
 return [...suggestions];
}

// A town uses a seeded permutation of given-name and surname combinations.
// A coprime stride exhausts the list once before reusing a combination.
// The register can resolve one ID directly, without scanning earlier people.
function nameSequence(code,female,seed){
 const bank=catalog[code],first=female?bank.female:bank.male,last=bank.last;
 const size=first.length*last.length;
 const coprime=(a,b)=>b===0?a===1:coprime(b,a%b);
 const key=seedOf(code+'|'+female+'|'+seed);
 let step=(key>>>7)%size+1;
 while(!coprime(step,size))step++;
 return id=>{
    const slot=(id*step+key)%size;
    return first[slot%first.length]+' '+familyFor(code,last[Math.floor(slot/first.length)],female);
 };
}
export function regionalNames(cfg,pop){
 const region=countryInfo(cfg.atlas?.country||cfg.answers?.country)?.[0];
 const legacy=pools[homeStyle(cfg,region,pools,allied)],code=styleFor(cfg);
 const old=pop?.namesFrom!==0;
 const given=old?[legacy[1].split(' '),legacy[2].split(' ')]:null,families=old?legacy[3].split(' '):null;
 const sequences=[{},{}];
 return (female,bits,id)=>{
   if(old&&(pop?.namesFrom==null||id==null||id<pop.namesFrom)){
      const names=given[+female];
      return names[bits%names.length]+' '+families[(bits>>>12)%families.length];
   }
   const style=localStyle(code,bits);
   const select=sequences[+female][style]??=nameSequence(style,female,pop.seed);
   return select(id??bits);
 };
}
