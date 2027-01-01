import {city,saved,a,b} from './decision-scene.mjs';
import {applyConnection,worldKey} from '../dist/cast-links.js';
export function connect(s,i,j,kind,extra={}){
 const stable=k=>worldKey(k,s.config.cast[k]);
 return applyConnection(s,{from:stable(i),to:stable(j),kind,shared:'',knows:'',knownBy:'',quiet:false,...extra});
}
export function circle(){
 let s=city({target:1000,seed:537,count:9,relation:'partner'});
 s.config.player.gender='Male';s.name=s.config.player.name='Ren';s.config.player.portrait='anowmarcus';
 const faces=['anowelara','anownia','anowdarius','amagicelara','aelara','ania','adarius','amarcus','ribbon'];
 for(const [i,name] of ['Kaede','Faye','Jin','Nao','Sora','Hana','Daichi','Ken','Liora'].entries()){
   const c=s.config.cast['guest'+i];c.portrait=faces[i];c.name=name;
 }
 const relation=(i,rel)=>{s.config.cast['guest'+i].relation=s.people['guest'+i].relation=rel;};
 relation(2,'rival');s.people.guest2.trust=24;
 relation(3,'family');s.config.cast.guest3.playerFamily='Sister';
 relation(8,'stranger');delete s.people.guest8.introduced;delete s.people.guest8.number;s.config.cast.guest8.sharedNumber=false;
 s.config.cast.guest4.resides=true;
 s=connect(s,a,b,'childhood',{knows:'Never show my secret.'});
 s=connect(s,b,'guest3','coworkers');
 s=connect(s,'guest3','guest4','neighbors');
 s=connect(s,'guest2','guest4','dating',{quiet:true});
 s=connect(s,b,'guest8','siblings');
 return saved(s);
}
