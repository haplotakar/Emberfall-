// Feed the same filtered interaction as the APK to the optional Linux CPU test target.
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {play} from '../dist/engine.js';
import {mapmakerExample,demo} from './legacy.mjs';
const trials=[
 [mapmakerExample(),'*I point at the bridge on the map.* (private_tangerine) You didn’t draw this bridge? What was here yesterday?','guest0'],
 [demo(),'*I sit beside the window.* (private_tangerine) Elara, something seems wrong. What’s bothering you?','elara']
];
for(const [i,[s,text,target]] of trials.entries()){
 const {requests}=play(s,{text,target});
 assert.equal(requests[0].id,target);
 const [sys,user]=requests[0].prompt;
 assert.ok(!user.content.includes('private_tangerine'));
 writeFileSync(process.argv[2]+i,sys.content+'\0'+user.content);
 console.log('Trial',i,sys.content.length+user.content.length,'characters. Private thought absent.');
}
