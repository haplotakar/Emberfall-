export function interpret(text,mode='say'){
  let raw=text.trim();
  const first=raw.match(/^\/(say|do|think|me|roll|wait|go|sleep|look)\b\s*/i);
  if(first&&mode!=='think'){
    const cmd=first[1].toLowerCase();
    mode=cmd==='say'||cmd==='think'?cmd:'do';
    raw=['me','think','do','say'].includes(cmd)?raw.slice(first[0].length):raw.slice(1);
  }
  let depth=0,acting=false,buf='',segments=[];
  const push=()=>{
    if(buf.trim())segments.push({kind:mode==='think'||depth?'think':mode==='do'||acting?'do':'say',text:buf.trim()});
    buf='';
  };
  for(const ch of raw){
    if(mode==='think'){buf+=ch;continue;}
    if(ch==='('){if(!depth)push();else buf+=ch;depth++;continue;}
    if(ch===')'&&depth){if(depth===1)push();else buf+=ch;depth--;continue;}
    if(ch==='*'&&!depth){push();acting=!acting;continue;}
    buf+=ch;
  }
  push();
  const part=kind=>segments.filter(x=>x.kind===kind).map(x=>x.text);
  const actions=part('do'),thoughts=part('think'),spoken=part('say');
  const visible=segments.filter(x=>x.kind!=='think').map(x=>x.kind==='do'&&spoken.length?'*'+x.text+'*':x.text).join(' ');
  return {segments,visible,actions,thoughts,spoken,mode:actions.length?'do':spoken.length?'say':'think'};
}
