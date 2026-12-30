import {countryInfo,modernWorld} from './regions.js';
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
export function styleFor(cfg,c={},origin='world'){
 const race=c.species;
 if(origin==='ancestry'){
   if(['Oni','Kitsune'].includes(race))return 'JP';
   if(['Elf','Dark elf','Half-elf','Spirit','Fae','Angel','Merfolk','Celestial'].includes(race))return 'spirit';
   if(['Dragon','Vampire','Demon','Werewolf','Dwarf','Orc','Phoenix'].includes(race))return 'ancient';
   return 'realm';
 }
 if(Object.hasOwn(pools,origin))return origin;
 const region=countryInfo(origin==='earth'?cfg.answers?.earth:cfg.atlas?.country||cfg.answers?.country)?.[0];
 if(region)return Object.hasOwn(pools,region)?region:allied[region]||'US';
 return modernWorld(cfg.preset)?'US':styleFor(cfg,c,'ancestry');
}
export const nameStyles=cfg=>({world:'World setting',ancestry:'Heritage',...(cfg.preset==='isekai'?{earth:'Life on Earth'}:{}),...Object.fromEntries(Object.entries(pools).map(([k,v])=>[k,v[0]]))});
export function nameIdeas(cfg,c,style='world',form='given',random=Math.random,n=6){
 const bank=pools[styleFor(cfg,c,style)],suggestions=new Set(),taken=new Set([cfg.player,...Object.values(cfg.cast)].map(x=>x.name?.toLowerCase()));
 const first=bank[sexOf(c)==='Female'?2:1].split(' '),last=bank[3].split(' ');
 const pick=xs=>xs[Math.floor(random()*xs.length)%xs.length];
 for(let i=0;i<150&&suggestions.size<n;i++){
    const a=pick(first),b=pick(last);
    const value=form==='family'?b+' '+a:form==='full'||i>78?a+' '+b:a;
    if(!taken.has(value.toLowerCase()))suggestions.add(value);
 }
 return [...suggestions];
}

// A regional name lookup for the resident register. Existing cast names
// cannot change who somebody was when a different person joined the cast.
export function regionalNames(cfg){
 const bank=pools[styleFor(cfg)],given=[bank[1].split(' '),bank[2].split(' ')],families=bank[3].split(' ');
 return (female,bits)=>{
   const names=given[+female];
   return names[bits%names.length]+' '+families[(bits>>>12)%families.length];
 };
}
