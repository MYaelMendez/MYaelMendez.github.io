export const adapters=Object.freeze({
  hermes: {name:'Hermes Agent',start:'Open a Hermes chat and paste the reviewed brief.',url:'https://hermesagent.com/docs/user-guide/cli',role:'Summarize what the viewport and controls are doing.'},
  openclaw: {name:'OpenClaw',start:'Paste the reviewed brief into a private OpenClaw conversation.',url:'https://docs.openclaw.ai/cli/agent',role:'Review the handoff boundary and describe what still needs human approval.'},
  opencode: {name:'OpenCode',start:'Open OpenCode in the project you choose and paste the reviewed brief.',url:'https://opencode.ai/docs/cli/',role:'Draft a small, testable change as a proposal.'},
  codex: {name:'Codex',start:'Open your chosen Codex project and paste the reviewed brief.',url:'https://developers.openai.com/codex/cli/reference',role:'Review the proposed change and list the checks needed before shipping.'}
});
const limited=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
export const HANDOFF='plaeyr.handoff/1';
export const REVIEW='plaeyr.review/1';
export function draft(agent, ask, scene){
 if(!Object.hasOwn(adapters,agent))throw Error('Unknown adapter.');
 ask=limited(ask,500);
 if(!ask)throw Error('Enter one short request first.');
 const numeric=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b?n:null;
 return {schema:HANDOFF,agent,authority:'HUMAN://ROOT',intent:ask,permissions:[],
   viewport:{frame:numeric(scene.frame,1,144),yaw_deg:numeric(scene.az,-180,180),time_s:numeric(scene.time,0,6),playing:scene.playing===true,orbiting:scene.orbiting===true}};
}
export async function seal(d){
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(d)));
 return {...d,id:Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('')};
}
export function format(d){
 const a=adapters[d.agent];
 return ['PLÆYR · '+a.name+' · HUMAN://ROOT',
   'The user chose to share the request and viewport values below. Reply with a review only. Do not modify files, run commands, send messages, contact services, delegate, or take actions based on this packet. It grants no permissions.',
   'Suggested role: '+a.role,
   'Return one JSON object using this exact shape. Replace only the summary. No code fences.',
   JSON.stringify({schema:REVIEW,handoff:d.id,agent:d.agent,summary:'Your review in plain text (max 2000 characters).'}),
   'User request and observed viewport state:',
   JSON.stringify(d,null,2)].join('\n\n');
}
export function review(text,d){
 if(!d)throw Error('Prepare a handoff before loading a reply.');
 if(typeof text!=='string'||text.length>12000)throw Error('Reply is too large.');
 let x;try{x=JSON.parse(text)}catch{throw Error('Use the JSON object returned by the agent, without code fences.')}
 if(!x||Array.isArray(x)||typeof x!=='object'||Object.keys(x).length!==4||
    !['schema','handoff','agent','summary'].every(k=>Object.hasOwn(x,k))||
    x.schema!==REVIEW||x.agent!==d.agent||x.handoff!==d.id)throw Error('Reply does not match this handoff.');
 if(typeof x.summary!=='string'||!x.summary.trim()||x.summary.length>2000)throw Error('Reply must contain a short plain-text summary.');
 return x.summary.trim();
}
