import {temperamentQuestions} from './temperament.js';
import {openCircle,circleButton} from './circle-ui.js';
import {circleInWizard} from './circles.js';
import {openFamily,familyButton} from './family-ui.js';
import {openPast,pastButton} from './past-ui.js';
import {checkPast} from './shared-past.js';
import {registerDefault} from './world-cast.js';
import {openLinks,linkButton} from './links-ui.js';
import {linksOf,keepLinks,withLinks,copyLinks,editableCards,worldKey,seedConnections,validateLinks} from './cast-links.js';
import {titleAndStage} from './relationship-titles.js';
import {weeks} from './weekly.js';
import {snapshot} from './snapshot.js';
import {startingCommitments,knownToPlayer} from './connections.js';
import {currentTown,local,townInfo,townOf} from './locality.js';
import {populationTarget,populationLimit,validTarget} from './population.js';
import {kindLabel,playerHome,roleKey,workKey,storyKey,startKey,isAddress} from './map.js';
import {$,esc,ib,btn,icon,panel,close,toggle,area,field,sel,arr,choice,readFields,pickFile,toast} from './ui.js';
import {closet} from './closet-ui.js';
import {homeOf,moveIn} from './residences.js';
import {locationsPanel} from './environment.js';
import {awarenessModes,witnesses} from './identity.js';
import {openCharacter,useCharacter,writeCharacter} from './card-file.js';
import {preferredArt,styleControls,bindStyle,styleProblem} from './art-direction.js';
import {phoneOpening,openingIdea,hasPhone} from './phone.js';
import {openingPicker} from './phone-ui.js';
import {portrait,pic} from './screen.js';
import {portraitGallery} from './gallery.js';
import {setPref,uid} from './store.js';
import {openFit,fitAction} from './fit-ui.js';
import {eyeColors,applyFit,switchLook,lookAnswers,appearanceQuestions,completeLook,applyLook,clearHeritage} from './appearance.js';
import {sexOf,genders,setGender,nameStyles,nameIdeas} from './names.js';
import {lookupNames,formatMoney,countryInfo} from './regions.js';
import {fundsPanel,fundsDraft,fundsLabel,readFunds} from './funds-ui.js';
import {walletAmount,startingMoney} from './finance.js';
import {placeKeys,encounterModes,generateWorld,fillWorld,travelMode} from './geography.js';
import {introduce,nextId} from './encounters.js';
import {portraitJobs,submitPortrait,showJobs} from './studio.js';
import {presets,diceModes,blankConfig,defaultConfig,extraPerson,relations,romances,styles,pronouns,skills,core,romantic,sceneFile} from './settings.js';
import {origins,sources,costs,visibility,pools,speciesOf} from './magic.js';
import {aims} from './life.js';
import {dynamics,routes,dere} from './romance.js';
import {sceneDefaults,buildScene,openers,tones,toneLine} from './scenes.js';
import {mixLink,editDirection} from './anime-ui.js';
import {direction} from './anime-direction.js';
import {hasSchool,clubs} from './school.js';
import {areas as startingAreas} from './rooms.js';
import {playStyles} from './campaign-book.js';
import {eventFields,readEvents} from './event-options.js';
import {missions,findMission} from './adventure.js';
import {keyControls,hasKey,chooseKey} from './credentials.js';
import {portraitModels,checkCatalog,defaultImage,validModel,supportsReference,checkImagePrice,imageHint} from './router.js';
import {apiPortrait,imageReference,native,applyPicture,illustration,portraitPrompt,receivePic,portraitFromFile} from './provider.js';

