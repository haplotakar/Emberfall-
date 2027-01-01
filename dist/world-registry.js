// Active cast and location registry shared by configuration and simulation.
// Keep these initial values independent of the modules that consume them.
export const spots = {
  tavern: {name:'Riverside Tavern', aliases:/\b(tavern|bar|inn|pub)\b/i, scene:'Logs settle in the hearth. A line of wet boots steams beside it, and the air smells of baked apples and peat.'},
  market: {name:'Market Square', aliases:/\b(market(?:place)?|square|bazaar|shops?)\b/i, scene:'Blue awnings stretch between the crooked houses. A money changer’s sign creaks above a long row of stalls.'},
  docks: {name:'Moonlit Docks', aliases:/\b(docks?|harbou?r|piers?|quay|wharf|river(?:bank)?|boats?|skiff)\b/i, scene:'The river tugs at the mooring lines. Beside a blue skiff, a little brass-bound box is wedged between the pilings.'}
};
export const cast = {
  elara: {name:'Elara', role:'Tavern keeper', age:30, voice:'Dry wit, direct, observant. Treats her late father’s tavern as a home for anyone who needs one. Slow to trust.', 
    schedule:[[0,null,'Asleep'],[420,'market','Choosing fruit'],[540,'tavern','Baking bread'],[720,'tavern','Serving lunch'],[1020,'tavern','Tending the bar'],[1380,'tavern','Closing up']]},
  marcus:{name:'Marcus',role:'Town guard',age:34, voice:'Wry, steady and kind. Keeps his word, values evidence and notices small details. Enjoys awful jokes.',
    schedule:[[0,null,'Off duty'],[360,'docks','Checking cargo'],[660,'market','Walking the beat'],[1080,'tavern','Off duty'],[1215,'docks','On patrol'],[1380,null,'Off duty']]},
  nia:{name:'Nia',role:'River courier',age:26,voice:'Quick, daring, playful. Knows the river better than the streets. Wants to own a boat one day.',
    schedule:[[0,null,'Asleep'],[480,'market','Taking deliveries'],[840,'docks','Unloading cargo'],[1230,'market','Collecting orders'],[1320,'tavern','Warming up'],[1410,null,'Asleep']]},
  darius:{name:'Darius',role:'Moneylender',age:48,voice:'Precise and calculating, always civil. Has a weakness for flattery. Protects his reputation.',
    schedule:[[0,null,'At home'],[540,'market','Keeping accounts'],[1200,'tavern','Making a call'],[1260,'market','Balancing the books'],[1380,null,'At home']]}
};
export const ids = Object.keys(cast);
