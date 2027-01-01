import {esc,sel,toggle,choice,icon} from './ui.js';
import {encounterPace} from './incident-catalog.js';
import {eventGroups,hunterModes,rulesFor} from './world-events.js';

export const eventLink=s=>s.config.atlas?choice('incident:options','Chance events',encounterPace[rulesFor(s).pace]+' · Choose what can happen here.','spark',icon('chev',16)):'';
export function eventFields(config,rules=rulesFor({config})){
 const {groups,hunters,pace}=rules;
 const options=Object.entries(eventGroups).filter(([key])=>config.magic||key!=='magic');
 return '<div class="chanceFields">'+sel('interruptPace','Frequency',encounterPace,pace)+
    '<small>Rare gives each eligible moment a 4% chance, with at least three days between surprises. Occasional gives 14%, with at least one day. A quiet day is always possible.</small>'+
    '<h3>What exists in this world?</h3>'+
    options.map(([key,[label,detail]])=>toggle('risk_'+key,label,groups.includes(key),detail)).join('')+
    (config.magic?sel('hunters','Supernatural hunters',hunterModes,hunters)+
     '<small>Hunters can investigate a public spell or a visible transformation. A notice comes first. A hunter may follow in the same town over the next week. A disguise stays secret until someone learns the truth.</small>':'')+
    '<small>'+esc('Checks happen when you enter a public area or choose to wait there for an hour or more. Homes, side rooms, scheduled meetings, calls and campaign objectives are protected. These events never spend AI credits on their own.')+'</small></div>';
}
export function readEvents(config,o){
 const groups=Object.keys(eventGroups).filter(k=>o['risk_'+k]&&(k!=='magic'||config.magic));
 return {pace:o.interruptPace,groups,hunters:config.magic&&o.hunters||'off'};
}