import {openingFields,draftAction,guardOpening} from './opening-ui.js';
let openingModel;
let cfg,pc,sc,original,context,callback,pageId,editing,routeEditor,genre,selector,portraitDraft,formArt=false;
let castWarning='',pendingLinks=[];
let nameStyle='world',nameFormat='given',suggestedNames=[],afterGender,sourcePicture='';
const go=(act,label,cls='primary',ic='')=>btn('mk:'+act,label,ic,cls);
const main=(title,content,next,label,prev='',other='')=>{panel(title,content,other+go(next,label),prev?'mk:'+prev:'',true);};
const noteText=t=>'<div class="hint">'+esc(t)+'</div>';
const desc=t=>'<small>'+esc(t)+'</small>';
const columns=(left,right)=>'<div class="split">'+left+right+'</div>';
const num=(name,label,v,min=0,max=999999)=>field(name,label,v,'min="'+min+'" max="'+max+'" inputmode="numeric"','number');
const stage=(i,n)=>'<div class="steps">'+Array.from({length:n},(_,j)=>'<i class="'+(j<i?'filled':'')+'"></i>').join('')+'</div>';
const who=()=>editing==='player'?pc:cfg.cast[editing];
const titleBy=(key)=>cfg.locations?.[key]||presets[cfg.preset].names[['tavern','market','docks'].indexOf(key)];
const summary=(o)=>[speciesOf(o),o.role,o.pronouns].filter(Boolean).join(' · ');
const sections=(k,name,body,open=false)=>'<details id="'+k+'" '+(open?'open':'')+'><summary>'+esc(name)+icon('down',15)+'</summary><div class="detailbody">'+body+'</div></details>';
const read=obj=>{
  readFields($('.pbody'),obj);
  if(Object.hasOwn(obj,'livingAt')){
    const key=obj.livingAt;delete obj.livingAt;delete obj.homeKey;
    Object.assign(obj,moveIn(obj,key,playerHome(cfg)));
  }
};
const getChoices=(source)=>Object.fromEntries(Object.entries(source).map(([k,v])=>[k,Array.isArray(v)?v[0]:v]));
const topbutton=(k,ico,label)=>ib('mk:'+k,ico,label);
const choose=items=>items[Math.floor(Math.random()*items.length)];
const motion=()=>[...document.querySelectorAll('details[open]')].map(el=>el.id);
const keep=(fn,openId='')=>{
  const y=$('.pbody')?.scrollTop||0, sections=motion();fn();
  for(const id of sections.concat(openId))if(id&&document.getElementById(id))document.getElementById(id).open=true;
  $('.pbody').scrollTop=y;
};
function err(message){
  let el=$('.pbody .error');if(!el){el=document.createElement('div');el.className='error';$('.pbody').prepend(el);}
  el.textContent=message;el.scrollIntoView({block:'nearest'});
}
export function wizard(action,s,finish,draft=null,options={}){
  openingModel=options.openingModel||'Built-in responses';
  gallery=null;cashDraft=null;balanceEdit=null;original=s;incomingCard=null;artStyle=preferredArt();context=draft?.context||action;editing='player';portraitDraft=null;formArt=false;sourcePicture='';nameStyle='world';nameFormat='given';
  drafting=['create','clone'].includes(context);
  pendingLinks=options.connections||[];
  castWarning=options.skipped?.length?'Some defaults could not join this scene. '+options.skipped.map(x=>x.name+' ('+x.reason.toLowerCase()+')').join(', ')+'.':'';
  callback=async(story,updated,group)=>{
    const completed=drafting;drafting=false;clearTimeout(draftTimer);
    await finish(story,updated,balanceEdit,context==='default'?linksOf(group?.cards||editableCards(cfg)):undefined,group?.added);
    if(completed)await setPref('setupDraft',null).catch(()=>{});
  };
  cfg=action==='create'||draft?blankConfig():structuredClone(options.config||s.config);
  pc=cfg.player;sc=sceneDefaults(cfg,action==='scene');if(sc.kind==='letter')sc.kind='daily';genre='All';selector=null;
  if(draft)return resumeSetup(draft);
  if(action==='scene'&&cfg.atlas)sc.place=s.place;
  if(action==='scene'||action==='fresh')return scenes();
  if(action==='default')return addPerson(options.card);
  if(action==='author')return addPerson();
  if(action.startsWith('change:')){editing=action.split(':')[1];cfg.cast[editing].mana=s.people[editing].mana;return character();}
  if(action==='playerEdit'){pc.mana=s.mana;return character();}
  if(action==='clone'){
    // A copy can re-estimate after the designer changes the answers. This
    // affects neither the source timeline nor an ordinary in-game edit.
    for(const person of [pc,...Object.values(cfg.cast)])if(person.wallet)delete person.wallet.opening;
    return rules();
  }
  cfg.title='';cfg.lore='';cfg.undecided=true;
  settings();
}
function settings(){
  pageId='settings';
  const lines={fantasy:'Choose a realm, settlement, peoples and powers.',modern:'Pick a country, town, neighborhood and home.',arcane:'Create a city with a hidden supernatural side.',isekai:'Start on Earth and build the world beyond it.'};
  panel('Create a world',stage(1,4)+
    '<label class="field">Character ages<select id="castAges"><option value="adults">Adults · 18+</option><option value="teens">Teens · 13–17 · Offline choices</option></select></label>'+
    '<h3>Where does your anime story begin?</h3><div class="cards">'+Object.entries(presets).map(([k,p])=>'<button class="card '+(!cfg.undecided&&k===cfg.preset?'selected':'')+'" data-act="mk:preset:'+k+'">'+'<img class="land" alt="" src="./art/bg-'+({modern:'sakura',arcane:'mirrors',fantasy:'oldtown',isekai:'sky'})[k]+'.webp">'+(!cfg.undecided&&k===cfg.preset?'<span class="tick">'+icon('check',18)+'</span>':'')+'<strong>'+esc(p.title)+'</strong><small>'+esc(lines[k])+'</small></button>').join('')+'</div>'+desc('Choose your own answers or let Emberfall fill in the details. Start alone or create any characters you want.'),'','',true);
}
function worldCard(){
  if(!cfg.atlas)return '';
  const t=cfg.atlas;
  return '<div class="worldcard">'+pic(cfg,startKey(cfg))+'<div><b>'+esc(t.region||cfg.title)+'</b>'+
    desc([t.season,t.job,t.transport].filter(Boolean).join(' · '))+desc(placeKeys(cfg).length+' places')+'</div></div>';
}
function rules(){
  pageId='rules';const l=cfg.laws;
  main('World rules',stage(2,4)+worldCard()+field('title','World name',cfg.title,'maxlength="42" placeholder="Name your world"')+go('askWorld','Review world questions','secondary','world')+
    mixLink('mk:worldMix',cfg.anime)+
    sel('playStyle','Play mode',playStyles,cfg.playStyle||'life')+
    desc('Life & Romance keeps everyday scenes in focus. Adventure RPG adds a campaign and tactical turns. Hybrid lets you dip into both. You can switch later.')+
    choice('mk:funds','Your starting money',fundsLabel(cfg,pc,true,null),'coins',icon('chev',18))+
    area('lore','What is true about this world?',cfg.lore,'Places, factions, technology, taboos…',1700)+
    sections('town',cfg.atlas?'Your places · '+placeKeys(cfg).length:'Name the places in town',placeKeys(cfg).map((id,i)=>field(id,cfg.atlas?kindLabel(cfg,id)+(cfg.atlas.known===id?' · Real landmark':''):['Meeting place','Shopping district','Waterfront'][i],titleBy(id),'maxlength="56"')).join('')+(cfg.atlas?desc('Selected landmarks use real names. Other venues, prices and travel times are fictional.') :''))+
    choice('mk:places','Places & scenery','Add, edit or delete places, rooms and scenery.','map',icon('chev',18))+
    (cfg.atlas?num('populationTarget','Local population target',populationTarget(cfg),1000,populationLimit)+
      desc('Choose 1,000 to 50,000 residents. About 90% live here when the story starts. New neighbors arrive over two weeks. Only the people you meet join the cast.')+
      sel('encounters','When to introduce new people',encounterModes,cfg.encounters)+desc('Your starting cast is up to you. New people get their own schedules, memories and relationships.'):'')+
    (cfg.atlas?sections('worldEvents','Chance events · What can happen?',eventFields(cfg)):'')+
    toggle('magic','Magic exists',cfg.magic,'Enable spells, transformations and magical quests.')+
    (cfg.magic?go('askMagic','Answer magic questions','light','spark')+sel('source','Where does power come from?',sources,l.source)+desc(sources[l.source][1])+columns(sel('cost','Casting cost',costs,l.cost),num('regen','MP per hour (%)',l.regen,0,100))+
    sel('visibility','How do people react?',visibility,l.visibility)+area('rules','Custom magic lore',l.rules,'Example: Only dragons can speak to the dead.','900')+desc('Custom lore guides AI writing. The controls above determine the mechanical rules.'):'')+
    sel('dice','Skill checks',diceModes,cfg.dice||'ask')+
    desc('The narrator can pause for a d20, roll for you, or let checks succeed. Talking is free of dice unless you attempt a risky action.')+
    sel('intimacy','Intimacy limit',{romance:'Romance only',fade:'Fade to black',adult:'Allow explicit adult text'},cfg.intimacy||'romance')+
    desc('Optional, consenting adults only. This never forces attraction. Explicit text requires a compatible model.'),
    'hero','Design your character','settings');
}
function captureRules(){
  const o={};read(o);
  if(validTarget(o.populationTarget))cfg.populationTarget=o.populationTarget;
  for(const key of ['title','lore','magic','intimacy','dice','encounters','playStyle'])if(key in o)cfg[key]=o[key];
  if(o.interruptPace)cfg.eventRules=readEvents(cfg,o);
  for(const key of Object.keys(cfg.laws))if(key in o)cfg.laws[key]=o[key];
  if(placeKeys(cfg).some(k=>k in o))cfg.locations=Object.fromEntries(placeKeys(cfg).map((k,i)=>[k,o[k]||cfg.atlas?.names[k]||presets[cfg.preset].names[i]]));
  if(cfg.atlas&&cfg.preset==='arcane'&&cfg.atlas.veil!==cfg.magic)generateWorld(cfg,cfg.answers);
  if(cfg.answers&&cfg.magic===false)cfg.answers.magic='No';
  if(cfg.answers&&cfg.magic===true&&cfg.answers.magic==='No')cfg.answers.magic='Yes';
  if(!cfg.magic&&pc.skill==='magic')pc.skill='insight';
}
function saveCharacter(){
  const c=who();read(c);
  c.mana=Math.min(c.maxMana,c.mana);
  if(c.hidden&&(!c.form||speciesOf(c).toLowerCase()===String(c.form).toLowerCase()))c.form=c.species==='Human'?'Disguised traveler':'Human';
  if(!c.hidden)c.form=speciesOf(c);
  if(c.hidden&&c.species!=='Human'&&c.look?.vessel==='My true form')applyFit(c,c.look);
  if(c.hidden&&c.roots?.belief&&lineageQuestions()[3].options.includes(c.roots.belief))c.roots.belief=c.awareness==='aware'?'They know exactly what they are':c.awareness==='suspects'?'They have doubts':c.form==='Human'?'They believe they are human':'They believe their everyday form is real';
  if(editing!=='player'){
    c.custom=true;
    if(c.relation!=='family'){delete c.guardian;delete c.playerFamily;}
    if(c.relation==='stranger'&&!(context.startsWith('change:')&&original.config.cast[editing].relation==='stranger'&&knownToPlayer(original.people[editing])))delete c.playerPast;
    if(c.relation!=='partner')delete c.commitment;
  }
}
function validChar(){
  const c=who();
  if(editing!=='player'&&!c.role)c.role='Resident';
  if(!sexOf(c)){err('Choose Male or Female.');return false;}
  try{
    if(editing==='player'){
       for(const x of Object.values(cfg.cast))checkPast(x.playerPast,pc,x);
    }else{
       checkPast(c.playerPast,pc,c);
       if(context.startsWith('change:')){
          for(const [peer,tie] of Object.entries(original.people[editing].castTies||{}))checkPast(tie.past,c,cfg.cast[peer]);
       }
    }
  }catch(e){err(e.message+' Edit Shared past before decreasing their age.');return false;}
  if(c.species==='Custom'&&!c.customSpecies?.trim()){err('Give this race a name.');return false;}
  if(!c.name.trim()){err('Give this character a name.');return false;}
  if(Object.entries({player:pc,...cfg.cast}).some(([k,x])=>k!==editing&&x.name.toLowerCase()===c.name.toLowerCase())){err('Choose a distinct name so the others know who you mean.');return false;}
  return true;
}
function character(){
  pageId='character';const c=who(),player=editing==='player',lock=context==='playerEdit';
  const restricted=['Certain bloodlines','Chosen individuals'].includes(cfg.magicAnswers?.users);
  const updating=lock||context.startsWith('change:');
  const mana=cfg.magic?(restricted?toggle('caster','Can use magic',c.caster===true,'This character meets the world’s conditions for casting.'):'')+columns(num('maxMana','Maximum MP',c.maxMana),num('mana',updating?'Current MP':'Starting MP',c.mana))+desc('Species sets a starting suggestion. You can change both values.'):'';
  const profile='<button data-act="mk:portraits" class="portrait-edit">'+portrait(c,'large')+'<span><b>'+(c.portrait?'Change portrait':'Choose a portrait')+'</b><small>Gallery, upload or generate</small></span>'+icon('edit',17)+'</button>';

  const human=c.species==='Human';
  const appearance=choice('mk:design','Design appearance',c.look?Object.keys(lookAnswers(c,c.look)).length+' details · review or change':human?'Face, hair, build, clothes and personal details':'Form, face, hair, build, clothes and '+speciesOf(c)+' traits','eye',icon('chev',18))+
      choice('mk:fit','Proportions & clothes',(sexOf(c)?sexOf(c)+' · ':'')+'Build, proportions, grooming and everyday outfit','bag',icon('chev',18))+
      area('appearance','Everyday appearance',c.appearance,'Answer the questions above or describe the visible details…',5000)+
      choice('mk:wardrobe','Wardrobe','Add outfits, pictures and a daily change limit.','bag',icon('chev',18));
  const formFields=human?'':toggle('hidden',player?'Keep my true nature secret':'Disguised in everyday life',c.hidden,player?'Only people who know or see you change will know.':'The everyday portrait uses the visible form.')+
    (c.hidden?field('form',player?'What do you pass as?':'What do people see?',c.form,'maxlength=60')+
       sel('awareness',player?'Do you know your true nature?':'Do they know what they are?',awarenessModes,c.awareness||'aware')+
       sel('knows','Who else knows?',arr(witnesses),c.knows||'Nobody')+
       desc('A character who doesn’t know can discover clues in play. Other people may know before they do.'):'');
  const lineage=!human?choice('mk:lineage','Origins & upbringing',c.roots?[c.roots.beginnings,c.roots.guardians].filter(Boolean).join(' · ')||'Edit childhood details':'Adoption, family secrets, memories and clues','journal',icon('chev',18)):'';
  const routine=cfg.atlas?
    sel('livingAt','Home address',{'':'Off the map',...Object.fromEntries(placeKeys(cfg).filter(k=>isAddress(cfg,k)).map(k=>[k,(k===playerHome(cfg)?'Shares your home · ':'')+titleBy(k)]))},homeOf(cfg,editing)||'')+
    desc('Add a home or apartment in Places & scenery. This is where they go between commitments.')+
    sel('base','Usual destination',{'':'Off the map',...Object.fromEntries(placeKeys(cfg).filter(k=>!isAddress(cfg,k)).map(k=>[k,titleBy(k)]))},workKey(cfg,c.base)||'')+
    sel('routine','Routine',{day:'Day shift',late:'Night shift',traveler:'Traveling',home:'At home'},c.routine||'day')+
    sel('week','Regular days off',weeks,c.week||'daily')+
    desc('Day 1 is Monday. Appointments take priority over ordinary routines.'):'';
  const school=placeKeys(cfg).some(k=>hasSchool(cfg,k));
  const enrollment=school?sections('schoolLife','School life',sel('club','Club or team',{'':'Use role and routine',...Object.fromEntries(Object.entries(clubs).filter(([k])=>k!=='magic'||cfg.magic).map(([k,v])=>[k,v[0]]))},c.club||'')+
    columns(sel('section','Homeroom',{A:'Class A',B:'Class B'},c.section||'A'),sel('lunch','Lunch break',{cafe:'Cafeteria',courtyard:'Courtyard'},c.lunch||'cafe'))+
    desc(player?'Your timetable is in the journal. You decide when to follow it.':'Choose the school under Daily routine. Students attend class and club on school days unless you make other plans.')):'';
  let body=(player&&!lock?stage(3,4):'')+profile+go('cardFiles','Import or save a character card','light','journal')+'<div class="gender" role="group" aria-label="Gender">'+genders.map(g=>go('gender:'+g,g,sexOf(c)===g?'selected':'')).join('')+'</div>'+
    field('name',player?'What should people call you?':'Name',c.name,'maxlength=42')+go('names','Generate names','secondary','dice')+
    columns(num('age','Age',c.age,18,99999),sel('species','Race',arr(origins),c.species))+(c.species==='Custom'?field('customSpecies','Custom race',c.customSpecies,'maxlength=48'):'');
  body+=enrollment;
  const cashLine=choice('mk:funds',updating?'Current money':'Starting money',fundsLabel(cfg,c,player,currentCash()),'coins',icon('chev',18));
  if(player){
    body+=cashLine;
    const skillList={...skills};if(!cfg.magic)delete skillList.magic;
    body+=go('askSpecies','Explore my background','secondary','journal')+lineage+formFields+
      appearance+sections('formdata',human?'Talents & skills':'True form & powers',
        (human?'':area('trueLook','Describe your true form',c.trueLook,'Black scales, silver horns, enormous wings…',3000))+
        area('abilities','Abilities and limits',c.abilities,human?'Plays by ear, cooks for a crowd…':'An extraordinary sense of smell…'))+
      (mana?sections('pools','Mana pool · '+c.mana.toLocaleString()+' / '+c.maxMana.toLocaleString()+' MP',mana,c.species!=='Human'):'')+
      sel('skill','What are you good at? (+3)',skillList,c.skill)+
      area('bio','What shaped you?',c.bio,'A former guard, a student transported from Earth…')+
      '<div class="pills">'+['Start over','Find a way home','Seek adventure','Make friends','Protect someone'].map(g=>go('goal:'+g,g,pc.goal===g?'active':'')).join('')+'</div>'+
      field('goal','What do you want?',c.goal,'maxlength=180');
  }else{
    body+=field('role','Role',c.role,'maxlength=48')+
      ((context==='default'||drafting)&&!core.includes(editing)&&!c.sceneOnly?
        linkButton('mk:links',editableCards(cfg),worldKey(editing,c))+circleButton('mk:circleSelf'):'')+cashLine+
      (hasPhone(cfg)?toggle('sharedNumber','Already exchanged numbers',!!c.sharedNumber,'Add this person to your phone from the start. Otherwise you can exchange numbers in the story.'):'')+
      toggle('mainCharacter','Main character',!!c.mainCharacter,'Remember 500 recent and 2,000 important moments, plus 20 pins and a longer searchable history.')+go('askCast','Explore their background','secondary','journal')+lineage+formFields+appearance+
      (!human?area('trueLook','True form',c.trueLook,'Their natural features…',3000):'')+
      sel('relation','How do you know each other?',getChoices(relations),c.relation)+desc(c.playerFamily?'Your '+c.playerFamily.toLowerCase():relations[c.relation][3])+
      (c.relation==='partner'?sel('commitment','Starting relationship',Object.fromEntries(Object.entries(startingCommitments).map(([key,stage])=>[key,sexOf(c)?titleAndStage(stage,c):stage])),c.commitment||'dating'):'')+
      (pc.roots&&c.relation==='family'?toggle('guardian','Helped raise you',!!c.guardian,'Uses your childhood answers about what your caregivers knew.'):'')+
      go('askHistory','Answer relationship questions','light')+area('history','Your shared history',c.history,'A memory you both have, a favor or an old grudge…')+
      (c.relation!=='stranger'||context.startsWith('change:')&&knownToPlayer(original.people[editing])?
        pastButton('mk:past',c.playerPast,'Your shared past'):'')+
      choice('mk:types','Personality · '+c.dere,dere[c.dere][0],'heart',icon('chev',18))+
      choice('mk:temperament','Inner life',c.temperament?Object.keys(c.temperament).length+' answers · Review or edit':'Closeness, boundaries, ambitions and habits.','spark',icon('chev',18))+
      area('personality','Personality and motives',c.personality,'What do they want? What do they hide?')+
      sel('style','Speaking style',arr(styles),c.style)+area('sample','Example dialogue',c.sample,'A line in their voice. The AI uses it for style.')+
      sections('voiceDesign','Voice & mannerisms',
        desc('Optional direction for AI dialogue. Describe habits and phrasing. Leave any field blank to let the model decide.')+
        field('interest','Interests and passions',c.interest||'','maxlength=220 placeholder="Repairing old cameras"')+
        area('mannerisms','In person',c.mannerisms,'Folds paper when nervous. Talks faster when excited.',360)+
        (hasPhone(cfg)?area('textStyle','Text messages',c.textStyle,'Short lowercase texts, dry jokes, no emoji.',360)+
        area('callStyle','Phone calls',c.callStyle,'Warmer than in person. Goes quiet when choosing words.',360):''))+

      sections('persona','Daily routine',routine+sel('goal','Personal priority',aims,c.goal||'social')+
        (cfg.atlas?'':!core.includes(editing)?sel('route','Daily routine',{elara:'Host',marcus:'Patrol',nia:'Deliveries',darius:'Trade'},c.route):desc('This founding character has a regular job in town.')))+
      (mana?sections('pools','Mana pool · '+c.maxMana.toLocaleString()+' MP',mana):'');
  }
  if(context==='default'){
    panel('Default character',desc('Choose their starting design and relationship for new scenes. Current stories keep their own version.')+body,
      go('random','Randomize','secondary','dice')+go('doneChar','Save default','primary','check'),'wc:main',true);
  }else main(player?'Your character':'Edit character',body,player?lock?'savePlayer':'cast':'doneChar',player?lock?'Save character':'Meet your cast':'Save character',player?lock?'':'rules':context.startsWith('change:')||context==='author'?'':'castBack',go('random','Randomize','secondary','dice'));
  if(!player&&!updating){
    const update=()=>{
      const preview={...c};read(preview);
      $('[data-act="mk:funds"] small').textContent=fundsLabel(cfg,preview,false,null);
    };
    for(const el of document.querySelectorAll('[data-field="role"],[data-field="livingAt"],[data-field="goal"]'))el.addEventListener('input',update);
  }
}
let incomingCard=null;
function filesPanel(){
 pageId='cardFiles';incomingCard=null;
 const c=who();
 panel('Character card',
    '<h3>Bring a character into this world</h3>'+
    desc('Open an Emberfall character JSON file. You can review their description and artwork first.')+
    go('importCard','Open a character file','primary','bag')+
    '<h3>Take a copy with you</h3>'+
    desc('A character file includes their identity, appearance, true form, artwork and maximum mana. Cast files also include personality and voice. Conversations, memories, relationships and API keys stay here.')+
    go('exportCard','Save character file','secondary','journal')+
    (c.name?'<div class="preview">'+portrait(c,'large')+esc(c.name)+'</div>':''),'','mk:editBack');
}
function chooseCard(){
 const source=$('[data-act="mk:importCard"]');
 pickFile('.json,application/json',async file=>{
   if(!source?.isConnected||source.disabled)return;
   source.disabled=true;
   try{
     const c=await openCharacter(file,receivePic);
     if(!source.isConnected)return;
     incomingCard=c;
     const player=editing==='player';
     panel('Review character',
       '<div class="preview">'+portrait(c,'large')+'<strong>'+esc(c.name)+'</strong></div>'+
       '<small>'+esc([c.age,c.gender,speciesOf(c),!player?c.role:''].filter(Boolean).join(' · '))+'</small>'+
       '<p>'+esc(c.appearance)+'</p>'+
       (player?'':desc([c.dere,c.style+' voice',c.personality].filter(Boolean).join(' · ')))+
       (illustration(c)?'<details><summary>Full illustration'+icon('down')+'</summary><img class="fullart" src="'+esc(illustration(c))+'" alt="Full character artwork"></details>':'')+
       noteText('This replaces the design and artwork in the editor. Existing memories and relationships stay with this world. Review the character before saving.'),
       go('applyCard','Use this card','primary','check'),'mk:cardFiles');
   }catch(e){if(source.isConnected)err(e.message);}
   finally{source.disabled=false;}
 });
}
function saveCardFile(){
 const text=writeCharacter(who());
 if(native()?.exportCard)return native().exportCard(text);
 if(native()?.exportSave)return native().exportSave(text);
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 link.download='Emberfall-'+who().name.replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,42)+'-card.json';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
function addPerson(design){
  const n=nextId(cfg);editing=n;portraitDraft=null;formArt=false;
  if(design)cfg.cast[n]=structuredClone(design);
  else{
    const live=context==='author'||context==='default';
    cfg.cast[n]={...extraPerson(0),name:'',role:'',appearance:'',personality:'',portrait:'',dere:'Natural',week:'auto',
      worldKey:uid(),...(['author','fresh','scene'].includes(context)?{sceneOnly:true}:{}),
      ...(live&&cfg.atlas?{town:currentTown(original)}:{}),base:cfg.atlas?roleKey(cfg,'work',live?currentTown(original):local)||'':'',routine:'day',resides:false};
    setGender(cfg.cast[n],'');
  }
  if(context==='default')copyLinks(cfg,withLinks(editableCards(cfg),pendingLinks));
  character();
}
function castPage(){
  pageId='cast';
  const people=Object.entries(cfg.cast);
  main('Your cast',stage(4,4)+'<h3>Who’s in your world?</h3>'+desc(pc.name+' · '+formatMoney(cfg,startingMoney(cfg,pc,true)))+
    (people.length?desc('Tap a character to edit their appearance, voice, schedule or history.'):noteText('You can begin on your own. Add anyone you already know, or meet new people as you play.'))+
    (editableCards(cfg).length>=2?linkButton('mk:network',editableCards(cfg)):'')+
    (people.length<64?circleButton('mk:circle',!editableCards(cfg).length):'')+
    (people.length<64?familyButton('mk:family'):'')+
    people.map(([key,c])=>'<div class="linepair"><button type="button" data-act="mk:edit:'+key+'" class="row">'+portrait(c)+'<span><b>'+esc(c.name)+'</b> · '+esc(c.role)+'<small>'+esc(c.relation==='partner'?titleAndStage(startingCommitments[c.commitment||'dating'],c):relations[c.relation][0])+' · '+esc(c.dere)+' · '+esc(formatMoney(cfg,startingMoney(cfg,c,false)))+'</small></span>'+icon('edit',17)+'</button>'+(!core.includes(key)?topbutton('remove:'+key,'close','Remove character'):'')+'</div>').join('')+
    (people.length<64?go('add','Add a character','secondary','plus'):'')+
    (cfg.atlas?desc('New people · '+encounterModes[cfg.encounters]):desc('These characters belong to the optional example.')),'sceneSetup',people.length?'Choose a scene':'Continue solo','heroBack');
}
async function useJob(src,id){
  sourcePicture=id;
  const photo=await receivePic(src);portraitResult(photo);
}
let gallery;
function portraits(){
  pageId='portraits';
  const c=who(),jobs=portraitJobs().length;
  gallery??=portraitGallery(cfg.preset);
  const art=illustration(c);
  const chosen=portrait(c,'large');
  const tile=gallery.contains(c.portrait)?'<button type="button" data-act="mk:pick:'+c.portrait+'" aria-label="Preview current portrait">'+chosen+'</button>':chosen;
  const current='<section class="galleryHeader">'+tile+'<div><b>'+esc(c.name||'Your character')+'</b>'+
    desc(c.portrait?'Current portrait':'No portrait selected')+'</div>'+
    (art?topbutton('viewArt','eye','View full illustration'):'')+'</section>';
  main('Choose a portrait',current+
    '<div class="galleryTools">'+go('upload','Import','secondary','picture')+go('generate','Generate','secondary','spark')+'</div>'+
    (jobs?go('studio','Portrait studio · '+jobs,'secondary','spark'):'')+
    gallery.controls(),'editBack','Done','editBack');
  gallery.bind(c);
}
let generator=native()?'openrouter':'chatgpt',pendingImage=null,framing='head';
let imageChoices=portraitModels,artStyle=preferredArt();
const modelPrefs={gemini:'gemini-3.1-flash-image',openai:'gpt-image-1',openrouter:defaultImage};
const savedModel=p=>modelPrefs[p]&&localStorage.getItem('portraitModel.'+p)||modelPrefs[p];
function imageOptions(selected){
  return sel('imageChoice','Choose an image model',{...Object.fromEntries(imageChoices.map(m=>[m.id,m.name])),custom:'Custom model ID…'},imageChoices.some(x=>x.id===selected)?selected:'custom');
}
function referenceOption(selected){
  const c=who(),src=illustration(c)||(c.portrait?.startsWith('data:image/')?c.portrait:'');
  if(!src||!supportsReference(imageChoices.find(m=>m.id===selected)))return '';
  return '<div class="refCard"><img src="'+esc(src)+'" alt="Current portrait">'+
    toggle('useReference','Use this portrait as a reference',false,'Sends a copy to OpenRouter for this image. Extra charges may apply.')+'</div>';
}
function updateReference(model){
  const box=$('#imageReference');
  if(box)box.innerHTML=referenceOption(model);
  if($('#imagePrice'))$('#imagePrice').textContent=imageHint(model);
}
async function showImagePrice(){
  const out=$('#imagePrice'),field=$('[data-field=model]');
  if(!out||!field)return;
  const id=field.value.trim();
  out.textContent='Checking published rates…';
  try{
    const price=await checkImagePrice(id);
    if(field.isConnected&&id===field.value.trim())out.textContent=price;
  }catch(e){if(field.isConnected&&id===field.value.trim())out.textContent='Could not confirm a price. Check OpenRouter before generating.';}
}
async function refreshImageModels(){
  const root=$('#imageChoices'),status=$('#imageStatus');
  if(!root)return;
  status.textContent='Checking the public image catalog…';
  try{
    const models=await checkCatalog('image');
    if(!root.isConnected)return;
    if(!models.length)throw Error('No compatible models found.');
    const model=$('[data-field=model]').value.trim();
    imageChoices=models;
    root.innerHTML=imageOptions(model);updateReference(model);
    status.textContent=models.length+' image models available. '+(models.some(m=>m.id===model)?'Your selection is listed.':'Your current model ID is not listed. Pick an available model.');
  }catch{if(root.isConnected)status.textContent='Could not load the catalog. Your selection has not changed.';}
}
const suggested=()=>portraitPrompt(cfg,who(),framing==='full',formArt&&who().species!=='Human'&&who().hidden,artStyle);
const providers={chatgpt:'ChatGPT account · copy prompt',gemini:'Gemini · Nano Banana 2',openai:'OpenAI Images API',openrouter:'OpenRouter Images'};
function genPanel(){
  pageId='generate';const c=who(),gpt=generator==='chatgpt';
  const imageModel=savedModel(generator);
  panel('Create portrait',
    sel('provider','How should it be made?',providers,generator)+
    (c.species!=='Human'&&c.hidden?sel('formArt','Which appearance?',{everyday:'Everyday · '+c.form,true:'True form · '+speciesOf(c)},formArt?'true':'everyday'):'')+
    sel('framing','Framing',{head:'Square portrait',full:'Full body · taller image'},framing)+
    styleControls('portraitStyle',artStyle)+
    area('prompt','Portrait prompt',portraitDraft??suggested(),'Describe one adult character.',4000)+
    go('refreshPrompt','Rebuild from character card','light','refresh')+
    (gpt?noteText('Copy the prompt, paste it into ChatGPT and create the image. Save the result and import it here.'+(native()?' Or share the image to Emberfall.':''))+go('upload','Import the finished image','secondary','bag'):

      (generator==='openrouter'?'<div id="imageChoices">'+imageOptions(imageModel)+'</div><div class="imageTools">'+go('imageModels','Live models','secondary','search')+go('imagePrice','Check price','secondary','coins')+'</div>'+
        '<small id="imagePrice" aria-live="polite">'+esc(imageHint(imageModel))+'</small><small id="imageStatus" aria-live="polite"></small>':'')+
      field('model',generator==='openrouter'?'Image model ID':'Image model',imageModel,'maxlength="180" autocomplete="off" autocapitalize="none"')+
      (generator==='openrouter'?'<div id="imageReference">'+referenceOption(imageModel)+'</div>':'')+
      keyControls(generator,true)+
      noteText('Sends your prompt to this provider and may use paid credits.'+(generator==='openrouter'?' Saved OpenRouter keys are shared with dialogue.':''))),
    go(gpt?'chatgpt':'makeImage',gpt?'Copy & open ChatGPT':'Generate using credits','primary','spark'),'mk:portraits');
  bindStyle('portraitStyle',next=>{
    const prompt=$('[data-field=prompt]'),edited=prompt.value!==suggested();
    artStyle=next;
    if(edited){
      portraitDraft=prompt.value;
      if(!styleProblem(next))$('#styleResult').textContent='Your prompt edits are intact. Tap Rebuild from character card to apply the new style.';
    }else{portraitDraft=null;prompt.value=suggested();}
  });
}
function portraitResult(photo){
  pendingImage=photo;pageId='review';
  const slider=(label,index,min,max,step=1)=>'<label class="field">'+label+'<input type="range" data-crop="'+index+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+photo.initial[index]+'"></label>';
  panel('Review portrait','<div class="cropper"><img alt="Full illustration" src="'+photo.source+'"><img id="avatarPreview" alt="Chat portrait" src="'+photo.avatar+'"></div>'+
    desc('Keep the full artwork and frame the chat portrait for '+who().name+'.')+
    slider('Zoom',0,1,4,.01)+slider('Up or down',1,0,100)+slider('Left or right',2,0,100),
    go('generate','Try again','secondary')+go('keepImage','Use portrait','primary','check'),'mk:portraits');
  const controls=[...document.querySelectorAll('[data-crop]')];
  for(const el of controls)el.oninput=()=>{
    photo.avatar=photo.crop(...controls.map(x=>+x.value));$('#avatarPreview').src=photo.avatar;
  };
}

