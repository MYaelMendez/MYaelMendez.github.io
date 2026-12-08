import {draft,seal,format,review} from './handoff-core.mjs';
const $=id=>document.getElementById(id);
const video=$('film'),play=$('play'),ms=$('mediaStatus');let pending=false,ready=false,packet=null,revision=0;
function select(film) {
 $('theater').hidden=!film;$('work').hidden=film;
 $('watch').setAttribute('aria-expanded',String(film));$('connect').setAttribute('aria-expanded',String(!film));
 if(film){$('theater').scrollIntoView({block:'nearest'});prepareFilm()}else{video.pause();$('intent').focus()}
}
$('watch').onclick=()=>{select(true); if(ready)start()};
$('connect').onclick=()=>select(false);
async function prepareFilm(){
 if(pending||ready)return;pending=true;play.disabled=true;play.textContent='Preparing film…';ms.textContent='Verifying the soundtrack and video file.';
 try{
  const parts=await Promise.all(Array.from({length:15},async(_,i)=>{const r=await fetch('./media/part-'+String(i).padStart(2,'0')+'.bin');if(!r.ok)throw Error();return new Uint8Array(await r.arrayBuffer())}));
  const data=new Uint8Array(2618976);let pos=0;for(const part of parts){data.set(part,pos);pos+=part.length}
  if(pos!==data.length)throw Error();
  const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(sha!=='c7bbd2345d65c67148eca595ec70908eab8ae147ca25f3e8b79abe5b919db84d')throw Error();
  const url=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));video.src=url;$('download').href=url;$('download').hidden=false;
  ready=true;play.textContent='▶ Play with sound';ms.textContent='Ready. Tap Play with sound.';
 }catch{play.textContent='Try again';ms.textContent='Could not verify the film.'}
 finally{pending=false;play.disabled=false}
}
async function start(){
 if(!ready){prepareFilm();return}
 video.muted=false;
 try{await video.play();ms.textContent='Playing with sound.'}catch{ms.textContent='Use the play control on the video.'}
}
play.onclick=start;
$('intent').oninput=()=>{packet=null;revision++;$('review').hidden=true;$('result').textContent='';$('status').textContent=''};
$('form').onsubmit=async e=>{
 e.preventDefault();const id=++revision;
 try{
  const p=await seal(draft('hermes',$('intent').value,{}));if(id!==revision)return;
  packet=p;$('brief').value=format(p);$('reply').value='';$('result').textContent='';$('review').hidden=false;$('status').textContent='Brief ready. Nothing sent.';
 }catch(err){if(id===revision)$('status').textContent=err.message}
};
$('copy').onclick=async()=>{if(!packet)return;try{await navigator.clipboard.writeText($('brief').value);$('status').textContent='Copied. Paste it into your Hermes session.'}catch{$('brief').focus();$('brief').select();$('status').textContent='Selected. Use your device’s Copy command.'}};
$('save').onclick=()=>{if(!packet)return;const a=document.createElement('a');const u=URL.createObjectURL(new Blob([$('brief').value],{type:'text/plain'}));a.href=u;a.download='aebacus-hermes-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)};
$('check').onclick=()=>{try{$('result').textContent=review($('reply').value,packet);$('status').textContent='Reply matches the brief. Sender not authenticated.'}catch(e){$('result').textContent='';$('status').textContent=e.message}};
