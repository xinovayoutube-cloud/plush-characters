import { defs } from './gradients.js';

const ns = 'http://www.w3.org/2000/svg';
const clamp = t => Math.max(0, Math.min(1, t));
const smooth = t => clamp(t)**2 * (3 - 2*clamp(t));
const transform = (e,x,y,a=0) => e.setAttribute('transform', `translate(${x} ${y}) rotate(${a})`);
const css = `:host{display:block;isolation:isolate;aspect-ratio:1/1}
svg{display:block;width:100%;height:100%;overflow:hidden;touch-action:pan-y;--porcelain:#efeee9}
.actor{cursor:pointer;touch-action:none;user-select:none;-webkit-touch-callout:none}
.actor:active{cursor:grabbing}
.actor:focus-visible{outline:none}.actor:focus-visible .target{stroke:#3549bd;stroke-width:2;stroke-dasharray:4 4;vector-effect:non-scaling-stroke}
.pupil{transition:transform 110ms ease-out}.lid{transform-box:fill-box;transform-origin:center;animation:plush-blink 5s infinite}
[data-actor="sprig"] .lid{animation-delay:-2s}[data-actor="purl"] .lid{animation-delay:-3.7s}[data-actor="mallow"] .lid{animation-delay:-1.1s}[data-actor="pip"] .lid{animation-delay:-2.8s}
[data-coat="swept"]{transition:opacity 190ms ease}
[data-coat],.elbow,.fist{filter:var(--plush-colour,none)}
@keyframes plush-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.04)}}
@media(prefers-reduced-motion:reduce){.pupil,.lid,[data-coat="swept"]{animation:none;transition:none}}
`;

