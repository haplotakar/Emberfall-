// Original short scene hooks. Some fandom labels vary by community.
export const dynamics={
  organic:['Open story','Let relationships develop individually, without a fixed endgame.'],
  single:['One love interest','One character has a romantic route. Others remain friends.'],
  triangle:['Love triangle','Two people have feelings for the same person. Mixed signals and choices matter.'],
  harem:['Harem','Several people develop a crush on the protagonist. Nobody is automatically a partner.'],
  reverse:['Reverse harem','A cast of suitors courts the protagonist. Traditionally several men and a woman lead, with any cast welcome.'],
  poly:['Polyamory','Multiple relationships can coexist with everyone’s knowledge and agreement.'],
  ensemble:['Ensemble romance','Friends pursue their own matches while you decide your own path.']
};
export const routes={};
const group=(category,rows)=>rows.forEach(([name,desc,cue,start])=>{routes[name]={name,category,desc,cue,start}});
group('History',[
 ['Open-ended','No fixed arc. Get to know each other through play.','There’s something I’ve been meaning to ask you.'],
 ['Childhood friends to lovers','Two adults who grew up together discover that a lifetime of familiarity might be love.','Remember our old hiding place? I went back yesterday. The marks we carved are still there.','friend'],
 ['Friends to lovers','Trust and ordinary companionship grow into attraction.','When something good happens, you’re still the first person I want to tell.','friend'],
 ['Best friends to lovers','The person closest to you risks the friendship by admitting new feelings.','You know every embarrassing thing about me. Except one.','friend'],
 ['Strangers to lovers','A chance encounter is the first step toward intimacy.','I don’t believe we’ve met. Mind if I sit here?','stranger'],
 ['Childhood promise','An old promise between two children carries a new meaning in adulthood.','I brought my half of the promise. Do you still have yours?','friend'],
 ['Reunion','Years apart make two old friends see each other differently.','I almost didn’t recognize you. Then you smiled.','familiar'],
 ['Second chance','Former partners face the reasons they separated before trying again.','If we could start that last conversation over, what would you say?','ex'],
 ['The one that got away','A missed opportunity returns, along with everything left unsaid.','I waited on the platform until the last light went out.','familiar'],
 ['First love','An unfamiliar rush of feelings makes even small moments memorable.','Is it normal to rehearse saying hello?','familiar'],
 ['Old flame','Past chemistry resurfaces despite changed circumstances.','That song again. I’d forgotten what it felt like to hear it with you.','ex'],
 ['Neighbors to lovers','Little gestures between neighbors turn a shared routine into a bond.','I baked too much again. That’s my excuse, anyway.','familiar'],
 ['Best friend’s sibling','A friend’s adult sibling wants to be seen in a new light.','Can we spend one evening together without talking about my brother?','familiar'],
 ['Pen pals','A relationship built through letters meets the reality of a face-to-face encounter.','You end every letter with a little star. I knew it had to be you.','familiar'],
 ['Long distance','Time apart makes rare meetings especially precious.','I’ve counted down to today for weeks.','partner'],
 ['Established couple','Two partners find new ways to choose one another in everyday life.','Let’s go back to where we had our first date.','partner']
]);
group('Tension',[
 ['Enemies to lovers','Genuine hostility shifts through earned trust, accountability and changed loyalties.','We need each other tonight. Tomorrow we can go back to hating each other.','rival'],
 ['Rivals to lovers','Competition slowly gives way to respect and attraction.','Loser buys dinner. Unless you’re afraid of losing?','rival'],
 ['Frenemies','Bickering and reluctant affection keep getting tangled together.','Unfortunately, you’re still my favorite nuisance.','rival'],
 ['Opposites attract','Contrasting temperaments help two people see past their assumptions.','I planned every minute. You look like you came here to ruin the plan.'],
 ['Grumpy and sunshine','An optimist gradually breaks through someone’s gruff exterior.','You’re going to make me enjoy this, aren’t you?'],
 ['Forbidden love','Rules or loyalties make being together risky.','If they see us here, there will be questions.'],
 ['Star-crossed lovers','Outside forces push two people apart even as they draw closer.','Both our families want a feud. What do we want?'],
 ['Royal and commoner','A public duty clashes with a private wish for an ordinary relationship.','For tonight, could you forget my title?'],
 ['Hidden identity','A concealed identity puts new trust to the test.','Before I let this go any further, you should know my real name.'],
 ['Secret relationship','Two partners try to keep their relationship out of public view.','We agreed to arrive separately. You’re early.','partner'],
 ['Secret admirer','Unsigned gestures express feelings the admirer cannot say out loud.','Did you like the flowers? I mean, I heard you got some.'],
 ['One-sided crush','A character has feelings that might never be returned.','It’s enough just to sit with you. At least that’s what I tell myself.'],
 ['Mutual pining','Both sides start with an assumed attraction but fear taking the first step.','We’ve been circling the same question for months.','crush'],
 ['They fall first','The other person catches feelings early and lets you set your own pace.','It happened so quietly I didn’t notice until I was looking for you everywhere.'],
 ['Mistaken rivals','A misunderstanding turns potential allies into competitors.','Wait. You thought I was after the same person?'],
 ['Partners in crime','A shared secret and mutual risk grow into loyalty.','If anyone asks, we spent the entire evening here.','ally'],
 ['Bodyguard romance','Professional duty and personal concern start to overlap.','Keeping watch is my job. Worrying when I’m off duty is new.','ally']
]);
group('Circumstances',[
 ['Meet-cute','An amusing accident makes two strangers remember each other.','I think we grabbed each other’s order. Unless you also asked for six sugars?','stranger'],
 ['Meet-ugly','A disastrous first meeting becomes a story worth retelling.','That was my last clean shirt. Fantastic.','stranger'],
 ['Fake dating','Two people pretend to be a couple until the feelings get complicated.','Quick, they’re watching. What did we decide our first date was?','familiar'],
 ['Marriage of convenience','A practical arrangement gradually becomes a genuine partnership.','We wrote a hundred rules for this marriage. We missed one.','ally'],
 ['Arranged match','Two adults meet through a planned engagement and decide whether to go ahead.','I’d like to hear your answer without either family in the room.'],
 ['Marriage pact','An old joke about marrying someday comes due.','I found our pact. You even made me sign it.','friend'],
 ['Roommates to lovers','Shared space and domestic rituals draw housemates closer.','I saved the last slice for you. Don’t make a big deal of it.','familiar'],
 ['Forced proximity','Bad weather or a shared task leaves little choice but to spend time together.','The road is closed. Looks like we’re stuck here until dawn.'],
 ['Only one bed','A lodging mix-up leads to an awkward negotiation over sleeping arrangements.','One room, one bed. I can take the floor if you like.'],
 ['Road trip','Shared journeys replace first impressions with familiarity.','Pick a direction. Let’s see where it takes us.'],
 ['Workplace romance','Colleagues discover a connection beyond their usual duties.','We’re both off the clock. Want to get something to eat?','familiar'],
 ['Rescue romance','An act of courage sets up a chance to know each other as equals.','I owe you my life. Maybe we can start with lunch.'],
 ['Hurt and comfort','Patient care during a hard time opens space for intimacy.','I saved you a quiet corner. You can talk, or we can just sit.'],
 ['Blind date','Two adults arrive at a meeting set up by someone else.','Are you the person I’m meant to meet? They were very vague.'],
 ['The matchmaker','Helping arrange someone else’s love life reveals a surprise connection.','I tried to find someone perfect for you. I think I may be biased.'],
 ['Wedding date','Two guests agree to go together and discover unexpected chemistry.','We only have to get through the first dance. Easy, right?'],
 ['Festival romance','Lanterns, food and a fleeting night make space for a confession.','Meet me by the last lantern before the fireworks start.'],
 ['Under one umbrella','A small kindness in the rain gives two people a reason to walk slowly.','There’s room for two if you don’t mind walking close.']
]);
group('Feelings & fate',[
 ['Love at first sight','One glance creates a startling spark of attraction.','Sorry, I completely forgot what I was about to say.'],
 ['In denial','A character keeps inventing excuses for obvious feelings.','Of course I didn’t come just to see you. I happen to like this chair.'],
 ['Belated realization','Something ordinary finally makes a character recognize long-standing feelings.','All this time, I thought I was just being a good friend.','friend'],
 ['Right person, wrong time','A possible relationship arrives just before circumstances pull it apart.','Why did I have to meet you the week I’m leaving?'],
 ['Soulmates','A sign suggests a rare connection, but what to do about it is a choice.','You’ve drawn the mark I’ve had on my wrist my whole life.'],
 ['Red thread of fate','A mysterious red thread links two lives that keep intersecting.','Can you see it too? It runs from my hand all the way to yours.'],
 ['Past-life lovers','Memories of another lifetime complicate a new beginning.','I’ve never met you, but I remember saying goodbye to you.'],
 ['Time loop','One person remembers encounters that the other keeps forgetting.','We’ve had this conversation seven times. This time I’ll tell the truth.'],
 ['Monster and human','Two people from different worlds question what they were taught to fear.','You’re the first person who hasn’t run away when I showed my face.'],
 ['Cursed heart','A magical restriction makes honest affection difficult to express.','If I try to say the words, my voice disappears. Listen.'],
 ['Amnesia','A forgotten connection has to be rediscovered in the present.','It’s all right if you don’t remember me. We can meet again.'],
 ['Time-travel romance','Two people from different eras share a brief window of time.','What year do you think it is? I’m afraid to ask.'],
 ['Otherworld guide','A guide and a stranger from another world grow attached along the journey home.','I found another clue about your way home. I wish it made me happier.'],
 ['Healing together','Two guarded people learn to be vulnerable at their own pace.','You don’t have to fix anything. Can we just stay here a little longer?'],
 ['Custom arc','Describe your own relationship premise in the scene notes.','How do you want our story to begin?']
]);

