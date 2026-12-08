import { adapters,prepare,format,check } from './connect.mjs';
const $=id=>document.getElementById(id), cv=$('map'), cx=cv.getContext('2d');
const cls=['public','published','operator','custody'];
let data=[], filtered=[], visible=[], engine, chosen=null, sl=false, pitch=-.23, grip=null;

function world(a){return [(a[0]-14)/8,(5.5-a[1])/5,a[2]*.42,(a[3]-1.5)*.62];}
function coords(a,yaw,tilt,angle){const ar=angle*Math.PI/180,yr=yaw*Math.PI/180;const ptr=engine.project(...world(a),Math.cos(ar),Math.sin(ar),Math.cos(yr),Math.sin(yr),Math.cos(tilt),Math.sin(tilt));return Array.from(new Float32Array(engine.memory.buffer,ptr,3));}
function draw(){
 if(!engine||!cx)return;
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
 const d=Math.min(window.devicePixelRatio||1,2), cw=Math.round(w*d),ch=Math.round(h*d);
 if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}cx.setTransform(d,0,0,d,0,0);
 let bg=cx.createRadialGradient(w*.51,h*.5,10,w*.51,h*.5,Math.max(w,h)*.7);bg.addColorStop(0,'#1b2d19');bg.addColorStop(1,'#071008');cx.fillStyle=bg;cx.fillRect(0,0,w,h);
 const yaw=+$('yaw').value,angle=+$('axis').value; $('yText').textContent=yaw+'°'; $('aText').textContent=angle+'°';
 const anchor=sl&&chosen?coords(chosen.xyz,yaw,pitch,angle):[0,0];
 let rawNodes=filtered.map(n=>({n,p:coords(n.xyz,yaw,pitch,angle)}));
 const max=Math.max(1.6,...rawNodes.map(({p})=>Math.max(Math.abs(p[0]),Math.abs(p[1])*1.12)));
 const s=Math.min(w*.43,h*.33)/max*(sl?1.65:1);
 const ox=w*.5,oy=h*.52;
 const screen=p=>[ox+(p[0]-anchor[0])*s,oy+(p[1]-anchor[1])*s,p[2]];
 function edge(a,b){const p=screen(coords(a,yaw,pitch,angle)), q=screen(coords(b,yaw,pitch,angle));cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke();}
 cx.strokeStyle='#95bd8150';cx.lineWidth=.75;
 for(let i=0;i<=28;i+=4)edge([i,0,0,0],[i,12,0,0]);
 for(let i=0;i<=12;i+=3)edge([0,i,0,0],[28,i,0,0]);
 cx.strokeStyle='#74c9c748';
 for(let i=0;i<=28;i+=7)edge([i,0,0,0],[i,0,0,3]);
 visible=rawNodes.sort((a,b)=>a.p[2]-b.p[2]).map(({n,p})=>({n,p:screen(p)}));
 for(const {n,p} of visible){const [x,y,z]=p;const active=n===chosen;const r=active?7:3.2+Math.max(-1,Math.min(z,1)); const col=n.realm==='YÆL'?'#bad090':'#74c9c7';
  cx.globalAlpha=sl&&!active?.44:1;cx.fillStyle=col;cx.beginPath();cx.arc(x,y,r,0,Math.PI*2);cx.fill();cx.globalAlpha=1;
  if(active){cx.strokeStyle='#f0d187';cx.lineWidth=1.3;cx.beginPath();cx.arc(x,y,12,0,Math.PI*2);cx.stroke();cx.font='700 11px system-ui';cx.fillStyle='#f9e3a1';cx.textAlign=x>w*.64?'right':'left';cx.fillText(n.name,x+(x>w*.64?-14:14),y-12,w*.40);}
 }
}
function list(){
 const term=$('search').value.trim().toLowerCase(), estate=$('estate').value;
 filtered=data.filter(n=>(!estate||n.realm===estate)&&(!term||[n.name,n.category,n.description,n.id].some(x=>String(x).toLowerCase().includes(term))));
 if(chosen&&!filtered.includes(chosen))inspect(null);
 $('state').textContent=filtered.length+' / '+data.length+' addresses · Rust projection';
 $('nodes').replaceChildren(...filtered.map(n=>{const b=document.createElement('button');b.type='button';b.textContent=n.name;b.setAttribute('aria-pressed',String(chosen===n));b.onclick=()=>inspect(n);b.dataset.key=n.id;return b;}));
 draw();
}
function inspect(n){
 if(chosen!==n)invalidate();chosen=n;sl=false;$('focus').disabled=!n;$('focus').setAttribute('aria-pressed','false');$('detail').hidden=!n;$('saved').textContent='';
 for(const b of $('nodes').children)b.setAttribute('aria-pressed',String(b.dataset.key===n?.id));
 if(n){$('title').textContent=n.name;$('desc').textContent=n.description;$('coords').textContent=n.xyz.join(' : ');$('where').textContent=n.realm+' / '+n.category;$('authority').textContent=n.access+' / '+(cls[n.xyz[3]]??'unclassified');$('open').hidden=!n.url;$('open').href=n.url??'#';$('source').href=n.source;}
 draw();
}
for(const id of ['axis','yaw'])$(id).oninput=()=>{invalidate();draw();};
$('estate').onchange=list;$('search').oninput=list;
$('reset').onclick=()=>{$('axis').value=0;$('yaw').value=-17;pitch=-.23;$('estate').value='';$('search').value='';inspect(null);list();};
$('focus').onclick=()=>{if(chosen){sl=!sl;$('focus').setAttribute('aria-pressed',String(sl));invalidate();draw();}};
cv.addEventListener('pointerdown',e=>{grip={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:+$('yaw').value,pitch,drag:false};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(grip?.id!==e.pointerId)return;const dx=e.clientX-grip.x,dy=e.clientY-grip.y;if(Math.hypot(dx,dy)>5)grip.drag=true;if(grip.drag){invalidate();$('yaw').value=(grip.yaw+dx*.45+540)%360-180;pitch=Math.max(-1,Math.min(1,grip.pitch+dy*.004));draw();}});
cv.addEventListener('pointerup',e=>{if(grip?.id!==e.pointerId)return;if(!grip.drag){const box=cv.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;let best=null,dist=19;for(const {n,p} of visible){const q=Math.hypot(x-p[0],y-p[1]);if(q<=dist){dist=q;best=n;}}if(best)inspect(best);}grip=null;});
cv.addEventListener('pointercancel',()=>{grip=null;});
$('receipt').onclick=async()=>{const n=chosen;if(!n)return;const record={schema:'plaeyr.atlas.inspect/1',scope:'local read-only; unsigned',node:n.id,address:n.xyz,source:n.source,source_date:'2026-12-08',authority:'HUMAN://ROOT',timestamp:new Date().toISOString(),camera_deg:+$('yaw').value,rotation_deg:+$('axis').value};try{
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(record))))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const url=URL.createObjectURL(new Blob([JSON.stringify({...record,sha256:hash},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='plaeyr-inspection.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),25000);if(n===chosen)$('saved').textContent='Local receipt · '+hash.slice(0,12);
 }catch{if(n===chosen)$('saved').textContent='Receipt unavailable on this browser.';}};
let packet=null, ticket=0;
function invalidate(){
  ticket++;let had=packet!==null;packet=null;$('reviewPanel').hidden=true;$('brief').value='';$('reply').value='';$('replyText').textContent='';
  $('witness').textContent=had?'View changed. Prepare a fresh brief.':'';
}
function route(){
 const link=new URL(location.href);link.search='';
 if(chosen){link.searchParams.set('node',chosen.id);link.searchParams.set('yaw',$('yaw').value);link.searchParams.set('ae',$('axis').value);}
 return link.href;
}
$('share').onclick=async()=>{
 const link=route();try{await navigator.clipboard.writeText(link);$('saved').textContent='Node link copied.';}
 catch{$('saved').textContent=link;}
};
function applyRoute(){
 const p=new URLSearchParams(location.search);
 const n=data.find(n=>n.id===p.get('node'));
 if(!n)return;
 for(const [id,key] of [['yaw','yaw'],['axis','ae']]){
 const v=p.get(key);if(v!==null&&/^-?\d{1,3}$/.test(v)&&Math.abs(+v)<=180)$(id).value=+v;
 }
 inspect(n);
}
function docs(){$('agentDocs').href=adapters[$('agent').value].docs;}
docs();$('agent').onchange=()=>{invalidate();docs();};$('ask').oninput=invalidate;
$('handoffForm').onsubmit=async e=>{
 e.preventDefault();const token=++ticket;
 try{
  const p=await prepare($('agent').value,$('ask').value,chosen,{axis:+$('axis').value,yaw:+$('yaw').value,pitch,focus:sl});
  if(token!==ticket)return;
  packet=p;$('brief').value=format(p);$('reply').value='';$('replyText').textContent='';
  $('reviewPanel').hidden=false;$('witness').textContent='Brief ready. Nothing sent.';
 }catch(e){if(token===ticket)$('witness').textContent=e.message;}
};
$('copy').onclick=async()=>{if(!packet)return;try{await navigator.clipboard.writeText($('brief').value);$('witness').textContent='Copied. Paste into your chosen agent.';}catch{$('brief').focus();$('brief').select();$('witness').textContent='Brief selected. Use Copy.';}};
$('briefFile').onclick=()=>{if(!packet)return;const url=URL.createObjectURL(new Blob([$('brief').value],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='plaeyr-atlas-'+packet.agent+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),25000);};
$('verify').onclick=()=>{try{$('replyText').textContent=check($('reply').value,packet);$('witness').textContent='Reply matches the brief. Sender not authenticated.';}catch(e){$('replyText').textContent='';$('witness').textContent=e.message;}};
(async()=>{try{const [wr,jr]=await Promise.all([fetch('./atlas.wasm'),fetch('./atlas.json')]);if(!wr.ok||!jr.ok)throw Error();engine=(await WebAssembly.instantiate(await wr.arrayBuffer())).instance.exports;data=(await jr.json()).nodes;if(!Array.isArray(data)||!data.length)throw Error();$('engine').textContent='RUST / WASM';new ResizeObserver(draw).observe(cv);list();applyRoute();}catch{$('engine').textContent='UNAVAILABLE';$('state').textContent='Could not load the atlas or Rust projection.';}})();