/** Mount exactly one character in a neutral responsive stage inside target. */
export function mountActor(target, spec, options={}) {
 if(!target || target.nodeType!==1) throw new TypeError('A target Element is required');
 const doc=target.ownerDocument, win=doc.defaultView, own=doc.createElement('div');
 own.style.display='block';own.style.width='100%';own.style.aspectRatio=options.aspectRatio||'1 / 1';
 const shadow=own.attachShadow({mode:'open'});
 const definition=defs.replace(/<radialGradient id="contact"[\s\S]*?<\/radialGradient>/,'');
 const picture=spec.markup.replace(/\{\{asset:([a-z0-9.-]+)\}\}/g,(_s,name)=>spec.assets[name]);
 shadow.innerHTML=`<style>${css}</style><svg xmlns="${ns}" viewBox="${spec.viewBox}" aria-label="${spec.name}" role="group" data-actor="${spec.id}">${definition}<g class="position">${picture}</g></svg>`;
 target.append(own);
 const stage=shadow.querySelector('svg'), position=shadow.querySelector('.position'), actor=position.firstElementChild;
 const pictureGroup=actor.firstElementChild, pupils=[...actor.querySelectorAll('.pupil')];
 const restPaths=spec.id==='purl'?[...pictureGroup.children[2].querySelectorAll(':scope > path')].slice(0,2):[];
 const restCoats=restPaths.map(path=>path.nextElementSibling);
 const veil=[...actor.querySelectorAll('[data-coat="swept"]')];
 const coats=[...actor.querySelectorAll('[data-coat]')];
 function setPalette({hue=0,saturation=1,brightness=1}={}){
  if(![hue,saturation,brightness].every(Number.isFinite))throw new TypeError('Palette values must be finite numbers');
  const degrees=((hue%360)+360)%360;
  const sat=Math.max(0,Math.min(3,saturation)), light=Math.max(0,Math.min(2,brightness));
  stage.style.setProperty('--plush-colour',`hue-rotate(${degrees}deg) saturate(${sat}) brightness(${light})`);
 }
 if(options.palette)setPalette(options.palette);

 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 const controller=new win.AbortController(), signal=controller.signal;
 const listen=(e,n,f,opts={})=>e.addEventListener(n,f,{...opts,signal});
 let start=0,frame=0,settle=0,drag=null,muted=false,dead=false;
 let offset=[0,0]; const view=spec.viewBox.split(' ').map(Number);
 actor.classList.add('actor');actor.setAttribute('tabindex','0');
 actor.setAttribute('aria-label',`${spec.name} — ${spec.action}`);
 const hit=doc.createElementNS(ns,'rect');hit.setAttribute('class','target');hit.setAttribute('fill','transparent');hit.setAttribute('rx','14');actor.append(hit);
 const redraw=()=>transform(position,...offset);
 const reset=()=>{offset=[0,0];redraw()};
 const bbox=actor.getBBox();
 for(const [k,v] of [['x',bbox.x],['y',bbox.y],['width',bbox.width],['height',bbox.height]])hit.setAttribute(k,v);
 const atRest=(e)=>[e,e.getAttribute('transform')];
 const mini=spec.id==='sprig'?[atRest(actor.querySelector('.arm')),atRest(actor.querySelector('.head'))]:[];
 const wink=actor.querySelector('#wink'), winkEye=spec.id==='mallow'?actor.querySelectorAll('.lid')[1]:null;
 const face=actor.querySelector('.pip-body');
 const veeLids=spec.id==='pip'?[...actor.querySelectorAll('.lid')]:[];
 function clearGesture(){
  transform(actor,0,0,spec.angle||0);
  if(spec.id==='purl'){
   for(let i=0;i<2;i++){
    pictureGroup.children[i].style.opacity='1';
    restPaths[i].removeAttribute('transform'); restCoats[i]?.removeAttribute('transform');
   }
  }
  if(spec.id==='nuzzle')pictureGroup.setAttribute('transform','translate(-336 -500)');
  for(const [e,v] of mini){if(v)e.setAttribute('transform',v);else e.removeAttribute('transform');}
  if(face)face.setAttribute('d','M-94 -54Q-105 -85 -73 -86H-47Q-30 -86 -24 -69L0 -16L24 -69Q30 -86 47 -86H73Q105 -85 94 -54L29 63C15 90 -15 90 -29 63Z');
  if(veeLids.length){
   coats.forEach(e=>e.removeAttribute('transform'));
   veeLids.forEach((e,i)=>transform(e.parentNode,i?46:-46,-45,i?-13:13));
  }
  if(wink){wink.setAttribute('opacity','0');winkEye.style.animation='';winkEye.removeAttribute('transform');pictureGroup.removeAttribute('transform');}
 }
 clearGesture();
 function tick(now){
  const u=clamp((now-start)/spec.duration), env=Math.sin(Math.PI*u)**2;
  switch(spec.id){
   case 'purl':{
    const r=240,p=smooth(1-Math.abs(2*u-1)),hide=smooth(Math.min(u,1-u)/.11);
    const dx=p*Math.min(2*Math.PI*r,view[2]*.31);
    transform(actor,dx,41*hide,dx/r*180/Math.PI);
    for(let i=0;i<2;i++){
     pictureGroup.children[i].style.opacity=1-hide;
     const t=`translate(${(i?-45:45)*hide} ${-32*hide})`;
     restPaths[i].setAttribute('transform',t); restCoats[i]?.setAttribute('transform',t);
    }
    break;
   }
   case 'sprig':
    mini[0][0].setAttribute('transform',`rotate(${24*Math.sin(6*Math.PI*u)*Math.sin(Math.PI*u)-6*env} 944 439)`);
    mini[1][0].setAttribute('transform',`rotate(${-6*env} 853 418)`);
    break;
   case 'nuzzle':{
    const f=clamp((u-.1)/.72),hop=4*f*(1-f)*(offset[1]<-view[3]*.10?-1:1);
    const bounce=Math.sin(Math.PI*clamp((u-.82)/.18)),squash=.2*(Math.sin(Math.PI*clamp(u/.1))+bounce);
    pictureGroup.setAttribute('transform',`translate(0 ${-hop*875+120*squash}) rotate(${12*hop*Math.sin(2*Math.PI*f)}) scale(${1+squash*.7} ${1-squash}) translate(-336 -500)`);
    break;
   }
   case 'pip':{
    const l=15*env*Math.sin(6*Math.PI*u),r=15*env*Math.sin(6*Math.PI*u+1.6);
    face.setAttribute('d',`M${-94+l} -54 Q${-105+l} ${-85-l} ${-73+l} ${-86-l} H${-47+l} Q${-30+l} ${-86-l} ${-24+l} -69 L0 -16 L${24+r} -69 Q${30+r} ${-86+r} ${47+r} ${-86+r} H${73+r} Q${105+r} ${-85+r} ${94+r} -54 L29 63 C15 90 -15 90 -29 63Z`);
    const shift=`skewX(${-(l+r)*.31}) scale(${1+(r-l)*.003} ${1+(l-r)*.0018})`;
    coats.forEach(el=>el.setAttribute('transform',shift));
    veeLids.forEach((e,i)=>transform(e.parentNode,i?46+r*.57:-46+l*.57,-45,i?-13:13));
    break;
   }
   case 'mallow':{
    const closed=smooth(u/.22)*(1-smooth((u-.59)/.3));
    winkEye.style.animation='none'; winkEye.setAttribute('transform',`scale(1 ${1-closed})`);
    wink.setAttribute('opacity',closed);
    pictureGroup.setAttribute('transform',`rotate(${-9*env})`);
    break;
   }
  }
  if(u<1){frame=win.requestAnimationFrame(tick)}else{frame=0;clearGesture();actor.removeAttribute('data-playing')}
 }
 function activate(){
  if(dead)return;
  if(reduced.matches){actor.animate([{opacity:.7},{opacity:1}],180);return}
  win.cancelAnimationFrame(frame);clearGesture();start=win.performance.now();actor.setAttribute('data-playing','');
  frame=win.requestAnimationFrame(tick);
 }
 const look=target=>{
  if(reduced.matches)return;
  for(const p of pupils){
   const m=p.parentNode.parentNode.getScreenCTM();if(!m)continue;
   const local=target?.matrixTransform(m.inverse()),angle=local?Math.atan2(local.y,local.x):-.37;
   const reach=local?Math.min(1,Math.hypot(local.x,local.y)/75):.71;
   p.style.transform=`translate(${Math.cos(angle)*p.dataset.w*.38*reach}px,${Math.sin(angle)*p.dataset.h*.36*reach}px)`;
  }
 };
 look(null);
 listen(stage,'pointermove',e=>look(new win.DOMPoint(e.clientX,e.clientY)),{passive:true});
 listen(stage,'pointerleave',()=>{look(null);veil.forEach(e=>e.style.opacity='0')});
 listen(actor,'pointermove',()=>{
  if(reduced.matches)return;
  veil.forEach(e=>e.style.opacity='.58');
  win.clearTimeout(settle);settle=win.setTimeout(()=>veil.forEach(e=>e.style.opacity='0'),160);
 },{passive:true});
 listen(actor,'click',e=>{if(muted&&e.detail){muted=false;return}activate()});
 listen(actor,'keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();activate()}});
 if(options.draggable!==false){
  listen(actor,'pointerdown',e=>{
   if(e.button!==0||drag)return;
   actor.setPointerCapture(e.pointerId);muted=false;
   drag={id:e.pointerId,clientX:e.clientX,clientY:e.clientY,offset:[...offset]};
  });
  listen(actor,'pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY;
   if(!drag.moved&&Math.hypot(dx,dy)<6)return;
   const m=stage.getScreenCTM();if(!m)return;drag.moved=true;
   const local=new win.DOMPoint(dx,dy).matrixTransform(new win.DOMMatrix([m.a,m.b,m.c,m.d,0,0]).inverse());
   const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
   offset=[limit(drag.offset[0]+local.x,view[0]-bbox.x,view[0]+view[2]-bbox.x-bbox.width),
           limit(drag.offset[1]+local.y,view[1]-bbox.y,view[1]+view[3]-bbox.y-bbox.height)];
   redraw();
  });
  for(const kind of ['pointerup','lostpointercapture','pointercancel'])listen(actor,kind,e=>{
   if(drag?.id===e.pointerId){muted=!!drag.moved;drag=null}
  });
 }
 return Object.freeze({element:own,activate,reset,setPalette,destroy(){
  if(dead)return;dead=true;controller.abort();win.clearTimeout(settle);win.cancelAnimationFrame(frame);own.remove();
 }});
}
