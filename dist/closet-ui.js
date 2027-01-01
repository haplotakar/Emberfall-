import {$,btn,icon,choice,esc,field,area,sel,toggle,panel,readFields,toast} from './ui.js';
import {setupDrawing,drawingOptions} from './illustrate.js';
import {preferredArt} from './art-direction.js';
import {outfitPrompt} from './wardrobe-art.js';
import {avatarFile,portraitKeys} from './settings.js';
import {present} from './world.js';
import {formatMoney} from './regions.js';
import {manualChange,purchase} from './clothing.js';
import {outfits,makeOutfit,addOutfit,occasions,priceFor,automatic,wearLimit,wornKey,remainingChanges,atShop,rack,outfitIdeas,outfitFeatureText,replacePerson} from './wardrobe.js';
const b=(a,label,key='',style='secondary',attr='')=>btn('closet:'+a,label,key,style,attr);
const minor=t=>'<small>'+esc(t)+'</small>';
const outfitIcon=item=>{
 const paths={
   daily:'M8 4 4 6l-3 6 4 2 1-2v9h12v-9l1 2 4-2-3-6-4-2Q12 11 8 4ZM8 4q4 3 8 0',
   sleep:'M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10ZM17 3v6M14 6h6M21 10v3M19.5 11.5h3',
   swim:'M2 17q2-3 5 0t5 0 5 0 5 0M2 21q2-3 5 0t5 0 5 0 5 0M5 12a7 7 0 0 1 14 0M12 2v1M3 4l1 1M20 5l1-1',
   work:'M8 7V4q0-1 1-1h6q1 0 1 1v3M3 7h18v13H3zM3 11q9 4 18 0M12 12v3',
   sport:'M4 8v8m3-10v12m10-12v12m3-10v8M1 12h22',
   formal:'M8 3H5l-2 4 4 2 2-2-2 5-3 8q8 3 16 0l-3-8-2-5 2 2 4-2-2-4h-3l-4 5zM8 12h8',
   date:'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z',
   adventure:'m2 19 6-11 3 5 4-9 7 15zM12 10l3 2 3-2',
   rain:'M2 13a10 10 0 0 1 20 0Q17 10 12 13 7 10 2 13ZM12 13v6q0 4 4 1M12 2v1',
   winter:'M12 2v20m-9-5L21 7M3 7l18 10M9 4l3 3 3-3m-6 16 3-3 3 3',
   festival:'M5 7h14l-2-4H7zM5 7v10h14V7M8 17v3h8v-3M12 20v3M9 10l3 4 3-4'
 };
 const colors={daily:'#a0c9e7',sleep:'#c0a1f1',swim:'#66d7cf',date:'#f790ab',work:'#d5bb98',adventure:'#a7c896'};
 const kind=item?.kind||'daily';
 return '<span class="face large folded" style="color:'+(colors[kind]||'#eaca8d')+'"><svg width="36" height="36" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[kind]||paths.daily)+'"/></svg></span>';
};
const preview=c=>{
 const key=c?.portrait;
 return key?'<span class="face large"><img alt="" src="'+esc(portraitKeys.includes(key)?avatarFile(key):key)+'"></span>':outfitIcon(c);
};
const previewCard=item=>item.illustration?'<img class="outfitFull" alt="'+esc(item.name)+'" src="'+esc(item.illustration)+'">':'';
let view=null;
export function closet(cfg,id,options){
 view={cfg,id,...options};
 if(options.offer)return edit(null,options.offer,true);
 if(options.outfit)return itemPanel(options.outfit);
 if(options.shop)return shop();
 list();
}
const current=()=>view.id==='player'?view.cfg.player:view.cfg.cast[view.id];
const presentKey=()=>view.s?wornKey(view.s,view.id):'base';
async function save(c){
 const next=replacePerson(view.cfg,view.id,c);
 await view.save(next);view.cfg=next;
}
function list(){
 const c=current(),{s,id}=view,dress=outfits(c),wear=presentKey();
 const auto=automatic(c,id);
 const amount=s?.attire?.[id]?.day===Math.floor((s?.time||0)/1440)?s.attire[id].count:0;
 const item=dress.find(x=>x.key===wear)||dress[0];
 const body='<div class="preview">'+preview(item.portrait?item:c)+'<div>'+minor(c.name+' · Wearing')+'<h3>'+esc(item.name)+'</h3>'+minor((s?amount+' changes today · ':'')+'Daily limit '+wearLimit(c))+'</div></div>'+
   '<div class="pairs">'+b('new','Add outfit','plus','primary')+b('prefs',auto?'Auto · on':'Auto · off','settings')+'</div>'+
   (outfitIdeas(view.cfg,c).length?choice('closet:ideas','Outfit ideas','Pick a look for an occasion, then adjust it.','spark',icon('chev',16)):'')+
   (s&&atShop(s)&&!s.trip&&!s.invite&&(id==='player'||present(s).includes(id))?b('shop','Shop for clothes','bag'):'')+
   minor('Save up to 48 outfits. Chat uses the original portrait and outfit name until you add artwork.')+
   '<div class="closetGrid">'+dress.map(o=>'<button class="outfitTile '+(o.key===wear?'current':'')+'" data-act="closet:item:'+o.key+'">'+
       (o.key==='base'?preview(c):preview(o))+'<strong>'+esc(o.name)+'</strong>'+minor(o.key===wear?'Wearing now':occasions[o.kind])+
       (o.key!=='base'&&!o.portrait?'<span>No art yet</span>':'')+'</button>').join('')+'</div>'+
   (Object.values(c.outfits||{}).some(x=>x.archived)?b('retired','Stored outfits','bag','light'):'');
 panel('Wardrobe',body,b('back','Done','check','primary'),'closet:back');
}
function prefs(){
 const {id}=view,c=current();
 panel('Outfit choices',toggle('automatic',id==='player'?'Choose my clothes automatically':'Let '+c.name+' choose',automatic(c,id),'Uses their schedule and activity. No pictures are generated automatically.')+
   sel('limit','Maximum changes per day',{1:'One',2:'Two',3:'Three',4:'Four',5:'Five'},wearLimit(c))+
   minor('They change only when it fits the occasion. Sleepwear stays at home. Swimwear needs an actual swim and a change afterward. Manual changes count too.')+
   area('features','Features to keep in every look',outfitFeatureText(c),'Face, hairstyle, eyes, height and recognizable details…',1500)+
   minor('Used when describing new outfits. Leave out the previous clothes.'),
   b('savePrefs','Save choices','check','primary'),'closet:list');
}
function shop(){
 const {s,cfg}=view;
 if(!s||!atShop(s))return;
 const stock=rack(cfg,current());view.stock=stock;
 panel('Shop for clothes','<h3>'+esc(current().name)+'</h3>'+minor('Your balance · '+formatMoney(cfg,s.coins))+minor('Preview any outfit before paying with in-game money. A purchase adds clothes only.')+
   b('tailor','Design a custom purchase','edit')+
   stock.map((item,i)=>choice('closet:stock:'+i,item.name,item.detail,'','<strong>'+esc(formatMoney(cfg,priceFor(item.kind)))+'</strong>')).join(''),
   b('list','Back to wardrobe','bag'),'closet:list');
}
function edit(key,item={},purchase=false){
 const {s,cfg}=view;
 view.editing=key;view.buying=purchase;
 panel(purchase?'Review purchase':key?'Edit outfit':'New outfit',minor(current().name)+
   field('outfitName','Outfit name',item.name||'','maxlength=60 placeholder="Rainy morning"')+
   sel('occasion','When does it fit?',occasions,item.kind||'daily')+
   area('outfitInfo','Clothing and accessories',item.detail||'','Color, fabric, layers, shoes, accessories…',620)+
   minor('This saves the description. Generate a picture later from the outfit page.')+
   (purchase&&view.id!=='player'?sel('payer','Who pays?',{player:'You · '+formatMoney(cfg,s.coins),self:current().name+' · '+formatMoney(cfg,s.people[view.id].life.money)},item.payer||'player'):purchase?minor('Available · '+formatMoney(cfg,s.coins)):''),
   b('save',purchase?'Buy outfit':'Save outfit',purchase?'bag':'check','primary'),purchase?'closet:shop':key?'closet:item:'+key:'closet:list');
 if(purchase){
   const select=$('[data-field=occasion]'),pay=$('[data-act="closet:save"]');
   select.onchange=()=>{
     const cost=priceFor(select.value);
     const self=$('[data-field=payer]')?.value==='self';
     const amount=self?s.people[view.id].life.money:s.coins;
     pay.textContent=(amount>=cost?(self?'Confirm · ':'Buy · '):'Need ')+formatMoney(cfg,cost);
     pay.disabled=amount<cost;
   };
   const payer=$('[data-field=payer]');if(payer)payer.onchange=select.onchange;
   select.onchange();
 }
}
function itemPanel(key){
 const {cfg,s,id}=view,c=current(),item=outfits(c,true).find(x=>x.key===key);
 if(!item)return list();
 view.key=key;
 const base=key==='base',worn=presentKey()===key;
 if(!base)setupDrawing({
   label:c.name+' · '+item.name,person:c,
   prompt:options=>outfitPrompt(cfg,c,item,{...options,style:preferredArt()}),
   save:async photo=>{await save(addOutfit(c,{...item,portrait:photo.avatar,illustration:photo.source}));itemPanel(key);},
   back:()=>itemPanel(key)
 });
 const can=s&&!s.trip&&!s.invite&&(id==='player'||present(s).includes(id));
 const use=can&&!worn&&!item.archived&&!!remainingChanges(s,id);
 panel(item.name,(base?previewCard(c):previewCard(item))+
   '<div class="preview">'+preview(base||!item.portrait?c:item)+'<div>'+minor(c.name+' · '+occasions[item.kind])+'<h3>'+esc(worn?'Wearing now':item.name)+'</h3></div></div>'+
   '<p>'+esc(item.detail||'No extra details.')+'</p>'+
   (base?minor('This is the original card portrait. Change it in the character editor.'):item.archived?b('restore','Return to wardrobe','plus'):
   drawingOptions()+b('edit','Edit description','edit','light')+(!worn?b('archive','Store this outfit','bag','light'):'')+
   minor('A saved picture is reused every time. Only use Generate if you want a new one.'))+
   (can&&!remainingChanges(s,id)?minor('Daily change limit reached.'):s&&!can?minor('You can change when you’re together and the journey has ended.'):''),
   use?b('wear','Wear now','check','primary'):b('list','All outfits','bag','primary'),'closet:list');
}
export async function closetAction(a,k){
 const v=view;if(!v)return;
 try{
   const c=current(),item=c.outfits?.[v.key];
   if(a==='back')return v.back();
   if(a==='list')return list();
   if(a==='item')return itemPanel(k);
   if(a==='new')return edit(null);
   if(a==='ideas'){
      v.ideas=outfitIdeas(v.cfg,c);
      return panel('Outfit ideas','<div class="tieStack">'+minor(c.name+' · Edit any suggestion before saving. Pictures are optional.')+
         v.ideas.map((o,i)=>choice('closet:idea:'+i,o.name+' · '+occasions[o.kind],o.detail,'',outfitIcon(o))).join('')+'</div>',
         b('list','Back to wardrobe','bag'),'closet:list');
   }
   if(a==='idea'&&v.ideas?.[+k])return edit(null,v.ideas[+k]);
   if(a==='edit')return edit(v.key,item);
   if(a==='shop')return shop();
   if(a==='tailor')return edit(null,{},true);
   if(a==='stock')return edit(null,v.stock[+k],true);
   if(a==='prefs')return prefs();
   if(a==='wear')return v.change(next=>manualChange(next,v.id,v.key));
   if(a==='retired')return panel('Stored outfits',Object.values(c.outfits).filter(o=>o.archived).map(o=>choice('closet:item:'+o.key,o.name,'Tap to restore','bag',icon('chev',18))).join(''),'','closet:list');
   if(a==='restore'||a==='archive'){
     if(v.key===presentKey())return;
     await save(addOutfit(c,{...item,archived:a==='archive'}));return list();
   }
   const fields={};readFields($('.pbody'),fields);
   if(a==='savePrefs'){
     const features=fields.features===outfitFeatureText({...c,features:''})?'':fields.features;
     await save({...c,changesPerDay:+fields.limit,autoDress:fields.automatic,features});return list();
   }
   if(a==='save'){
     const data={name:fields.outfitName,detail:fields.outfitInfo,kind:fields.occasion,payer:fields.payer};
     const next=makeOutfit(c,data,v.editing);
     if(v.buying)return v.change(state=>purchase(state,v.id,data));
     await save(addOutfit(c,next));return itemPanel(next.key);
   }
 }catch(err){toast(err.message);}
}
