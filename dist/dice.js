// Convex solids with numbered, flat faces. Orient the exact result toward
// the viewer, then integrate a decelerating tumble back to that orientation.
import {esc,icon} from './ui.js';
const phi=(1+Math.sqrt(5))/2, tau=Math.PI*2;
const map=(v,fn)=>v.map((n,i)=>fn(n,i));
const plus=(a,b)=>map(a,(x,i)=>x+b[i]),mul=(a,n)=>map(a,x=>x*n),minus=(a,b)=>plus(a,mul(b,-1));
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const projectBasis=(p,x,y,z)=>[dot(p,x),dot(p,y),dot(p,z)];
const numbers=n=>Array.from({length:n},(_,i)=>i);
function hull(points){
  const faces=new Map();
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)for(let k=j+1;k<points.length;k++){
    const a=points[i],b=points[j],c=points[k];
    let normal=unit(cross(minus(b,a),minus(c,a)));
    if(dot(normal,a)<0)normal=mul(normal,-1);
    const offset=dot(normal,a);
    if(offset<1e-6||points.some(p=>dot(normal,p)>offset+1e-5))continue;
    const ids=numbers(points.length).filter(q=>Math.abs(dot(normal,points[q])-offset)<1e-5);
    if(faces.has(ids.join()))continue;
    const center=mul(ids.map(q=>points[q]).reduce(plus),1/ids.length);
    const dir=unit(minus(points[ids[0]],center)),up=cross(normal,dir);
    const angle=q=>Math.atan2(dot(minus(points[q],center),up),dot(minus(points[q],center),dir));
    const indices=ids.slice().sort((i,j)=>angle(i)-angle(j));
    const vertices=indices.map(q=>points[q]);
    const edges=vertices.map((v,i)=>minus(vertices[(i+1)%vertices.length],v));
    let x=unit(edges[0]),y=cross(normal,x);
    const radii=vertices.map(v=>Math.hypot(...minus(v,center)));
    if(Math.max(...radii)-Math.min(...radii)>.001){
      // A d10 is a pentagonal trapezohedron, with a long and a short diagonal.
      y=unit(minus(vertices[radii.indexOf(Math.max(...radii))],center));x=cross(y,normal);
    }
    const radius=Math.min(...vertices.map((v,i)=>Math.hypot(...cross(minus(v,center),unit(edges[i])))));
    faces.set(ids.join(),{normal,offset,center,x,y,radius,vertices});
  }
  return [...faces.values()];
}
const dual=v=>hull(v).map(f=>mul(f.normal,1/f.offset));
function build(n){
  const points=[],sign=[1,-1];
  if(n===4||n===6){
    for(const x of sign)for(const y of sign)for(const z of sign)if(n===6||x*y*z===1)points.push([x,y,z]);
  }else if(n===8){
    for(const a of sign)points.push([a,0,0],[0,a,0],[0,0,a]);
  }else if(n===10){
    points.push(...dual(numbers(10).map(i=>[Math.cos(tau*i/10),Math.sin(tau*i/10),.72*(i%2?1:-1)])));
  }else if(n===20||n===12){
    const ico=[];
    for(const a of sign)for(const b of sign)ico.push([0,a,b*phi],[a,b*phi,0],[b*phi,0,a]);
    points.push(...(n===12?dual(ico):ico));
  }else throw new Error('Unsupported die');
  const scale=1/Math.max(...points.map(v=>Math.hypot(...v)));
  const faces=hull(points.map(p=>mul(p,scale)));
  if(faces.length!==n)throw Error('Invalid solid');
  let next=1;
  for(const f of faces)if(!f.value){
    f.value=next++;
    const opposite=faces.find(g=>dot(g.normal,f.normal)<-.99999);
    if(opposite)opposite.value=n+1-f.value;
  }
  return faces;
}
const solids=new Map();
export function solid(n){
  if(!solids.has(n))solids.set(n,build(n));
  return solids.get(n);
}
function rotate([x,y,z],a,b,c){
  [x,y]=[Math.cos(c)*x-Math.sin(c)*y,Math.sin(c)*x+Math.cos(c)*y];
  [y,z]=[Math.cos(a)*y-Math.sin(a)*z,Math.sin(a)*y+Math.cos(a)*z];
  return [Math.cos(b)*x+Math.sin(b)*z,y,-Math.sin(b)*x+Math.cos(b)*z];
}
export function pose(n,value,t,phase=0){
  const faces=solid(n),finish=faces.find(f=>f.value===value);
  const u=(1-t)**2,tilt=n===4?.68:n===6?.29:0;
  const orient=p=>rotate(projectBasis(p,finish.x,finish.y,finish.normal),tau*(1.42+phase)*u+tilt*.64,tau*(-1.32+phase)*u+tilt,3.7*u+Math.sin(13*t)*.13*(1-t));
  return faces.map(f=>({...f,normal:orient(f.normal),center:orient(f.center),vertices:f.vertices.map(orient),x:orient(f.x),y:orient(f.y)})).sort((a,b)=>a.center[2]-b.center[2]);
}
function drawDie(ctx,x,y,size,n,value,t,decade=null){
  const right=decade===false,dir=right?-1:1;
  const pieces=[[0,.54,.46],[.54,.82,.12],[.82,.95,.03],[.95,1,.004]];
  const [start,end,h]=pieces.find(v=>t<=v[1])||pieces.at(-1);
  const u=(t-start)/(end-start),rise=h*4*u*(1-u);
  const ox=x-dir*size*.64*(1-t)**2;
  const oy=y-size*rise;
  ctx.save();ctx.translate(ox,y+size*.74);
  ctx.scale(1,.23);
  const shade=ctx.createRadialGradient(0,0,0,0,0,size);
  shade.addColorStop(0,'rgba(0,0,0,'+(.75-.8*rise)+')');shade.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=shade;ctx.fillRect(-size,-size,2*size,2*size);ctx.restore();
  const camera=6.1;
  const xy=p=>[ox+p[0]*size*camera/(camera-p[2]),oy-p[1]*size*camera/(camera-p[2])];
  const light=unit([-.64,.9,.52]),planes=pose(n,value,t,right?.38:0);
  for(const f of planes){
    if(f.normal[2]*camera<=f.offset)continue;
    const poly=f.vertices.map(xy),c=xy(f.center),lit=dot(light,f.normal);
    const intensity=13+lit*12+f.normal[2]*13;
    const hue=202-14*lit;
    ctx.beginPath();poly.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();
    const enamel=ctx.createLinearGradient(c[0]-size*.29,c[1]-size*.4,c[0]+size*.26,c[1]+size*.5);
    enamel.addColorStop(0,'hsl('+hue+', 52%, '+(intensity+12)+'%)');
    enamel.addColorStop(.68,'hsl('+hue+', 62%, '+intensity+'%)');
    enamel.addColorStop(1,'hsl(211, 63%, '+(intensity-7)+'%)');
    ctx.lineWidth=Math.max(1.2,size*.028);ctx.lineJoin='round';ctx.fillStyle=enamel;ctx.fill();
    ctx.strokeStyle='#473724';ctx.stroke();ctx.lineWidth=Math.max(.8,size*.016);ctx.strokeStyle=lit>.25?'#ffdc99':'#bc8550';ctx.stroke();
    ctx.beginPath();
    poly.forEach(([px,py],i)=>{
      const nx=c[0]+(px-c[0])*.92,ny=c[1]+(py-c[1])*.92;
      if(i)ctx.lineTo(nx,ny);else ctx.moveTo(nx,ny);
    });
    ctx.closePath();ctx.lineWidth=.7;ctx.strokeStyle='rgba(255,224,163,.4)';ctx.stroke();
    if(f.normal[2]<.16)continue;
    const vx=xy(plus(f.center,mul(f.x,.1))),vy=xy(minus(f.center,mul(f.y,.1)));
    ctx.save();ctx.clip();
    ctx.transform((vx[0]-c[0])*10,(vx[1]-c[1])*10,(vy[0]-c[0])*10,(vy[1]-c[1])*10,c[0],c[1]);
    const number=decade===null?String(f.value):String(f.value%10)+(decade?'0':'');
    const font=f.radius*(number.length===2?1.02:1.36);
    ctx.font='bold '+font+'px Lora,serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=.021;ctx.strokeStyle='#061d2b';ctx.strokeText(number,0,.015);
    ctx.fillStyle=f.value===value&&t>.94?'#fff3c8':'#ffdfab';ctx.fillText(number,0,.015);
    if(number==='6'||number==='9'){ctx.fillRect(-font*.18,font*.46,font*.36,.016);}
    ctx.restore();
  }
}
export function drawFrame(ctx,die,sides,t){
  ctx.clearRect(0,0,340,230);
  if(sides===100){
    drawDie(ctx,96,124,77,10,Math.floor(die%100/10)||10,t,true);
    drawDie(ctx,244,124,77,10,die%10||10,t,false);
  }else drawDie(ctx,170,130,85,sides,die,t);
}
export function showRoll(r,animate=true,hold=1700){
  if(!r?.die)return;
  const d=document.createElement('dialog'),sides=r.sides||20;
  const quick=!animate||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden;
  const title=r.dc?r.title+' check':'Roll a d'+sides;
  d.className='diceStage';d.setAttribute('aria-label',title);
  d.innerHTML='<button class="diceClose" aria-label="Skip or dismiss dice">'+icon('close',21)+'</button><h3>'+esc(title)+'</h3><canvas aria-hidden="true"></canvas><div class="resultText" aria-live="polite">Rolling…</div><small>Tap to skip</small>';
  document.body.append(d);d.showModal();
  const canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d'),size=Math.min(devicePixelRatio||1,3);
  canvas.width=340*size;canvas.height=230*size;ctx.scale(size,size);
  const start=performance.now();let done=false,raf,timer;
  function dismiss(){
    cancelAnimationFrame(raf);clearTimeout(timer);if(d.open)d.close();d.remove();
  }
  function finish(){
    if(done)return;done=true;cancelAnimationFrame(raf);drawFrame(ctx,r.die,sides,1);
    d.classList.add('landed');
    const line=r.dc?r.die+(r.bonus<0?' − ':' + ')+Math.abs(r.bonus)+' = '+(r.die+r.bonus)+' · Target '+r.dc:'d'+sides;
    d.querySelector('.resultText').innerHTML='<strong class="'+(r.ok===false?'miss':'')+'">'+(r.dc?esc(r.degree||(r.ok?'Success':'Miss')):r.die)+'</strong><span>'+esc(line)+'</span>';
    d.querySelector('small').textContent='Tap to continue';
    timer=setTimeout(dismiss,hold);
  }
  const tick=now=>{
    const t=Math.max(0,Math.min(1,(now-start)/1120));
    if(t>=1)return finish();
    drawFrame(ctx,r.die,sides,t);
    raf=requestAnimationFrame(tick);
  };
  d.onclick=()=>done?dismiss():finish();d.oncancel=e=>{e.preventDefault();dismiss();};
  if(quick)finish();else raf=requestAnimationFrame(tick);
}
