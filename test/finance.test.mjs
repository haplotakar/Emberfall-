import assert from 'node:assert/strict';
import test from 'node:test';
import {blankConfig,extraPerson} from '../dist/settings.js';
import {fillWorld,generateWorld} from '../dist/geography.js';
import {sceneDefaults,buildScene} from '../dist/scenes.js';
import {estimateFunds,startingMoney,transfer,parseAmount,validWallet,maxOpening} from '../dist/finance.js';
import {moneyInfo,formatMoney,localAmount,countries} from '../dist/regions.js';
import {planDay} from '../dist/life.js';
import {present,cast,advance} from '../dist/world.js';
import {meet,introduce} from '../dist/encounters.js';
import {readSave} from '../dist/store.js';
import {play} from '../dist/engine.js';
import {purchase} from '../dist/clothing.js';
import {writeCharacter} from '../dist/card-file.js';
import {demo} from './legacy.mjs';

const config=(preset='modern',a={})=>{
 const cfg=generateWorld(blankConfig(preset),fillWorld(preset,{country:'Japan',city:'Tokyo',district:'Ginza',household:'I live alone',home:'Studio apartment',job:'Office work',people:'Nobody yet',...a}));
 cfg.player.name='Ari';cfg.encounters='off';cfg.dice='story';return cfg;
};
const start=cfg=>buildScene(cfg,{...sceneDefaults(cfg),time:'10:15',place:'market',guests:Object.keys(cfg.cast)});
function city(mine=7351,kai=911,rio=0){
 const cfg=config();cfg.player.wallet={mode:'exact',units:parseAmount(cfg,mine)};
 for(const [index,amount] of [kai,rio].entries())cfg.cast['guest'+index]={...extraPerson(index),name:index?'Rio':'Kai',role:'Artist',relation:'friend',base:'market',wallet:{mode:'exact',units:parseAmount(cfg,amount)}};
 return start(cfg);
}
const read=s=>readSave(JSON.stringify(s)),life=(s,id='guest0')=>s.people[id].life;
const balances=s=>[s.coins,life(s).money,life(s,'guest1').money].map(n=>localAmount(s.config,n));

