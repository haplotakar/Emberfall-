import {$,btn,choice,icon,esc,panel} from './ui.js';
import {network,castName,edge,mapCategories} from './relationship-map.js';
import {dressed} from './wardrobe.js';
import {portrait} from './screen.js';
import {townOf} from './locality.js';
import {populationIn} from './population.js';
import {knownToPlayer} from './connections.js';
const card=id=>id==='player'?'player':'who:'+id;
const link=(id,view='story',filter='all',page=0,other='')=>['network',id,view,filter,page,other].join(':');
const point=(i,n)=>{
 const theta=2*Math.PI*i/n;
 return {x:(50+38*Math.sin(theta)).toFixed(2),y:(50-37*Math.cos(theta)).toFixed(2)};
};
function diagram(s,m,view){
 return connectionWheel(m,{
   nameOf:id=>castName(s,id),face:id=>portrait(dressed(s,id)),
   actionFor:e=>e.id===m.focus?card(e.id):link(m.focus,view,m.filter,m.page,e.id),
   turn:n=>link(m.focus,view,m.filter,n)
 });
}
export function connectionWheel(m,{nameOf,face,actionFor,turn}){
 const cells=m.visible.map((e,i)=>({...e,...point(i,m.visible.length)}));
 const line=(a,b,kind,secondary)=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" class="netStroke tone-'+kind+(secondary?' peer':'')+'"/>';
 const center={x:50,y:50,id:m.focus,kind:'center',label:m.focus==='player'?'You':'In focus'};
 const map=cells.map(e=>line(center,e,e.kind,false)).join('');
 const cross=m.between.map(({from,to,kind})=>{
   if(Math.abs(from-to)*2!==cells.length)return line(cells[from],cells[to],kind,true);
   const a=cells[from],b=cells[to],cx=50+(a.y-50)*.84,cy=50-(a.x-50)*.84;
   return '<path d="M'+a.x+' '+a.y+' Q'+cx+' '+cy+' '+b.x+' '+b.y+'" fill="none" class="netStroke peer tone-'+kind+'"/>';
 }).join('');
 const nodes=[center,...cells].map((e,i)=>{
   const name=nameOf(e.id),action=actionFor(e),title=i?name+' · '+e.label:'Open '+name;
   return '<button type="button" class="netPerson tone-'+e.kind+'" data-act="'+esc(action)+'" aria-label="'+esc(title)+'" style="left:'+e.x+'%;top:'+e.y+'%">'+
      face(e.id)+'<b>'+esc(name.split(/\s+/)[0])+'</b><small>'+esc(e.label)+'</small></button>';
 }).join('');
 const pages=m.pages<=1?'':'<div class="netPages">'+
   btn(turn(m.page-1),'Previous','back','',!m.page?'disabled':'')+
   '<small>'+(m.page+1)+' of '+m.pages+'</small>'+btn(turn(m.page+1),'Next','chev','',m.page+1===m.pages?'disabled':'')+'</div>';
 return '<div class="netWheel"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
    '<circle cx="50" cy="50" r="37.5" class="orbit"/><circle cx="50" cy="50" r="22" class="orbit"/>'+cross+map+'</svg>'+nodes+'</div>'+pages;
}
function detail(s,m,view,other){
 const from=m.focus,name=castName(s,other.id),anchor=castName(s,from),director=view==='director';
 const back=link(from,view,m.filter,m.page);
 const hidden=director&&(!other.known||other.quiet);
 const e=other.id==='player'?from:other.id,me=[from,other.id].includes('player');
 const nodes=[from,other.id].map(id=>'<div>'+portrait(dressed(s,id),'large')+'<b>'+esc(castName(s,id))+'</b></div>');
 const tags=other.tags.map(tag=>'<span class="netKey tone-'+tag+'">'+esc(mapCategories[tag])+'</span>').join('');
 const title=anchor+' · '+name;
 const pair='<div class="netDetail tone-'+other.kind+'">'+nodes[0]+icon('network',28)+nodes[1]+'</div>';
 const matching=other.tags.includes('family')&&other.id==='player'?edge(s,other.id,from,director):null;
 const subtitle=matching?anchor+' · '+matching.label:name+' · '+other.label;
 panel('Connection',pair+'<section class="netSummary"><small>'+esc(title)+'</small><h3>'+esc(subtitle)+'</h3>'+
    '<div class="netKeys">'+tags+'</div>'+other.notes.map(note=>'<small>'+esc(note)+'</small>').join('')+
    (director?'<small class="directorNote">Director view'+(hidden?' · Private to this story':'')+'</small>':'')+'</section>'+
    choice(link(other.id,view),'Center on '+name,'Explore their connections.','network',icon('chev',16))+
    choice(card(other.id),other.id==='player'?'Your character':'View character',name,'user',icon('chev',16))+
    (me&&knownToPlayer(s.people[e])?choice('background:'+e,'Shared past','History with '+castName(s,e)+' from before Day 1.','hourglass',icon('chev',16)):''),
    btn(back,'Back to map','back','secondary'),back);
}
export function showNetwork(s,key){
 const [,id,mode,category,index,selected]=key.split(':'),director=mode==='director',view=director?'director':'story';
 const m=network(s,id,director,category,+index);
 const other=m.visible.find(x=>x.id===selected);
 if(other)return detail(s,m,view,other);
 const {focus}=m,name=castName(s,focus);
 const parent=focus==='player'?'characters':link('player',view);
 const header='<div class="netTop"><div><small>'+esc(director?'Director view · Includes private ties':'Your view')+'</small><h3>'+esc(name)+'</h3></div>'+
    (focus!=='player'?btn(link('player',view),'Me','user','secondary'):'')+'</div>';
 const search='<input class="searchbox" id="mapSearch" type="search" placeholder="Find a person to center on" aria-label="Find a person" autocomplete="off">'+
    '<div class="netResults" hidden></div>';
 const filters='<div class="netFilters" role="group" aria-label="Relationship filters">'+Object.entries(m.categories).map(([k,v])=>
   btn(link(focus,view,k),v,'','tone-'+k,'aria-pressed="'+(m.filter===k)+'"')).join('')+'</div>';
 const row=e=>choice(link(focus,view,m.filter,m.page,e.id),castName(s,e.id),e.label+(e.quiet?' · Private':''),'',portrait(dressed(s,e.id)),'netRow tone-'+e.kind);
 const empty='<div class="netEmpty">'+portrait(dressed(s,focus),'large')+'<b>No connections here yet</b><small>Meet someone or add a character to this story.</small></div>';
 const content=m.visible.length?filters+diagram(s,m,view)+
    '<small>Tap a portrait to explore. Dotted lines connect people around the center.</small>'+
    '<div class="netRows">'+m.visible.map(row).join('')+'</div>':empty;
 const switcher=director?btn(link(focus,'story'),'Return to my view','eye','secondary'):
   btn(link(focus,'director'),'Reveal private ties','lock','secondary');
 const wider=director&&s.config.atlas&&(focus==='player'||populationIn(s,townOf(s.config,s.config.cast[focus])))?
   choice(focus==='player'?'townMap:directory':'townMap:cast:'+focus,'Town connections',
     focus==='player'?'Follow friends of friends and off-screen introductions.':'See who '+name+' knows outside the cast.','network',icon('chev',16)):'';
 panel('Relationship map',header+search+'<section id="mapBody">'+wider+content+'</section>',
   switcher+btn('characters','Cast','group','primary'),parent);
 const box=$('#mapSearch'),results=$('.netResults');
 const selectedFilter=$('.netFilters [aria-pressed=true]');
 if(selectedFilter)selectedFilter.parentElement.scrollLeft=Math.max(0,selectedFilter.offsetLeft-25);
 box.oninput=()=>{
    const q=box.value.normalize('NFKC').toLowerCase().trim();
    results.hidden=!q;$('#mapBody').hidden=!!q;
    if(!q){results.replaceChildren();return;}
    const available=m.all.filter(id=>{
      const c=id==='player'?s.config.player:s.config.cast[id];
      return (castName(s,id)+' '+(c.role||'')).normalize('NFKC').toLowerCase().includes(q);
    });
    results.innerHTML=available.map(id=>choice(link(id,view),castName(s,id),id==='player'?'Your character':s.config.cast[id].role,'',portrait(dressed(s,id)))).join('')||
      '<small>No matches in this view.</small>';
 };
}
