// To bound decoded artwork on phones, a dense cast never renders all
// 2,016 pairs at once. The filter should search only names and role labels.
const {webview,errors,shot}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(60000);
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const search=p.locator('#findLink');
 const body=()=>p.locator('#tiePage').innerText();
 const count=()=>p.locator('.tieRow').count();
 try{
    await p.setViewportSize({width:320,height:670});
    const n=await p.evaluate(async()=>{
       const {validateLinks,withLinks}=await import('./cast-links.js');
       const {openLinks}=await import('./links-ui.js');
       const cards=Array.from({length:64},(_,i)=>({name:'Guest '+String(i).padStart(2,'0'),worldKey:'id'+i,portrait:i%2?'anownia':'ribbon'}));
       const links=[];
       for(const [i,c] of cards.entries())for(const b of cards.slice(i+1)){
          links.push({kind:'friends',from:c.worldKey,to:b.worldKey,knows:'hidden-note',knownBy:'',quiet:false,shared:''});
       }
       openLinks(validateLinks(withLinks(cards,links)),{done:()=>{},save:async()=>{}});
       return links.length;
    });
    assert.equal(n,2016);assert.equal(await count(),12);assert.match(await body(),/1–12 of 2016/);
    await hit('cl:next');assert.match(await body(),/13–24 of 2016/);
    await search.fill('Guest 63');assert.match(await body(),/1–12 of 63/);
    assert.equal(await p.locator('.tieRow').filter({hasText:'Guest 63'}).count(),12);
    for(let i=0;i<5;i++)await hit('cl:next');
    assert.equal(await count(),3);assert.match(await body(),/61–63 of 63/);
    assert.ok(await p.locator('[data-act="cl:next"]').isDisabled());
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.tieNav,.tieRow,#panel,.pbody')].some(el=>el.scrollWidth>el.clientWidth+1)),false);
    await p.locator('.pbody').evaluate(el=>el.scrollTop=el.scrollHeight);await shot(p,'LinksLarge');
    await p.locator('[data-act^="cl:edit:"]').last().click();
    assert.match(await p.locator('.tieFaces').innerText(),/Guest 62/);
    await p.locator('[data-field="tie_kind"]').selectOption('best');await hit('cl:save');await p.locator('.castNotice').waitFor();
    assert.match(await body(),/61–63 of 63/);assert.match(await body(),/Best friends/);
    await search.fill('hidden-note');assert.equal(await count(),0);
    await search.fill('63 Best');assert.equal(await count(),1);
    await search.fill('');await hit('cl:next');await hit('cl:prev');assert.match(await body(),/1–12 of 2016/);
    assert.deepEqual(errors,[]);
    console.log('64 characters, 2,016 links, 12 rendered at a time. Pagination, privacy, search, editing and 320-pixel layout passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
