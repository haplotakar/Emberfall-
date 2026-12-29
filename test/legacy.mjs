// Prior-version saves for migration and interaction tests. These fixtures are never shipped.
import {newStory,defaultConfig,extraPerson} from '../dist/settings.js';
import {openers,sceneDefaults,buildScene} from '../dist/scenes.js';

export function demo(){
  const s=newStory();
  s.scene={...sceneDefaults(s.config),title:openers.letter[0],since:s.time,until:s.time};
  return s;
}
export function mapmakerExample(){
  const cfg=defaultConfig();
  cfg.cast.guest0={
    ...extraPerson(0),name:'Liora',role:'Traveling cartographer',age:28,pronouns:'She / her',
    species:'Half-elf',portrait:'ribbon',mana:200,maxMana:200,
    appearance:'Pointed ears, sapphire blue eyes, a long blonde ponytail tied with a red ribbon. An ivory blouse, black lace-up bodice, red and black pleated skirt, sheer black thigh-highs, leather traveling boots and a map case.',
    personality:'Curious, observant and playful. When nervous, she checks her compass. She wants to finish her mother’s last map but has a terrible fear of heights.',
    dere:'Kuudere',style:'Wry',relation:'stranger',goal:'duty',route:'nia',custom:true,
    sample:'Do you know this bridge? It appeared on my map last night. I certainly didn’t draw it.'
  };
  const sc={...sceneDefaults(cfg),title:'The cartographer’s ribbon',kind:'custom',time:'19:42',place:'docks',guests:['guest0'],tone:'mysterious',
    opening:'A breeze lifts the corner of a parchment map. A half-elf in traveling boots catches it against the railing. She glances from the ink to the river, where a stone bridge is slowly fading into view.',
    premise:'Liora is looking for the route on her mother’s unfinished map. The bridge only appears at low tide.'};
  return buildScene(cfg,sc);
}
