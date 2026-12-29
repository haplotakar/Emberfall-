// Record the actual in-app d20 canvas. This samples renderer frames at fixed
// time points so the output is independent of headless rendering speed.
const {webview,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
  const {page:p,browser}=await webview();
  await p.evaluate(async()=>{
    await document.fonts.ready;
    const {drawFrame}=await import('./dice.js'),c=document.createElement('canvas');
    c.width=510;c.height=420;
    const ctx=c.getContext('2d');ctx.scale(1.5,1.5);
    window.frameData=(i)=>{
      const bg=ctx.createRadialGradient(170,122,36,170,122,220);
      bg.addColorStop(0,'#203946');bg.addColorStop(1,'#111823');
      const dice=document.createElement('canvas');dice.width=510;dice.height=345;
      const die=dice.getContext('2d');die.scale(1.5,1.5);drawFrame(die,16,20,Math.min(1,i/27));
      ctx.fillStyle=bg;ctx.fillRect(0,0,340,280);ctx.drawImage(dice,0,0,340,230);
      ctx.fillStyle='#ffde9c';ctx.textAlign='center';ctx.font='bold 18px Lora,serif';
      ctx.fillText(i<27?'Magic check':'Success',170,234);ctx.font='15px DM,sans-serif';
      ctx.fillStyle='#ecebe5';ctx.fillText(i<27?'d20 + 4   ·   Target 10':'16 + 4 = 20   ·   Target 10',170,258);
      return c.toDataURL().split(',')[1];
    };
  });
  for(let i=0;i<=27;i++)fs.writeFileSync(path.join(out,String(i).padStart(2,'0')+'.png'),Buffer.from(await p.evaluate(i=>window.frameData(i),i),'base64'));
  await browser.close();assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exit(1)});