export function incomingImage(src){
  if($('#panel').open&&$('#panel [data-act^="mk:"]')&&['generate','review','portraits','character'].includes(pageId))return receivePic(src).then(portraitResult);
  return false;
}
function makeContact(){
  read(sc);
  if(sc.contactId==='new')sc.contactId='';
  if(Object.keys(cfg.cast).length>=64)return err('Your cast is full.');
  sc.draftContact=nextId(cfg);
  addPerson();
}
function sceneWithContacts(viaModel){
  if(cfg.atlas&&cfg.populationSeed==null)cfg.populationSeed=original?.population?.seed??Math.floor(Math.random()*4294967296);
  if(!sc.follow)return buildScene(cfg,sc,null,viaModel);
  const added=Object.keys(cfg.cast).filter(id=>!Object.hasOwn(original.config.cast,id));
  if(!added.length)return buildScene(cfg,sc,original,viaModel);
  // Register a remote contact on the new branch only. No greeting, visit,
  // elapsed turn or "met here" memory belongs to the previous scene.
  const base=snapshot(original,{...cfg,cast:original.config.cast});
  for(const id of added){
    const design={...cfg.cast[id]};delete design.castLinks;
    if(registerDefault(base,design)!==id)throw Error('Unable to add this character.');
  }
  seedConnections(base,pendingLinks,added);
  return buildScene({...cfg,cast:base.config.cast},sc,base,viaModel);
}
function chooseOpening(mode,fromList=false){
  if(!fromList)read(sc);
  if(fromList){
    if(sc.kind!=='custom'){sc.kind='custom';delete sc.answers;sc.opening='';}
    sc.contactFirst=true;
  }
  if(mode==='none'&&sc.contactFirst){sc.kind='daily';delete sc.contactFirst;}
  sc.contactMode=mode;
  const people=Object.keys(cfg.cast);
  if(mode!=='none'&&people.length===1)sc.contactId=people[0];
  if(fromList){
    scenes();
    document.querySelector('.openingPhone')?.scrollIntoView({block:'start'});
  }else keep(scenes);
}
function missingContact(){
  return hasPhone(cfg)&&['text','call'].includes(sc.contactMode)&&!phoneOpening(cfg,sc);
}
function scenes(){
  pageId='scene';
  const story=sc.kind==='letter',mission=findMission(sc.kind);
  const list=Object.entries(cfg.cast),remote=phoneOpening(cfg,sc);
  const standalone=sc.contactFirst&&sc.contactMode!=='none';
  const label=standalone?(sc.contactMode==='text'?'Text message':'Incoming call'):sc.kind==='local'?cfg.atlas.lead.title:openers[sc.kind][0];
  const intro=standalone?'Start by phone, or choose a story and add a text or call to it.':sc.kind==='local'?cfg.atlas.lead.message:openers[sc.kind][1];
  const inRoom=list.filter(([id])=>!remote||sc.contactId!==id);
  main('New scene',stage(1,2)+'<h3>'+esc(cfg.title)+'</h3>'+(castWarning?noteText(castWarning):'')+choice('mk:stories',label,intro,standalone?sc.contactMode==='call'?'phone':'message':mission?'do':'journal',icon('chev'))+
    mixLink('mk:sceneMix',direction(cfg,sc),sc.anime?'Genres & tropes · This scene':cfg.anime?'Genres & tropes · From world':'Genres & tropes')+
    go('askStory','Shape this story','light','feather')+
    sel('playStyle','Play mode',playStyles,sc.playStyle||cfg.playStyle||'life')+
    field('title','Scene title',sc.title,'maxlength=58 placeholder="'+esc(label)+'"')+
    (story?desc('The mystery begins in the evening with the keeper and guard. Choose another story to set the location, time and guests.'):
    columns(sel('place','Starting location',Object.fromEntries(placeKeys(cfg).map(k=>[k,titleBy(k)])),sc.place),sel('time','Start time',{...(sc.follow?{same:'Continue now'}:{}),'07:00':'Morning',...(placeKeys(cfg).some(k=>hasSchool(cfg,k))?{'08:30':'Homeroom','10:15':'Class break'}:{}),'12:00':'Noon','16:00':'Afternoon','19:42':'Evening','22:00':'Night','00:00':'Midnight'},sc.time))+
    '<div id="openingArea"></div>'+
    openingPicker(cfg,sc,Object.keys(cfg.cast).length<64)+
    (inRoom.length?'<div><b>'+(remote?'Who’s physically here?':'Who’s here?')+'</b><small>Guests stay for 90 game minutes, then return to their routines.</small></div><div class="pills castchips">'+inRoom.map(([id,c])=>'<button data-act="mk:guest:'+id+'" class="'+(sc.guests.includes(id)?'active':'')+'">'+portrait(c)+esc(c.name)+'</button>').join('')+'</div>'+
    toggle('closed','Only invited characters',sc.closed,'Keep others out for the opening 90 minutes.'):remote?desc('Nobody else is invited to join you in person.'):noteText('You’ll start alone. '+(cfg.encounters==='off'?'Create characters in Nearby when you’re ready.':'Meet people as you explore or use Nearby to introduce someone.')))+
    (direction(cfg,sc)?'':sel('tone','Tone',tones,sc.tone))+
    area('premise','Scene notes',sc.premise,'The storm has cut us off. There’s a rumor about a stranger…',1200)+
    sections('opening','Write or generate an opening',openingFields(sc,openingModel)))+
    desc(sc.follow?'Keeps this timeline’s people and memories. New default characters begin with their own routines.':'Starts with your world’s default characters and starting relationships.'),'romance','Story preferences',context==='create'||context==='clone'?'castBack':'',go('playDefault','Play now','secondary'));
  guardOpening(sc);
  const place=$('[data-field=place]');
  if(place&&cfg.atlas){
    const rooms=()=>{
      const id=place.value;
      const list=startingAreas({config:cfg,place:id});
      $('#openingArea').innerHTML=hasSchool(cfg,id)?sel('startRoom','Start in',Object.fromEntries(list.map(([k,n])=>[k,n])),sc.startRoom||'main'):'';
    };
    place.addEventListener('change',()=>{delete sc.startRoom;rooms();});
    rooms();
  }
}
function browse(type,filter='',restore=false){
  pageId='browse';selector=type;
  const calls=hasPhone(cfg)?[['phoneText','Text message','Begin with a private message from a cast member.','Start by phone'],['phoneCall','Incoming call','Answer or decline a call from a cast member.','Start by phone']]:[];
  const entries=type==='story'?[...calls,...Object.entries(openers).filter(([k])=>!findMission(k)&&(k!=='local'||cfg.atlas)&&k!=='letter'&&(cfg.magic||k!=='portal')).map(([k,[name,desc]])=>[k,name,desc,k==='letter'?'Mystery':'Everyday scenes']),
    ...missions.filter(m=>cfg.magic||m.genre!=='Magic').map(m=>[m.key,m.title,m.hook,m.genre])]:
    type==='types'?Object.entries(dere).map(([k,[d,cue]])=>[k,k,d+'  “'+cue+'”','Character']):Object.values(routes).map(r=>[r.name,r.name,r.desc,r.category]);
  const value=type==='story'?(sc.contactFirst?(sc.contactMode==='text'?'phoneText':'phoneCall'):sc.kind):type==='types'?who().dere:sc.arcs[routeEditor];
  const groups=[...new Set(entries.map(r=>r[3]))];
  const list=()=>entries.filter(r=>(genre==='All'||genre===r[3])&&r.join(' ').toLowerCase().includes(filter.toLowerCase())).map(([k,name,d,g])=>choice('mk:choose:'+k,name,d,k==='phoneText'?'message':k==='phoneCall'?'phone':'',value===k?icon('check'):'',value===k?'selected':'')).join('')||'<p>No matches. Try a different search.</p>';
  panel(type==='story'?'Story & adventure':type==='types'?'Personality types':'Relationship arcs',
    '<input class="searchbox" placeholder="Search '+entries.length+' choices…" aria-label="Search choices">'+(groups.length>1?'<div class="pills">'+['All',...groups].map(g=>go('filter:'+g,g,g===genre?'active':'')).join('')+'</div>':'')+'<div id="options">'+list()+'</div>','','mk:'+(type==='story'?'sceneBack':type==='types'?'editBack':'romanceBack'),true);
  $('.searchbox').oninput=e=>{filter=e.target.value;$('#options').innerHTML=list();};
}
function romance(){
  pageId='romance';
  const options=Object.entries(cfg.cast).filter(([k,c])=>c.relation!=='family');
  main('Story preferences',stage(2,2)+'<h3>How should relationships unfold?</h3>'+
    sel('romance','Romance pace',romances,sc.romance)+
    desc({off:'No flirting or confessions. Focus on adventure and friendship.',slow:'Trust grows before affection. Expect more time together before a confession.',natural:'Let the cast respond at their own pace.',bold:'Feelings can develop quickly. You still decide your response.'}[sc.romance])+
    (sc.romance==='off'?'':sel('dynamic','Group dynamic',dynamics,sc.dynamic)+noteText(dynamics[sc.dynamic][1])+
    (cfg.atlas?toggle('newRomance','Let new people develop feelings',sc.newRomance!==false,'New encounters can join this story’s romance arcs. Family stays platonic.'):'')+
    '<div><b>Potential love interests</b><small>Choose who can develop feelings. Tap an arc to change it. Family stays platonic.</small></div>'+
    (!options.length?desc('You can choose individual arcs after you meet someone.'):'')+options.map(([k,c])=>'<div class="routecard"><div class="flex">'+portrait(c)+'<span class="grow"><b>'+esc(c.name)+'</b>'+desc(c.dere)+'</span><input aria-label="Include '+esc(c.name)+'" type="checkbox" data-focus="'+k+'" '+(sc.focus.includes(k)?'checked':'')+'></div>'+
      (sc.focus.includes(k)?choice('mk:arc:'+k,sc.arcs[k],routes[sc.arcs[k]].desc,'',icon('chev',16)):'')+'</div>').join(''))+
    (sc.kind==='letter'?'':desc('Your scene begins with the characters you invited. Other relationships can develop as you meet them.')),
    'play','Begin scene','sceneBack');
}
function trimFocus(){
  const limit=sc.dynamic==='single'?1:sc.dynamic==='triangle'?2:10;
  sc.focus=sc.focus.filter(id=>cfg.cast[id]&&cfg.cast[id].relation!=='family').slice(0,limit);
}
function namePicker(){
  pageId='names';const c=who();
  suggestedNames=nameIdeas(cfg,c,nameStyle,nameFormat);
  panel('Generate names',desc([sexOf(c),speciesOf(c),townInfo(cfg,townOf(cfg,c))?.city||cfg.title].join(' · '))+
    columns(sel('nameStyle','Name style',nameStyles(cfg,c),nameStyle),sel('nameFormat','Order',{given:'First name',full:'First, family',family:'Family, first'},nameFormat))+
    '<div class="cards namegrid">'+suggestedNames.map((n,i)=>go('pickName:'+i,n,'secondary')).join('')+'</div>'+
    field('ownName','Write my own',c.name,'maxlength=42 placeholder="Character name"'),
    go('otherNames','More names','secondary','dice')+go('myName','Use name'),'mk:editBack');
}
function withGender(next){
  if(sexOf(who()))return next();
  pageId='gender';afterGender=next;
  panel('Choose a gender',desc('Which set of names and appearance questions should I use?')+'<div class="gender">'+genders.map(g=>go('gender:'+g,g,'secondary')).join('')+'</div>','','mk:editBack');
}
function randomize(){
  const c=who();
  if(!sexOf(c))setGender(c,choose(genders));
  c.name=nameIdeas(cfg,c,'world','given')[0];c.age=20+Math.floor(Math.random()*24);
  c.portrait='';delete c.illustration;c.trueLook='';delete c.generatedTrue;
  c.personality=choose(['Forthright and loyal, with an eye for detail.','Quietly ambitious and a terrible liar.','An irrepressible optimist who dislikes being alone.','A reserved risk-taker with dry humor.']);
  applyLook(c,completeLook(cfg,c),true);
  if(editing==='player'){c.goal=choose(['Find a lost friend','Clear my name','Start a new life']);c.bio=c.personality;}
  else {c.style=choose(styles);c.dere=choose(Object.keys(dere).slice(1,-1));}
}

