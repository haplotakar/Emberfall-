"""Rebuild offline suggestions with python -m pip install geonamescache==3.0.0."""
import json
from collections import defaultdict
from pathlib import Path
import geonamescache
base = Path(geonamescache.__file__).parent / 'data'
countries = json.loads((base / 'countries.json').read_text())
cities = json.loads((base / 'cities15000.json').read_text())
regions = defaultdict(list)
for city in sorted(cities.values(), key=lambda v: -v["population"]):
    cc = city["countrycode"]
    name = city["name"]
    if cc == "US" and name in {"Queens","Brooklyn","Manhattan","The Bronx","Staten Island","Bronx"}:
        continue
    if len(name) < 40 and not name.startswith('City of '):
        regions[cc].append(name)

# Shortcuts for a mix of urban and smaller places. The search accepts free text too.
picks = {
 "TK":"Fakaofo|Atafu|Nukunonu",
 "JP":"Tokyo|Osaka|Kyoto|Yokohama|Sapporo|Fukuoka|Nagoya|Kobe|Hiroshima|Nara|Naha|Sendai|Kanazawa|Kamakura|Hakodate|Matsumoto|Nagasaki|Otaru|Karuizawa|Hakone",
 "US":"New York City|Los Angeles|Chicago|Seattle|San Francisco|Boston|Austin|Miami|Portland|Denver|Atlanta|Honolulu|Las Vegas|San Diego|New Orleans|Nashville|Philadelphia|Washington, D.C.|Houston|Detroit|Minneapolis|San Jose|Kansas City|Milwaukee|St. Louis|Columbus|Pittsburgh|Anchorage|Raleigh|Salem|Dallas",
 "KR":"Seoul|Busan|Incheon|Jeju City|Daegu|Daejeon|Gwangju|Suwon",
 "GB":"London|Manchester|Edinburgh|Birmingham|Liverpool|Glasgow|Cardiff|Belfast|Oxford|Cambridge|Brighton|York",
 "CA":"Toronto|Vancouver|Montréal|Ottawa|Calgary|Québec|Victoria|Halifax|Edmonton",
 "AU":"Sydney|Melbourne|Brisbane|Perth|Adelaide|Canberra|Hobart|Darwin",
 "IT":"Rome|Venice|Florence|Milan|Naples|Turin|Bologna|Verona|Genoa",
 "IN":"Mumbai|New Delhi|Bengaluru|Chennai|Kolkata|Hyderabad|Pune|Jaipur|Kochi",
 "CN":"Shanghai|Beijing|Shenzhen|Chengdu|Guangzhou|Hangzhou|Suzhou|Xi’an",
 "TW":"Taipei|Kaohsiung|Taichung|Tainan",
 "UA":"Kyiv|Lviv|Odesa|Kharkiv|Dnipro",
 "TH":"Bangkok|Chiang Mai|Phuket|Pattaya|Chiang Rai",
 "ES":"Madrid|Barcelona|Seville|Valencia|Bilbao|Granada",
 "PH":"Manila|Quezon City|Cebu City|Davao City|Baguio|Makati",
 "FR":"Paris|Lyon|Nice|Marseille|Strasbourg|Toulouse|Bordeaux|Lille",
 "MX":"Mexico City|Guadalajara|Monterrey|Puebla|Mérida|Cancún|Oaxaca",
 "DE":"Berlin|Hamburg|Munich|Cologne|Frankfurt am Main|Dresden|Leipzig"
}
priority=list('JP US KR GB CA AU FR DE IT ES MX BR IN CN TW TH PH NZ IE NL SE VN ID SG'.split())
labels={'US':'United States','KR':'South Korea','GB':'United Kingdom','TW':'Taiwan','TR':'Türkiye','CD':'DR Congo','CG':'Republic of the Congo','CZ':'Czechia','MK':'North Macedonia','SZ':'Eswatini','CI':'Côte d’Ivoire','PS':'Palestine','TL':'Timor-Leste','AX':'Åland Islands'}
extra={'US':'USA America U.S. United States of America','GB':'UK Britain England Scotland Wales Northern Ireland','JP':'日本 Nippon Nihon','KR':'대한민국 Korea','CZ':'Czech Republic','TR':'Turkey','VN':'Viet Nam','CI':'Ivory Coast','DE':'Deutschland','BR':'Brasil','ES':'España','CN':'中国','HK':'香港','TW':'台灣','MX':'México'}
entries=[]
for k,c in sorted(countries.items(),key=lambda x:(priority.index(x[0]) if x[0] in priority else 999,labels.get(x[0],x[1]['name']))):
    if k in ['AN','CS','YU'] or not c['population'] or not c['currencycode']:
        continue
    leading=picks.get(k,'').split('|')
    if c['capital'] and k not in ('US','JP','KR','CN','CA','AU','TW','IN','UA'):
        leading+=[c['capital']]
    n={'US':180,'JP':110,'CN':64,'IN':60,'GB':56,'BR':50,'CA':48,'FR':46,'AU':43,'DE':41,'ES':38,'IT':38,'KR':33}.get(k,22)
    names=list(dict.fromkeys(filter(None,leading+regions[k])))[:n]
    if not names:
        continue
    currency={'HR':'EUR','BG':'EUR','CU':'CUP','VE':'VES','SL':'SLE','ST':'STN','BY':'BYN','MR':'MRU','ZW':'ZWG','CW':'XCG','SX':'XCG','SS':'SSP','ZM':'ZMW'}.get(k,c['currencycode'])
    entries.append([k, labels.get(k,c["name"]), currency, '|'.join(names), extra.get(k,'')])
f=Path(__file__).resolve().parents[1]/'dist'/'places.js'
f.write_text('// Selected, edited names from GeoNames, CC BY 4.0. See notices/geonames.txt.\nexport const places=[\n'+',\n'.join(json.dumps(d,ensure_ascii=False,separators=(',',':')) for d in entries)+'\n];\n')
print(len(entries),'countries and territories',sum(1+x[3].count('|') for x in entries),'city suggestions',f.stat().st_size,'bytes')
print('Omitted', sorted(set(countries)-{r[0] for r in entries}))
