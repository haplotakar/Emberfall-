// Keep the message being read anchored as the keyboard, composer and
// suggestions change height. Android already applies system and IME insets
// to the WebView's bounds. Never subtract those pixels again here.
// Capture an actual line rather than a percentage. Wrapping and row
// spacing change on a phone as the keyboard opens.
export function readingMark(story){
 const bounds=story.getBoundingClientRect();
 for(const el of story.querySelectorAll('[data-log]')){
    const rect=el.getBoundingClientRect();
    if(rect.top>=bounds.bottom)break;
    if(rect.bottom>bounds.top)return {el,index:+el.dataset.log,offset:rect.top-bounds.top};
 }
 return null;
}
export function positionLine(story,el,offset){
 story.scrollTop+=el.getBoundingClientRect().top-story.getBoundingClientRect().top-offset;
}
let tracking;
export function transcriptRendered(follow){
 if(tracking)tracking.follow(follow);
}
export function bindKeyboard(){
 const get=id=>document.getElementById(id),app=get('app'),story=get('story'),input=get('input');
 const viewport=window.visualViewport;
 let wide=innerWidth,base=innerHeight,ime=false,stick=true,frame=0,top=0,lastHeight=0,mark=null;
 const nearEnd=()=>story.scrollHeight-story.clientHeight-story.scrollTop<28;
 function follow(force){
   stick=force||nearEnd();top=story.scrollTop;lastHeight=story.clientHeight;
   mark=!stick&&story.hasAttribute('data-windowed')?readingMark(story):null;
 }
 tracking={follow};
 function anchor(){
   if(!story.clientHeight)return;
   if(stick)story.scrollTop=story.scrollHeight;
   else if(mark?.el.isConnected)positionLine(story,mark.el,mark.offset);
   else if(Math.abs(story.scrollTop-top)>1)story.scrollTop=top;
   lastHeight=story.clientHeight;top=story.scrollTop;
 }
 function adapt(){
   frame=0;
   const focus=document.activeElement===input;
   const normal=!viewport||Math.abs(viewport.scale-1)<.05;
   const height=normal&&viewport?Math.min(innerHeight,Math.round(viewport.height)):innerHeight;
   if(Math.abs(wide-innerWidth)>80){wide=innerWidth;base=innerHeight;}
   if(!focus&&!ime)base=innerHeight;
   else if(!ime)base=Math.max(base,innerHeight);
   const panel=get('panel');
   if(panel?.open&&panel.classList.contains('handset')){
     const inset=normal&&innerHeight-height>80;
     if(inset){
       panel.style.setProperty('--phone-height',height+'px');
       panel.style.setProperty('--phone-top',Math.round(viewport.offsetTop||0)+'px');
     }else{
       panel.style.removeProperty('--phone-height');
       panel.style.removeProperty('--phone-top');
     }
     const history=panel.querySelector('.smsHistory');
     if(history&&document.activeElement===get('smsInput'))history.scrollTop=history.scrollHeight;
   }
   const open=focus&&normal&&(ime||base-height>95||innerHeight-height>95);
   app.classList.toggle('typingView',open);
   app.classList.toggle('shortTyping',open&&height<350);
   if(open){
     app.style.setProperty('--typing-height',height+'px');
     app.style.setProperty('--typing-top',Math.round(viewport?.offsetTop||0)+'px');
   }else{
     app.style.removeProperty('--typing-height');
     app.style.removeProperty('--typing-top');
   }
   anchor();
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(adapt);};
 story.addEventListener('scroll',()=>{
   if(!story.clientHeight)return;
   // A native resize can clamp scrollTop before its resize callback runs.
   if(lastHeight!==story.clientHeight){schedule();return;}
   follow(false);
 },{passive:true});
 input.addEventListener('focus',()=>{
   if(!ime)base=Math.max(base,innerHeight);
   follow(false);schedule();
 });
 input.addEventListener('blur',schedule);
 document.addEventListener('focusin',e=>{
   if(e.target.id==='smsInput'||e.target.id==='findContact')schedule();
 });
 input.addEventListener('input',schedule);
 window.addEventListener('resize',schedule);
 viewport?.addEventListener('resize',schedule);
 viewport?.addEventListener('scroll',schedule);
 window.onEmberKeyboard=visible=>{ime=!!visible;schedule();};
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(anchor).observe(story);
 schedule();
}