export async function makeAction(key,session,forgetKey){
  try{return await executeAction(key,session,forgetKey);}
  finally{queueDraft();}
}
async function executeAction(key,session,forgetKey){
  const [,a,v]=key.split(':');
  if(a.startsWith('q'))return quizAction(a,v);
  try{
    switch(a){
      case 'preset':
        if(cfg.preset!==v||cfg.undecided){cfg=blankConfig(v);pc=cfg.player;}
        askWorld();break;
      case 'askWorld':captureRules();askWorld();break;
      case 'askMagic':captureRules();askMagic();break;
      case 'gender':{
        if(pageId==='character')saveCharacter();
        const c=who(),next={...c};setGender(next,v);
        switchLook(cfg,next,sexOf(c));Object.assign(c,next);portraitDraft=null;
        if(pageId==='gender')afterGender();else keep(character);
        break;
      }
      case 'names':saveCharacter();withGender(namePicker);break;
      case 'pickName':who().name=suggestedNames[+v];character();break;
      case 'myName':{const name=$('[data-field=ownName]').value.trim();if(!name)return err('Enter a name.');who().name=name;character();break;}
      case 'otherNames':namePicker();break;
      case 'funds':{
        if(pageId==='rules'){captureRules();editing='player';}else saveCharacter();
        openFunds(pageId);break;
      }
      case 'fundsBack':leaveFunds();break;
      case 'applyFunds':{
        const next=readFunds(cfg,cashDraft);
        if(currentCash()!=null)balanceEdit=next.units;
        else who().wallet=next;
        leaveFunds();break;
      }
      case 'wardrobe':saveCharacter();saveSetup();pageId='wardrobe';
        closet(cfg,editing,{save:next=>{cfg=next;pc=cfg.player;character();saveSetup();pageId='wardrobe';},back:character});break;
      case 'places':captureRules();saveSetup();pageId='places';
        locationsPanel(cfg,{save:next=>{cfg=next;pc=cfg.player;if(!placeKeys(cfg).includes(sc.place))sc.place=startKey(cfg);rules();saveSetup();pageId='places';},back:rules});break;
      case 'fit':{
        saveCharacter();
        withGender(()=>{
          const c=who(),scroll=$('.pbody')?.scrollTop||0;
          const back=()=>{character();$('.pbody').scrollTop=scroll;};
          saveSetup();pageId='fit';
          openFit(cfg,c,answers=>{
             applyFit(c,answers);portraitDraft=null;
             back();saveSetup();
          },back);
        });
        break;
      }
      case 'fitSave':case 'fitTab':case 'fitFill':case 'fitClose':return fitAction(a,v);
      case 'design':saveCharacter();withGender(()=>askLook(false));break;
      case 'lineage':saveCharacter();askLineage(false);break;
      case 'askSpecies':saveCharacter();withGender(()=>askSpecies(pc));break;
      case 'askHistory':saveCharacter();askHistory();break;
      case 'askCast':saveCharacter();withGender(()=>askCast());break;
      case 'worldMix':case 'sceneMix':{
        const world=a==='worldMix';
        if(world)captureRules();else read(sc);
        saveSetup();pageId=world?'blendWorld':'blendScene';
        const apply=value=>{
          const owner=world?cfg:sc;
          if(value)owner.anime=value;else delete owner.anime;
          if(world)rules();else scenes();
          saveSetup();
        };
        return editDirection(world?cfg.anime:direction(cfg,sc),{
          where:world?'Your world':'This scene',back:world?'mk:rules':'mk:sceneBack',save:apply,
          inherit:!world&&sc.anime?()=>apply(null):null});
      }
      case 'askStory':read(sc);askStory();break;
      case 'settings':captureRules();settings();break;
      case 'rules':
        if(pageId==='settings'){read(cfg);if(!cfg.title)return err('Give your world a name.');}
        if(pageId==='character')saveCharacter();
        rules();break;
      case 'hero':captureRules();if(!cfg.title)return err('Give your world a name.');if(new Set(Object.values(cfg.locations).map(x=>x.toLowerCase())).size!==placeKeys(cfg).length)return err('Give each location a distinct name.');editing='player';character();break;
      case 'heroBack':editing='player';portraitDraft=null;formArt=false;character();break;
      case 'goal':saveCharacter();pc.goal=v;keep(character);break;
      case 'cast':saveCharacter();if(validChar())castPage();break;
      case 'savePlayer':saveCharacter();if(validChar())await callback(null,cfg);break;
      case 'random':saveCharacter();randomize();character();break;
      case 'edit':editing=v;portraitDraft=null;formArt=false;character();break;
      case 'castBack':
        if(sc.draftContact){
          delete cfg.cast[sc.draftContact];delete sc.draftContact;editing='player';scenes();break;
        }
        if(pageId==='character')saveCharacter();castPage();break;
      case 'addContact':makeContact();break;
      case 'add':addPerson();break;
      case 'circle':case 'circleSelf':{
        const individual=a==='circleSelf';
        if(individual){saveCharacter();if(!validChar())break;}
        const list=editableCards(cfg),focus=individual?worldKey(editing,who()):null;
        copyLinks(cfg,list);
        const defaults=context==='default';
        openCircle(cfg,{focus,allowed:new Set(list.map(c=>c.worldKey)),reserve:defaults?original.config:null,
          scope:defaults?'Save this character and their circle as defaults for new scenes.':'New world · You choose who is present when the scene opens.',
          cancel:individual?character:castPage,
          save:async plan=>{
            if(defaults)return callback(null,who(),plan);
            cfg=circleInWizard(cfg,plan);pc=cfg.player;
            castPage();saveSetup();
          }});
        break;
      }
      case 'family':{
        openFamily(cfg,{scope:'New world · This relative will be part of your default cast.',cancel:castPage,
          save:result=>{
            const id=nextId(cfg);
            cfg={...result.config,cast:{...result.config.cast,[id]:result.card}};
            pc=cfg.player;copyLinks(cfg,result.cards);
            castPage();saveSetup();
          }});
        break;
      }
      case 'past':{
        saveCharacter();
        const c=who(),scroll=$('.pbody').scrollTop;
        if(!c.name.trim())return err('Give this person a name first.');
        const done=()=>{character();$('.pbody').scrollTop=scroll;saveSetup();};
        openPast({cfg,a:pc,b:c,kind:c.relation,past:c.playerPast,cancel:done,
          save:past=>{if(past)c.playerPast=past;else delete c.playerPast;done();}});
        break;
      }
      case 'links':case 'network':{
        const individual=a==='links';
        if(individual){
          saveCharacter();
          if(!who().name?.trim())return err('Name this character before choosing connections.');
        }
        const list=editableCards(cfg),focus=individual?worldKey(editing,who()):null;
        copyLinks(cfg,list);
        const scroll=$('.pbody').scrollTop;
        openLinks(list,{cfg,focus,design:context==='default',
          save:async cards=>{copyLinks(cfg,cards);saveSetup(true);},
          done:()=>{if(individual)character();else castPage();$('.pbody').scrollTop=scroll;saveSetup();}
        });
        break;
      }
      case 'remove':delete cfg.cast[v];copyLinks(cfg,keepLinks(editableCards(cfg)));castPage();break;
      case 'doneChar':saveCharacter();if(validChar()){
        if(sc.draftContact===editing){
          delete sc.draftContact;
          sc.contactId=editing;sc.arcs[editing]='Open-ended';
          if(who().relation!=='family')sc.focus.push(editing);
          if(!['text','call'].includes(sc.contactMode))sc.contactMode='text';
          scenes();$('.openingPhone')?.scrollIntoView({block:'start'});break;
        }
        if(context==='default'){await callback(null,who());break;}
        if(context==='author'){
          const story=snapshot(original);
          delete story.lastReply;
          introduce(story,who(),{source:'authored',duration:90});
          await callback(story);
        }else if(context.startsWith('change:'))await callback(null,cfg);else castPage();
      }break;
      case 'sceneSetup':{
        const names=[pc,...Object.values(cfg.cast)].map(c=>c.name.trim().toLowerCase());
        if(names.some(n=>!n)||names.length!==new Set(names).size)return err('Each character needs a unique name.');
        if(Object.values(cfg.cast).some(c=>!sexOf(c)&&cfg.atlas))return err('Pick a gender for each character first.');
        validateLinks(editableCards(cfg),pc);
        sc=sceneDefaults(cfg);if(sc.kind==='letter')sc.kind='daily';trimFocus();scenes();break;
      }
      case 'sceneBack':if(pageId==='romance')read(sc);scenes();break;
      case 'stories':read(sc);genre='All';browse('story');break;
      case 'temperament':{
        saveCharacter();
        const c=who();
        ask('Inner life',temperamentQuestions,c.temperament,answers=>{
           if(Object.keys(answers).length)c.temperament=answers;
           else delete c.temperament;
           c.custom=true;character();
        },character,'temperament');
        if(c.temperament)quizReview();
        break;
      }
      case 'types':saveCharacter();genre='All';browse('types');break;
      case 'filter':genre=v;browse(selector);break;
      case 'choose':
        if(selector==='story'&&hasPhone(cfg)&&['phoneText','phoneCall'].includes(v)){
          chooseOpening(v==='phoneText'?'text':'call',true);break;
        }
        if(selector==='types'){if(who().dere!==v)delete who().answers;who().dere=v;askPersonality();}
        if(selector==='story'){delete sc.contactFirst;if(sc.kind!==v){delete sc.answers;sc.title='';}sc.kind=v;sc.opening='';if(findMission(v)){sc.tone='adventure';sc.place=storyKey(cfg,findMission(v).first);}askStory();}
        if(selector==='arc'){if(sc.arcs[routeEditor]!==v&&sc.arcAnswers)delete sc.arcAnswers[routeEditor];sc.arcs[routeEditor]=v;askArc();}
        break;
      case 'arc':read(sc);routeEditor=v;genre='All';browse('arc');break;
      case 'contactMode':chooseOpening(v);break;
      case 'contactIdea':{
        read(sc);
        const ideas=[0,1,2,3].map(n=>openingIdea(cfg,sc,n));
        sc.contactLine=ideas[(ideas.indexOf(sc.contactLine)+1)%ideas.length];
        $('[data-field=contactLine]').value=sc.contactLine;break;
      }
      case 'guest':read(sc);sc.guests=sc.guests.includes(v)?sc.guests.filter(i=>i!==v):[...sc.guests,v];keep(scenes);break;
      case 'romance':read(sc);if(missingContact())return err('Choose a cast member to start by phone.');trimFocus();romance();break;
      case 'romanceBack':romance();break;
      case 'draft':case 'offlineDraft':case 'takeDraft':case 'keepDraft':case 'stopDraft':{
        read(sc);
        if((a==='draft'||a==='offlineDraft')&&missingContact())return err('Choose a cast member to start by phone.');
        const owner=sc;
        return draftAction(a,owner,cfg,openingModel,session,original?.time,()=>sc===owner&&pageId==='scene');
      }
      case 'playDefault':
      case 'play':{
        read(sc);trimFocus();
        if(missingContact()){scenes();return err('Choose a cast member to start by phone.');}
        if(sc.kind==='custom'&&!sc.opening&&!sc.premise&&!phoneOpening(cfg,sc)){scenes();return err('Add scene notes or an opening for a custom story.');}
        if(!(cfg.atlas&&sc.newRomance!==false)&&sc.romance!=='off'&&sc.dynamic==='triangle'&&sc.focus.length!==2)return err('Choose two love interests for a triangle.');
        if(!(cfg.atlas&&sc.newRomance!==false)&&sc.romance!=='off'&&['harem','reverse','poly'].includes(sc.dynamic)&&sc.focus.length<2)return err('Choose at least two potential love interests.');
        const story=sceneWithContacts(!!session);await callback(story);break;
      }
      case 'cardFiles':if(pageId==='character')saveCharacter();filesPanel();break;
      case 'importCard':chooseCard();break;
      case 'exportCard':saveCardFile();break;
      case 'applyCard':{
        if(!incomingCard)return filesPanel();
        useCharacter(who(),incomingCard,editing==='player');
        incomingCard=null;portraitDraft=null;formArt=false;
        character();break;
      }
      case 'portraits':if(pageId==='character'){saveCharacter();portraitDraft=null;gallery=portraitGallery(cfg.preset);}portraits();break;
      case 'viewArt':panel(who().name,'<img class="fullart" alt="Character illustration" src="'+esc(illustration(who()))+'">','','mk:portraits');break;
      case 'pick':gallery?.show(who(),v);break;
      case 'useFace':if(gallery?.select(who(),v))portraits();break;
      case 'favorite':gallery?.favorite(who(),v);break;
      case 'editBack':incomingCard=null;character();break;
      case 'upload':pickFile('image/*',async file=>{try{portraitResult(await portraitFromFile(file));}catch(e){err(e.message);}});break;
      case 'generate':genPanel();break;
      case 'studio':saveSetup();pageId='portraits';showJobs(useJob,portraits);break;

      case 'keepImage':applyPicture(who(),pendingImage);pendingImage=null;character();break;
      case 'chatgpt':{
        if(styleProblem(artStyle))return err(styleProblem(artStyle));
        const prompt=$('[data-field=prompt]').value.trim();portraitDraft=prompt;
        if(native())native().openGPT(prompt);
        else {
          const copying=navigator.clipboard?.writeText(prompt);
          window.open('https://chatgpt.com/','_blank','noopener,noreferrer');
          try{if(!copying)throw Error();await copying;}catch{err('Select the portrait prompt and copy it manually. Clipboard access was blocked.');}
        }break;
      }
      case 'refreshPrompt':portraitDraft=null;$('[data-field=prompt]').value=suggested();return;
      case 'imageModels':return refreshImageModels();
      case 'imagePrice':return showImagePrice();
      case 'forgetKey':{
        portraitDraft=$('[data-field=prompt]').value;await forgetKey(generator);genPanel();break;
      }
      case 'makeImage':{
        if(styleProblem(artStyle))return err(styleProblem(artStyle));
        const o={};read(o);if((!o.key&&!hasKey(o.provider))||!o.prompt||!o.model)return err('Enter the description, API key and model.');
        if(o.provider==='openrouter'&&(!validModel(o.model)||o.model.endsWith(':batch')))return err('Choose an image model that can reply directly.');
        if(!Object.hasOwn(modelPrefs,o.provider))return err('Choose an image provider.');
        const originalPrompt=o.prompt;
        const pending=$('[data-act="mk:makeImage"]');
        if(pending.disabled)return;
        pending.disabled=true;
        try{
          if(o.provider==='openrouter'&&o.useReference){
            if(!supportsReference(imageChoices.find(m=>m.id===o.model)))return err('Choose a model that supports reference images.');
            o.reference=await imageReference(who());
            o.prompt='Keep the adult character’s facial features, hair and identity consistent with the reference. '+o.prompt;
          }
          if(!pending.isConnected||!$('#panel').open)return;
          const cred=await chooseKey(o.provider,o);
          if(!pending.isConnected||!$('#panel').open)return;
          o.key=cred.key;localStorage.setItem('portraitModel.'+o.provider,o.model);
          if(cred.saved&&o.provider==='openrouter'&&session?.saved)session.key=cred.key;
        }finally{pending.disabled=false;}
        if(native()?.newPicture){
          saveSetup();pageId='portraits';
          submitPortrait({label:who().name||speciesOf(who()),provider:o.provider,model:o.model,prompt:o.prompt,reference:o.reference,full:o.framing==='full'},o.key,useJob,portraits);
          break;
        }
        const b=$('[data-act="mk:makeImage"]');b.disabled=true;b.textContent='Painting…';
        const c=who();try{portraitDraft=originalPrompt;const photo=await apiPortrait(o);if(pageId==='generate'&&who()===c)portraitResult(photo);}finally{b.disabled=false;b.textContent='Generate using credits';}break;
      }
    }
  }catch(e){err(e.message);}
}
document.addEventListener('change',e=>{
  if(!$('#panel').open||!$('#panel [data-act^="mk:"]'))return;
  const el=e.target,key=el.dataset.field;
  if(pageId==='scene'&&key==='contactId'){
    if(el.value==='new'){makeContact();return;}
    read(sc);keep(scenes);return;
  }
  if(pageId==='names'&&['nameFormat','nameStyle'].includes(key)){
    if(key==='nameStyle')nameStyle=el.value;else nameFormat=el.value;
    namePicker();return;
  }
  if(pageId==='generate'&&key==='imageChoice'){
    const model=$('[data-field=model]');
    if(el.value==='custom'){model.value='';updateReference('');model.focus();return;}
    model.value=el.value;updateReference(el.value);
    localStorage.setItem('portraitModel.openrouter',el.value);
    $('#imageStatus').textContent='';
    return;
  }
  if(pageId==='generate'&&key==='model'&&el.value.trim()&&Object.hasOwn(modelPrefs,generator)){
    const model=el.value.trim();localStorage.setItem('portraitModel.'+generator,model);
    const pick=$('[data-field=imageChoice]');
    if(pick){pick.value=imageChoices.some(m=>m.id===model)?model:'custom';updateReference(model);}
    return;
  }

  if(pageId==='generate'&&['provider','framing','formArt'].includes(key)){
    const prompt=$('[data-field=prompt]').value;
    portraitDraft=prompt===suggested()?null:prompt;
    if(key==='provider')generator=el.value;else if(key==='formArt'){formArt=el.value==='true';portraitDraft=null;}else framing=el.value;
    genPanel();
  }
  if(pageId==='rules'&&['magic','source'].includes(key)){captureRules();if(key==='magic'&&cfg.magic&&!cfg.magicAnswers)return askMagic();keep(rules);}
  if(pageId==='character'&&['species','hidden','relation'].includes(key)){
    const c=who();saveCharacter();
    if(key==='species'){
      clearHeritage(c);delete c.knows;delete c.awareness;delete c.roots;delete c.guardian;
      if(editing==='player')c.abilities='';
      if(c.species!=='Custom')c.customSpecies='';
      c.mana=c.maxMana=pools[c.species];
      c.hidden=c.species!=='Human';c.form='Human';formArt=false;portraitDraft=null;
    }
    if(key==='species'&&c.species!=='Custom')return withGender(()=>editing==='player'?askSpecies(c,true):askCast(true));
    if(key==='relation'){delete c.historyAnswers;return askHistory();}
    keep(character);
  }
  if(pageId==='romance'&&['romance','dynamic'].includes(key)){
    read(sc);if(key==='dynamic')sc.focus=Object.keys(cfg.cast);trimFocus();keep(romance);
  }
  if(pageId==='romance'&&el.dataset.focus){
    const id=el.dataset.focus;
    sc.focus=el.checked?[id,...sc.focus.filter(k=>k!==id)]:sc.focus.filter(k=>k!==id);trimFocus();keep(romance);
  }
});

