// All suggestions are on the device. Never request location, address or geocoding.
import {places} from './places.js';
export const fold=s=>String(s||'').normalize('NFKD').replace(/\p{M}+/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export const countries=places.map(x=>x[1]);
const directory=new Map(places.map(row=>[fold(row[1]),row]));
for(const row of places)if(!directory.has(fold(row[0])))directory.set(fold(row[0]),row);
for(const [a,b] of Object.entries({usa:'US','u s a':'US','u s':'US',america:'US','united states of america':'US',uk:'GB','u k':'GB',england:'GB',scotland:'GB',korea:'KR',nippon:'JP','日本':'JP',turkey:'TR','new zealand':'NZ'}))directory.set(a,places.find(r=>r[0]===b));
export const countryInfo=name=>directory.get(fold(name));
export const cityNames=name=>{const cities=countryInfo(name)?.[3].split('|');return cities?cities.length===1?[...cities,'A smaller community']:cities:['A bustling capital','A seaside town','A mountain town','A university town','An island village','A small farming community'];};
const districts={
 JP:{
  Tokyo:'Shinjuku|Shibuya|Asakusa|Shimokitazawa|Kichijoji|Ikebukuro|Ueno|Akihabara|Ginza|Nakameguro|Setagaya|Koenji|Yanaka|Roppongi|Harajuku|Meguro|Odaiba',
  Osaka:'Namba|Umeda|Tennoji|Shinsekai|Nakazakicho|Shinsaibashi|Fukushima',
  Kyoto:'Gion|Arashiyama|Higashiyama|Fushimi|Nishijin|Kawaramachi|Demachiyanagi',
  Yokohama:'Minato Mirai|Motomachi|Kannai|Noge|Yamate|Yokohama Chinatown',
  Sapporo:'Susukino|Odori|Maruyama|Nakajima Park|Kotoni',
  Fukuoka:'Hakata|Tenjin|Daimyo|Momochi|Yakuin|Nakasu',
  Nagoya:'Sakae|Osu|Meieki|Chikusa|Atsuta',Kobe:'Sannomiya|Motomachi|Kitano|Harborland|Nada',
  Hiroshima:'Hondori|Naka|Minami|Yokogawa|Hakushima',Nara:'Naramachi|Takabatake|Saidaiji|Gakuenmae',
  Sendai:'Aoba|Miyagino|Izumi|Nagamachi|Ichibancho',Kamakura:'Hase|Ofuna|Komachi|Yuigahama',
  Naha:'Shuri|Kumoji|Makishi|Tsuboya|Omoromachi',Kanazawa:'Higashi Chaya|Nagamachi|Katamachi|Korinbo'
 },
 US:{
  'New York City':'Greenwich Village|Brooklyn|Harlem|Astoria|Lower East Side|Queens|Williamsburg|Upper West Side|Flushing|SoHo|The Bronx|Staten Island|Park Slope|Midtown Manhattan',
  'Los Angeles':'Silver Lake|Venice|Hollywood|Echo Park|Los Feliz|Koreatown|Little Tokyo|Westwood|Downtown LA',
  Chicago:'Hyde Park|Lincoln Park|Wicker Park|The Loop|Pilsen|Logan Square|Lakeview|Chinatown',
  Seattle:'Capitol Hill|Ballard|Fremont|Queen Anne|Pioneer Square|University District|West Seattle|Belltown',
  'San Francisco':'The Mission|North Beach|Sunset District|Nob Hill|SoMa|The Castro|Haight-Ashbury|Richmond District',
  Boston:'Back Bay|Beacon Hill|North End|Allston|Jamaica Plain|South End|Dorchester',
  Austin:'South Congress|East Austin|Hyde Park|Zilker|Mueller|Clarksville',Miami:'Wynwood|Little Havana|Brickell|Coconut Grove|Downtown Miami',
  Portland:'Pearl District|Alberta Arts District|Hawthorne|Sellwood|Nob Hill',Denver:'Capitol Hill|LoDo|Highland|River North|City Park',
  Atlanta:'Midtown|Buckhead|Old Fourth Ward|Inman Park|Little Five Points',Honolulu:'Waikiki|Kaimuki|Kakaako|Manoa|Ala Moana',
  'San Diego':'North Park|Gaslamp Quarter|La Jolla|Hillcrest|Ocean Beach','New Orleans':'French Quarter|Garden District|Marigny|Bywater|Mid-City',
  Philadelphia:'Old City|Fishtown|South Philly|Rittenhouse|University City','Washington, D.C.':'Georgetown|Capitol Hill|Adams Morgan|Dupont Circle|Foggy Bottom',
  Nashville:'East Nashville|The Gulch|Germantown|Music Row|12 South',Houston:'Montrose|The Heights|Midtown|Third Ward|Museum District',
  'Las Vegas':'Downtown|Arts District|Summerlin|Centennial Hills|Huntridge',Dallas:'Deep Ellum|Bishop Arts District|Uptown|Oak Lawn|Lakewood'
 },
 KR:{Seoul:'Hongdae|Gangnam|Itaewon|Jongno|Seongsu|Yeonnam|Myeongdong|Insadong|Jamsil|Sinchon',Busan:'Haeundae|Seomyeon|Gwangalli|Nampo|Gamcheon',Incheon:'Songdo|Bupyeong|Wolmido|Guwol'},
 GB:{London:'Camden|Soho|Shoreditch|Greenwich|Brixton|Notting Hill|Hackney|Kensington|Southwark|Islington',Manchester:'Northern Quarter|Ancoats|Castlefield|Didsbury|Chorlton',Edinburgh:'Old Town|New Town|Leith|Stockbridge|Morningside',Glasgow:'West End|Merchant City|Finnieston|Shawlands|Dennistoun'},
 CA:{Toronto:'Kensington Market|The Annex|Queen West|Leslieville|The Beaches|Yorkville',Vancouver:'Kitsilano|Gastown|Mount Pleasant|West End|Yaletown|Commercial Drive',Montréal:'Le Plateau|Mile End|Old Montréal|Verdun|Griffintown'},
 AU:{Sydney:'Newtown|Surry Hills|Bondi|The Rocks|Glebe|Manly',Melbourne:'Fitzroy|Carlton|St Kilda|Southbank|Brunswick|Richmond',Brisbane:'West End|New Farm|Fortitude Valley|South Bank|Paddington'},
 FR:{Paris:'Le Marais|Montmartre|Latin Quarter|Belleville|Saint-Germain-des-Prés|Bastille',Lyon:'Vieux Lyon|Croix-Rousse|Presqu’île|Confluence'},
 DE:{Berlin:'Kreuzberg|Mitte|Prenzlauer Berg|Friedrichshain|Charlottenburg|Neukölln',Munich:'Altstadt|Schwabing|Maxvorstadt|Haidhausen'},
 IT:{Rome:'Trastevere|Monti|Testaccio|Prati|San Lorenzo',Venice:'Cannaregio|Dorsoduro|San Marco|Castello|San Polo',Milan:'Brera|Navigli|Isola|Porta Romana'},
 ES:{Madrid:'Malasaña|La Latina|Lavapiés|Chueca|Salamanca',Barcelona:'Gràcia|El Born|Eixample|Gothic Quarter|Poblenou'},
 MX:{'Mexico City':'Roma Norte|Condesa|Coyoacán|Polanco|Centro Histórico|Juárez'},
 BR:{'São Paulo':'Pinheiros|Vila Madalena|Liberdade|Bela Vista|Moema','Rio de Janeiro':'Copacabana|Ipanema|Botafogo|Lapa|Santa Teresa'},
 IN:{Mumbai:'Bandra|Colaba|Andheri|Juhu|Dadar|Fort','New Delhi':'Hauz Khas|Connaught Place|Chanakyapuri|Lodhi Colony',Bengaluru:'Indiranagar|Koramangala|Jayanagar|Whitefield|Malleshwaram'},
 CN:{Shanghai:'Xuhui|Jing’an|Pudong|Huangpu|Hongkou',Beijing:'Chaoyang|Dongcheng|Haidian|Xicheng|Sanlitun'},
 TW:{Taipei:'Xinyi|Da’an|Wanhua|Shilin|Zhongshan'},TH:{Bangkok:'Thonglor|Ari|Silom|Bang Rak|Phra Nakhon'},
 PH:{Manila:'Intramuros|Malate|Ermita|Binondo|Sampaloc'},SG:{Singapore:'Tiong Bahru|Kampong Glam|Chinatown|Little India|Katong|Orchard'},
 NL:{Amsterdam:'Jordaan|De Pijp|Oud-West|Centrum|Noord'},IE:{Dublin:'Portobello|Smithfield|Rathmines|Stoneybatter|The Liberties'}
};
const neighborhoods=['City center','Quiet residential streets','Old town','Arts district','University quarter','Market district','Waterfront','Outer suburbs','Beyond the city','Rural outskirts'];
export function districtNames(a){
 const key=countryInfo(a.country)?.[0],choices=districts[key]||{};
 const city=Object.keys(choices).find(k=>fold(k)===fold(a.city));
 return [...(city?choices[city].split('|'):[]),...neighborhoods];
}
export function lookupNames(q,options,input){
 const text=fold(input);
 if(!text)return options;
 const rank=t=>t===text?0:t.startsWith(text)?1:t.includes(text)?2:3;
 return options.map(label=>{
    let score=rank(fold(label));
    if(q==='country'||q==='earth'){
      const row=countryInfo(label);
      if(row)score=Math.min(score,rank(fold(row[0])),row[4]?rank(fold(row[4])):3);
    }
    return {score,label};
 }).filter(it=>it.score<3).sort((a,b)=>a.score-b.score).map(it=>it.label);
}
// Fictional, balanced price tiers, never presented as a live exchange rate.
const money={
 JPY:['¥',400],USD:['$',5],GBP:['£',4],EUR:['€',4],CAD:['C$',6],AUD:['A$',6],CNY:['CN¥',18],KRW:['₩',5000],INR:['₹',180],MXN:['MX$',65],BRL:['R$',15],THB:['฿',75],PHP:['₱',140],TWD:['NT$',90],HKD:['HK$',25],SGD:['S$',5],NZD:['NZ$',6],ZAR:['R',45],CHF:['CHF ',5],IDR:['Rp',25000],VND:['₫',40000],MYR:['RM',10],RUB:['₽',250],TRY:['₺',80],PLN:['zł ',12],DKK:['kr ',30],SEK:['kr ',38],NOK:['kr ',40],AED:['AED ',15],PKR:['Rs ',450],NGN:['₦',2800],ARS:['AR$',3300],COP:['COL$',9000],CLP:['CLP ',2600],UAH:['₴',110]
};
export const modernWorld=p=>p==='modern'||p==='arcane';
// The simulation prices items in common units. A wallet may contain a fraction
// of a unit so that the player can choose any whole local amount, e.g. ¥725.
export function moneyInfo(cfg){
 const modern=modernWorld(cfg.preset);
 const iso=modern&&countryInfo(cfg.atlas?.country||cfg.answers?.country)?.[2];
 if(!iso)return {code:modern?'credits':'gold',sign:'',factor:1};
 const [sign,factor]=money[iso]||[iso+' ',5];
 return {code:iso,sign,factor};
}
export const localAmount=(cfg,units)=>Math.round(units*moneyInfo(cfg).factor);
export function formatMoney(cfg,n){
 const {sign,code}=moneyInfo(cfg);
 const value=localAmount(cfg,n).toLocaleString('en-US');
 return sign?sign+value:value+' '+code;
}
