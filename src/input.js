'use strict';
// Use exactly the same events for fingers, touch, the mouse and the keyboard.
const live=new Map();
let strikeId=0;
function applyEvent(b,voices,e,t){
  if(e.op==='drum'){drumHit(b,e.i,t);if(b.c===ac&&(!b.layer||layerLevel(b.layer,route[turnAt(t)])))drumFlash(e.i,t);return}
  const prev=voices.get(e.id);
  if(e.op==='start'){
    prev?.end(t,true);
    // Keep recorder timestamps in order. Apply the string spacing during
    // live play, loop playback and export, on the same audio clock.
    const delay=e.strumDelay?clamp(e.strumDelay,0,.04):0;
    voices.set(e.id,tone(b,e,t+delay));
  }
  if(e.op==='move')prev?.set(e,t);
  if(e.op==='end'){prev?.end(t,e.fast);voices.delete(e.id)}
}
function emit(e){
  const t=ac.currentTime;
  if(armed&&e.op==='start')beginLayer(t);
  applyEvent(bus,live,e,t);
  if(take&&t-take.start<cycle())take.events.push({...e,t:t-take.start});
}
function ninth(i){
  return degreePitch(firstDegree+i);
}
// With the camera on, the physical keyboard is an accompaniment part.
let keyLevel=22;
function backing(){return !!stream&&!learning}
function fromKeys(u){return u.id.startsWith('k')}
function asChord(u){return !learning&&(u.style==='chords'||u.triad)}
function noteLevel(u){
  const gain=u.v*(asChord(u)?.54:1)*(u.id.startsWith('f')?.64:.88);
  // Normalize the approximate combined power, including manually played chords.
  const part=backing()&&fromKeys(u)?keyLevel/100/Math.sqrt(Math.max(1,keyboardCount())):1;
  return gain*part*(handParts[u.part]?.level??100)/100;
}
// A note carries its own patch and expression through live play, looping and export.
// Allow a little neutral hand motion before engaging vibrato.
const vibratoOf=r=>clamp((r-.40)/.44);
const reachFor=d=>space?1:clamp(.34+(d-.34)*reachAmount);
// Wind and voice slides retain their continuous response. The trumpet,
// including in a continuous range, always articulates a new semitone.
let slides='auto';
const canSlide=new Set(['violin','sax','flute','voice','theremin','cloud']);
function glideInput(u){
  if(learning||fromKeys(u)||asChord(u)||u.style==='arp'||u.s==='trumpet'||slides==='step')return false;
  return scale==='smooth'?!plucked(u.s):canSlide.has(u.s);
}
function pitchAt(q){
  const i=Math.min(notes.length-2,Math.floor(q)),w=clamp((q-i-.085)/.83);
  const bend=.84*w+.16*w*w*(3-2*w);
  return notes[i]+(notes[i+1]-notes[i])*bend;
}
// Track a single bow independently for each finger. Estimate travel over a
// short time window so this works at camera rates as well as pointer rates.
function bowMotion(u,q,i,now){
  let b=u.bow;
  const lock=(m=notes[i])=>{
    u.bow={anchor:q,last:q,at:now,left:now,held:m,history:[{q,t:now}]};
    return {i,m,attack:u.count>0&&i!==u.i&&!b?.sliding};
  };
  if(!b||!u.count)return lock();
  const gap=now-b.at;
  b.at=now;
  const delta=Math.abs(q-b.last);
  b.last=q;
  const trail=b.history;
  if(now-trail.at(-1).t>=.006)trail.push({q,t:now});
  while(trail.length>2&&trail[1].t<=now-.09)trail.shift();
  const dt=now-trail[0].t;
  const speed=Math.abs(q-trail[0].q)/Math.max(.018,dt);
  const distance=Math.abs(q-u.i);
  if(b.sliding){
    // Do not bow the intermediate notes. Let a settled finger return
    // to playing individual notes without needing to lift it first.
    const pitch=scale==='smooth'?notes[0]+q:pitchAt(q);
    if(speed<.22)b.rest??=now;
    else if(speed>.42)b.rest=null;
    if(now-b.since>.105&&((b.rest!=null&&now-b.rest>=.06)||(gap>.108&&delta<.025))){
      return lock(scale==='smooth'?pitch:notes[i]);
    }
    const mix=clamp((now-b.since)/.083);
    return {i,m:b.from+mix*(pitch-b.from)};
  }
  if(distance<.12||Math.abs(q-b.anchor)<.085||gap>.13)b.left=now;
  // Fast hand travel is a change of fingering. Only a deliberate slow
  // departure turns into a portamento. Ignore stationary camera noise.
  if(i===u.i&&distance>.225&&Math.abs(q-b.anchor)>.16&&now-b.left>=.073&&
     speed>.16&&speed<3.25&&delta<.23&&!b.pending){
    b.sliding=true;b.since=now;b.from=u.m;
    return {i,m:u.m};
  }
  if(i!==u.i){
    // Skip passing notes on a fast leap. A pointer may stop sending
    // events when it lands, in which case the audio clock finishes it.
    if(gap<.12&&delta>.105&&speed>10.5){
      b.pending=true;return {i:u.i,m:u.m};
    }
    return lock();
  }
  b.pending=false;
  return {i,m:b.held};
}
function settleBow(u,t){
  const b=u.bow;
  if(!b||!u.id.startsWith('p')||!(b.pending||b.sliding)||t-b.at<(b.pending?.036:.116))return;
  input(u.id,u.x,u.y,u.depth);
}
function voiceEvent(u,j,op,m=u.sounds[j]){
  const struck=plucked(u.s);
  const e={op,glide:glideInput(u),bow:u.bowChange&&op==='start',id:u.id+'/'+j,s:u.s,m,v:u.level,x:u.x,y:u.y,
    r:struck?u.r:.34,vib:struck?0:vibratoOf(u.r)};
  if(u.gesture&&u.s==='guitar'&&op==='start')e.strumDelay=u.upstroke?(2-j)*.010:j*.014;
  return e;
}
function updatePartMix(part='keys'){
  for(const u of playable.values()){
    if(u.part!==part||!u.count)continue;
    const level=noteLevel(u);
    if(level===u.level)continue;
    u.level=level;
    // Move smooths gain in the synth. Keep the envelope, pitch and arp step intact.
    u.sounds.forEach((m,j)=>emit(voiceEvent(u,j,'move',m)));
  }
}
function pitches(u){
  if(u.harmony)return u.harmony;
  if(learning||(!u.triad&&!['chords','arp'].includes(u.style)))return [u.m];
  const sz=scales[scale].length-1;
  if(sz===12)return [u.m,u.m+4,u.m+7,u.m+12];
  return [u.m,ninth(u.i+(sz===5&&ninth(u.i+1)-u.m>=3?1:2)),ninth(u.i+(sz===5?3:4)),u.m+12];
}
function releaseVoices(u){
  for(let j=0;j<u.count;j++)emit({op:'end',id:u.id+'/'+j,fast:!!u.gesture});
  u.count=0;
}
function playInput(u,strike=false,stroke=1){
  const chord=asChord(u),arp=!chord&&!learning&&u.style==='arp';
  const set=pitches(u);
  if(arp&&!strike)return;
  const a=arp?[set[[0,1,2,3,2,1,2,1][u.step++%8]]]:chord?set.slice(0,3):[u.m];
  const newAttack=strike||!u.count;
  if(newAttack){
    if(!backing()||!fromKeys(u))burst(u.x,u.y,u.r);
    u.lastStrike=performance.now();
    u.strikeId=++strikeId;u.songTime=game?ac.currentTime-game.start:-Infinity;
    if(arp){
      const half=30/bpm,t=ac.currentTime;
      u.next=running?origin+(Math.floor((t-origin)/half+.4)+1)*half:t+half;
    }
  }
  if(!newAttack&&plucked(u.s))return;
  u.level=noteLevel(u)*Math.abs(stroke);
  if(u.gesture)u.upstroke=stroke<0;
  for(let j=0;j<a.length;j++)emit(voiceEvent(u,j,newAttack?'start':'move',a[j]));
  u.count=a.length;u.sounds=a;
}
const velocityAt=y=>.13+.87*clamp((.94-y)/.81)**1.44;
function input(id,x,y,depth=.34,repluck=false,forcePitch=null,triad=false,degree=null){
  x=clamp(x);y=clamp(y);
  let u=playable.get(id),q=colAt(x),i=Math.round(q);
  if(degree!=null)i=degree-firstDegree;
  if(u&&(forcePitch!=null||Math.abs(q-u.i)<.635))i=u.i;
  const r=reachFor(depth);
  const v=learning?.76:velocityAt(y);
  if(!u){
    const part=sourceOf(id);
    u={id,part,degree,style:styleFor(part),s:instruments[part],triad,step:0,count:0,trail:[],next:Infinity};
    playable.set(id,u);
  }
  const glide=glideInput(u);
  const first=!u.count;
  let m=degree!=null?degreePitch(degree):notes[i],restart=first||repluck;
  u.bowChange=false;
  if(forcePitch!=null)m=forcePitch;
  else if(glide&&u.s==='violin'&&slides==='auto'){
    if(repluck)u.bow=null;
    const next=bowMotion(u,q,i,ac.currentTime);
    i=next.i;m=next.m;
    if(next.attack){restart=true;u.bowChange=true}
  }else{
    if(glide)m=scale==='smooth'?notes[0]+q:pitchAt(q);
    if(!glide&&i!==u.i)restart=true;
  }
  const diff=first||u.r!==r||u.m!==m||u.v!==v;
  Object.assign(u,{x,y,i,m,r,v,depth,seen:performance.now()});
  if(!restart&&!diff)return;
  if(!restart&&!glide&&ac.currentTime-u.lastEvent<.009&&id.startsWith('f'))return;
  u.lastEvent=ac.currentTime;
  playInput(u,restart);
}
// Fixed dynamics keep a singer's arm position from changing the backing
// level. Send the same three voices to the instrument, recorder and export.
function playGesture(count,x,y){
  const id='f0-gesture';
  const held=playable.get(id);
  if(held?.gesture===count){
    held.x=x;held.y=y;
    return held;
  }
  release(id);
  const harmony=gestureChord(count).notes;
  const u={id,part:'camera',style:'gesture',gesture:count,harmony,triad:true,
    s:instruments.camera,x,y,m:harmony[0],v:.64,r:reachFor(.34),depth:.34,count:0};
  playable.set(id,u);
  playInput(u,true);
  return u;
}
function release(id){
  const u=playable.get(id);if(!u)return;
  releaseVoices(u);playable.delete(id);
}
function releaseHands(part){
  if(!part||part==='camera')resetGesture();
  for(const [id,u] of playable)if(id.startsWith('f')&&(!part||u.part===part))release(id);
}
// keys tracks physical presses. An empty heldChord waits for the first
// release, so the player never has to press a fourth key to catch a triad.
let heldChord=null;
function keyboardCount(){
  let count=keys.size;
  if(heldChord)for(const code of heldChord)if(!keys.has(code))count++;
  return count;
}
function showHold(){
  pressed('holdChord',!!heldChord);
  $('holdLabel').textContent=!heldChord?'Hold chord':heldChord.size?'Release':'Play chord';
  label('holdChord',!heldChord?'Hold the current or next keyboard chord (1)':
    heldChord.size?'Release held keys '+[...heldChord].map(code=>pianoKeys[keyCodes.indexOf(code)]).join(' ')+' (1)':
    'Play and release a keyboard chord, or press 1 to cancel');
}
function toggleChord(){
  if(learning)return;
  if(heldChord){
    for(const code of heldChord)if(!keys.has(code))release('k'+keyCodes.indexOf(code));
    heldChord=null;
    updatePartMix();
  }else heldChord=new Set(keys);
  showHold();
}
$('holdChord').onclick=toggleChord;
function quiet(){
  resetGesture();
  for(const id of [...playable.keys()])release(id);
  keys.clear();pointers.clear();space=false;
  heldChord=null;showHold();
}
function setReach(on){
  if(space===on)return;
  space=on;
  for(const u of playable.values()){
    u.r=reachFor(u.depth);playInput(u,on&&(plucked(u.s)||learning));
  }
}
function chooseInstrument(part,s){
  if(s===instruments[part])return;
  instruments[part]=s;
  for(const u of playable.values()){
    if(u.part!==part)continue;
    u.s=s;u.tipRest=null;u.anchor=null;u.bow=null;u.bowChange=false;
    if(u.gesture){u.rhythm=null;playInput(u,true);continue}
    const q=colAt(u.x);
    u.m=u.degree!=null?degreePitch(u.degree):glideInput(u)&&!(s==='violin'&&slides==='auto')?(scale==='smooth'?notes[0]+q:pitchAt(q)):notes[u.i];
    playInput(u,true);
  }
}
const stage=$('stage');
function loc(e){const r=stage.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]}
stage.onpointerdown=e=>{
  if(stream||e.target.closest('.bar,button')||e.button>0)return;
  if(loading)useKeys();
  ensure();e.preventDefault();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);
  const [x,y]=loc(e);
  pointers.set(e.pointerId,true);input('p'+e.pointerId,x,y,e.pointerType==='pen'?e.pressure:.34);
};
stage.onpointermove=e=>{
  if(stream||loading)return;
  const [x,y]=loc(e);crossX=x;crossY=y;hover=!e.target.closest('button')&&e.pointerType==='mouse';
  if(pointers.has(e.pointerId))input('p'+e.pointerId,x,y,e.pointerType==='pen'?e.pressure:.34);
};
stage.onpointerleave=()=>hover=false;
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{pointers.delete(e.pointerId);release('p'+e.pointerId)};
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if($('panel').open&&(!$('panel').classList.contains('mixer')||e.code==='Escape'||e.code==='Space'))return;
  if(e.code==='Escape'){if(document.body.classList.contains('focus'))fit();else panic();return}
  if(e.target.matches('select')&&!playable.size)return;
  if(e.code==='Digit1'&&!learning&&!$('panel').open){
    e.preventDefault();if(!e.repeat)toggleChord();return;
  }
  if(e.code==='Space'){
    if(e.target.closest('button,input')&&!playable.size)return;
    e.preventDefault();if(!e.repeat)setReach(true);return
  }
  const k=keyCodes.indexOf(e.code);if(k<0||e.repeat)return;
  if(learning&&k>=notes.length)return;
  if((stream||loading)&&learning){say('Choose Keyboard to play along with the keys.',1400);return}
  // A fresh press can re-strike a held note or recover from a lost keyup.
  // Auto-repeat was filtered above, so never suppress a new attack here.
  e.preventDefault();ensure();release('k'+k);
  keys.add(e.code);updatePartMix();
  const degree=learning?null:keyDegree(k);
  const lane=learning?k:degree-firstDegree;
  input('k'+k,xAt(lane),.28,.34,false,null,backing()&&e.shiftKey,degree);
});
window.addEventListener('keyup',e=>{
  if(e.code==='Space')setReach(false);
  if(!keys.has(e.code))return;
  if(heldChord?.size===0){heldChord=new Set(keys);showHold()}
  keys.delete(e.code);
  if(heldChord?.has(e.code))return;
  release('k'+keyCodes.indexOf(e.code));updatePartMix();
});
window.addEventListener('blur',quiet);