import {lineageQuestions,hiddenOrigins,castQuestions,sceneNotes,worldQuestions,resolveLabel,resolveChoices,magicQuestions,personalityQuestions,arcQuestions,speciesQuestions,historyQuestions,sceneQuestions,canon} from './questions.js';
let quiz;
function ask(title,questions,answers,done,back,kind=''){
  quiz={title,questions,answers:structuredClone(answers||{}),done,back,n:0,kind};
  showQuestion();
}
function record(z,key,value){
  if(z.answers[key]===value)return;
  if(!value)delete z.answers[key];else z.answers[key]=value;
  const reset={country:['city','district'],city:['district'],earth:['hometown'],land:['settlement']};
  for(const k of reset[key]||[])delete z.answers[k];
}
function quizReview(){
  pageId='quizReview';
  const z=quiz;z.review=true;let last='';
  const items=z.questions.map((item,i)=>{
    const head=item.section&&item.section!==last?'<h3>'+esc(item.section)+'</h3>':'';
    last=item.section;
    return head+choice('mk:qJump:'+i,resolveLabel(item,z.answers),z.answers[item.key]||'Not answered','',icon('edit',16));
  }).join('');
  panel(z.kind==='look'?'Appearance details':'Review answers',desc('Tap a question to change just that answer. Skipped answers stay optional.')+items,
    (z.kind.startsWith('lineage')?'':go('qFill','Fill blanks','secondary','spark'))+go('qFinish','Use answers'),'mk:qBack');
}
function showQuestion(){
  pageId='question';
  const {title,questions,answers,n,kind}=quiz,item=questions[n],answer=answers[item.key];
  const choices=resolveChoices(item,answers),other=!!answer&&!choices.includes(answer),long=choices.length>15,large=choices.length>8;
  const world=kind==='world',flex=world||kind==='look'||kind==='temperament',eyes=kind==='look'&&item.key==='eyes';
  const render=names=>names.map(name=>{
     if(eyes)return '<button type="button" class="row swatch '+(answer===name?'selected':'')+'" data-act="mk:qPick:'+choices.indexOf(name)+'" aria-pressed="'+(answer===name)+'"><i aria-hidden="true" style="background:'+eyeColors[name]+'"></i><b>'+esc(name)+'</b>'+(answer===name?icon('check',16):'')+'</button>';
     const detail=(item.key==='country'||item.key==='earth')?countryInfo(name)?.[2]:'';
     return choice('mk:qPick:'+choices.indexOf(name),name,'','',(detail?'<small class="countrycode">'+esc(detail)+'</small>':'')+icon(answer===name?'check':'chev',17),answer===name?'selected':'');
  }).join('');
  const write=field('custom',eyes?'Custom eye color':'Write my own',other?answer:'',eyes?'placeholder="Teal with a gold ring, or one of each…" maxlength=220':'placeholder="Your answer…" maxlength=220');
  const search=long&&!eyes?'<input class="searchbox" aria-label="Search options" placeholder="Search '+choices.length+' options…" autocomplete="off">':'';
  const progress='<div class="qcaption"><small>'+(item.section?esc(item.section)+' · ':'Question ')+(n+1)+' of '+questions.length+'</small>'+
    (large&&!eyes?go('qCustom','Write my own','light','edit'):'')+'</div>';
  const subtitle=world&&item.key==='country'?desc('Choose a fictional home for your character. No location access is needed.'):kind==='look'&&/^trait/.test(item.key)&&answers.vessel==='Human'?desc('These belong to the true form. Only traits you chose to show are visible in human form.'):'';
  panel(title,stage(n+1,questions.length)+progress+'<h3 class="question">'+esc(resolveLabel(item,answers))+'</h3>'+subtitle+
    search+'<div id="customBlock" '+(large&&!other&&!eyes?'hidden':'')+'>'+write+'</div>'+
    '<div class="choices'+(eyes?' irisGrid':'')+'" id="answerList">'+render(choices)+'</div>',
    go('qSkip','Skip','light')+(flex?go('qReview','Review','secondary'):'')+go('qNext',quiz.review?'Use':n+1===questions.length?'Finish':'Next'),'mk:qBack',false,
    '');
  if(flex)$('#answerList').insertAdjacentHTML('beforebegin','<div class="qtools">'+go('qFill','Generate rest','light','spark')+'</div>');
  if(!large)$('#answerList').after($('#customBlock'));
  if(long&&!eyes)$('.searchbox').oninput=e=>{
    const list=lookupNames(item.key,choices,e.target.value);
    $('#answerList').innerHTML=list.length?render(list):desc('No match. You can write in your own answer.');
    if(!list.length){$('#customBlock').hidden=false;$('[data-field=custom]').value=e.target.value;}
    else if(!other&&!$('#customBlock').hidden)$('[data-field=custom]').value='';
  };
}
function quizAction(a,v){
  const z=quiz,item=z.questions[z.n],custom=$('[data-field=custom]')?.value.trim();
  if(a==='qCustom'){
    $('#customBlock').hidden=false;
    const el=$('[data-field=custom]');if(!el.value&&$('.searchbox'))el.value=$('.searchbox').value;
    el.focus();el.scrollIntoView({block:'center'});return;
  }
  if(a==='qJump'){z.n=+v;z.returnReview=true;return showQuestion();}
  if(a==='qFinish')return z.done(z.answers);
  if(custom&&a!=='qSkip'&&a!=='qPick')record(z,item.key,custom);
  if(a==='qReview')return quizReview();
  if(a==='qFill'){
    if(z.kind==='temperament'){
      for(const q of z.questions)if(!z.answers[q.key])z.answers[q.key]=choose(q.options);
    }else z.answers=z.kind==='world'?fillWorld(cfg.preset,z.answers):completeLook(cfg,who(),z.answers);
    return quizReview();
  }
  if(a==='qBack'){
    if(pageId==='quizReview'){z.review=false;z.returnReview=false;return showQuestion();}
    if(z.returnReview)return quizReview();
    if(z.n===0)return z.back();
    z.n--;return showQuestion();
  }
  if(a==='qPick')record(z,item.key,resolveChoices(item,z.answers)[+v]);
  if(a==='qSkip')record(z,item.key,'');
  if(a==='qNext'&&!z.answers[item.key])return err('Pick an option, write an answer or tap Skip.');
  if(z.review)return quizReview();
  if(++z.n<z.questions.length)return showQuestion();
  z.n=z.questions.length-1;
  z.done(z.answers);
}
function askWorld(){
  const qs=worldQuestions(cfg.preset);
  ask(presets[cfg.preset].title,qs,cfg.answers,o=>{
    if(o.magic==='Only a hidden few know about it')cfg.laws.visibility='hidden';
    cfg.magic=o.magic? !/^(no|off|none|no magic|false)\b/i.test(o.magic):cfg.magic;
    if(cfg.preset==='isekai'&&o.gift==='An unusually large mana pool'&&!cfg.answers?.gift)pc.mana=pc.maxMana=1500;
    if(core.every(k=>cfg.cast[k])){cfg.answers=o;cfg.lore=canon(qs,o);}
    else generateWorld(cfg,o);
    if(cfg.magic&&!cfg.magicAnswers)askMagic();else rules();
  },()=>cfg.atlas?rules():settings(),'world');
}
function askLineage(design=false,initial=''){
  const c=who(),answers={...c.roots};
  if(initial)answers.beginnings=initial;
  if(c.roots&&c.awareness){
    const same={aware:'They know exactly what they are',suspects:'They have doubts',unaware:c.form==='Human'?'They believe they are human':'They believe their everyday form is real'};
    if(lineageQuestions()[3].options.includes(answers.belief))answers.belief=same[c.awareness];
  }
  ask('Origins & upbringing',lineageQuestions(),answers,o=>{
    c.roots=o;
    const level=new Map([['They believe they are human','unaware'],['They believe their everyday form is real','unaware'],['They have doubts','suspects'],['They know exactly what they are','aware']]).get(o.belief);
    if(o.belief){
      if(level)c.awareness=level;
      if(level!=='aware'){
        c.hidden=true;
        if(o.belief==='They believe they are human'||!c.form||c.form===speciesOf(c))c.form='Human';
        if(c.look?.vessel==='My true form')c.look.vessel=c.form;
      }
    }
    if(design)askLook(true);else character();
  },character,design?'lineageDesign':'lineage');
  if(initial){quiz.n=1;showQuestion();}
  else if(c.roots)quizReview();
}
function askLook(auto=false){
  const c=who(),qs=appearanceQuestions(cfg,c);
  const answers=lookAnswers(c,c.look);
  if(c.species!=='Human'&&c.knows)answers.knows=c.knows;
  ask(speciesOf(c)+' appearance',qs,answers,o=>{
    applyLook(c,o);portraitDraft=null;character();
  },character,'look');
  if(c.look&&!auto)quizReview();
}
function askMagic(){
  const qs=magicQuestions();
  ask('Magic rules',qs,cfg.magicAnswers,o=>{
    cfg.magicAnswers=o;
    const l=cfg.laws;
    l.source=Object.keys(sources).find(k=>sources[k][0]===o.source)||(o.source?'custom':l.source);
    l.visibility=Object.keys(visibility).find(k=>visibility[k]===o.visibility)||l.visibility;
    l.cost=({Mana:'mana',Health:'fatigue',Money:'coin','No resource':'free'})[o.cost]||l.cost;
    l.rules=canon(qs,o);rules();
  },askWorld);
}
function askSpecies(c,design=false){
  const qs=speciesQuestions(speciesOf(c));
  ask(speciesOf(c),qs,c.background,o=>{
    c.background=o;
    if(o.origin)c.bio=[o.origin,o.upbringing,o.training,o.promise].filter(Boolean).join('. ');
    if(c.species!=='Human'){
      if(o.trueLook)c.trueLook=o.trueLook;
      if(o.form){c.hidden=o.form!=='My true form';c.form=c.hidden?o.form:speciesOf(c);}
      if(o.knows)c.knows=o.knows;
    }
    if(o.abilities)c.abilities=o.abilities;
    if(o.goal)c.goal=o.goal;
    if(c.species!=='Human'&&hiddenOrigins.includes(o.origin))return askLineage(design,o.origin);
    if(design)askLook(true);else character();
  },character,design?'speciesDesign':'species');
}
function askPersonality(){
  const c=who(),qs=personalityQuestions(c.dere);
  ask(c.dere,qs,c.answers,o=>{
    c.answers=o;c.personality=canon(qs,o)||c.personality;
    if(styles.includes(o.voice))c.style=o.voice;
    if(o.care)c.care=o.care;
    c.custom=true;character();
  },character);
}
function askCast(design=false){
  const c=who(),qs=castQuestions(speciesOf(c),c.name);
  ask(c.name||speciesOf(c),qs,c.background,o=>{
    const old=c.background?.feature;c.background=o;
    if(o.feature&&o.feature!==old&&c.species==='Human'){
      if(old&&c.appearance.includes(old))c.appearance=c.appearance.replace(old,()=>o.feature);
      else c.appearance=[c.appearance,o.feature].filter(Boolean).join(' ');
    }
    const goal=Object.keys(aims).find(k=>aims[k]===o.priority);
    if(goal)c.goal=goal;
    c.custom=true;
    if(c.species!=='Human'&&hiddenOrigins.includes(o.origin))return askLineage(design,o.origin);
    if(design)askLook(true);else character();
  },character,design?'speciesDesign':'species');
}
function askHistory(){
  const c=who(),qs=historyQuestions(c.relation);
  ask('Shared history',qs,c.historyAnswers,o=>{
    c.historyAnswers=o;c.history=Object.values(o).join('. ');character();
  },character);
}
function askArc(){
  const name=sc.arcs[routeEditor],qs=arcQuestions(name);
  sc.arcNotes||={};sc.arcAnswers||={};
  ask(name,qs,sc.arcAnswers[routeEditor],o=>{
    sc.arcAnswers[routeEditor]=o;sc.arcNotes[routeEditor]=canon(qs,o);romance();
  },romance);
}
function askStory(){
  const m=findMission(sc.kind),qs=sceneQuestions(m?.genre||(sc.kind==='letter'?'Mystery':'Social'),sc.kind);
  ask(openers[sc.kind][0],qs,sc.answers,o=>{
    sc.answers=o;sc.premise=sceneNotes(o);
    const tone=Object.keys(tones).find(k=>tones[k]===o.tone);
    if(tone)sc.tone=tone;else if(o.tone)sc.premise+=' '+o.tone;
    scenes();
  },scenes);
}

