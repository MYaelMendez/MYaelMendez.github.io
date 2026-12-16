(()=>{
'use strict';
const rail=document.querySelector('.aip-rail');if(!rail)return;
const button=rail.querySelector('.aip-copy');if(!button)return;
const es=document.documentElement.lang.startsWith('es');
const words=es?{
title:'Tu propia app',intro:'Personaliza la versión white-label, duplica el Space o crea un fork. Después abre tu propia versión publicada.',white:'Personalizar, guardar y abrir PLÆYR',duplicate:'Duplicar el Space',ack:'Ya abrí mi versión publicada',close:'Cerrar',steps:'En tu versión publicada: Safari → Compartir → Añadir a pantalla de inicio. Activa «Abrir como app web» si aparece, y toca Añadir. En otros navegadores, busca Instalar o Añadir a pantalla de inicio.',done:'Instalar en este navegador',safari:'En Safari: Compartir → Añadir a pantalla de inicio. Activa «Abrir como app web» si aparece, y toca Añadir.',tip:'Si no ves la opción, abre la página directamente en Safari, fuera del marco del Space.',own:'Pantalla de inicio'
}:{
title:'Make it yours',intro:'Personalize the white-label edition, duplicate the Space, or fork the repository. Then open your own published copy.',white:'Personalize, save, and open PLÆYR',duplicate:'Duplicate the Space',ack:'I’m on my published copy',close:'Close',steps:'On your published copy in Safari: Share → Add to Home Screen. Turn on Open as Web App if shown, then tap Add. In other browsers, look for Install or Add to Home Screen.',done:'Install in this browser',safari:'In Safari: Share → Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',tip:'If the option is missing, open the page directly in Safari, outside the Space frame.',own:'Home Screen'
};
let installEvent,dialog;
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const personalized=()=>{try{const p=JSON.parse(localStorage.getItem('ae-label-v1'));return rail.hasAttribute('data-profile')&&typeof p?.glyph==='string'&&p.glyph.trim()&&typeof p.name==='string'&&/^#[a-f0-9]{6}$/i.test(p.accent);}catch{return false;}};
const sync=()=>{if(personalized())button.textContent=words.own;};
sync();window.addEventListener('storage',sync);document.addEventListener('submit',()=>queueMicrotask(sync));
if(standalone){button.hidden=true;return;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
const make=(type,t,parent)=>{const e=document.createElement(type);e.textContent=t;parent.append(e);return e;};
function open(){
 if(dialog?.open)return;
 dialog?.remove();dialog=document.createElement('dialog');dialog.className='aip-dialog';dialog.setAttribute('aria-label',words.title);document.body.append(dialog);
 make('strong',words.title,dialog);
 const intro=make('p',words.intro,dialog);
 const choices=make('p','',dialog);
 const w=make('a',words.white,choices);w.href='https://myaelmendez.github.io/white-label/';w.target='_blank';w.rel='noopener';
 if(rail.dataset.duplicate){choices.append(document.createElement('br'));const d=make('a',words.duplicate,choices);d.href=rail.dataset.duplicate;d.target='_blank';d.rel='noopener';}
 if(rail.dataset.fork){choices.append(document.createElement('br'));const f=make('a',es?'Crear un fork':'Fork the repository',choices);f.href=rail.dataset.fork;f.target='_blank';f.rel='noopener';}
 const instructions=make('p','',dialog),tip=make('p',words.tip,dialog);
 const ack=make('button',words.ack,dialog),native=make('button',words.done,dialog),close=make('button',words.close,dialog);
 for(const b of [ack,native,close])b.type='button';
 const guide=own=>{intro.hidden=choices.hidden=ack.hidden=true;instructions.hidden=tip.hidden=false;instructions.textContent=own?words.safari:words.steps;native.hidden=!(installEvent&&window.top===window.self);};
 instructions.hidden=tip.hidden=native.hidden=true;
 ack.onclick=()=>guide(false);close.onclick=()=>dialog.close();
 native.onclick=async()=>{const e=installEvent;installEvent=null;native.hidden=true;if(e)try{await e.prompt();}catch{}};
 dialog.addEventListener('close',()=>button.focus(),{once:true});
 if(personalized())guide(true);
 dialog.showModal();
}
button.addEventListener('click',open);
})();
