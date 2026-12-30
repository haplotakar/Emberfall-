// The question is an example for the player guide and the built-in mode.
// A model receives a topic and the situation, never a script to repeat.
// Signals describe the subject of a delivered question, not a positive reply.
export const questions=[];
export const topics=new Map();
export const groups=new Map();
function section(category,gate,rows){
 if(!groups.has(category))groups.set(category,[]);
 for(const [key,title,example,signal,needs] of rows){
   if(topics.has(key))throw Error('Repeated relationship topic '+key);
   const q={key,title,category,gate,example,signal,needs};
   questions.push(q);topics.set(key,q);groups.get(category).push(q);
 }
}
section('Getting to know each other','known',[
 ['firstNames','Use first names','Can we call each other by our first names?',/first names?/],
 ['nickname','Choose a nickname','Would you like me to use a nickname for you?',/nickname/],
 ['friends','Become friends','Would you like to be friends?',/(?:be|become) friends/],
 ['oneOnOne','Spend time one on one','Would you rather hang out just the two of us sometime?',/one on one|just the two of us|hang out alone/],
 ['group','Hang out with friends','Would it be easier if we invited a few friends along?',/friends (?:along|to join)|invite .*friends|hang out (?:as|in) a group/],
 ['introductions','Meet each other’s friends','Would you like to meet my friends?',/meet (?:my|your|our) friends|introduce (?:you|me) to (?:my|your) friends/],
 ['hobby','Try a hobby together','Want to try one of my hobbies together?',/hobb(?:y|ies)|try something new together/],
 ['teach','Learn a skill together','Would you like to learn a new skill together?',/learn (?:a |something |a new )?skill|teach each other/],
 ['quiet','Enjoy quiet company','Would you be comfortable just sitting together in silence?',/sit.*silence|quiet company/],
 ['getCoffee','Share a drink as friends','Want to catch up over a drink as friends?',/(?:coffee|tea|a drink) as friends/],
 ['trust','Talk about trust','Could we talk about what makes it easier to trust someone?',/trust (?:me|you|someone|each other)|about trust/],
 ['personal','Ask personal questions','Are you comfortable with me asking something personal?',/(?:something|ask.*questions?) personal|personal questions?/]
]);
section('Friends and allies','friends',[
 ['closer','Become closer friends','Could we make more time for our friendship?',/closer friends|time for our friendship/],
 ['bestFriends','Call each other best friends','Would you call us best friends?',/best friends/],
 ['tradition','Start a friendship tradition','Want to start a little tradition as friends?',/tradition (?:as|for) friends|friendship tradition/],
 ['favor','Ask for a favor','Can I ask you a favor, with no pressure to say yes?',/ask (?:you )?(?:a |for a )?favou?r/],
 ['study','Study together','Would you like to study together occasionally?',/study together|study partners/],
 ['teammates','Become teammates','Would you like to be on the same team?',/same team|team up|teammates/],
 ['honesty','Give each other honest feedback','Can we tell each other when we think the other is making a mistake?',/honest feedback|making a mistake/],
 ['lendEar','Listen without advice','Would you rather I just listened instead of giving advice?',/just listen|listen.*advice/],
 ['needsHelp','Offer help first','Would you like me to offer help when I notice you struggling?',/offer (?:you )?help|help.*struggling/],
 ['favorRules','Set limits on borrowing','Can we agree to ask before borrowing anything?',/borrow(?:ing)? (?:anything|things)|limits on borrowing/],
 ['keepFriendship','Protect a friendship','Could we keep our friendship even if our feelings change?',/keep our friendship|stay friends if/],
 ['noFlirting','Keep things platonic','Would you be happier if we kept things strictly platonic?',/keep .*platonic|kept .*platonic|just be friends|stay friends/]
]);
section('Rivals','rival',[
 ['rematch','Have a friendly rematch','How about a friendly rematch?',/rematch/],
 ['truce','Call a truce','Can we call a truce for a while?',/truce/],
 ['rules','Set fair rules','Can we set some rules so neither of us goes too far?',/set .*rules|fair rules/],
 ['rivalTeam','Work together for once','Would you work with me instead of competing this time?',/instead of competing|work together for once/],
 ['sportsmanship','Leave the rivalry at the door','Can we leave our rivalry out of the rest of our lives?',/our rivalry|stop competing/],
 ['mutualRespect','Acknowledge mutual respect','Could we admit that we respect each other?',/respect each other|mutual respect/]
]);
section('Family','family',[
 ['familyMeal','Have regular family meals','Should we make time for a family meal every week?',/family (?:meals?|dinners?)/],
 ['familyHistory','Talk about family history','Would you like to hear more about our family history?',/our family history/],
 ['familyHome','Visit home together','Would you like to visit home together?',/visit home together/],
 ['familyChores','Divide family chores','Could we divide the chores a little differently?',/divide .*chores/],
 ['familyAdvice','Ask for family advice','Can I ask for your advice on a family matter?',/family matter|family advice/],
 ['familyTradition','Revive a family tradition','Would you like to bring back an old family tradition?',/family tradition/],
 ['independence','Respect more independence','Would you like me to give you more independence?',/more independence/],
 ['familyBoundaries','Keep some things private from relatives','Should we keep some things between us and out of family discussions?',/family discussions|private from relatives/]
]);
section('Feelings and first dates','interest',[
 ['flirting','Flirt a little','Would it be okay if I flirted with you a little?',/flirt(?:ed|ing)? (?:a little |with)|okay .*flirt/],
 ['mutual','Talk about mutual feelings','Do you have feelings for me too?',/feelings for me|feel the same way|like me too/],
 ['more','Explore more than friendship','Could we be more than friends?',/more than friends|beyond friendship/],
 ['firstDate','Go on a first date','Would you like to go on a date with me?',/go (?:out )?on a (?:first )?date|ask you out|like to go out with me/],
 ['slow','Take things slowly','Could we take this slowly and get to know each other first?',/take (?:it|this|things) slow|slow things down/],
 ['feelingsTime','Give each other time','Could we give ourselves time to figure out our feelings?',/time to (?:figure out|sort out) our feelings/],
 ['privateFeelings','Keep feelings private for now','Can we keep how we feel between the two of us for now?',/keep .*feel.*(?:private|between)/],
 ['friendsInstead','Stay friends instead','Would it be better if we stayed friends instead?',/stay(?:ed)? friends instead|just stay friends/]
]);
section('Feelings and first dates','courting',[
 ['wasDate','Decide whether that was a date','Was that a date, for you too?',/was (?:this|that|it) a date|count .*as a date/,'outing'],
 ['secondDate','Go on another date','Would you like to go on another date?',/(?:another|second) date/,'firstDate'],
 ['dating','Start dating officially','Would you like us to start dating?',/start dating|(?:will|would|can|want to|like to) (?:you |we )?(?:be|become) (?:my |a )?(?:boyfriend|girlfriend|partner|couple)|be (?:my |a )(?:boyfriend|girlfriend|partner|couple)|make (?:us|this|it) official|go steady|date me/],
 ['labels','Talk about relationship labels','Could we talk about what we want to call this?',/what .*call (?:us|this)|relationship labels/]
]);
section('Keeping in touch','close',[
 ['checkIns','Check in regularly','Would you like me to check in a little more often?',/check in (?:with you )?(?:a little |more |regularly|often)/],
 ['morningText','Send good morning texts','Would you like a good morning text sometimes?',/good morning (?:text|message)/,'phone'],
 ['nightText','Send goodnight texts','Are goodnight messages something you’d like?',/good ?night (?:text|message)/,'phone'],
 ['callFirst','Ask before calling','Should I text before I call you?',/(?:text|ask) (?:you )?(?:before|first).*call/,'phone'],
 ['eveningCall','Talk on the phone in the evening','Would you like to talk on the phone in the evenings?',/(?:phone|call).*evening|evening (?:phone )?calls?/,'phone'],
 ['texts','Prefer texts to calls','Would you prefer texts instead of calls?',/(?:texts?|messag\w+) (?:instead of|over|rather than) (?:phone )?calls?/,'phone'],
 ['letters','Write letters when apart','Shall we write letters when we’re apart?',/write (?:each other )?letters/],
 ['aloneTime','Protect time alone','Should we set aside some time for ourselves too?',/time (?:alone|for ourselves)|alone time/],
 ['visits','Ask before visiting','Should we always ask before visiting each other?',/ask .*before (?:visiting|coming over)|unannounced visits/],
 ['distanceTalk','Make plans for time apart','Could we make a plan for keeping in touch while we’re apart?',/keeping in touch|stay in touch.*apart/],
 ['silentHours','Set quiet hours','Should we agree on quiet hours when we won’t disturb each other?',/quiet hours|disturb each other/],
 ['lessContact','Reach out less often','Would you like me to give you more time between messages?',/less often|more time between messages/]
]);
section('Dating and commitment','partner',[
 ['date','Plan a date together','Would you like to plan a date with me?',/plan a date|go (?:out )?on a date|want to go out|date night/],
 ['weeklyDate','Have a regular date night','Should we make date night a regular thing?',/date night.*regular|weekly date|regular date/],
 ['bf','Use boyfriend or girlfriend','Do you want us to use boyfriend and girlfriend when people ask?',/boyfriend and girlfriend|call (?:you|me) (?:my |your )?(?:girlfriend|boyfriend)/],
 ['partnerName','Use the word partner','Would you like us to call each other partners?',/call .*partners|use .*partner/],
 ['exclusive','Be exclusive','Do you want us to be exclusive?',/exclusiv(?:e|ely|ity)|only date each other|just see each other/,'exclusive'],
 ['open','Discuss a nonexclusive relationship','Would you want a nonexclusive relationship with clear agreements?',/non-?exclusive|open relationship|see other people|date other people/,'open'],
 ['poly','Discuss polyamory','Would you like to explore polyamory together?',/polyamor|poly relationship|multiple partners/,'open'],
 ['metamour','Meet another partner','Would you want to meet another partner if everyone agreed?',/meet (?:my |your |an)?other partner|meet another partner/,'plural'],
 ['timeFair','Balance time between partners','Should we work out how to divide our time fairly between partners?',/time .*between partners/,'plural'],
 ['disclosure','Share changes with everyone involved','Should we talk about changes with everyone involved before acting on them?',/everyone involved|other partners .*changes/,'plural'],
 ['private','Keep the relationship private','Can we keep our relationship private for now?',/keep (?:us|this|things|our relationship|our dating|our romance) (?:a secret|quiet|private|between us)|secret relationship/],
 ['public','Tell people we’re together','Are you ready to tell people we’re together?',/tell .*we.re together|go public|make .*public|tell .*about us/],
 ['familyIntro','Meet my family','Would you like to meet my family?',/meet (?:my|the) (?:family|parents)|introduce you to my (?:family|parents)/],
 ['yourFamily','Meet your family','Would you like me to meet your family?',/meet your (?:family|parents)|introduce me to your (?:family|parents)/],
 ['coupleFriends','Introduce each other as partners','Can I introduce you to my friends as my partner?',/introduce .*as (?:my |your )?(?:partner|girlfriend|boyfriend)/],
 ['future','Talk about a future together','Do you see a future for us together?',/future (?:for us|together|with me)|our future/],
 ['anniversary','Choose an anniversary','Should we choose a day to celebrate our anniversary?',/anniversary/],
 ['romancePace','Revisit the pace of the relationship','Could we slow down a little and talk about our pace?',/our pace|slow down a little|pace of (?:our|this) relationship/]
]);
section('Affection and boundaries','romantic',[
 ['hand','Ask about holding hands','Would you like to hold hands?',/hold(?:ing)? (?:your |my )?hands?/],
 ['hug','Ask about a hug','Can I give you a hug?',/(?:a |to )?hug(?: you| me)?\b/],
 ['kiss','Ask about a kiss','May I kiss you?',/\bkiss (?:you|me)|a kiss\b/],
 ['cuddle','Ask about cuddling','Would you like to cuddle for a bit?',/cuddl|snuggle/],
 ['publicAffection','Discuss affection in public','Are you comfortable with affection in public?',/affection in public|public affection|hold hands in public/],
 ['petName','Use a pet name','Would you like it if I used a pet name for you?',/pet name|term of endearment/],
 ['gifts','Exchange small gifts','Would you enjoy exchanging little gifts sometimes?',/exchang.*gifts|small gifts/],
 ['surprise','Plan a surprise','Would it be okay if I planned a surprise for you?',/surprises?\b/],
 ['askFirst','Ask before physical affection','Would you like me to ask before I touch you?',/ask before .*touch|ask .*before .*affection/],
 ['comfort','Talk about personal boundaries','Could we talk about what makes you comfortable?',/personal boundaries|what makes you comfortable/],
 ['love','Say I love you','Would you be comfortable with me saying I love you?',/say(?:ing)? i love you/],
 ['spaceTogether','Have more space in the relationship','Would you like a little more space between us?',/more space between us|more personal space/]
]);
section('Shared life','steady',[
 ['travel','Take a trip together','Would you like us to take a trip together someday?',/(?:trip|travel|holiday|vacation) together/],
 ['holiday','Spend a holiday with family','Would you like to spend a holiday with my family?',/holiday .*family|family holiday/],
 ['routines','Start a shared morning routine','Should we try to have breakfast together more often?',/breakfast together|morning routine/],
 ['cook','Take turns cooking','Should we take turns cooking for each other?',/turns cooking|cook for each other/],
 ['key','Talk about exchanging spare keys','Should we talk about exchanging spare keys?',/spare keys?|keys? to .*place/],
 ['stay','Discuss staying over','Would you like to talk about staying over sometimes?',/stay(?:ing)? (?:over|the night)/],
 ['home','Move in together','Would you want to move in together?',/mov(?:e|ing) in (?:with (?:you|me)|together)|liv(?:e|ing) together|share a home/],
 ['separateHomes','Keep separate homes','Would you rather we kept separate homes?',/separate (?:homes|apartments|places)/],
 ['rent','Discuss how to split housing costs','Could we talk about how we would split the rent?',/split .*rent|housing costs/,'home'],
 ['chores','Agree on household chores','Should we make a plan for sharing chores?',/shar.*chores|divid.*chores/,'home'],
 ['guests','Set expectations for having guests','Should we check with each other before inviting guests over?',/inviting guests|having guests/,'home'],
 ['expenses','Decide how to split expenses','Would you like us to split expenses equally?',/split (?:our )?(?:expenses|bills|costs)|share expenses/],
 ['savings','Set a shared savings goal','Could we pick a shared savings goal?',/shared savings|save (?:up )?together/],
 ['finances','Keep finances separate','Would you prefer to keep our finances separate?',/finances separate|separate finances/],
 ['pet','Talk about adopting a pet','Would you like to adopt a pet together someday?',/adopt .*pet|get a pet/],
 ['careers','Discuss work and priorities','Can we talk about how our careers fit with our future?',/careers|work and our future/],
 ['longDistance','Try a long-distance relationship','Would you try a long-distance relationship if we had to live apart?',/long.distance relationship/],
 ['relocate','Discuss moving to another city','Could you see us moving to another city together?',/moving to another|relocat/]
]);
section('Long-term commitment','long',[
 ['marriageTalk','Discuss marriage','Do you see us getting married one day?',/getting married|think about marriage|talk about marriage/],
 ['marriage','Get engaged','Will you marry me?',/marry me|become engaged|get engaged/,'marriageTalk'],
 ['wedding','Plan a wedding','Are you ready to start planning our wedding?',/plan.*wedding|wedding plans/,'marriage'],
 ['ceremony','Choose a small ceremony','Would you prefer a small ceremony with just the people closest to us?',/small ceremony|small wedding/,'marriage'],
 ['elopement','Discuss eloping','Have you ever wanted to elope?',/elope/,'marriage'],
 ['surname','Discuss surnames','Should we talk about what to do with our surnames?',/surnames?|last names?/,'marriage'],
 ['children','Discuss having children','Would you like to have children someday?',/have (?:kids|children)|start a family/],
 ['adoption','Consider adoption','Would you want to consider adoption someday?',/adopt(?:ion|ing children)|adopt a child/],
 ['childfree','Discuss a future without children','Would you prefer a future without children?',/without (?:kids|children)|child.free/],
 ['extended','Discuss caring for relatives','Could we talk about caring for our relatives as they get older?',/caring for .*relatives|aging parents/],
 ['lifelong','Make a lifelong commitment without marriage','Could you see a lifelong commitment without marriage?',/lifelong commitment|without marriage/],
 ['vows','Write personal vows','Should we write our own vows?',/our own vows|personal vows/,'wedding']
]);
section('Conflict and repair','tension',[
 ['talk','Talk through a disagreement','Can we talk about what happened between us?',/what happened between us|talk .*disagreement|talk .*argument/],
 ['apology','Offer an apology','Would you be willing to hear an apology?',/hear an apology|can i apologize/],
 ['coolOff','Take time to cool off','Should we take some time to cool off?',/cool off|cool down/],
 ['listenFirst','Hear each side of the story','Could we hear each other out before deciding anything?',/hear each other out|hear my side/],
 ['boundaries','Set new boundaries','Can we agree on some new boundaries?',/new boundaries|set .*boundaries/],
 ['jealousy','Talk about jealousy','Could we talk about jealousy without blaming each other?',/jealous|jealousy/],
 ['honest','Clear up a misunderstanding','Could we clear up a misunderstanding?',/misunderstanding/],
 ['rebuild','Rebuild trust','Are you open to trying to rebuild trust?',/rebuild(?:ing)? trust|trust .*again/],
 ['amends','Make amends','Would you give me a chance to make amends?',/make amends|make it up to you/],
 ['privateTalk','Have a difficult conversation in private','Would you rather talk about this in private?',/talk .*in private/]
]);
section('Separation and second chances','strain',[
 ['pause','Take a break from dating','Should we take a break from our relationship?',/break from (?:our |this )?(?:relationship|dating)|take a break from us/],
 ['breakup','Discuss ending the relationship','Do you think we should break up?',/break up|end (?:our|this) relationship/],
 ['counsel','Seek help with the relationship','Would you be open to getting help with our relationship?',/help with our relationship|couples counseling/]
]);
section('Separation and second chances','former',[
 ['closure','Have a conversation for closure','Would it help to talk one last time for closure?',/closure/],
 ['exFriends','Stay friends after separating','Would you like to try being friends again?',/friends again|stay friends/],
 ['returnThings','Arrange to return belongings','Can we arrange to return each other’s things?',/return .*things|return .*belongings/],
 ['freshStart','Consider a fresh start','Would you want to try again as a couple?',/try again as a couple|get back together|another chance together/,'reopen']
]);

