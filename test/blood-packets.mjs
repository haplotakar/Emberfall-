import {core,reserve,decode64,encode64} from '../dist/blood.js';
import {advanceTown,backend,runTown,nativeIssue,selectBackend} from '../dist/blood-town.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

// Produce an independent expected reply with the Wasm build. Send the exact
// WebView request and expected response to the real Java/JNI bridge over stdin.
const hdr=reserve(832),ptr=reserve(120*417*24);
globalThis.EmberBlood={
 abi(){return 1;},
 advance(header,old){
    const m=new Uint32Array(core.memory.buffer,hdr,208);
    new Uint8Array(m.buffer,hdr,832).set(decode64(header));
    const stride=24*Math.ceil(m[1]/120),v=new Uint8Array(m.buffer,ptr,stride*m[11]);
    let k=0;
    for(let i=0;i<m[11];i++){
      const bytes=m[88+i]*32;
      v.set(decode64(old.slice(k,k+bytes)),i*stride);k+=bytes;
    }
    assert.equal(k,old.length);
    assert.equal(core.ember_town(hdr,m.length,ptr,v.length),0);
    let result=encode64(new Uint8Array(m.buffer,hdr,832));
    for(let i=0;i<m[11];i++)result+=encode64(v.subarray(i*stride,i*stride+m[88+i]*24));
    process.stdout.write(header+'\n'+old+'\n'+result+'\n');
    return result;
 }
};
if(process.argv[2]==='--month'){
 // Replay each 24h interval directly. The month runner processed the same
 // day over multiple shorter advances and validated all the named actors.
 const pop=file=>JSON.parse(readFileSync(join(process.argv[3],file+'.json'),'utf8')).population;
 const start=pop('Start'),end=pop('After');
 assert.equal(end.now-start.now,30*1440);
 for(let i=0;i<30;i++)runTown(start,start.now+1440,true,'native');
 assert.deepEqual(start,end,'A daily interval must preserve the same individual outcomes.');
}else{
assert.equal(backend(),'native');
for(const target of [1000,4537,50000]){
 const profile={kind:'campus',fare:1,danger:true,scarce:true,sheltered:true,arrivals:7,festival:true};
 const x={target,seed:0xffccef01,profile,now:0,start:0,count:Math.floor(target*.9),turns:0,meetings:0,
    linked:{0:'A',3:'B',122:'C'},pages:Array(120).fill('')};
 const y=structuredClone(x);
 for(const mins of [1,4,119,120,1440,10080]){
    runTown(x,x.now+mins,true,'wasm');runTown(y,y.now+mins,true,'native');assert.deepEqual(x,y);
 }
 selectBackend('wasm');assert.equal(backend(),'wasm');selectBackend('native');
}
const sample={seed:17,target:1000,profile:{kind:'mixed',arrivals:14},start:10,now:10,
 count:900,turns:0,meetings:0,linked:{},pages:Array(120).fill('')};
const other=structuredClone(sample);
globalThis.EmberBlood.advance=()=>'';advanceTown(sample,800,false);runTown(other,800,false,'wasm');
assert.deepEqual(sample,other);assert.equal(backend(),'wasm');assert.match(nativeIssue(),/stopped/);
}