export const dere={
  Natural:['Let the character’s own personality guide them.','I’ve been hoping you’d come by.'],
  Tsundere:['Defensive or prickly on the surface, with a soft side that slips through.','I made extra, okay? Don’t read anything into it.'],
  Kuudere:['Calm and reserved, showing care through quiet, deliberate actions.','Your hands are cold. Take my gloves.'],
  Dandere:['Quiet out of shyness, then talkative around someone they trust.','Um… if it’s just us, I think I can say it.'],
  Deredere:['Cheerful and openly affectionate, without hiding their delight.','There you are! My whole day just got better.'],
  Yandere:['Intense devotion that can turn into obsession and jealousy. Boundaries still matter.','I keep thinking about you even when I’m supposed to be thinking about anything else.'],
  Himedere:['Wants to be treated like a princess and hides vulnerability behind high standards.','I suppose I could make an exception for you.'],
  Oujidere:['Princely and proud, expecting admiration and offering grand gestures in return.','Allow me the honor of making this an evening to remember.'],
  Kamidere:['A grandiose sense of superiority makes admitting affection especially difficult.','You’ve achieved the impossible. You’ve impressed me.'],
  Bakadere:['Lovably scatterbrained, stumbling into sincere romantic moments.','I practiced this speech all day and forgot it the second you smiled.'],
  Mayadere:['A former adversary whose affection prompts a change of allegiance.','I had orders to stop you. I’m starting to question them.'],
  Sadodere:['Enjoys playful provocation and getting a reaction, within agreed limits.','You blush so easily. Should I go easy on you?'],
  Masodere:['Enjoys being on the receiving end of playful teasing.','Oh, go on. I quite like it when you tease me.'],
  Shundere:['Melancholy and withdrawn, finding comfort in small moments of closeness.','It’s been a heavy day. I’m glad you’re here.'],
  Darudere:['Low-energy and reluctant to make an effort, except for someone special.','I actually got up early for this. That ought to tell you something.'],
  Hajidere:['Especially flustered around a crush, even if confident with everyone else.','I can talk to a whole crowd. Why can’t I look at you?'],
  Hiyakasudere:['A flirtatious teaser who uses banter to test the waters.','If I said I missed you, would you say it back?'],
  Goudere:['Eagerly takes a loved one’s wishes to extravagant extremes.','You said you liked flowers, so I may have ordered the whole cart.'],
  Bodere:['Flustered affection comes out as abrupt gestures and hasty retreats.','Here, take it! I’m going to stand over there now.'],
  Dorodere:['Pleasant on the outside, hiding conflicting feelings and resentment.','I’m smiling. That doesn’t mean I’ve worked out how I feel.'],
  Nyandere:['Catlike, independent and playfully affectionate on their own terms.','I saved you the sunny spot. Don’t expect it every day.'],
  Inudere:['Enthusiastic, loyal and eager to spend time together.','You’re going somewhere? Can I come with you?'],
  Nemuidere:['Sleepy and dreamy, drawn to cozy shared moments.','Just five more minutes. Stay here with me?'],
  Byoukidere:['Lives with illness and values the time and energy available for connection.','Today’s a good day. Let’s do something we’ll remember.'],
  Utsudere:['Struggles with persistent sadness, sometimes finding it hard to accept care.','I’m a little lost today. Some company would help.'],
  Undere:['Readily agrees with someone they adore, sometimes at the expense of their own wishes.','I’d love that. Wait, let me think what I want as well.'],
  Kanedere:['Drawn to money or status at first, with room to discover deeper feelings.','I noticed the fine clothes first. I stayed for the conversation.'],
  Kekkondere:['Thinks about commitment and marriage unusually early.','Out of curiosity, what does your ideal wedding look like?'],
  Yottadere:['Usually guarded, becoming more candid over a drink.','I’d like to tell you something while I still have the nerve.'],
  Megadere:['A wholehearted admirer who celebrates seemingly everything their crush does.','I remember every detail of that story you told me.'],
  Custom:['Use the character’s personality, voice and example dialogue as your own archetype.','Tell me what you’re thinking.']
};
export const routeNames=Object.keys(routes);
export const dereNames=Object.keys(dere);
export function eligible(s,id){
  const p=s.people[id],sc=s.scene;
  return !!p&&!p.life?.partnerId&&!p.noRomance&&p.relation!=='family'&&!p.rejected&&s.config.romance!=='off'&&
    (!s.exclusiveWith||s.exclusiveWith===id)&&(!sc||sc.focus.includes(id)||p.dating===true);
}
export function arcOf(s,id){return routes[s.scene?.arcs?.[id]]||routes['Open-ended'];}
export function vibeOf(s,id){return dere[s.config.cast[id].dere]||dere.Natural;}
export function romanceStage(s,id){
  const p=s.people[id];
  if(!eligible(s,id))return 'Platonic';
  if(p.dating)return 'Together';
  if(p.confessed||p.loveDeclaredAt!=null)return 'Confessed';
  if(p.anger>=15||p.trust<28)return 'Guarded';
  if(p.affection>=22&&p.trust>=46)return 'Falling for you';
  if(p.affection>=10)return 'Curious';
  return 'Open';
}