// A single unfinished creation draft. Deliberately serialize the authored
// configuration, never a screenshot, DOM subtree, API key or model session.
let drafting=false,draftTimer;
let cashDraft,cashReturn,balanceEdit;
const currentCash=()=>context==='playerEdit'||context.startsWith('change:')?balanceEdit??walletAmount(original,editing):null;
function openFunds(from,draft){
  cashReturn=from;pageId='funds';
  const current=currentCash(),player=editing==='player';
  cashDraft=draft||fundsDraft(cfg,who(),player,current);
  fundsPanel(cfg,who(),player,current,cashDraft);
}
function leaveFunds(){
  cashDraft=null;
  if(cashReturn==='rules')return rules();
  character();
  $('[data-act="mk:funds"]')?.scrollIntoView({block:'nearest'});
}
function queueDraft(){
  if(!drafting)return;
  clearTimeout(draftTimer);draftTimer=setTimeout(saveSetup,420);
}
function saveSetup(fromConnections=false){
  clearTimeout(draftTimer);
  if(!drafting||$('#castAges')?.value==='teens'||!$('#panel').open||!fromConnections&&!$('#panel [data-act^="mk:"]'))return;
  if(pageId==='rules')captureRules();
  if(pageId==='character'&&$('[data-field=name]'))saveCharacter();
  if(pageId==='scene'||pageId==='romance')read(sc);
  const draft={version:1,context,editing,routeEditor,cfg:structuredClone(cfg),sc:structuredClone(sc),step:pageId,selector};
  if(pageId==='funds'&&cashDraft)draft.funds={form:structuredClone(cashDraft),from:cashReturn};
  if(pageId==='question'||pageId==='quizReview'){
    const qs=quiz.questions,answers=structuredClone(quiz.answers);
    const typed=$('[data-field=custom]')?.value.trim();
    if(typed)record({answers},qs[quiz.n].key,typed);
    draft.quiz={key:qs[0].key,answers,n:quiz.n,kind:quiz.kind,review:pageId==='quizReview'};
  }
  if(pageId==='review'&&pendingImage){
    const c=editing==='player'?draft.cfg.player:draft.cfg.cast[editing];
    applyPicture(c,pendingImage);draft.pendingPicture=true;
  }
  setPref('setupDraft',draft).catch(()=>toast('Could not save your setup draft.'));
}
function resumeSetup(d){
  cfg=d.cfg;pc=cfg.player;sc=d.sc;editing=d.editing;routeEditor=d.routeEditor;
  if(editing!=='player'&&!cfg.cast[editing])editing='player';
  if(d.step==='funds'&&d.funds)return openFunds(d.funds.from,d.funds.form);
  if(d.quiz){
    if(d.quiz.key==='beginnings'&&who().species==='Human')return character();
    const start={land:askWorld,country:askWorld,earth:askWorld,vessel:()=>askLook(true),brows:()=>askLook(true),source:askMagic,beginnings:()=>askLineage(d.quiz.kind==='lineageDesign'),origin:()=>editing==='player'?askSpecies(pc,d.quiz.kind==='speciesDesign'):askCast(d.quiz.kind==='speciesDesign'),trigger:askPersonality,past:askHistory,shared:askArc,setup:askStory}[d.quiz.key];
    if(start){
      start();quiz.n=Math.min(d.quiz.n,quiz.questions.length-1);
      quiz.answers=quiz.kind==='look'?lookAnswers(who(),d.quiz.answers,d.quiz.key==='vessel'):d.quiz.answers;
      return d.quiz.review?quizReview():showQuestion();
    }
  }
  if(d.step==='browse')return browse(d.selector);
  if(d.step==='settings')return settings();
  if(d.step==='rules'||d.step==='blendWorld')return rules();
  if(d.step==='cast')return castPage();
  if(d.step==='scene'||d.step==='blendScene')return scenes();
  if(d.step==='romance')return romance();
  if(d.step==='portraits'||d.step==='generate')return portraits();
  if(d.pendingPicture&&who().illustration){
    const c=who(),src=c.illustration;c.portrait='';delete c.illustration;
    portraits();receivePic(src).then(portraitResult);return;
  }
  character();
}
$('#panel').addEventListener('input',queueDraft);
$('#panel').addEventListener('change',queueDraft);
$('#panel').addEventListener('leavesheet',()=>{saveSetup();drafting=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSetup();});
