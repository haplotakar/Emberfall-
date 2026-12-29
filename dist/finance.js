import {moneyInfo,localAmount,formatMoney} from './regions.js';

// Numbers used for prices, earnings and balances are game units. The interface
// takes whole local amounts. Moving between the two only happens at the edges.
export const maxOpening=9000000;
export const maxBalance=10000000;
export const financeQuestions=[
 ['income','Where does the money come from?',['No income','Occasional work','Steady work','Owns a business','Family wealth']],
 ['reserve','How much is saved?',['Nothing saved','A small cushion','Several weeks saved','A large inheritance']],
 ['expenses','What needs paying for?',['Living costs covered','Everyday expenses','Supporting family','Paying off debt','A recent emergency']]
];
export function parseAmount(cfg,input){
 const text=String(input??'').normalize('NFKC').trim();
 const {factor}=moneyInfo(cfg);
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text))throw Error('Enter a whole amount of 0 or more.');
 const amount=Number(text.replaceAll(',',''));
 if(!Number.isSafeInteger(amount)||amount>maxOpening*factor)throw Error('Choose an amount up to '+formatMoney(cfg,maxOpening)+'.');
 return amount/factor;
}
export const legalBalance=n=>Number.isFinite(n)&&n>=0&&n<=maxBalance;
export function validWallet(w){
 if(w===undefined)return true;
 return w!==null&&typeof w==='object'&&!Array.isArray(w)&&['exact','estimate'].includes(w.mode)&&
   (w.mode!=='exact'||legalBalance(w.units)&&w.units<=maxOpening)&&
   (w.opening===undefined||legalBalance(w.opening))&&
   (w.roll===undefined||Number.isSafeInteger(w.roll)&&w.roll>=0&&w.roll<7)&&
   financeQuestions.every(([key])=>w[key]===undefined||typeof w[key]==='string'&&w[key].length<=120);
}
function wages(job){
 if(/no income|unemployed|between jobs|looking for work|taking time off|out of work|without work/i.test(job))return 3;
 if(/royal|aristocrat|noble|family wealth|heiress|tycoon|millionaire|wealthy/i.test(job))return 96;
 if(/owner|owns a business|shopkeeper|running a|merchant|trader|executive|moneylender|doctor|surgeon/i.test(job))return 36;
 if(/student|studies|trainee|apprentice|intern|part[- ]time|occasional|odd jobs/i.test(job))return 7;
 if(/freelance|artist|art or music|wander|travel|adventurer|courier/i.test(job))return 10;
 if(/office|steady|full[- ]time|regular|teacher|knight|guard|healer|artisan|engineer|nurse/i.test(job))return 18;
 return 12;
}
function nestEgg(description){
 if(/broke|no savings|nothing saved|penniless|nothing at all/i.test(description))return -6;
 if(/inherit|fortune|hoard|treasure|life of privilege|noble|wealth|penthouse|estate/i.test(description))return 60;
 if(/several weeks|comfortable|well[- ]off|months|substantial/i.test(description))return 24;
 if(/small cushion|a little|modest|family townhouse|detached house|roommate/i.test(description))return 6;
 if(/temporary|temporarily|outsider|exile|on the road|traveling caravan/i.test(description))return -3;
 return 0;
}
function commitments(description){
 if(/covered|debt[- ]free|no debt|paid for|free housing/i.test(description))return 6;
 if(/emergency|shortage of money|lost everything/i.test(description))return -12;
 if(/debt|loan|repay|owe|arrears/i.test(description))return -8;
 if(/someone counting|supporting|tuition|rent|medical|mortgage/i.test(description))return -4;
 return 0;
}
// Re-evaluating a draft has no side effects. Only visible choices about the
// individual affect the result. No gender, species or hidden-identity bonus.
export function estimateFunds(cfg,c,player,options=c.wallet||{}){
 const world=cfg.answers||{},b=c.background||{};
 const work=options.income||(player?world.job||cfg.atlas?.job:c.role)||'Everyday work';
 const saving=options.reserve||(player?
   [world.home,world.status,world.keepsake,b.origin].filter(Boolean).join(' · '):
   [b.origin,c.resides&&world.home].filter(Boolean).join(' · '));
 const costs=options.expenses||[b.weakness,b.promise].filter(Boolean).join(' · ');
 const parts=[{label:work,value:wages(work)}];
 const saved=nestEgg(saving),owed=commitments(costs);
 if(saved)parts.push({label:options.reserve||saving.split(' · ').find(t=>nestEgg(t)===saved)||'Savings',value:saved});
 if(owed)parts.push({label:options.expenses||costs.split(' · ').find(t=>commitments(t)===owed)||'Expenses',value:owed});
 if(!player&&!options.expenses&&c.goal==='income'&&!owed)parts.push({label:'Saving for a goal',value:-2});
 const total=parts.reduce((n,p)=>n+p.value,0);
 const roll=options.roll||0;
 if(roll&&total>0){
   const delta=[0,1,-1,2,-2,3,-3][roll]*Math.max(1,Math.round(total/10));
   parts.push({label:'Cash on hand',value:delta});
 }
 return {units:Math.max(0,parts.reduce((n,p)=>n+p.value,0)),parts};
}
export function startingMoney(cfg,c,player){
 const w=c.wallet;
 if(w?.opening!==undefined)return w.opening;
 if(w?.mode==='exact')return localAmount(cfg,w.units)/moneyInfo(cfg).factor;
 if(!w&&!cfg.guided&&!c.generated)return player?12:8;
 return estimateFunds(cfg,c,player).units;
}
// Snapshot the opening balance once. Routines, jobs, spending and later edits
// change the live wallet only. A fresh timeline can restore the original start.
export function withOpening(cfg,c,player=false,slot=0){
 if(c.wallet?.opening!==undefined)return c;
 const wallet=c.wallet||{mode:'estimate',roll:c.generated?1+(slot%6):0};
 const card={...c,wallet};
 const opening=startingMoney(cfg,card,player);
 return {...c,wallet:{...wallet,opening}};
}
export function fundWorld(cfg){
 const ready=(c,player)=>cfg.guided||c.wallet||c.generated?withOpening(cfg,c,player):c;
 return {...cfg,player:ready(cfg.player,true),cast:Object.fromEntries(Object.entries(cfg.cast).map(([k,c])=>[k,ready(c,false)]))};
}
export function walletAmount(s,id){
 return id==='player'?s.coins:s.people[id].life.money;
}
export function setBalance(s,id,amount){
 if(!legalBalance(amount))throw Error('Check the wallet amount.');
 if(id==='player')s.coins=amount;
 else s.people[id].life.money=amount;
}
// Use local integer arithmetic, so even a transfer of one yen balances exactly.
export function transfer(s,from,to,units){
 if(from===to||!legalBalance(units))return false;
 const cfg=s.config,factor=moneyInfo(cfg).factor;
 const amount=localAmount(cfg,units),src=localAmount(cfg,walletAmount(s,from)),dst=localAmount(cfg,walletAmount(s,to));
 if(amount<1||src<amount||!legalBalance((dst+amount)/factor))return false;
 setBalance(s,from,(src-amount)/factor);
 setBalance(s,to,(dst+amount)/factor);
 return true;
}
