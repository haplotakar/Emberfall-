// Streets are drawn around the same blocks used for travel. Scenery is
// deterministic for each block, independent of the order of the saved sites.
import {diceFor} from './names.js';

export const unit=120,width=13*unit,height=11*unit;
const palettes={
 city:['#dddbc4','#b9d8aa','#7bad85','#75baba','#a6cfd3','#c2765f','#e89a73','#617d83','#9bb5b6','#fff6dd','#d9b88e','#59888a'],
 realm:['#ebd2a2','#c8ce8e','#86a170','#6fafaf','#8ec6b8','#935246','#cf7861','#687a8f','#93a4b7','#f8e6bb','#ca9861','#70877b'],
 dusk:['#b2afca','#94b7a4','#618e90','#648eaf','#90c0d2','#925e81','#e699a4','#525a87','#908aba','#e4daf0','#cfacb7','#526883'],
 campus:['#ecdecb','#c8dca5','#7bb38b','#79c2d2','#acd9e0','#ba6b65','#f19880','#5e8296','#95bdd4','#fff9e8','#dab993','#6c969b']
};
const path=(d,c,w,other='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+other+'/>';
const rect=(x,y,w,h,c,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const spot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const group=(x,y,content)=>'<g transform="translate('+x+' '+y+')">'+content+'</g>';
const tile=(name,content)=>'<g id="ef-'+name+'">'+content+'</g>';
const use=(name,x=0,y=0)=>'<use href="#ef-'+name+'" x="'+x+'" y="'+y+'"/>';
const px=v=>Math.round(v*unit);
function library(theme){
 const [,leaf,wood,sea,foam,sun,light,ink,frost,street,curb,deep]=palettes[theme];
 function house(w,h,roof,ridge){
   const left=-w/2,top=-h/2;
   return rect(left+6,top+8,w,h,'#503a4533')+rect(left,top+4,w,h,'#f3dbb3')+
     rect(left,top,w,h,roof)+
     '<path d="M'+left+' '+top+'h'+w+'l-9 '+h/2+'h-'+(w-18)+'Z" fill="'+ridge+'"/>'+
     path('M'+(left+9)+' 0h'+(w-18),street,1.5)+rect(left+7,top+3,6,7,ink,1);
 }
 const tree=(a,b)=>spot(2,5,12,'#33473a35')+spot(0,0,12,a)+spot(-3,-4,8,b)+spot(-6,-6,3,'#fffdd65a');
 return tile('oak',tree(wood,leaf))+tile('pine',tree(deep,wood))+
   tile('bloom',tree(theme==='realm'?'#d98954':'#d79195',theme==='realm'?'#f3b561':'#f6bec1'))+
   tile('red',house(34,25,sun,light))+tile('blue',house(42,31,ink,frost))+
   tile('long',house(26,52,ink,frost))+tile('hall',house(62,44,sun,light))+
   tile('garden',rect(-52,-52,104,104,leaf,18)+path('M-50 30Q-5 25 -8-6T10-51',street,6)+
     spot(17,12,23,sea)+spot(13,8,14,foam)+use('oak',-27,-25)+use('pine',-10,-35)+use('bloom',-38,-14)+use('bloom',34,-30)+use('oak',-28,11)+use('pine',-31,37)+use('oak',28,32))+
   tile('castle',rect(-46,-39,92,78,curb)+rect(-40,-33,80,66,street)+use('hall')+
     [[-38,-32],[-38,32],[38,-32],[38,32]].map(([x,y])=>spot(x,y+4,13,'#745b4e55')+spot(x,y,13,ink)+spot(x-3,y-2,9,frost)+spot(x-4,y-4,3,street)).join(''))+
   tile('court',rect(-51,-51,102,102,leaf,13)+rect(-42,-26,84,52,light,20)+
     path('M-18-20h36a20 20 0 0 1 0 40h-36a20 20 0 0 1 0-40Z',street,2)+
     rect(-24,-14,48,28,wood,1)+path('M0-14v28',street,2)+use('pine',-33,-38)+use('bloom',24,38));
}
function avenues(theme){
 const [,,wood,sea,foam,,,,,street,curb]=palettes[theme];
 let roads='',river='',bridges='',pathway='';
 for(let i=0;i<=12;i++){
   if(i===3&&!['campus'].includes(theme))continue;
   roads+='M'+px(i+.5)+' 0v'+height;
 }
 for(let j=0;j<=10;j++)roads+='M0 '+px(j+.5)+'h'+width;
 if(theme!=='campus'){
    // A narrow river winds between the two central districts.
    const x=px(3.5);
    let line='M'+x+' -60';
    for(let j=0;j<=11;j++)line+='q'+(j%2?21:-21)+' 60 0 120';
    river=path(line,wood,50)+path(line,foam,42)+path(line,sea,33)+path(line,foam,2,'stroke-dasharray="8 27"');
    for(let j=0;j<=10;j++){
      const y=px(j+.5);
      bridges+=group(x,y,rect(-29,-12,58,24,curb,2)+rect(-29,-8,58,16,street,1)+path('M-31-10h62M-31 10h62','#976951',2));
    }
    pathway=path('M'+(x+29)+' 0v'+height,street,6);
 }
 const main='M0 '+px(2.5)+'h'+width+'M'+px(5.5)+' 0v'+height;
 return path(roads,curb,15)+path(roads,street,12)+path(main,curb,25)+path(main,street,22)+
  path(main,curb,2,'stroke-dasharray="10 13"')+river+pathway+bridges;
}
function block(x,y,seed,theme,kind){
 const rng=diceFor(seed+'-'+x+'-'+y);
 const park=kind==='park'||!kind&&rng()<(theme==='realm'?.29:.16);
 const plaza=kind==='landmark'||kind==='work'||kind==='veil';
 if(park)return use('garden');
 if(theme==='campus'&&kind==='gym')return use('court');
 if(plaza&&theme==='realm')return use('castle');
 const lots=plaza?[['hall',0,-12],['blue',-14,30]]:rng()<.45?
   [['red',-25,-27],['long',24,-12],['blue',-18,21]]:[['blue',-15,-27],['red',29,23],['red',-22,22]];
 let fill=lots.map(([name,a,b])=>use(name,a,b)).join('');
 for(const [dx,dy] of [[-38,-36],[36,-31],[-34,33],[35,37],[-35,1],[26,0]]){
   if(rng()>.28)fill+=use(rng()<.22?'bloom':rng()<.4?'pine':'oak',dx,dy);
 }
 return fill;
}
export function streetArt(model){
 const {seed,theme}=model,palette=palettes[theme];
 const occupied=new Map(model.pins.map(p=>[p.x+','+p.y,p.kind]));
 let blocks='';
 for(let i=0;i<14;i++)for(let j=0;j<12;j++){
   const kind=occupied.get(i+','+j);
   const content=block(i,j,seed,theme,kind);
   blocks+=group(px(i),px(j),content);
 }
 return '<svg class="atlasBase" aria-hidden="true" width="100%" height="100%" viewBox="0 0 '+width+' '+height+'">'+
    '<defs>'+library(theme)+'</defs>'+rect(0,0,width,height,palette[0])+blocks+avenues(theme)+'</svg>';
}
// Follow a block boundary at each turn. Both vertical sides of the river
// have roads. Cross the water only on a bridge.
export function routePath(a,b,theme='city'){
 if(!a||!b||a.x===b.x&&a.y===b.y)return '';
 const ox=px(a.x),oy=px(a.y),tx=px(b.x),ty=px(b.y);
 const y=oy+(b.y>=a.y?1:-1)*unit/2;
 let x=tx+(b.x>a.x?-1:1)*unit/2;
 if(x===px(3.5)&&theme!=='campus')x=px(b.x===4?4.5:2.5);
 return 'M'+ox+' '+oy+'V'+y+'H'+x+'V'+ty+'H'+tx;
}
