// Only an unambiguous exchange should change a relationship. The full
// unedited sentence still goes to the model, including quotes and nuance.
export function socialCues(input){
 const a=String(input).toLowerCase().replaceAll('’',"'").replace(/[“"][^”"]+[”"]/g,' ').replace(/\s+/g,' ').trim();
 const addressed=a.replace(/^(?:(?:hey |hi )?(?:guest\d+|elara|marcus|nia|darius)[,! ]+|(?:well|look|listen|hey)[, ]+)/,'');
 const reported=/\b(?:he|she|they|someone|a friend|my (?:friend|boss|sister|brother|mother|father|ex)) (?:said|told|said to me|asked|was saying|called|wrote|texted|yelled|had said)\b/.test(a);
 const hypothetical=/\b(?:what if|imagine if|pretend|hypothetically|if i (?:were|had|told|said|kissed)|how (?:would|could) you (?:react|feel) if|what would you do if|i dreamed)\b/.test(a);
 const indirect=reported||hypothetical;
 const endRelationship=!indirect&&/^(?:let's break up|we (?:should|need to) break up|i(?:'m| am) breaking up with you|i want to (?:break up(?: with you)?|end (?:our|this) relationship)|we(?:'re| are) (?:through|no longer dating)|i (?:don't|do not) want to (?:date you|be together) anymore)[.!, ]*$/.test(addressed);
 const reject=!indirect&&/\b(?:let's (?:just )?(?:be|stay) friends|i (?:just |only )?want (?:us )?to (?:stay|be) (?:just )?friends|stop flirting|not interested in (?:you|dating)|don't like you that way|i don't feel the same|keep it platonic|i (?:only )?(?:love|like|see) you as (?:a |my )?(?:friend|sister|brother)|we(?: are|'re) (?:just|only) friends)\b|^(?:just|only|stay) friends[.! ,]*$/.test(addressed);
 const decline=!indirect&&/^(?:no(?: thanks| thank you)?[.!, ]*$|sorry[, ]+(?:i don't|but i)|i'm not ready|i can't (?:go out with|date) you)/.test(addressed);
 const accept=!indirect&&/^(?:yes(?:[!, .]+(?:please|i do|me too|i (?:do too|feel the same|love you too|like you too)|i'd love to|let's date|of course))?[!. ]*$|i (?:do|feel the same|love you too|like you too|accept|want to date you|want to be with you)\b|me too[.! ]*$|let's date\b|kiss\b)/.test(addressed);
 const apology=!indirect&&/\b(?:i(?:'m| am) (?:really |so |very )?sorry(?: about (?:what i|the way i)| for (?:what i|being|saying|doing|how i|that)|(?=[.!?,]|$))|i apologize|let me apologize|forgive me)\b|^sorry(?: about that| for (?:that|what i|being))?[.!, ]*$/.test(addressed);
 const insult=!indirect&&!/\b(?:don't|didn't|not|never|wouldn't|would never|won't|couldn't|can't|no one|stop calling|why did you|told me to|was told to)\b/.test(addressed)&&
       /\b(?:(?:you(?:'re| are| look| seem| sound)?|ur) (?:such |a |an |so |just |really |fucking |very )*(?:idiot|stupid|ugly|worthless|bastard|asshole|useless|moron|jerk)|i (?:really )?(?:hate|despise) you(?!r| (?:doing|being|having|for that joke))|(?:insult|threaten) (?:you|her|him|them|guest\d+|elara|marcus|nia|darius))\b|^(?:fuck you|shut up|i insult|i threaten|insult|idiot|bastard|moron|asshole)(?:[.! ,]|$)/.test(addressed);
 const negated=/\b(?:don't|didn't|wouldn't|stop|never|not|won't|can't|do not|cannot|don't want to) (?:want to |ever |really |even |try to )?(?:kiss|hug|marry|flirt|love|like|date|dance|wink|hold|touch|confess|embrace|have feelings)\b/.test(a);
 const directed=!reject&&!indirect&&!negated;
 const contact=directed&&/\b(?:kiss|hug|embrace|marry|hold hands|hold (?:your|his|her|their) hand|hand in mine|come to bed)\b(?! (?:my|a|the|that|our|someone|another|of|in|scene|on tv)\b)/.test(a);
 const feelings=directed&&(contact||/\b(?:i (?:really |think i |think i'm starting to |do |still |kind of |might )?(?:love|like|adore) you\b(?! (?:as a friend|as my friend|people|guys|all|both|for that|too much to|being|doing|getting|when|like a|like my))|(?:love|like) you too|(?:do|would|could) you (?:love|like) me(?:[?!. ,]|$)(?! to)|a date with (?:you|me)|(?:take you|go|going) (?:out )?on a date|our date|my crush|crush on you|feelings for (?:me|you)|(?:i )?flirt(?:s|ing)?(?: with (?:you|her|him|them|guest\d+))?|dance with (?:you|me)|i confess|i wink|(?:you look|you are|you're|you seem) (?:really |so |very )?(?:cute|attractive|pretty|beautiful|gorgeous|handsome)|i compliment|ask you out|i(?:'m| am) (?:in love with|falling for) you)\b|^(?:love you|i'm into you|wink|flirt|compliment|blush)[.! ]*$/.test(a));
 const kind=!indirect&&!negated&&/\b(?:(?<!no )thank you|(?<!no )thanks|i (?:smile (?:at|back)|sit (?:with|beside)|listen (?:to|closely)|(?:offer to )?help|comfort|encourage|protect|support|cheer|share|offer|give|joke|promise|laugh with)|i'm (?:always )?here for you|i care about you|you can count on me|i've got your back)\b/.test(a);
 return {apology,insult,contact,feelings,kind,reject,accept,decline,endRelationship};
}
export function offeredName(text){
 const name=text.match(/\b(?:my name is|call me|i am called|i['’]m called)\s+([\p{L}'’\-]{1,28})/iu)?.[1];
 if(!name||/^(?:at|in|on|about|when|once|before|after|tomorrow|tonight|soon|anytime|if|next|back|later|now|please|instead|whenever|a|an|the|out|by|right|okay|ok|during|this|every|around|afterward|again|today|first|for|through|from|as|to|while|more|or|maybe|so|then)$/i.test(name)||/\b(?:why|did|don't|can|could|will|would|want to|should|might) (?:you )?call me\b/i.test(text))return;
 return name;
}
