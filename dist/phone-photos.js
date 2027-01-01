// Only the caption has a path to dialogue. Images live in a small local
// album, with separate immutable records reused by rewind checkpoints.
import {handset,readWhenFree,delayed} from './handset.js';
import {markPhone,canUsePhone,rememberInviteSpot} from './phone.js';
import {hasNumber} from './connections.js';
import {add,advance} from './world.js';
import {postGroup} from './group-messages.js';
export const albumSize=16;
const validPhoto=v=>typeof v==='string'&&v.length<130000&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(v);
function releasePhotos(p){
 const ids=Object.keys(p.images);
 const remove=new Set(ids.slice(0,Math.max(0,ids.length-albumSize)));
 if(!remove.size)return;
 for(const id of remove)delete p.images[id];
 for(const rows of [p.book,...(p.groups||[]).map(g=>g.messages)])for(const m of rows)if(remove.has(m.photo))delete m.photo;
}
export function sendOnly(s,id,words,photo){
 const text=words.trim();
 if(!canUsePhone(s)||!hasNumber(s,id)||!text||text.length>1800)throw Error('Write a message for a phone contact.');
 if(delayed(s,id).length>=12)throw Error('There are already 12 waiting messages. Get their reply first.');
 markPhone(s,add(s,'you',text),id,'text');
 const entry=s.phone.book.at(-1);
 if(photo)entry.photo=photo;
 entry.queued=true;rememberInviteSpot(s,entry);
 readWhenFree(s,id);
 advance(s,1);
}
export function sendPicture(s,destination,caption,jpeg){
 if(!canUsePhone(s)||!validPhoto(jpeg))throw Error('Choose a photo that can fit on the phone.');
 const text='[Photo] '+(caption.trim().slice(0,480)||'A picture with no caption.');
 const p=handset(s),id='p'+((p.photoSerial||0)+1);
 (p.images??={})[id]=jpeg;
 if(destination.groupId)postGroup(s,destination.groupId,text,id);else sendOnly(s,destination.id,text,id);
 p.photoSerial=(p.photoSerial||0)+1;
 releasePhotos(p);
}
export function validatePhotos(s,valid){
 const p=s.phone;
 if(p.images==null&&p.photoSerial==null){
   valid(!p.book.some(m=>m.photo!=null)&&!p.groups?.some(g=>g.messages.some(m=>m.photo!=null)));
   return;
 }
 valid(Number.isSafeInteger(p.photoSerial)&&p.photoSerial>=1&&p.photoSerial<1e9&&
    p.images&&typeof p.images==='object'&&!Array.isArray(p.images));
 const ids=Object.keys(p.images);
 valid(ids.length<=albumSize&&ids.every(id=>/^p[1-9][0-9]{0,8}$/.test(id)&&+id.slice(1)<=p.photoSerial&&validPhoto(p.images[id])));
 for(const rows of [p.book,...(p.groups||[]).map(g=>g.messages)])for(const m of rows){
   if(m.photo!=null)valid(m.who==='you'&&m.tag!=='call'&&ids.includes(m.photo));
 }
}
// Loads only bundled scenery, character art or a raster file the player picks.
// Decode and draw it again to discard filenames and embedded metadata.
export async function photoJPEG(src){
 const image=new Image();
 image.src=src;
 try{await image.decode();}catch{throw Error('Choose a readable photo.');}
 const w=image.naturalWidth,h=image.naturalHeight;
 if(!w||!h||w*h>55000000)throw Error('Choose a smaller image.');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 for(const max of [640,480,360,260]){
    const scale=Math.min(1,max/Math.max(w,h));
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
    ctx.fillStyle='#181e30';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const out=canvas.toDataURL('image/jpeg',.8);
    if(validPhoto(out))return out;
 }
 throw Error('Choose a smaller photo.');
}
