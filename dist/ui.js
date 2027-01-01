export const $=q=>document.querySelector(q);
export const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const glyphs={
phone:'M7 2H4a2 2 0 0 0-2 2 19 19 0 0 0 18 18 2 2 0 0 0 2-2v-3l-6-3-2 2a15 15 0 0 1-6-6l2-2Z',
hangup:'M2 13q10-10 20 0v4l-5 1-1-4a13 13 0 0 0-8 0l-1 4-5-1Z',
mobile:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 5h4m-3 14h2',
picture:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 17l5-6 4 4 3-3 6 6M17 8a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0',
message:'M6 18H5q-3 0-3-3V6q0-3 3-3h14q3 0 3 3v9q0 3-3 3h-8l-5 4ZM7 8h10M7 12h6',
bookmark:'M6 3h12v18l-6-4-6 4z',
trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
world:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
journal:'M3 5q4-2 9 1 5-3 9-1v15q-5-2-9 1-5-3-9-1ZM12 6v15M6 9l3 .5m-3 3 3 .5',
bag:'M5 9c0-7 14-7 14 0l1 10q0 2-2 2H6q-2 0-2-2ZM9 5V3q3-2 6 0v2M8 21v-7h8v7M8 10h8M12 14v2',
settings:'M10 2h4l.7 2.6 2.4 1.3 2.5-.6 2 3.4-1.9 2v2.6l1.9 2-2 3.4-2.5-.6-2.4 1.3L14 22h-4l-.7-2.6-2.4-1.3-2.5.6-2-3.4 1.9-2v-2.6l-1.9-2 2-3.4 2.5.6 2.4-1.3ZM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
plus:'M12 5v14M5 12h14',chev:'m9 5 7 7-7 7',down:'m6 9 6 6 6-6',close:'M5 5l14 14M19 5 5 19',
spark:'M10 4q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9ZM19 1v6m-3-3h6m-3 13v4m-2-2h4',
heart:'M20 5Q15 1 12 7 8 1 4 5c-6 6 3 12 8 16 5-4 14-10 8-16Z',
drop:'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13ZM8 15q0 3 3 3',
pin:'M12 22Q4 14 4 10a8 8 0 0 1 16 0q0 4-8 12ZM12 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
moon:'M21 14A10 10 0 0 1 10 3 9.5 9.5 0 1 0 21 14ZM17 2v6m-3-3h6',
sun:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
clock:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2',
map:'m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15M16 6v15',
compass:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M16.5 7.5l-3 6-6 3 3-6Z',
feather:'M3 21 16 8M7 17V10l6-6c5-5 12 2 7 7l-2 2h-5l2 2-3 2Z',
chat:'M4 17q-2-2-2-5a10 9 0 1 1 7 8l-6 1Z M7 10h10m-10 4h6',
cup:'M3 7h13v12q0 2-2 2H5q-2 0-2-2ZM16 9h3q4 0 3 4l-1 2q-1 2-5 2M3 7Q2 3 6 4q3-4 6 0 6-1 4 3M7 11v6m5-6v6',
eye:'M2 12Q12-3 22 12 12 27 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
send:'m2 10 20-8-8 20-3-9Zm9 3L22 2',
do:'M4 3l5 1 10 11-4 4L4 8Zm7 15 7-7m-2 5 6 6m-3 0 3-3',
think:'M6 15a4 4 0 0 1-1-8q3-7 9-3 6-1 6 5 5 6-5 8H9Zm1 4a1 1 0 1 0 0 2 1 1 0 1 0 0-2M3 22h.1',
user:'M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M4 21v-2a8 5 0 0 1 16 0v2',
network:'M12 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6ZM5 22a3 3 0 1 1 0-6 3 3 0 1 1 0 6ZM19 22a3 3 0 1 1 0-6 3 3 0 1 1 0 6ZM10 8 6 16M14 8l4 8M8 19h8',
group:'M9 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8M2 20a7 5 0 0 1 14 0M16 4q6 4 0 8m2 3q4 1 4 5',
hourglass:'M5 2h14M5 22h14M7 2v4l4 6-4 6v4m10-20v4l-4 6 4 6v4m-8-3h6',
dice:'M12 2 22 8v9l-10 5-10-5V8Zm0 0L6 16h12ZM2 8l4 8 6 6 6-6 4-8M2 8h20',
coins:'M2 6c0-5 14-5 14 0S2 11 2 6Zm0 0v9q0 3 6 3m8-12v3M2 10q0 3 6 3m8-2a5 5 0 1 0 0 10 5 5 0 1 0 0-10',
scroll:'M6 20V6Q6 3 9 3h11q3 0 2 5h-4v10q0 3-3 3H5q-4 0-3-4h12q-1 4 2 4M18 8V5q0-2 2-2m-10 5h4m-4 4h4',
flower:'M12 10c-8-10 8-10 0 0 10-8 10 8 0 0 8 10-8 10 0 0-10 8-10-8 0 0Zm0 5v7l7-4',
bread:'M5 20Q-3 12 9 6 18 0 21 6q4 8-9 13-5 2-7 1ZM6 9l4 4m1-8 4 4',
flask:'M8 3h8M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10',
flame:'M11 2c5 4-1 9 5 11q3-1 2-5c9 15-14 19-14 6q0-3 3-6 0 4 2 4 4-3 2-10Z',
key:'M15 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM11 13l-9 9m3-3 2 2m1-5 2 2',
search:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14Zm5 12 7 7',
edit:'M4 16 17 3l4 4-13 13-5 1ZM14 6l4 4',
back:'M20 12H4m7-7-7 7 7 7',check:'m4 12 5 5L20 6',
help:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M9 9a3 3 0 1 1 4 3l-1 2m0 3h.01',
lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
refresh:'M3 9A9 9 0 1 1 4 17M3 3v6h6',more:'M5 12h.1M12 12h.1M19 12h.1'
};
export const icon=(key,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(key==='more'?3.5:1.7)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+(glyphs[key]||glyphs.spark)+'"/></svg>';
export const btn=(act,label,key='',cls='',args='')=>'<button type="button" data-act="'+esc(act)+'" class="'+cls+'" '+(label?'aria-label="'+esc(label)+'" ':'')+args+'>'+(key?icon(key):'')+(label?'<span>'+esc(label)+'</span>':'')+'</button>';
export const ib=(act,key,label,cls='')=>btn(act,'',key,cls+' ib','title="'+esc(label)+'" aria-label="'+esc(label)+'"');
export const choice=(a,title,sub,key,extra='',cls='')=>'<button type="button" class="row '+cls+'" data-act="'+esc(a)+'">'+(key?icon(key):'')+'<span><b>'+esc(title)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+extra+'</button>';
export const opts=(obj,val)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(String(val)===k?'selected':'')+'>'+esc(Array.isArray(v)?v[0]:v)+'</option>').join('');
export const arr=a=>Object.fromEntries(a.map(v=>[v,v]));
let timer;
export function toast(msg){
  const t=$('#toast');t.textContent=msg;t.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3800);
}
// A modal is in the browser's top layer, above the ordinary page toast.
export function panelAlert(message){
  const body=$('#panel[open] .pbody');
  if(!body)return toast(message);
  let alert=$('#panel .panelAlert');
  if(!alert){
    alert=document.createElement('div');
    alert.className='panelAlert';
    alert.setAttribute('role','alert');
    body.after(alert);
    body.addEventListener('input',()=>alert.remove(),{once:true});
  }
  alert.textContent=message;
}
export function panel(title,html,foot='',back='',wide=false,header=''){
  const p=$('#panel');p.className=wide?'wide':'';
  p.innerHTML='<div class="phead">'+(back?ib(back,'back','Back'):'')+'<h2>'+esc(title)+'</h2>'+header+ib('close','close','Close')+'</div><div class="pbody">'+html+'</div>'+(foot?'<div class="pfoot">'+foot+'</div>':'');
  if(!p.open)p.showModal();
  p.scrollTop=0;
}
export function close(){
  const panel=$('#panel');
  if(panel.open)panel.dispatchEvent(new Event('leavesheet'));
  panel.close();panel.replaceChildren();
}
export const field=(name,label,value,attrs='',type='text')=>'<label class="field">'+esc(label)+'<input data-field="'+esc(name)+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
export const area=(name,label,value,ph='',limit=900)=>'<label class="field">'+esc(label)+'<textarea data-field="'+esc(name)+'" placeholder="'+esc(ph)+'" rows="3" maxlength="'+limit+'">'+esc(value)+'</textarea></label>';
export const sel=(name,label,obj,val)=>'<label class="field">'+esc(label)+'<select data-field="'+esc(name)+'">'+opts(obj,val)+'</select></label>';
export const toggle=(name,label,checked,desc='')=>'<label class="toggle"><span>'+esc(label)+'<small>'+esc(desc)+'</small></span><input type="checkbox" data-field="'+esc(name)+'" '+(checked?'checked':'')+'></label>';
export function readFields(root,obj){
  for(const el of root.querySelectorAll('[data-field]')){
    const key=el.dataset.field;
    obj[key]=el.type==='checkbox'?el.checked:el.type==='number'?Math.max(+el.min,Math.min(+el.max,Math.floor(+el.value))):el.value.trim();
  }
}
export function pickFile(accept,fn){
  const input=document.createElement('input');input.type='file';input.accept=accept;input.onchange=()=>{if(input.files[0])fn(input.files[0]);};input.click();
}
