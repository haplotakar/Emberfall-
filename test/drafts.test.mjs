import test from 'node:test';
import assert from 'node:assert/strict';
import {createDrafts,composerKey,directKey,groupKey} from '../dist/drafts.js';

function bank(){
 const data=new Map();
 return {get length(){return data.size;},key:i=>[...data.keys()][i],
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
const fresh=()=>({sessionStorage:bank(),localStorage:bank()});
const hero={id:'day/1',world:'tokyo',config:{cast:{guest0:{worldKey:'old'},guest1:{worldKey:'next'}}}};
const call=since=>({...hero,phone:{active:{mode:'call',id:'guest0',since}}});
const room=composerKey(hero),sms=directKey(hero,'guest0'),group=groupKey(hero,{id:'g1',members:['guest0','guest1']});

test('An unsent thought retains mode, line breaks and speaker through reload without crossing scenes, calls, contacts or groups',()=>{
 const env=fresh(),w=createDrafts(env);
 const text='(Keep it here.)\n   私の秘密 🌙';
 w.put(room,text,'think','guest0');w.put(composerKey(call(1)),'Calling');w.put(sms,'Private');w.put(group,'Group');
 assert.equal(env.localStorage.length,0);
 const same=createDrafts(env);
 assert.deepEqual(same.read(room),{text,mode:'think',target:'guest0'});
 assert.deepEqual(same.read(sms),{text:'Private'});
 assert.equal(same.read(composerKey(call(1))).text,'Calling');
 assert.equal(same.read(group).text,'Group');
 const other={...hero,id:'day/2'};
 for(const key of [composerKey(other),composerKey({...hero,world:'sapporo'}),directKey(hero,'guest1'),directKey(other,'guest0'),
   composerKey(call(2)),directKey({...hero,config:{cast:{guest0:{worldKey:'changed'}}}},'guest0'),
   groupKey(hero,{id:'g1',members:['guest0','guest2']})])assert.equal(same.read(key),null);
});
test('An aborted save leaves text recoverable and a successful save only clears its own revision',()=>{
 const env=fresh(),w=createDrafts(env);
 w.put(room,'Hello');w.put(sms,'Private');
 const turn=structuredClone(hero);
 w.consumeAfterSave(turn,room,sms);
 w.saved(structuredClone(turn));
 assert.equal(createDrafts(env).read(sms).text,'Private');
 assert.equal(JSON.stringify(turn),JSON.stringify(hero));
 w.put(room,'Hello');
 w.saved(turn);w.saved(turn);
 assert.equal(createDrafts(env).read(room).text,'Hello');
 assert.equal(createDrafts(env).read(sms),null);
 w.put(room,'');assert.equal(createDrafts(env).read(room),null);
});
test('Choosing and disabling persistent storage migrates unread threads, supports deletion and leaves unrelated keys alone',()=>{
 const env=fresh(),other=composerKey({...hero,id:'new'}),w=createDrafts(env);
 w.put(sms,'Private');w.put(other,'Other scene');
 env.localStorage.setItem('unrelated','yes');env.sessionStorage.setItem('unrelated','yes');
 assert.equal(createDrafts(env).keep(true),true);
 assert.equal(env.sessionStorage.length,1);
 env.sessionStorage=bank();
 const again=createDrafts(env);assert.equal(again.persistent,true);
 assert.equal(again.read(sms).text,'Private');again.clear(hero.id);
 assert.equal(again.read(sms),null);assert.equal(again.keep(false),true);
 assert.equal(env.localStorage.length,1);assert.equal(env.localStorage.getItem('unrelated'),'yes');
 assert.equal(createDrafts(env).read(other).text,'Other scene');
 again.clear();assert.equal(env.sessionStorage.length,0);
});
test('Unreadable data never becomes spoken dialogue and blocked storage falls back to memory',()=>{
 const env=fresh();
 env.sessionStorage.setItem(sms,'{');
 env.sessionStorage.setItem(group,JSON.stringify({text:'a'.repeat(1201)}));
 env.sessionStorage.setItem(room,JSON.stringify({text:'a secret',mode:'unknown'}));
 const w=createDrafts(env);
 for(const key of [sms,group,room])assert.equal(w.read(key),null);
 w.put(sms,'A');
 env.localStorage.setItem=()=>{throw Error('quota');};
 assert.equal(w.keep(true),false);assert.equal(w.persistent,false);
 assert.equal(createDrafts(env).read(sms).text,'A');
 const privacy=createDrafts({get sessionStorage(){throw Error();},get localStorage(){throw Error();}});
 assert.equal(privacy.put(room,'Private','think'),false);
 assert.equal(privacy.read(room).mode,'think');
 assert.equal(privacy.keep(true),false);
 privacy.drop(room);assert.equal(privacy.read(room),null);
});
