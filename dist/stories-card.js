// Small view helpers shared between creating a world and playing in it.
import {btn,ib,icon,esc,opts,arr} from './ui.js';
import {arts,moods} from './anime-cast.js';
import {themes} from './anime-stories.js';
import {tones,tropes} from './anime-genres.js';
export {btn,ib,icon,esc,arr};
export const hint=text=>'<small>'+esc(text)+'</small>';
export const heading=(text,sub='')=>'<h2>'+esc(text)+'</h2>'+(sub?hint(sub):'');
export const confirm=(act,label,key='check')=>btn(act,label,key,'primary');
export const pick=(name,label,obj,val)=>'<label>'+esc(label)+'<select data-set="'+esc(name)+'">'+opts(obj,val)+'</select></label>';
export const textBox=(name,label,value,suggest='',max=32)=>'<label>'+esc(label)+'<input maxlength="'+max+'" data-set="'+esc(name)+'" value="'+esc(value)+'" placeholder="'+esc(suggest)+'" autocomplete="off"></label>';
export const options=(obj,cond)=>Object.fromEntries(Object.entries(obj).filter(([key])=>cond(key)));
export const tile=(act,content,cls='',on=false,label='')=>'<button type="button" data-act="'+esc(act)+'" class="'+cls+'"'+
 (on===null?'':' aria-pressed="'+!!on+'"')+(label?' aria-label="'+esc(label)+'"':'')+'>'+content+'</button>';
export const row=(act,title,detail='',key='',extra='',on=null,cls='')=>tile(act,
 extra+(key?icon(key,20):'')+'<span><b>'+esc(title)+'</b>'+(detail?hint(detail):'')+'</span>'+icon(on?'check':'chev',16),'row '+cls,on);
export const face=(n,size='')=>'<span class="face '+(n>=16?'party ':'')+size+'" role="img" aria-label="'+esc(arts[n])+'" style="background-position:'+
  (n%4*100/3)+'% '+(Math.floor(n%16/4)*100/3)+'%"></span>';
export const backdrop=n=>'<span class="illustration" aria-hidden="true" style="background-position:'+(n%3*50)+'% '+(Math.floor(n/3)*50)+'%"></span>';
export const personRow=(act,c,detail='',on=null)=>row(act,c.name,[c.age,moods[c.mood][0],detail].filter(Boolean).join(' · '),'',face(c.face),on);
export const summary=d=>[...d.genres.map(k=>themes[k]),...d.tropes.map(k=>tropes[k][0]),tones[d.tone][0]].join(' · ');
export const step=(n,label)=>'<div class="step"><span>Part '+n+' of 5</span>'+Array.from({length:5},(_,i)=>'<i class="'+(n>i?'on':'')+'"></i>').join('')+'</div><h2>'+esc(label)+'</h2>';
export const grid=items=>'<div class="grid">'+items+'</div>';
export const cards=(list,render)=>Object.entries(list).map(([k,v],n)=>render(k,v,n)).join('');
export const chips=(list,action,chosen,cls='')=>'<div class="wrap '+cls+'">'+cards(list,(key,v)=>{
 const picked=Array.isArray(chosen)?chosen.includes(key):chosen===key;
 return tile(action+':'+key,esc(Array.isArray(v)?v[0]:v)+(picked?icon('check',14):''),'chip',picked);
})+'</div>';
export const nextStep=(label,action='next')=>confirm(action,label,'chev');
