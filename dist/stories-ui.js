import {btn,ib,icon,esc,hint,heading,confirm,row,face} from './stories-card.js';
import {startGame,nextTurn} from './anime-game.js';
import {settings,sets} from './anime-stories.js';
import {dayTime} from './agenda.js';
import {creator} from './stories-creator.js';
import {playScreen} from './stories-play.js';
import {commitStory,openStory,listStories,draft,draftSave} from './anime-store.js';
import {sceneryFile} from './scenery.js';

export async function openReader(host,{exit,extra,story,fresh=false}={}){
 const root=host.attachShadow({mode:'open'});
 const find=q=>root.querySelector(q);
 const link=document.createElement('link');
 const ready=new Promise((resolve,reject)=>{
   link.onload=resolve;
   link.onerror=()=>reject(Error('The story screen could not load. Please reopen the app.'));
 });
 link.rel='stylesheet';link.href='./stories.css';root.append(link);
 const wrap=document.createElement('section');
 wrap.id='shell';root.append(wrap);
 let back='',busy=false,mode='',s=null,depth=0;
 const u={find,extra,home,page,error,play,create,turn,undo,edit,standalone:!exit,
   get current(){return s;},get depth(){return depth;}};
 const maker=creator(u),player=playScreen(u);
 function page(title,body,foot='',prev='',tools='',keep=false,css=''){
   const scroll=keep?find('.scroll')?.scrollTop||0:0;
   back=prev;
   wrap.className=css;
   wrap.innerHTML='<header>'+(back?ib(back,'back','Back'):'<img src="./mark.svg" alt="">')+
     '<h1>'+esc(title)+'</h1>'+tools+'</header><div aria-live="polite" id="error" role="alert" hidden></div>'+
     '<main class="scroll" tabindex="-1">'+body+'</main>'+(foot?'<footer>'+foot+'</footer>':'');
   find('.scroll').scrollTop=scroll;
 }
 function error(e){
   const el=find('#error');
   if(!el)return;
   el.hidden=false;
   el.textContent=e?.message||'That didn’t work. Your last saved turn is safe.';
 }
 function libraryCard(r){
   const world=settings[r.world]?.[0],set=sets[r.set]?.[0];
   return row('open:'+r.id,r.title,[world,set,r.player,dayTime(r.time)].join(' · '),'',
      '<div class="thumb"><img alt="" loading="lazy" src="'+sceneryFile(r.art)+'">'+face(r.face)+'</div>');
 }
 async function home(){
   maker.stop();mode='home';s=null;player.reset();
   if(exit){destroy();return exit();}
   page('Emberfall Stories','<div class="cover"><div><h2>Where will you go?</h2>'+
      hint('Create a world. Be the one who decides what happens next.')+'</div></div><section id="library">'+hint('Opening your stories…')+'</section>',
      '', '',ib('about','help','How to play'),false,'shelf');
   try{
     const [records,saved]=await Promise.all([listStories(),draft()]);
     const library=find('#library');
     if(!library)return;
     library.innerHTML=heading('Your worlds')+
      (saved?row('resume','Continue creating',saved.d?.title||'Unfinished world','bookmark'):'')+
      confirm(saved?'again':'new','New world','plus')+
      (records.length?records.map(libraryCard).join(''):hint('Your first story will appear here.'))+
      '<div class="quiet">'+icon('lock',15)+hint('Offline · Your stories stay on this device')+'</div>';
   }catch(e){error(e);if(!find('#library'))return;find('#library').innerHTML=btn('home','Try again','refresh');}
 }
 function play(){
   mode='play';player.scene();
 }
 function edit(key){
   maker.edit(s,key);mode='creator';
 }
 async function create(d){
   const created=await commitStory(startGame(d,'story-'+crypto.randomUUID()),'create');
   s=created;depth=0;player.reset();play();
 }
 async function open(key){
   const data=await openStory(key);
   const record=(await listStories()).find(r=>r.id===key);
   if(!record||record.revision!==data.revision)throw Error('This story changed. Open it again.');
   s=data;depth=record.history.length;player.reset();play();
 }
 async function turn(action,after=play){
   const candidate=nextTurn(s,action,Math.random,extra?.turn);
   s=await commitStory(candidate);
   depth=Math.min(depth+1,8);mode='play';after();
 }
 async function undo(){
   s=await commitStory(s,'rewind');depth--;player.reset();play();
 }
 async function start(resume){
   const saved=await draft();
   if(!resume&&saved){
     mode='home';
     page('Unfinished world',heading('Finish your earlier world?','Starting another will replace only the unfinished draft.')+
        row('resume','Continue draft',saved.d?.title||'Unfinished world','edit'),
        btn('replace','Replace draft','refresh','danger'),'home');
     return;
   }
   mode='creator';maker.resume(resume?saved:null);
 }
 async function route(key){
   const bits=key.split(':'),[act,value]=bits;
   if(act==='home')return home();
   if(mode==='creator')return maker.action(bits);
   if(act==='load')return open(value);
   if(mode==='play'){
     if(act==='deleteNow'){
       await commitStory(s,'delete');return home();
     }
     return player.action(bits);
   }
   switch(act){
     case 'new':case 'again':return start(false);
     case 'resume':return start(true);
     case 'replace':await draftSave(null);return start(false);
     case 'open':return open(value);
     case 'about':return page('How to play',
       heading('Your story, your choices')+
       '<p>Play as one character. Choose what to say, do or think. Thoughts stay private. Friends can hear you across a classroom.</p>'+
       '<p>Use Travel to explore. People go to lunch, club meetings and other places as the clock moves. Exchange numbers in person before texting.</p>'+
       '<p>Events are optional. Choose Adventure RPG or Hybrid to try challenges with a twenty-sided die.</p>'+
       '<p>Use made-up names. This is a single-player game. The characters use dialogue written for this app. Nobody else is chatting with you.</p>'+
       hint('Saves, drafts and eight turns of rewind stay on this device. Removing the app removes your worlds.'),
       confirm('home','Back to worlds'),'home');
   }
 }
 async function handle(key){
   if(busy||!key)return;
   busy=true;wrap.setAttribute('aria-busy','true');
   const lastError=find('#error');if(lastError)lastError.hidden=true;
   try{await route(key);}
   catch(e){error(e);}
   finally{busy=false;wrap.removeAttribute('aria-busy');}
 }
 root.addEventListener('click',event=>{
   const button=event.target.closest('button[data-act]');
   if(!button||button.disabled)return;
   event.stopPropagation();handle(button.dataset.act);
 });
 root.addEventListener('input',e=>{
   if(mode!=='creator'||!e.target.matches('input[data-set]'))return;
   maker.change(e.target);
 });
 root.addEventListener('change',e=>{
   if(mode!=='creator'||!e.target.matches('select[data-set]'))return;
   maker.change(e.target);
 });
 function tryBack(){
   if(busy)return true;
   if(!back)return false;
   handle(back);return true;
 }
 root.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&tryBack())e.preventDefault();
   e.stopPropagation();
 });
 function saveDraft(){
   if(mode==='creator'&&document.hidden)maker.persist().catch(error);
 }
 function destroy(){
   maker.stop();document.removeEventListener('visibilitychange',saveDraft);
   host.remove();
 }
 await ready;
 document.addEventListener('visibilitychange',saveDraft);
 try{
   if(story)await open(story);
   else if(exit||fresh)await start(!fresh);
   else await home();
 }catch(e){
   mode='home';page('Your stories',hint('Your other saved worlds are safe.'),'','home');error(e);
 }
 return {tryBack,destroy};
}
