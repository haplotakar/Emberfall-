import {seedOf} from './names.js';
import {currentBeat} from './anime-stories.js';
import {venue,firstName,position} from './anime-cast.js';

const voices={
 spark:['Hi! I was hoping you’d come by.','Welcome back. I kept a spot for you.','That would make my day.','Can we take this one step at a time?','I like you, too. I’ve wanted to say it all week.','If you ever need a friendly face, you’ve got me.','Time out. There’s something in your hair. There, a petal!','I feel better already.'],
 guarded:['You’re here. Good. I was getting bored.','I brought two. Saving you one seemed less trouble than explaining why I didn’t.','Fine. But if you’re late, I get the best seat.','I need time. Don’t rush me.','Yes, I like you. A lot. There, now we can both stop pretending.','You’ve got a good eye. I mean it.','One day I’ll beat you at this. Probably tomorrow.','Okay. Maybe I was worrying over nothing.'],
 calm:['Hello. You picked an excellent moment to interrupt my thoughts.','There you are. I counted three false alarms.','All right. I’ll mark it down.','I don’t feel ready. Thank you for listening.','I like you too. Somehow that was harder to say than it sounded in my head.','I noticed what you did. It mattered.','I was trying to look mysterious. I suspect I just looked sleepy.','That helps. More than you’d think.'],
 shy:['Oh, hi. Is it okay if I stay here with you?','I was practicing how to say hello. I think I overdid it.','Yes, please. I’d like that.','Could we stay like this for now?','I like you too. Could we walk together for a bit? I’d like to remember this.','It’s a little easier to be brave with you around.','Do you ever give names to the clouds? Just wondering.','Thanks for staying with me.'],
 sunny:['Hey! You made it! Guess what just happened.','Perfect timing! I have an idea. Okay, three ideas.','Count me in! I’ll bring snacks.','Whoa. I need to catch my breath. Can we stay friends?','Yes! I like you too! Wait, was that too loud?','That was brilliant! Did you see me trying to keep up?','I found a shortcut. It only added eleven minutes.','I can do this. I can absolutely do this.'],
 dream:['Oh! Sorry. I was making a story out of those shadows.','Do you ever feel like you’ve lived this moment before?','Yes. Let’s take the pretty way there.','I’m still figuring out my feelings. Can we have more time?','I like you too. All the little moments finally make sense.','I want to remember this part. Hold still for a second.','That cloud looks like a ship with all the sails upside down.','You made the whole day feel a little lighter.'],
 captain:['There you are. I could use a second opinion.','Good to see you. I saved the interesting part for us.','Agreed. I’ll make sure we have time.','I care about you. I’d rather stay friends.','I like you too. Can we take it slowly and check in with each other?','I knew I could rely on you. How can I return the favor?','How did I manage to organize everything except my own bag?','I forget I’m allowed to ask for help. Thank you.'],
 clever:['Just the person I hoped to run into. Pure coincidence, obviously.','Quick, look natural. I’m trying out a new theory.','Deal. I’ll even show up on time.','I don’t have a clever answer. I think friends is right for me.','You caught me. I like you too. I had a whole speech ready, actually.','You surprised me. That’s a rare talent.','Want to guess how many times I rehearsed this conversation?','All right, I admit it. I needed that.']
};
const projects={
 art:['a sketch that keeps changing every time I look away','finding the right light for a portrait','a roll of film I found in a desk'],
 music:['a melody I can almost remember','turning a mistake into the best part of a rehearsal','a duet that needs another voice'],
 sports:['a rematch I keep dreaming about','finding a way to train without leaving anyone behind','getting through that last lap'],
 books:['a book with a letter in the back','an ending I wish I could rewrite','a character who reminds me of someone'],
 drama:['a scene I can’t quite get right','a costume with a hidden pocket','trying out for a part that scares me'],
 science:['a test that worked just once','an odd pattern in the weather','making something useful out of a mistake'],
 magic:['a little spell that seems to have a mind of its own','a missing page in my spellbook','a charm that only works when I laugh'],
 council:['finding a quiet place where everyone can meet','a box of old requests nobody answered','making room for one more idea']
};
const habits={
 spark:['Beaming','With a small wave','Bright-eyed'],guarded:['Arms folded','Looking away','Trying to hide a smile'],
 calm:['With a level gaze','After a pause','Softly'],shy:['In a low voice','With a tentative smile','Choosing each word'],
 sunny:['Almost bouncing','With a laugh','Grinning'],dream:['A little distant','Tilting their head','Tracing shapes in the air'],
 captain:['With a nod','With a reassuring smile','Taking a breath'],clever:['With a glint of mischief','Stifling a laugh','Playing it straight']
};
const life={
 main:'I almost walked straight past the entrance. My head was somewhere else.',
 corridor:'It’s strange how the smallest sounds carry from here.',
 lecture:'The seat by the window gets the best light.',
 library:'I found a bookmark with a tiny map on it. Should we look for the spot?',
 lab:'I give that experiment a fifty-fifty chance of working.',
 cafe:'I picked something different today. Want to try a bite?',
 gym:'I’m trying to beat my own record today. Will you count for me?',
 studio:'I’ve got paint on my sleeve again. I thought I was being careful.',
 music:'Just one more run-through. I promise this time.',
 courtyard:'I found a patch of shade big enough for both of us.',
 roof:'It’s so quiet up here. Everything feels possible.',
 home:'Is there somewhere I can leave my bag?'
};
const roots={
 childhood:'Remember racing each other home before the streetlights came on?',
 friend:'I’m glad we can have days like this together.',
 close:'You can tell me when you’re having a rough day, you know.',
 sibling:'We still need to decide whose turn it is to help with dinner.',
 rival:'I’ve been working on something for our next match. No hints.',
 neighbor:'Did you hear that little tune outside last night?'
};
function dailies(s,room,goal){
 if(s.setup.set==='school'&&life[room])return life[room];
 return 'I can’t stop thinking about '+goal+'.';
}
export function voice(s,id,topic,extra='',channel='here'){
 const p=s.people[id],c=s.setup.cast[p.index],v=voices[c.mood];
 const history=p.memories.filter(m=>m.type!=='chat'),last=history.at(-1);
 const n=p.lines||0;p.lines=n+1;
 const habit=habits[c.mood][n%3];
 const goal=projects[c.club][(Math.floor(s.time/1440)+p.index)%3];
 const plan=p.arrangements?.find(a=>a.status==='confirmed'&&a.time>s.time);
 const current=position(s,id),room=channel==='text'?current.room:s.place;
 const tone={spark:'Better now that I’m talking to you!',guarded:'I’ve had worse. Don’t look so worried.',calm:'Quiet, which suits me.',
   shy:'A little overwhelming, honestly.',sunny:'Busy! I’ve barely sat down.',dream:'It’s gone by in a blur.',
   captain:'Pretty good. I got through most of my list.',clever:'Somehow I’m still two steps ahead of disaster.'}[c.mood];
 const occupied=current.action==='Morning homeroom'?'Homeroom just started.':room==='away'?'I’m off for the day.':current.action==='At home'?'I’m home now.':
    current.action==='Spending time together'?'I’m glad we made time for this.':
    'I’m '+current.action.charAt(0).toLowerCase()+current.action.slice(1)+'.';
 const update=plan?'I’m still on for '+venue(s.setup,plan.room)+' later.':
    dailies(s,room,goal);
 const scene=s.threads.find(t=>p.memories.some(m=>m.type==='event'&&m.recall.includes('“'+currentBeat(t)?.title+'”')));
 const reveal=scene&&currentBeat(scene);
 const acquaintance=Object.values(s.links).filter(l=>l.a===id||l.b===id).filter(l=>l.score>=3)
    .sort((a,b)=>b.score-a.score)[0];
 const other=acquaintance&&s.people[acquaintance.a===id?acquaintance.b:acquaintance.a];
 const subject=other?.known?firstName(s.setup.cast[other.index]):'a friend';
 const callback=last?'I keep thinking about '+last.recall+'.':roots[c.role];
 const focus=plan?'We’re meeting at '+venue(s.setup,plan.room)+' later, right?':
   reveal?'What’s our next move on “'+reveal.title+'”?':life[room];
 const replies={
   hello:!n?[v[0]]:[v[1],focus,v[6],callback,v[0]],
   intro:['I’m '+firstName(c)+'. '+v[0]],interest:['I’ve been thinking about '+goal+'. Want to hear more?',v[6]+' Anyway, I’ve been working on '+goal+'.','Can I tell you a secret? I’m still working on '+goal+'.'],
   listen:[v[7]+' I was worried about '+goal+'.',v[5],callback],
   today:[tone+' '+occupied,occupied+' '+update,tone+' '+update],
   friends:other?['I spent some time with '+subject+' at '+venue(s.setup,acquaintance.room)+'. '+v[6],'I wonder how '+subject+' is doing. We should all meet up sometime.']:['I’m still getting to know everyone. Maybe we could go together?'],
   recall:[roots[c.role]||'I remember when you came over and introduced yourself.',
     'I remember '+(history.find(m=>m.type==='history')?.recall||'the first time we talked')+'.'],
   joke:[v[6],'Okay, one more. I’m listening.',v[5]],cheer:[v[7],v[5],v[6]],thanks:[v[5],v[1],v[7]],
   meet:[v[2]+' '+extra],no:[v[3]],yes:[v[2]],confess:[v[4]],date:['Yes. I’d love to go on a date with you. '+v[2]],
   story:[v[5]+' '+extra,'I didn’t see that coming. '+extra,'I’ll be thinking about that for a while. '+extra],
   support:[v[5],v[7],'I’ll take the next watch. '+v[2]],
   goodbye:['See you later. '+(plan?'I remember our plans.':v[5])]
 };
 const candidates=(replies[topic]||[v[0]]).filter(Boolean);
 const recent=new Set(s.log.slice(-10).filter(row=>row.who===id).map(row=>row.text));
 const fresh=candidates.filter(line=>!recent.has(line));
 const options=fresh.length?fresh:candidates;
 const offset=seedOf(c.name+topic)%options.length;
 const pick=options[(offset+(p.counts?.[topic]||0))%options.length];
 (p.counts??={})[topic]=(p.counts[topic]||0)+1;
 return {text:pick,gesture:habit};
}
