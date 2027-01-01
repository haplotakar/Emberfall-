// A shared event has a single date and two recollections. The text is
// public to that pair. Only one of the two details goes to a speaker.
const throughFriend=[
 ['When {child} first brought {a} over, {b} made room for another pair of shoes by the door.',
  'I remember {child} pointing out which peg to use.', 'I noticed how much more talkative {child} was with {a} around.'],
 ['{child} and {a} stayed for supper. {b} remembered to serve the sauce on the side.',
  'I was surprised someone remembered how I liked it.', 'I had asked {child} what {a} liked earlier that day.'],
 ['{b} brought dry towels when {child} and {a} came in soaked and laughing.',
  'I remember trying to leave no footprints in the hall.', 'I recognized that laugh from the other side of the door.'],
 ['{b} kept a cup for {a} on the shelf beside the one {child} used.',
  'Seeing my cup there made me feel welcome.', 'I chose the one with the little bird inside.'],
 ['{a} helped {child} surprise {b} with breakfast. The toast was badly burnt.',
  'I tried to hide the darkest piece under a napkin.', 'I ate every crumb of the piece {child} gave me.'],
 ['{b} found {a} waiting while {child} finished a chore. They passed the time folding paper birds.',
  'My first bird had two tails.', 'The one {a} made ended up on my windowsill.'],
 ['{a} helped {child} carry a heavy parcel home. {b} invited them both in for a drink.',
  'I had no idea how heavy a box of books could be.', 'I was glad {child} had someone to share the load.'],
 ['{b} watched {a} and {child} try to teach each other a new game at the kitchen table.',
  'I remember being asked to show the rules one more time.', 'It was nice hearing the two of them argue about the rules again.'],
 ['{b} kept a missing scarf for {a} after a visit to {child}. It turned up behind the bench.',
  'I had walked the whole way back looking for it.', 'I thought I recognized the stitching when I found it.'],
 ['{child} was feeling low. {a} came by with a bag of fruit and {b} found three plates.',
  'I was relieved we could just sit for a while.', 'I was grateful {a} knew when {child} wanted company.']
];
const partners=[
 ['{a} and {b} made a habit of saving the first quiet hour of the week for each other.',
  'I remember the first time we forgot to check the clock.', 'I used to put my other plans off until the afternoon.'],
 ['{a} and {b} chose a table together. They took the wobbly one because it fit by the window.',
  'I kept the measurements on a scrap of paper.', 'I carved a wedge to stop the wobble.'],
 ['{a} noticed {b} had left the light on after a difficult day. They talked until it grew light outside.',
  'I still remember sitting on the cold floor.', 'I could finally say what had been bothering me.'],
 ['{a} and {b} tried to save for a trip by putting loose coins in a jar.',
  'I kept drawing the route on the lid.', 'I used to shake the jar to hear how close we were.'],
 ['After their wedding, {a} and {b} stole a few minutes alone. Both had forgotten to eat.',
  'I remember finding a plate that had been put aside for us.', 'I remember laughing so hard we had to sit down.'],
 ['{a} and {b} celebrated being married with a long walk and a simple meal at home.',
  'I had set out our best cups.', 'I kept the sprig of flowers from that walk.']
];
const parent=[
 ['{o} saved a torn scrap with the first few letters {y} wrote alone.',
  'I was proud of how straight the last letter was.', 'I hid it in a book to keep it safe.'],
 ['{y} wanted to make supper alone, so {o} quietly stayed within hearing distance.',
  'I was nervous about calling for help.', 'I heard a pot hit the floor and waited for the call.'],
 ['{o} let {y} choose a new color for the front door. They changed their minds twice.',
  'I still like our first choice best.', 'I kept the little patch under the handle.'],
 ['On a difficult morning {o} left a note for {y} in the usual place by the bowl of fruit.',
  'I took that note with me all day.', 'I had started over three times before it felt right.'],
 ['{y} started taking over one of {o}’s usual chores each time they visited.',
  'I wanted a chance to do the looking after for once.', 'It took me a while to learn to let someone help me.'],
 ['{y} and {o} went through a box of old keepsakes. A chipped blue bead brought back a story.',
  'I thought that bead had been lost years ago.', 'I had moved it from pocket to pocket for years.']
];
const atFirst=[
 ['{b} recalls meeting {a} at a family gathering with {child}. Someone made matching handprints for the two families.',
  'I grew up hearing about the two smudged prints.', 'I helped wash the ink off afterwards.'],
 ['During a visit with {child}, {b} showed {a} how a wooden bird balanced on the edge of a bowl.',
  'I remember trying to balance it by myself.', 'I was pleased that little bird still worked.']
];
export function familyMoments(kind,via,random,young){
 const used=new Set();
 function choose(pool,start,end){
    const unused=pool.slice(start,end).filter(x=>!used.has(x));
    return unused[Math.floor(random()*unused.length)];
 }
 return (ago,age,index,last)=>{
    let item;
    if(via){
       const youngest=Math.min(via.age-ago,age);
       item=youngest<3?atFirst[0]:youngest<6?atFirst[1]:index===0?throughFriend[0]:choose(throughFriend,1);
       if(used.has(item))item=throughFriend[0];
    }else if(kind==='married'&&age>=18){
       // The years are time known, not years married. Commitments and
       // anniversaries belong only in the most recent adult memory.
       item=last?partners[4+Math.floor(random()*2)]:choose(partners,0,4);
    }else if(kind==='parent'&&age>=5){
       item=age<8?parent[0]:age<13?parent[1]:age<18?choose(parent,2,4):choose(parent,3);
    }
    if(!item||used.has(item))return;
    used.add(item);
    const fill=x=>x.replaceAll('{y}',young).replaceAll('{o}',young==='{a}'?'{b}':'{a}').replaceAll('{child}',()=>via?.name||'');
    const [text,one,two]=item.map(fill);
    const views=kind==='parent'&&!via&&young==='{b}'?[two,one]:[one,two];
    return {ago,text,views};
 };
}