test('Occupation, household, personal history and financial answers guide estimates without species or gender assumptions',()=>{
 const working=config(),between=config('modern',{job:'Looking for work'}),wealthy=config('modern',{job:'Running a small shop',home:'Penthouse'});
 assert.equal(formatMoney(working,startingMoney(working,working.player,true)),'¥7,200');
 assert.ok(start(between).coins<start(working).coins&&start(working).coins<start(wealthy).coins);
 const base=estimateFunds(working,working.player,true);
 assert.deepEqual(estimateFunds(working,{...working.player,species:'Dragon',gender:'Female',hidden:true,awareness:'unaware'},true),base);
 assert.ok(estimateFunds(working,{...working.player,background:{promise:'A debt'}},true).units<base.units);
 assert.ok(estimateFunds(working,{role:'Merchant'},false).units>estimateFunds(working,{role:'Student'},false).units);
 assert.ok(estimateFunds(working,{role:'Artist',background:{origin:'A life of privilege'}},false).units>base.units);
 assert.equal(estimateFunds(working,{role:'Artist',background:{weakness:'A shortage of money'}},false).units,0);
 const options={mode:'estimate',income:'Steady work',reserve:'A small cushion',expenses:'Paying off debt',roll:0};
 assert.equal(estimateFunds(working,working.player,true,options).units,16);
 working.player.wallet={...options,roll:1};
 assert.equal(start(working).coins,18);assert.equal(start(working).coins,18);
 assert.equal(working.player.wallet.opening,undefined);
});
test('Displayed units round-trip in every country, plus gold and fictional credits',()=>{
 for(const country of [...countries,'A fictional republic']){
  const cfg={preset:'modern',atlas:{country}};
  for(const n of [0,1,2,19,71,34447,8499999])assert.equal(localAmount(cfg,parseAmount(cfg,String(n))),n);
 }
 const jp=config(),us=config('modern',{country:'United States'}),uk=config('arcane',{country:'United Kingdom'});
 assert.equal(formatMoney(jp,parseAmount(jp,'７,３５１')),'¥7,351');
 assert.equal(formatMoney(us,parseAmount(us,'17')),'$17');
 assert.equal(formatMoney(uk,parseAmount(uk,31)),'£31');
 assert.equal(formatMoney(config('isekai'),31),'31 gold');assert.equal(formatMoney(config('fantasy'),0),'0 gold');
 assert.equal(formatMoney({preset:'arcane'},66),'66 credits');
 for(const value of ['','  ','-10','3.5','1e4','0x20',NaN,Infinity,'2,0','1 2',maxOpening*moneyInfo(jp).factor+1])assert.throws(()=>parseAmount(jp,value));
});
test('Zero, small balances and household spending are independent across saving, fresh starts and continuing the same timeline',()=>{
 const s=city();assert.deepEqual(balances(s),[7351,911,0]);
 assert.ok(present(s).includes('guest0'));assert.ok(present(s).includes('guest1'));
 assert.throws(()=>purchase(s,'guest1',{name:'Cobalt jacket',kind:'daily',payer:'self'}),/needs/);
 assert.deepEqual(balances(s),[7351,911,0]);
 purchase(s,'guest0',{name:'Cobalt jacket',kind:'daily',payer:'self'});
 assert.deepEqual(balances(s),[7351,111,0]);
 purchase(s,'guest1',{name:'Green scarf',kind:'daily',payer:'player'});
 assert.deepEqual(balances(s),[6551,111,0]);
 const saved=read(s);planDay(saved,cast);assert.deepEqual(balances(saved),[6551,111,0]);
 saved.config.cast.guest0.role='Millionaire';
 const next=buildScene(saved.config,{...sceneDefaults(saved.config),follow:true,time:'same'},saved);
 assert.deepEqual(balances(next),[6551,111,0]);
 assert.deepEqual(balances(start(saved.config)),[7351,911,0]);
 assert.deepEqual(balances(saved),[6551,111,0]);
});
test('Newly met and manually added characters receive separate starting amounts only once',()=>{
 const cfg=config();cfg.encounters='natural';const s=start(cfg);
 const id=meet(s,'a merchant',true);assert.equal(id,'guest0');
 assert.ok(life(s).money>20);assert.equal(s.config.cast[id].wallet.opening,life(s).money);
 const second=introduce(s,{...extraPerson(1),name:'Kai',role:'Clerk',wallet:{mode:'exact',units:0}},{source:'authored'});
 assert.equal(life(s,second).money,0);life(s).money=0;planDay(s,cast);assert.equal(life(s).money,0);
 const saved=read(s);assert.equal(life(saved).money,0);assert.equal(life(saved,second).money,0);
 advance(saved,1440,false);assert.ok(life(saved).money>=0&&life(saved,second).money>=0);
 assert.equal(saved.config.cast[second].wallet.opening,0);
});
test('A transfer moves only available local funds and never creates or destroys loose change',()=>{
 const s=city(0,1,399);assert.equal(transfer(s,'player','guest1',1),false);
 assert.equal(transfer(s,'guest0','guest0',1/400),false);assert.equal(transfer(s,'guest0','guest1',-1),false);
 assert.deepEqual(balances(s),[0,1,399]);assert.ok(transfer(s,'guest0','guest1',1/400));
 assert.deepEqual(balances(s),[0,0,400]);
 const take=play(s,{text:'I pickpocket Rio',target:'guest1',mode:'do'},()=>.99).s;
 assert.deepEqual(balances(take),[400,0,0]);
 const empty=play(take,{text:'I pickpocket Rio',target:'guest1',mode:'do'},()=>.99).s;
 assert.deepEqual(balances(empty),[400,0,0]);assert.deepEqual(balances(s),[0,0,400]);
});
test('Working adds the right currency amount, while products consume the local price',()=>{
 const s=city(1,11,0);
 const poor=play(s,{text:'Buy bread',mode:'do'}).s;assert.deepEqual(balances(poor),[1,11,0]);
 const earned=play(poor,{text:'Work for an hour',mode:'do'}).s;assert.equal(balances(earned)[0],1201);
 const bought=play(earned,{text:'Buy bread',mode:'do'}).s;assert.equal(balances(bought)[0],801);
 assert.equal(bought.bag.bread,s.bag.bread+1);
});
test('The active speaker knows only their own cash. Design exports omit simulation balances',()=>{
 const s=city(73821,31941,19283);
 const r=play(s,{text:'Can you afford it?',target:'guest0'},()=>.99);
 const prompt=r.requests.find(row=>row.id==='guest0').prompt[1].content;
 assert.match(prompt,/¥31,941/);assert.doesNotMatch(prompt,/73,821|19,283|wallet|cashAmount/);
 assert.equal(JSON.parse(prompt).characterCard.ownFunds,'¥31,941');
 assert.doesNotMatch(writeCharacter(s.config.cast.guest0),/wallet|ownFunds|opening/);
});
test('Legacy characters retain prior live balances including zero, and malformed imports are rejected',()=>{
 const old=demo();old.coins=0;life(old,'elara').money=0;const restored=read(old);
 assert.equal(restored.coins,0);assert.equal(life(restored,'elara').money,0);
 assert.equal(restored.config.player.wallet,undefined);
 for(const v of [-1,null,'20',1e15]){const s=city();life(s).money=v;assert.throws(()=>read(s));}
 for(const w of [null,{mode:'exact',units:Infinity},{mode:'estimate',roll:12},{mode:'wat'},{mode:'exact',units:-1},{mode:'estimate',reserve:'x'.repeat(121)}]){
  assert.equal(validWallet(w),false);
  const s=city();s.config.player.wallet=w;assert.throws(()=>read(s));
 }
});
