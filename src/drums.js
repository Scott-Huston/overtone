'use strict';
const kit=['Kick','Snare','Hat','Rim'],kitKeys='ZXCV',kitColor=['#ff8d71','#bca3ff','#74e6d2','#ffc373'];
// Each number is a sixteenth note. A preset is copied before editing.
const beats={
  pocket:['Pocket',.115,[0,7,10],[4,12],[0,2,4,6,8,10,12,14,15],[3,11]],
  house:['House',.02,[0,4,8,12],[4,12],[2,6,10,14],[3,9,11]],
  broken:['Breakbeat',.045,[0,6,9,11],[4,7,12,15],[0,2,3,5,6,8,10,11,13,14],[1,10,14]],
  midnight:['Half time',.065,[0,3,7,11,14],[8],[0,2,4,6,7,8,10,12,13,14,15],[4,15]],
  latin:['Bossa',.022,[0,6,8,14],[4,10],[0,2,4,6,8,10,12,14],[0,3,6,10,12]]
};
let groove='pocket',kitVolume=.61,bass=true,nodAction='strike',pattern,stepIndex=-1;
function setBeatLevel(value){
  kitVolume=value;
  bus?.kitBus.drums.gain.setTargetAtTime(value,ac.currentTime,.012);
  updateTransport();
}
function resetBeat(){pattern=beats[groove].slice(2).map(row=>Array.from({length:16},(_,j)=>row.includes(j)))}
resetBeat();
function drum(b,k,at,n=0){
  const j=k%16,t=at+(j%2?beats[groove][1]*15/bpm:0);
  const stock=jamId!=='mine'&&groove===jams[jamId].kit&&pattern.every((row,i)=>row.every((on,pos)=>on===beats[groove][i+2].includes(pos)));
  for(let i=0;i<4;i++){
    const accent=stock?bandHit(i,k,n):null;
    if(accent===0||accent==null&&!pattern[i][j])continue;
    const power=accent??(i===2?(j%4===2?.90:j%2?.43:.64):i===1&&j%4!==0?.61:j%4===0?1:.84);
    drumHit(b.kitBus,i,t,power,i===2&&(groove==='house'||(j===6&&k%32===6)));
    if(b===bus)drumFlash(i,t);
  }
  if(bass&&jamId!=='mine')bandBass(b.kitBus,k,t,n);
  else if(bass&&(j===0||j===6||j===10))drumHit(b.kitBus,4,t,1,j===6);
}
let flashes=[-10,-10,-10,-10];
function drumFlash(i,t){
  flashes[i]=t;if(i===0)kickTime=t;
  if($('kitGrid'))setTimeout(()=>{
    const btn=$('pad'+i);if(!btn)return;
    btn.classList.add('struck');setTimeout(()=>btn.classList.remove('struck'),90)
  },Math.max(0,(t-ac.currentTime)*1000));
}
function tapDrum(i){
  ensure();const t=ac.currentTime;
  if(armed)beginLayer(t);
  const e={op:'drum',i,v:1,t:0};
  applyEvent(bus,live,e,t);
  if(take&&t-take.start<cycle())take.events.push({...e,t:t-take.start});
  burst(.2+i*.2,.75,.75);
}
function drumKey(e){
  const n=['KeyZ','KeyX','KeyC','KeyV'].indexOf(e.code);
  if(n<0||e.repeat||learning||e.ctrlKey||e.metaKey||e.altKey||($('panel').open&&!$('kitGrid')&&!$('panel').classList.contains('mixer')))return;
  e.preventDefault();tapDrum(n);
}
window.addEventListener('keydown',drumKey);
function playIndicator(){
  if(!$('kitGrid'))return;
  const next=running?Math.floor((ac.currentTime-origin)/(15/bpm))%16:-1;
  if(stepIndex===next)return;
  stepIndex=next;document.querySelectorAll('#kitGrid .step').forEach(x=>x.classList.toggle('current',+x.dataset.step===next));
}
function paintKit(){
  const grid=$('kitGrid');stepIndex=-2;
  grid.innerHTML='<div></div>'+Array.from({length:16},(_,j)=>'<small>'+(j%4===0?j/4+1:'·')+'</small>').join('')+
    pattern.map((row,i)=>'<button id="pad'+i+'" class="pad" style="--tone:'+kitColor[i]+'" title="Play '+kit[i]+'">'+kit[i]+'<kbd>'+kitKeys[i]+'</kbd></button>'+
      row.map((on,j)=>'<button aria-label="'+kit[i]+' step '+(j+1)+'" class="step" data-step="'+j+'" data-part="'+i+'" style="--tone:'+kitColor[i]+'" aria-pressed="'+on+'"></button>').join('')).join('');
  grid.querySelectorAll('.step').forEach(btn=>btn.onclick=()=>{
    const i=+btn.dataset.part,j=+btn.dataset.step;const on=pattern[i][j]=!pattern[i][j];
    btn.setAttribute('aria-pressed',on);
    if(on&&(!beat||!running)){ensure();drumHit(bus.kitBus,i,ac.currentTime,.72);drumFlash(i,ac.currentTime)}
  });
  kit.forEach((_,i)=>{
    const btn=$('pad'+i);btn.onpointerdown=e=>{e.preventDefault();tapDrum(i)};btn.onclick=e=>{if(!e.detail)tapDrum(i)};
  });
  updateKit();playIndicator();
}
function updateKit(){
  if(!$('kitGrid'))return;
  $('kitPlay').innerHTML=icon(beat&&running?'pause':'play')+(beat&&running?'Stop beat':'Start beat');
  $('kitBass').setAttribute('aria-pressed',bass);
}
function nodSelect(){
  return selectBox('nodAction','Nod action',{strike:'Strike held notes',0:'Kick drum',1:'Snare',2:'Hi-hat',3:'Rim'},nodAction);
}
function bindNod(){
  $('nodAction').onchange=()=>{
    nodAction=$('nodAction').value;nodLabel();
    if(stream&&!faces&&!$('nod').disabled)toggleNod();
  };
}
function nodLabel(){
  $('nod').innerHTML=icon('nod')+(faces?(nodAction==='strike'?'Nod on':'Nod · '+kit[+nodAction]):'Nod');
  label('nod',(faces?'Disable':'Enable')+' nod control for '+(nodAction==='strike'?'held notes':kit[+nodAction]));
}
$('nodConfig').onclick=()=>{
  panelOpen('Nod control',nodSelect()+'<p>Dip your chin and return to neutral for another hit. Choose a drum to play it hands-free, even while recording a loop.</p><button class="action" id="nodDone">Done</button>');
  bindNod();$('nodDone').onclick=()=>panel.close();
};
$('kit').onclick=()=>{
  panelOpen('Drum machine',
    '<div class="kitTop"><button class="action" id="kitPlay"></button>'+selectBox('preset','Groove',Object.fromEntries(Object.entries(beats).map(([k,b])=>[k,b[0]])),groove)+'<button class="ghost" id="kitBass">Bass</button></div>'+
    '<div id="kitGrid"></div><div class="kitBottom"><button id="resetBeat" class="ghost">Reset</button><button class="ghost" id="empty">Clear steps</button>'+slider('kitVol','Beat level',Math.round(kitVolume*100))+'</div>'+
    nodSelect()+'<p>Tap a pad or play Z X C V. Change the pattern by clicking steps. '+(stream?'Choose a nod action to enable hands-free playing.':'To play with your head, choose Camera and switch on Nod.')+'</p>');
  $('panel').classList.add('drums');paintKit();bindNod();
  $('kitBass').onclick=()=>{bass=!bass;updateKit()};
  $('kitPlay').onclick=()=>{$('beat').click();updateKit()};
  $('preset').onchange=()=>{groove=$('preset').value;resetBeat();paintKit();if(!running||!beat)$('beat').click();updateKit()};
  $('empty').onclick=()=>{pattern.forEach(row=>row.fill(false));bass=false;paintKit()};
  $('resetBeat').onclick=()=>{resetBeat();bass=true;paintKit()};
  wire('kitVol',v=>setBeatLevel(v/100));
};
