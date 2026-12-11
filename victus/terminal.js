'use strict';
(() => {
const lessons=Object.freeze({
 raster:{title:'Native Raster / Cold player',note:'The published 21 MB film worked with sound. The player requested a full-length range before Play. Can you preserve the film and make entry light?',intent:'Stage a poster-first player for the existing Native Raster cut. Preserve the master and compare cold requests at the same phone width.',criteria:'Zero MP4 requests before Play; first ready tap plays unmuted, then seek and compare the exact media hash.',reference:'https://myaelmendez.github.io/aipodcast_me/rtx-raster-explainer.html',result:'Rehearsal outcome: inspect a poster-only cold load, then an unmuted first tap. No actual requests or playback were measured here.'},
 sound:{title:'Film Audio Gate / Sound first',note:'An AAC stream and a visual PASS do not prove audible narration. Test the exact exported file, including the opening.',intent:'Compare a known audible cut with a silent or clipped-opening counterexample. Do not change public films.',criteria:'Decode H.264/AAC; verify two pæger tones and the aligned voice cues; then test real phone playback separately.',reference:'https://commandprompt-ae-film-audio-gate.static.hf.space/index.html',result:'Rehearsal outcome: retain separate checks for opening effects, voice, and playback. No audio stream or hardware was inspected here.'},
 machine:{title:'Victus RTX / Hardware proof',note:'CUDA raster and NVENC are different stages. A detected GPU does not prove a working encoder or a real-scene render.',intent:'On Victus, use the existing toolchain and the local film operator kit. Run a tiny encoder preflight and a representative project raster probe.',criteria:'Record actual hardware, raster, readback, encoding, and wall time separately; keep CPU fallback clear.',reference:'https://github.com/MYaelMendez/tinycuda',result:'Rehearsal outcome: require the encoder and real-scene results from the actual machine. No command was executed here.'}
});
const phases=Object.freeze(['ready','proposed','reviewed','permitted','witnessed']);
const $=id=>document.getElementById(id);
const select=$('lesson'), output=$('output'), input=$('cmd');
let id='raster', revision=0, ticket=null;
const phase=()=>ticket?.phase||'ready';
function log(msg,cls=''){const p=document.createElement('p');p.textContent=msg;if(cls)p.className=cls;output.append(p);if(output.children.length>40)output.firstChild.remove();output.scrollTop=output.scrollHeight;}
function update(){
 const s=phase(); $('state').textContent={ready:'READY',proposed:'PROPOSED',reviewed:'IN REVIEW',permitted:'SIM APPROVED',witnessed:'SIM WITNESSED'}[s];
 $('lesson-note').textContent=lessons[id].note;
 document.querySelectorAll('[data-phase]').forEach(el=>{if(el.dataset.phase===s)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
 const allowed={propose:true,review:s==='proposed',approve:s==='reviewed',simulate:s==='permitted',receipt:s==='witnessed',cancel:s!=='ready'};
 document.querySelectorAll('[data-cmd]').forEach(el=>el.disabled=!allowed[el.dataset.cmd]);
 const open=phases.indexOf(s)>=2; $('brief').hidden=!open;$('copy').disabled=!open;
 $('brief-note').textContent=open?'Paste into a Hermes session yourself. The brief is an instruction for local review, not approval to publish.':'Review a proposal to reveal the exact practice brief. Copying it never grants permission or sends data.';
 $('brief').textContent=open?handoff():'';
}
function handoff(){
 const l=lessons[ticket.lesson];
 return 'VICTUS / '+ticket.id+' / '+l.title+'\n\n'+l.intent+'\n\nAcceptance: '+l.criteria+'\n\nReference: '+l.reference+'\nRecipe: https://myaelmendez.github.io/victus/field-guide.md\n\nWork in a new local project copy. Use the existing Victus operator kit if available. Report observations, one blocker, and one recommended next move. This brief is not a credential, machine grant, or publication approval.';
}
function advance(target){ticket={...ticket,phase:target};}
function command(raw){
 const c=raw.trim().toLowerCase();
 if(!['help','lesson','propose','review','approve','simulate','receipt','cancel','clear'].includes(c)){log('Unknown command. Type help. This is not a shell.','warn');return;}
 if(c==='clear'){output.replaceChildren();log('Transcript cleared. Current proposal is unchanged.');return;}
 log('>_ '+c,'cmd');
 switch(c){
 case 'help':log('lesson · propose · review · approve · simulate · receipt · cancel · clear. “approve” grants a local rehearsal only.');break;
 case 'lesson':log(lessons[id].title+'\n'+lessons[id].note);break;
 case 'propose':
  ticket={id:'V-'+String(++revision).padStart(2,'0'),lesson:id,phase:'proposed'};
  $('copy-state').textContent='';
  log(ticket.id+' proposed. Read the purpose and acceptance check with review.');break;
 case 'review':
  if(phase()!=='proposed'){log('Start with propose.','warn');break;}
  advance('reviewed');log(ticket.id+' / '+lessons[id].intent+'\nAcceptance: '+lessons[id].criteria+'\nScope: browser rehearsal only. No hardware access.');break;
 case 'approve':
  if(phase()!=='reviewed'){log('Review this exact proposal before approving a simulation.','warn');break;}
  advance('permitted');log(ticket.id+' / human decision: approve simulation only. Not run.');break;
 case 'simulate':
  if(phase()!=='permitted'){log('No current approval. Simulate requires review and approval for this proposal.','warn');break;}
  advance('witnessed');log(lessons[id].result);break;
 case 'receipt':
  if(phase()!=='witnessed'){log('No simulation outcome has been recorded.','warn');break;}
  log(ticket.id+' / '+lessons[ticket.lesson].title+'\nPROPOSED: recorded · REVIEW: recorded\nDECISION: simulation only\nOUTCOME: simulated, no agent dispatched\nRELEASE: not authorized');break;
 case 'cancel':
  if(!ticket){log('No proposal to cancel.');break;}
  log(ticket.id+' closed. No current approval.');ticket=null;$('copy-state').textContent='';break;
 }
 update();
}
select.addEventListener('change',()=>{if(!Object.hasOwn(lessons,select.value))return;if(ticket)log(ticket.id+' closed on lesson change. Its approval does not travel.','warn');id=select.value;ticket=null;$('copy-state').textContent='';update();log(lessons[id].title);});
document.querySelectorAll('[data-cmd]').forEach(el=>el.addEventListener('click',()=>command(el.dataset.cmd)));
$('cli').addEventListener('submit',e=>{e.preventDefault();const x=input.value;input.value='';if(x.trim())command(x);});
$('copy').addEventListener('click',async()=>{const t=ticket;if(!t||phases.indexOf(t.phase)<2)return;const text=handoff();try{await navigator.clipboard.writeText(text);if(ticket?.id===t.id)$('copy-state').textContent=t.id+' copied. Nothing sent.';}catch{if(ticket?.id===t.id)$('copy-state').textContent='Clipboard unavailable. Select the brief text to copy it.';}});
update();log('Hermes // practice console. No laptop connection.');log('Start with propose, or type help.','cmd');
})();
