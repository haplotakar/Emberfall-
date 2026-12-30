// IndexedDB stores one structured clone for the rewind stack. Preserve
// object identity across snapshots to store each immutable history page
// just once. This encoding is internal. Live scenes, old checkpoints,
// JSON backups and branches always see ordinary arrays of strings.
function mapPages(point,transform){
 const people={...point.people};
 for(const [id,p] of Object.entries(people)){
    const d=p.life?.decisions;
    if(!d?.pages?.length)continue;
    const pages=d.pages.map(page=>transform(page,id));
    people[id]={...p,life:{...p.life,decisions:{...d,pages}}};
 }
 const result={...point,people};
 const share=(pop,town)=>({...pop,pages:pop.pages.map(page=>transform(page,'population.'+town))});
 if(point.population)result.population=share(point.population,'local');
 if(point.townPopulations)result.townPopulations=Object.fromEntries(Object.entries(point.townPopulations).map(([town,pop])=>[town,share(pop,town)]));
 return result;
}
const content=page=>typeof page==='string'?page:page.data;
export function rewindStack(prior,earlier=[]){
 const dictionaries=new Map();
 const share=(page,id)=>{
   if(!dictionaries.has(id))dictionaries.set(id,new Map());
   const index=dictionaries.get(id),data=content(page);
   if(!index.has(data))index.set(data,typeof page==='string'?{data}:page);
   return index.get(data);
 };
 return [prior,...earlier.slice(0,11)].map(snapshot=>mapPages(snapshot,share));
}
export function readStack(stack){
 return stack.map(snapshot=>mapPages(snapshot,content));
}
