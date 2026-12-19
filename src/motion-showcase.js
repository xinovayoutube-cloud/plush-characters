import { mountPurl, mountSprig, mountNuzzle, mountPip, mountMallow } from './index.js';
import { defs } from './gradients.js';

const svg=document.getElementById('motion-stage'), play=document.getElementById('play'),
 replay=document.getElementById('replay'), status=document.getElementById('motion-status'),
 duration=document.getElementById('duration');
const ns='http://www.w3.org/2000/svg';
const pi=Math.PI;
const clamp=(t)=>Math.max(0,Math.min(1,t));
const smooth=(t)=>clamp(t)**2*(3-2*clamp(t));
const pos=(el,x,y,a=0,s=1)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${a}) scale(${s})`);
const show=(el,visible)=>el.setAttribute('visibility',visible?'visible':'hidden');
const stageColor={
  scene:['#262337','#30233e','#181a2b'],
  floor:['#ddd7e7','#e8e2ef','#cfc5dc'],
};
const chapters={
 all:{from:5.55,to:16.65,name:'All movements'},
 purl:{from:5.55,to:9.35,name:'Purl rolls into the stage'},
 sprig:{from:6.6,to:10.18,name:'Sprig swings down and lets go'},
 nuzzle:{from:8.55,to:12.10,name:'Nuzzle arcs, flips, then splashes into a glass'},
 pip:{from:11.42,to:14.46,name:'Pip peeks, leans, then pops forward'},
 mallow:{from:12.25,to:16.65,name:'Mallow swings, lets go, bounces and lands'}
};
const $=(id)=>svg.querySelector('#'+id);
const palette=document.createElementNS(ns,'defs');
palette.innerHTML=`
 <linearGradient id="motion-sky" x2=".88" y2="1"><stop stop-color="${stageColor.scene[0]}"/><stop offset=".46" stop-color="${stageColor.scene[1]}"/><stop offset="1" stop-color="${stageColor.scene[2]}"/></linearGradient>
 <linearGradient id="motion-floor" x2=".85" y2="1"><stop stop-color="${stageColor.floor[0]}"/><stop offset=".48" stop-color="${stageColor.floor[1]}"/><stop offset="1" stop-color="${stageColor.floor[2]}"/></linearGradient>
 <linearGradient id="cup-wall"><stop stop-color="#eaf4ff" stop-opacity=".30"/><stop offset=".52" stop-color="#f2f5ff" stop-opacity=".06"/><stop offset="1" stop-color="#eaf4ff" stop-opacity=".32"/></linearGradient>
 <linearGradient id="cup-water" x2="0" y2="1"><stop stop-color="#a5d4fb" stop-opacity=".63"/><stop offset="1" stop-color="#7088b6" stop-opacity=".47"/></linearGradient>
 <clipPath id="motion-cup-inside"><path d="M-35 2H35L27 80Q26 86 21 86H-21Q-26 86-27 80Z"/></clipPath>
 `;
const sourcePaint=new DOMParser().parseFromString(`<svg xmlns="${ns}">${defs}</svg>`,'image/svg+xml');
svg.append(palette,document.importNode(sourcePaint.documentElement.firstElementChild,true));
svg.insertAdjacentHTML('beforeend',`
 <rect id="sky" fill="url(#motion-sky)"/>
 <rect id="floor" fill="url(#motion-floor)"/>
 <path id="horizon" fill="none" stroke="#ddd6e8" stroke-opacity=".48"/>
 <ellipse id="ground" fill="url(#contact)"/>
 <path id="silk" fill="none" stroke="#f0ead4" stroke-width="1.7" stroke-linecap="round"/>
 <path id="thread" fill="none" stroke="#392e45" stroke-width="2" stroke-linecap="round"/>
 <g id="purl-slot"></g><g id="sprig-slot"></g><g id="pip-slot"></g><g id="mallow-slot"></g>
 <g id="glass">
  <ellipse cx="0" cy="89" rx="40" ry="5" fill="#000" opacity=".26"/>
  <path d="M-38 0H38L30 79Q28 89 21 89H-21Q-28 89-30 79Z" fill="url(#cup-wall)" stroke="#eef4ff" stroke-opacity=".72" stroke-width="1.5"/>
  <g clip-path="url(#motion-cup-inside)"><path id="liquid" fill="url(#cup-water)" stroke="#cfe8ff" stroke-opacity=".9" stroke-width="1"/><g id="bubbles" fill="#d9eeff" fill-opacity=".8"/></g>
 </g>
 <g id="nuzzle-slot"></g>
 <g id="glass-front"><path d="M-37 0H37L29 78" fill="none" stroke="#f5f7ff" stroke-opacity=".40"/><path d="M-33 4L-27 74" fill="none" stroke="#fff" stroke-opacity=".53" stroke-width="2"/><path d="M-25 81Q0 91 25 81" fill="none" stroke="#f2f7ff" stroke-opacity=".43" stroke-width="2"/><g id="drops" fill="#b4e2fc"/></g>
 `);

const actors={};
for(const [id,mount] of Object.entries({purl:mountPurl,sprig:mountSprig,nuzzle:mountNuzzle,pip:mountPip,mallow:mountMallow})){
 // Obtain the original extracted markup through its own module, without
 // duplicating the artwork or installing another interaction loop.
 const holder=document.createElement('div');
 holder.hidden=true;
 document.body.append(holder);
 const component=mount(holder,{draggable:false});
 const g=component.element.shadowRoot.querySelector('.actor').cloneNode(true);
 component.destroy();holder.remove();
 const rect=g.querySelector('.target');if(rect)rect.remove();
 for(const a of ['class','transform','role','tabindex','aria-label','data-playing'])g.removeAttribute(a);
 const slot=$(id+'-slot');slot.append(g);slot.dataset.actor=id;
 g.setAttribute('aria-hidden','true');actors[id]={slot,g};
}

const makeBalls=(id,n)=>Array.from({length:n},()=>{const el=document.createElementNS(ns,'circle');$(id).append(el);return el});
const drops=makeBalls('drops',11),bubbles=makeBalls('bubbles',7);
const purlParts=actors.purl.g.firstElementChild.children;
const rollPaths=[...purlParts[2].querySelectorAll(':scope > path')].slice(0,2);
const sprigArm=actors.sprig.g.querySelector('.arm');
const elbows=[...actors.pip.g.querySelectorAll('.elbow')], fists=[...actors.pip.g.querySelectorAll('.fist')];
const palms=[...actors.mallow.g.querySelectorAll('.palm')];
for(const a of Object.values(actors))for(const pupil of a.g.querySelectorAll('.pupil')){
 // Original default gaze offsets; avoid an extra continuous animation loop.
 const angle=-.37, reach=.71;
 pupil.style.transform=`translate(${Math.cos(angle)*pupil.dataset.w*.38*reach}px,${Math.sin(angle)*pupil.dataset.h*.36*reach}px)`;
}

let W,H,B,T,R,L,shape,gx,gy,floor;
function layout() {
 const compact=matchMedia('(max-width:599px)').matches;
 W=compact?618:940;
 H=compact?630:620;
 floor=compact?338:312;
 L=0;R=W;T=0;B=floor;
 gx=W*.477;gy=floor-104;
 shape=compact?.87:1;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 for(const [name,y,height] of [['sky',0,floor],['floor',floor,H-floor]]){
  const el=$(name);el.setAttribute('width',W);el.setAttribute('height',height);el.setAttribute('y',y);
 }
 $('horizon').setAttribute('d',`M0 ${floor}H${W}`);
 for(const id of ['glass','glass-front'])pos($(id),gx,gy,0,shape);
}

function frame(t){
 svg.dataset.time=t.toFixed(3);
 // Source Roll: same ease/settle envelope; the camera leaves a margin
 // so the body is never clipped by the standalone stage.
 const u=clamp((t-5.8)/3.35),travel=u<.72?u/.86:1-(1-u)**2/.4816;
 const radius=Math.min(68,B*.145)*shape,end=R-radius*1.52;
 const x=L+radius*1.94+(end-L-radius*1.94)*travel;
 const settle=smooth((u-.92)/.08);
 const roll=actors.purl.slot;
 show(roll,u>0); roll.dataset.progress=u.toFixed(3);
 pos(roll,x,B-radius*(1+settle*.207),(x-end)/radius*180/pi,radius/240);
 for(let i=0;i<2;i++){
  purlParts[i].style.opacity=settle;
  const path=rollPaths[i], d=`translate(${(i===0?43:-43)*(1-settle)} ${-30*(1-settle)})`;
  path.setAttribute('transform',d);const rest=path.nextElementSibling;
  if(rest){rest.setAttribute('transform',d);if(rest.nextElementSibling?.dataset.coat==='swept')rest.nextElementSibling.setAttribute('transform',d);}
 }

 // Source Sprig pendulum/tether and release.
 const v=clamp((t-6.85)/3.1),arrive=smooth(v/.85);
 const size=(.202-.019*arrive)*shape,theta=12*Math.sin(3.6*pi*v)*(1-arrive);
 const mx=W*.705+Math.sin(3*pi*v)*52*shape*(1-arrive);
 const my=Math.max(128*shape,118)+(B-114*shape)*arrive-7*Math.sin(pi*clamp((v-.85)/.15));
 show(actors.sprig.slot,v>0);actors.sprig.slot.dataset.progress=v.toFixed(3);
 pos(actors.sprig.slot,mx,my,theta,size);
 const swing=1-smooth((v-.78)/.2);sprigArm.setAttribute('transform',`rotate(${-11*swing} 942 441)`);
 const rad=theta*pi/180;
 const hx=mx+size*((167-22*swing)*Math.cos(rad)+(368+18*swing)*Math.sin(rad));
 const hy=my+size*((167-22*swing)*Math.sin(rad)-(368+18*swing)*Math.cos(rad));
 show($('silk'),v>0&&v<1&&hy>12);
 $('silk').setAttribute('d',`M${W*.735} 12L${hx} ${hy-(hy-12)*smooth((v-.86)/.14)}`);

 // Source water level and damped impact, adapted from a letter-shaped
 // vessel to a freestanding transparent cup. Only water is clipped.
 const fill=smooth((t-5.72)/1.62),impact=t-11.45;
 const splash=impact<=0?0:Math.exp(-impact*3)*Math.sin(impact*19);
 const level=78-48*fill-6*smooth(impact/.25)+splash*8;
 const amp=2.7*Math.sin(t*5)*Math.max(0,1-smooth((t-11.5)/1.4))+splash*11;
 $('liquid').setAttribute('d',`M-38 ${level} Q-19 ${level+amp} 0 ${level} T38 ${level}V90H-38Z`);
 $('liquid').dataset.level=level.toFixed(2);
 bubbles.forEach((b,i)=>{
  const f=(i*.39+Math.min(t,13)*.56)%1;
  pos(b,Math.sin(i*9)*f*18,74-f*(73-level));
  b.setAttribute('r',.65+i%3*.38);b.style.opacity=.8*Math.sin(f*pi);
 });
 const p=clamp((t-8.8)/2.65),q=clamp(p/.78),fall=clamp((p-.78)/.22);
 const sx=52+(gx-52)*(1-(1-q)**1.48);
 const high=gy-Math.min(125,(gy-20)*.46);
 const sy=high+Math.sin(q*pi*3)*Math.min(37,B*.095)*(1-q*.65)+(gy+16*shape-high)*fall*fall;
 const shrink=smooth((p-.42)/.55);
 show(actors.nuzzle.slot,p>0);actors.nuzzle.slot.dataset.progress=p.toFixed(3);
 pos(actors.nuzzle.slot,sx,sy+2*smooth(impact/.38)+splash*12,360*smooth((p-.2)/.73)+12*splash,(.083+.12*Math.min(1,B/447)*(1-shrink))*shape);
 drops.forEach((b,i)=>{
  const f=clamp((impact-(i%3)*.035)/(.54+i%4*.093));
  const dx=(i%2?1:-1)*(14+i*3.3);
  pos(b,dx*(.18+f),15-4*(22+i%5*7)*f*(1-f)+14*f);
  b.setAttribute('r',(1.2+i%3*.72)*(1-f));show(b,f>0&&f<1);
 });
 $('drops').dataset.splash=impact>0&&impact<.9?'on':'off';

 // Source Pip peek, lean, slight retreat, then spring the elbows.
 const z=t-11.65, lean=smooth(z/.91);
 const peekAgain=Math.sin(pi*smooth((z-1.07)/.83)), turn=61-29*lean+4*peekAgain, pipSize=.66*shape;
 const vx=101+pipSize*(92*lean-8*peekAgain);
 const vy=B*.72+pipSize*(11*(1-lean)-3*peekAgain);
 show(actors.pip.slot,z>0);actors.pip.slot.dataset.progress=smooth(z/2.61).toFixed(3);
 pos(actors.pip.slot,vx,vy,turn,pipSize);
 const snap=smooth((z-2.27)/.29),pop=Math.sin(snap*pi);
 const wrist=70-16*snap+13*pop,down=48-13*snap-9*pop;
 elbows.forEach((e,i)=>{
  e.setAttribute('d',`M58 6 Q${68+31*snap+13*pop} ${18+3*snap} ${wrist} ${down}`);
  fists[i].setAttribute('cx',wrist);fists[i].setAttribute('cy',down);
 });

 // Source Mallow: lengthening thread, damped pendulum, spin, release,
 // contact bounce and final hand raise. The whole silhouette stays inset.
 const age=t-12.5,r=Math.min(60,B*.18,W*.10)*shape,anchor=W*.24;
 const phase=clamp(age/2.5),e=smooth(phase);
 const pend=-Math.exp(-2.35*phase)*Math.cos(2.8*pi*phase)*(1-smooth((phase-.61)/.39));
 const dx=(anchor-1.90*r)*pend,xo=anchor+dx;
 const extension=smooth(phase/.86);
 const depth=1.48*r+(H-B-r*3.50)*extension;
 const angle=Math.atan2(dx,depth);
 const release=clamp((age-2.5)/.43),bounce=clamp((age-2.93)/.51);
 const y=depth+.40*r*release**2-.17*r*Math.sin(bounce*pi);
 const lift=smooth((age-3.28)/.54),spin=-360*(1-e)+angle*18;
 show(actors.mallow.slot,age>0);actors.mallow.slot.dataset.progress=clamp(age/3.82).toFixed(3);
 pos(actors.mallow.slot,xo,B+y,spin,r/100);
 show($('thread'),age>0&&release<1);
 const gripAngle=Math.atan2(-y,anchor-xo);
 $('thread').setAttribute('d',`M${anchor} ${B}L${anchor+(xo+1.25*r*Math.cos(gripAngle)-anchor)*(1-smooth(release))} ${B+(y+1.25*r*Math.sin(gripAngle))*(1-smooth(release))}`);
 palms.forEach((el,i)=>{
  if(i===1&&age<2.93){
   const a=gripAngle-spin*pi/180,f=smooth(release);
   const arc=a+Math.atan2(Math.sin(.526-a),Math.cos(.526-a))*f;
   pos(el,125*Math.cos(arc),125*Math.sin(arc),57*f,.88);return;
  }
  pos(el,112+21*lift,65-71*lift-15*Math.sin(pi*lift),57-67*lift,.85+.15*lift);
 });
 const ground=$('ground');pos(ground,anchor,B+(H-B-r*3.50)+1.48*r+1.34*r);
 ground.setAttribute('rx',r*1.13);ground.setAttribute('ry',r*.18);ground.style.opacity=smooth((t-14.9)/.65);
}

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let chapter='all',time=chapters.all.from,active=false,raf=0,last=null;
function phase(s){svg.dataset.phase=s}
function controls(){
 play.textContent=active?'Pause':'Play';play.setAttribute('aria-pressed',String(active));
 duration.textContent=`${(chapters[chapter].to-chapters[chapter].from).toFixed(1)} sec · ${chapter==='all'?'All movements':chapter[0].toUpperCase()+chapter.slice(1)}`;
}
function stop(state='paused'){
 active=false;last=null;cancelAnimationFrame(raf);raf=0;phase(state);controls();
}
function next(now){
 if(!active)return; if(last!==null)time=Math.min(chapters[chapter].to,time+(now-last)/1000);
 last=now;frame(time); if(time>=chapters[chapter].to){stop('ended');status.textContent='Motion complete.';return}
 raf=requestAnimationFrame(next);
}
function start(reset=false){
 if(active){if(!reset)return;stop()}
 if(reset||time>=chapters[chapter].to)time=chapters[chapter].from;
 last=null;frame(time);active=true;phase('playing');controls();raf=requestAnimationFrame(next);
 status.textContent=chapters[chapter].name;
}
function useChapter(autoPlay){
 if(active)stop();
 chapter=location.hash.slice(1);
 if(!Object.hasOwn(chapters,chapter))chapter='all';
 document.querySelectorAll('[data-chapter]').forEach(a=>{
  if(a.dataset.chapter===chapter)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
 });
 time=autoPlay?chapters[chapter].from:chapters[chapter].to;
 frame(time);controls();
 if(autoPlay)start(true);else phase('idle');
}
play.addEventListener('click',()=>active?stop():start());
replay.addEventListener('click',()=>start(true));
document.querySelectorAll('[data-chapter]').forEach(link=>link.addEventListener('click',e=>{if(link.dataset.chapter===chapter){e.preventDefault();useChapter(!reduced.matches)}}));
window.addEventListener('hashchange',()=>useChapter(!reduced.matches));
window.addEventListener('resize',()=>{layout();frame(time)},{passive:true});
reduced.addEventListener('change',e=>{if(e.matches){stop();time=chapters[chapter].to;frame(time);phase('idle')}});
layout();useChapter(!reduced.matches);play.disabled=false;replay.disabled=false;
