/* ræcær.llm · first principles: deterministic state transition, no DOM. */
export const DT=1/60;
export const TRACKS=Object.freeze([
  {name:'SPI CAUSEWAY',length:2400,wind:0.72,sky:'#e78b60',water:'#064052',edge:'#39ff88'},
  {name:'BOCA CHICA',length:3100,wind:1.0,sky:'#d47f63',water:'#262e49',edge:'#ffae55'},
  {name:'MCALLEN EXP',length:2800,wind:0.28,sky:'#4b3c9b',water:'#0c1236',edge:'#c77dff'},
  {name:'PORT ISABEL',length:2100,wind:0.56,sky:'#4bc5b1',water:'#095761',edge:'#2ee6b8'}
]);
export const TYRES=Object.freeze({soft:{grip:1.17,wear:.66,color:'#ff536e'},medium:{grip:1.04,wear:.37,color:'#ffcf54'},hard:{grip:.94,wear:.22,color:'#e5edf5'}});
export const DEFAULT_RULES=Object.freeze({baseSpeed:355,drsGain:85,windMultiplier:1});
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function rng(seed){let v=seed>>>0;return ()=>{let t=v+=0x6d2b79f5;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function createRace({track=0,tyre='medium',rules=DEFAULT_RULES,seed=0xAE1001}={}){
  if(!TRACKS[track]||!TYRES[tyre])throw Error('INVALID_CARTRIDGE_CONFIGURATION');
  const rand=rng(seed),course=TRACKS[track];
  const rivals=Array.from({length:7},(_,i)=>({id:i,lane:(i%3-1)*.53,z:180+i*190,v:rules.baseSpeed*.79+i*7.5,phase:i*1.7}));
  const gates=Array.from({length:36},(_,i)=>({z:140+i*(course.length-180)/36,lane:[-.6,0,.6][Math.floor(rand()*3)],kind:rand()<.27?'hazard':'energy',hit:false}));
  return {config:{track,tyre,rules:{...rules},seed},tick:0,status:'running',z:0,lane:0,sideV:0,speed:0,energy:70,wear:100,score:0,position:8,chain:0,boost:false,drs:false,jump:0,jumpV:0,wind:0,hitFlash:0,rivals,gates};
}
/* Input is quantized before BOTH live stepping and tape recording. */
export function normalizeInput(x={}){return {steer:Math.round(clamp(Number(x.steer)||0,-1,1)*1000)/1000,throttle:Math.round(clamp(Number(x.throttle)||0,-1,1)*1000)/1000,boost:!!x.boost,jump:!!x.jump};}
export function step(s,raw){if(s.status!=='running')return s;
  const u=normalizeInput(raw),r=s.config.rules,tr=TRACKS[s.config.track],ty=TYRES[s.config.tyre],t=s.tick*DT;
  const zone=(s.z/tr.length>.2&&s.z/tr.length<.39)||(s.z/tr.length>.64&&s.z/tr.length<.85);
  s.drs=zone&&u.boost&&s.energy>0;s.boost=u.boost&&s.energy>0;
  const target=(r.baseSpeed+Math.max(0,u.throttle)*110+(s.boost?190:0)+(s.drs?r.drsGain:0))*(.92+ty.grip*.08);
  s.speed+=(target-s.speed)*Math.min(1,DT*2.8);
  s.energy=clamp(s.energy+(s.boost?-24:5)*DT,0,100);
  s.wear=clamp(s.wear-ty.wear*(1+Math.abs(u.steer)*.8+(s.boost?.35:0))*DT,12,100);
  const gust=Math.sin(t*.45+s.config.seed*.001)*Math.sin(t*.11+2)*tr.wind*r.windMultiplier;
  s.wind=gust;
  const traction=ty.grip*(.5+.5*s.wear/100);
  s.sideV+=(u.steer*3.8*traction+gust*.62-s.sideV*(3.4*traction))*DT;
  s.lane=clamp(s.lane+s.sideV*DT,-.93,.93);
  if(u.jump&&s.jump===0){s.jumpV=12;s.jump=.01;}
  if(s.jump>0){s.jumpV-=34*DT;s.jump+=s.jumpV*DT;if(s.jump<=0){s.jump=0;s.jumpV=0;}}
  s.z+=s.speed*DT*.13; // world units / tick, complete circuit in ~45-80 s
  s.hitFlash=Math.max(0,s.hitFlash-DT*2);
  for(const rv of s.rivals){rv.z+=rv.v*DT*.13;rv.lane=Math.sin(t*.64+rv.phase)*.65;
    if(Math.abs(rv.z-s.z)<5&&Math.abs(rv.lane-s.lane)<.19&&s.jump<.25){s.speed*=.86;s.hitFlash=1;}
  }
  s.position=1+s.rivals.filter(rv=>rv.z>s.z).length;
  for(const g of s.gates){if(!g.hit&&Math.abs(g.z-s.z)<3&&Math.abs(g.lane-s.lane)<.23){g.hit=true;
    if(g.kind==='hazard'&&s.jump<.3){s.speed*=.6;s.wear=clamp(s.wear-5,12,100);s.chain=0;s.hitFlash=1;}
    else if(g.kind==='energy'){s.energy=clamp(s.energy+16,0,100);s.chain++;s.score+=150*Math.min(s.chain,8);}
  }}
  s.score+=s.speed*DT*.035*(s.boost?1.3:1);
  s.tick++;
  if(s.z>=tr.length){s.z=tr.length;s.status='finished';s.score=Math.floor(s.score+(9-s.position)*500);}
  return s;
}
export function snapshot(s){return {tick:s.tick,status:s.status,z:+s.z.toFixed(5),lane:+s.lane.toFixed(5),speed:+s.speed.toFixed(5),energy:+s.energy.toFixed(5),wear:+s.wear.toFixed(5),score:Math.floor(s.score),position:s.position,chain:s.chain,gateHits:s.gates.map((g,i)=>g.hit?i:null).filter(x=>x!==null)};}
export function recordRun(config,inputs){const race=createRace(config),checkpoints=[];for(const input of inputs){step(race,input);if(race.tick%120===0||race.status==='finished')checkpoints.push(snapshot(race));if(race.status==='finished')break;}return {race,checkpoints,outcome:snapshot(race)};}
export function compareReplay(config,inputs,expected){const actual=recordRun(config,inputs);const canonical=JSON.stringify;const match=canonical(actual.checkpoints)===canonical(expected.checkpoints)&&canonical(actual.outcome)===canonical(expected.outcome);return {ok:match,code:match?'EXACT_MATCH':'DIVERGED',actual:actual.outcome,expected:expected.outcome};}