'use strict';
function freshJam(id){
  const j=jams[id];
  jamId=id;
  bpm=j.tempo??96;root=j.root??48;scale=j.scale??'penta';
  groove=j.kit??'pocket';kitVolume=j.level??.61;beat=id!=='mine';bass=true;resetBeat();
  layers=beat?arrange(id):[];prepareSong();
}
// Each cover owns a separate editable session. Store the score and controls
// only. AudioNodes, the camera stream and tracking data stay out of storage.
const storeKey='overtone.jams.1.',sessions=new Map(),removed=new Map();
let saveTimer=0,storageOK=true;
function packJam(){
  return {bpm,root,scale,groove,kitVolume,bass,beat,pattern:pattern.map(row=>row.slice()),
    layers:layers.map(({events,offset,role,level,muted,only})=>({events,offset,role,level,muted,only}))};
}
function readJam(id){
  if(sessions.has(id))return sessions.get(id);
  let raw;
  try{raw=localStorage.getItem(storeKey+id)}catch{storageOK=false}
  if(!raw)return;
  try{
    const s=JSON.parse(raw);
    if(!Number.isInteger(s.bpm)||s.bpm<60||s.bpm>160||!Number.isInteger(s.root)||s.root<24||s.root>71||
      !Object.hasOwn(scales,s.scale)||!Object.hasOwn(beats,s.groove)||!Number.isFinite(s.kitVolume)||s.kitVolume<0||s.kitVolume>1||
      !Array.isArray(s.pattern)||s.pattern.length!==4||!s.pattern.every(row=>Array.isArray(row)&&row.length===16))return;
    if(!s.layers.every(l=>Array.isArray(l.events)&&l.events.length&&Number.isFinite(l.offset)&&l.offset>=0&&l.offset<=960/s.bpm+.001&&
      (l.level==null||Number.isFinite(l.level)&&l.level>=0&&l.level<=100)&&l.events.every(e=>Number.isFinite(e.t)&&e.t>=0&&e.t<=960/s.bpm+.001&&
      (e.op==='drum'?Number.isInteger(e.i)&&e.i>=0&&e.i<4:typeof e.id==='string'&&(e.op==='end'||
      (['start','move'].includes(e.op)&&Object.hasOwn(sounds,e.s)&&[e.v,e.m,e.x,e.y].every(Number.isFinite)))))))return;
    return s;
  }catch{return null}
}
function writeJam(){
  clearTimeout(saveTimer);saveTimer=0;
  const s=packJam();sessions.set(jamId,s);
  try{
    localStorage.setItem(storeKey+jamId,JSON.stringify(s));
    localStorage.setItem(storeKey+'current',jamId);storageOK=true;
  }catch{storageOK=false}
  saveStatus();
}
function rememberJam(){
  clearTimeout(saveTimer);
  saveTimer=setTimeout(writeJam,240);
}
function saveStatus(){
  if($('storageInfo'))$('storageInfo').textContent=storageOK?'Each jam saves separately in this browser.':'Changes stay in this tab only. Save a WAV before closing.';
}
function openJam(id,s){
  if(!s)freshJam(id);
  else{
    jamId=id;
    ({bpm,root,scale,groove,kitVolume,bass,beat,pattern}=s);
    layers=s.layers.map(l=>({...l,voices:new Map()}));prepareSong();
  }
  $('tempo').firstElementChild.textContent=bpm;
  if(bus){
    bus.delay.delayTime.setTargetAtTime(45/bpm,ac.currentTime,.045);
    bus.kitBus.drums.gain.setTargetAtTime(kitVolume,ac.currentTime,.01);
  }
  layout();updateTransport();
}
function switchJam(id){
  if(learning||armed||take)return;
  if(id===jamId){
    if(beat||layers.length)$('play').click();
    else{panel.close();stage.focus({preventScroll:true});return}
  }else{
    quiet();pauseLoop();writeJam();
    openJam(id,readJam(id));
    if(layers.length||beat)$('play').click();
    rememberJam();
  }
  drawMixer();
}
function removeLayer(index){
  if(index<0||!layers[index]||layers[index].role)return;
  const [l]=layers.splice(index,1);
  silenceLayer(l);
  if(!removed.has(jamId))removed.set(jamId,[]);
  removed.get(jamId).push({l,index,tempo:bpm});
  if(!layers.length&&!beat)running=false;
  updateTransport();rememberJam();
}
function restoreLayer(){
  const last=removed.get(jamId)?.pop();if(!last)return;
  const {l,index,tempo}=last;
  if(tempo!==bpm){l.offset*=tempo/bpm;for(const e of l.events)e.t*=tempo/bpm}
  layers.splice(index,0,l);
  if(running){
    // Find the next event in the current cycle without restarting the band.
    const now=ac.currentTime,len=cycle(),first=origin+l.offset;
    l.at=first+Math.floor((now-first)/len)*len;
    l.idx=l.events.findIndex(e=>l.at+e.t>=now);
    if(l.idx<0){l.idx=0;l.at+=len}
  }
  updateTransport();rememberJam();drawMixer();
}
function loadLastJam(){
  let id;
  try{id=localStorage.getItem(storeKey+'current')}catch{storageOK=false}
  if(!Object.hasOwn(jams,id))return;
  const s=readJam(id);
  if(s)openJam(id,s);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer)writeJam()});
window.addEventListener('pagehide',()=>{if(saveTimer)writeJam()});
$('beat').addEventListener('click',rememberJam);
opts.addEventListener('change',e=>{
  if(e.target.matches('#bpm,#key,#family,#oct,#preset,#kitVol,[data-level]'))rememberJam();
});
opts.addEventListener('click',e=>{
  if(e.target.closest('.step,#empty,#kitBass,#resetBeat'))rememberJam();
});
// Original sleeve graphics, drawn at display resolution.
function cover(id){
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const star=repeat(28,i=>'<circle cx="'+((i*73+34)%120)+'" cy="'+((i*i*23+3)%58)+'" r="'+(i%3?.45:.84)+'" fill="#fff" opacity=".76"/>');
  const artwork={
    mine:()=>'<g stroke="#c4c4d6" stroke-width=".76" fill="none">'+repeat(24,i=>'<ellipse cx="60" cy="44" rx="14" ry="34" transform="rotate('+i*7.5+' 60 44)"/>')+'</g>',
    pocket:()=>'<circle cx="67" cy="44" r="32" fill="#ffda85"/><path fill="#ea7158" d="M0 30 Q21 22 54 50 T120 44 V88 H0Z"/><path fill="#ab395a" d="M0 55 Q31 67 62 46 T120 41V88H0Z"/><path fill="#542549" d="M0 41Q30 38 55 58 T120 56V90 H0Z"/><path fill="#2c2042" d="M0 71Q19 78 62 66 T120 67 V88H0Z"/><g stroke="#ffa170" stroke-width=".56" opacity=".8">'+repeat(8,i=>'<path d="M-4 '+(45+i*4)+'Q28 '+(42+i*5)+' 55 '+(62+i*3)+'T124 '+(59+i*3)+'"/>')+'</g>',
    blue:()=>star+'<circle cx="78" cy="32" r="17" fill="#e8dfff"/><path d="M0 53L20 47 41 54 84 40 120 48V90H0" fill="#6256a2"/>'+repeat(17,i=>{
      const h=(i*13+3)%22+6,x=i*7.2;
      return '<path d="M'+x+' 65v-'+h+'h7.5v'+h+'" fill="'+(i%2?'#20234a':'#373264')+'"/>'+repeat(i%4,j=>'<rect x="'+(x+2+j%2*2.8)+'" y="'+(68-h+j*2)+'" width="1.3" height="1.5" fill="#ffcaad"/>')
    })+'<path d="M0 65h120v23H0z" fill="#24205b"/>'+repeat(36,i=>'<path d="M'+((i*67+8)%120)+' '+(66+(i*7)%22)+'h'+(i%11+1)+'" stroke="#9995f9" stroke-width=".65"/>'),
    sun:()=>'<circle cx="82" cy="26" r="15" fill="#fff5bd"/><path fill="#399599" d="M0 45H120V88H0Z"/>'+repeat(7,i=>'<path d="M55 '+(47+i*3)+'q9 2 19 0t19 0t19 0" stroke="#a2debb" stroke-width=".78"/>')+'<path d="M0 0H120V88H104V41A31 31 0 0 0 42 41V88H0Z" fill="#f69854"/><path d="M0 0H70Q33 3 33 41V88H0" fill="#e45d43"/><path d="M0 70L120 68V88H0Z" fill="#ffcd6d"/><path d="M104 68L68 88H0V70Z" fill="#c44938"/><g stroke="#133c40" stroke-width="1.4" fill="#133c40"><path d="M17 90Q26 47 11 24Q30 44 23 90Z"/>'+repeat(9,i=>'<path d="M13 24Q28 4 56 21Q31 13 13 24" transform="rotate('+(i*35-125)+' 13 24)"/>')+'</g>',
    orbit:()=>star+'<g transform="rotate(-27 60 44)"><circle cx="60" cy="44" r="29" fill="url(#planet)"/>'+repeat(11,i=>'<ellipse cx="60" cy="44" rx="'+(42+i*2.8)+'" ry="'+(8+i*.88)+'" stroke="#93fff1" stroke-width=".55" fill="none"/>')+'<path d="M31 44a29 29 0 1 1 58 0" fill="url(#planet)"/><circle cx="102" cy="53" r="4" fill="#e7faa2"/></g>'
  };
  const [a,b]={mine:['#474653','#202029'],pocket:['#df3e59','#ffb169'],blue:['#211d64','#cb88d4'],sun:['#ffe492','#f7b44b'],orbit:['#102038','#18506a']}[id];
  return '<svg viewBox="0 0 120 88" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>'+
    (id==='orbit'?'<radialGradient id="planet" cx=".45" cy="0" r="1"><stop stop-color="#d3ffba"/><stop offset=".5" stop-color="#43c9b4"/><stop offset="1" stop-color="#133874"/></radialGradient>':'')+
    '</defs><g stroke="none"><rect width="120" height="88" fill="url(#sky'+id+')"/>'+artwork[id]()+'</g></svg>';
}
function layerName(l){
  if(!l)return 'Beat & bass';
  const names=[...new Set(l.events.map(e=>e.op==='drum'?'Drums':sounds[e.s]).filter(Boolean))];
  return names.join(' + ')||'Recording';
}
function strip(l,n=playingSection()){
  const rect=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.1"/>';
  let marks='';
  if(l){
    const events=notesFor(l,n),notes=events.filter(e=>e.op==='start').map(e=>e.m);
    let hi=60,lo=60;
    if(notes.length){hi=Math.max(...notes);lo=Math.min(...notes)}
    const on=new Map(),pos=t=>(t+l.offset)/cycle()*160;
    const draw=(start,end)=>{
      const x=pos(start.t)%160,y=hi===lo?12:2+20*(hi-start.m)/(hi-lo),w=Math.max(2,pos(end)-pos(start.t)-.6);
      marks+=rect(x,y,w,3.5);
      if(x+w>160)marks+=rect(0,y,x+w-160,3.5);
    };
    for(const e of events){
      if(e.op==='drum')marks+=rect(pos(e.t)%160,21-e.i*6,3,4);
      if(e.op==='start'||e.op==='end'){
        if(on.has(e.id))draw(on.get(e.id),e.t);
        if(e.op==='start')on.set(e.id,e);else on.delete(e.id);
      }
    }
  }else pattern.forEach((r,i)=>r.forEach((on,j)=>{if(on)marks+=rect(j*10+1,22-i*6,7,3.8)}));
  return '<svg class="scoreStrip" viewBox="0 0 160 28" preserveAspectRatio="none" aria-hidden="true">'+marks+'</svg>';
}
function layerRow(l,i){
  const on=l?!l.muted:beat,level=l?(l.level??100):Math.round(100*kitVolume);
  const role=l?(['Pad','Chords','Lead','Answer','Rhythm','Fills','Strings','Pulse'].includes(l.role)?l.role:'Take '+layers.slice(0,i+1).filter(t=>!t.role).length):beats[groove][0];
  const title=l?layerName(l):bass?'Beat & bass':'Beat';
  const tint=l?.role==='Lead'?jams[jamId].color:l?['#96c4ff','#ffad84','#e19bd8','#a3eba9'][i%4]:'#84dace';
  return '<div class="channel" style="--voice:'+tint+'" data-off="'+!on+'">'+
    '<button class="icon listen" data-mute="'+i+'" title="'+(on?'Mute ':'Unmute ')+title+'" aria-label="'+(on?'Mute ':'Unmute ')+title+'">'+icon(on?'vol':'mute')+'</button>'+
    '<div class="partLabel"><b title="'+title+'">'+title+'</b>'+partLabel(l,i,role)+'</div>'+strip(l)+
    '<input data-level="'+i+'" type="range" id="mix'+i+'" value="'+level+'" min="0" max="100" aria-label="'+title+' level"><output for="mix'+i+'">'+level+'%</output>'+
    (l&&!l.role?'<button data-remove="'+i+'" class="icon removePart" title="Remove '+title+'" aria-label="Remove '+title+'">'+icon('close')+'</button>':'')+'</div>';
}
function drawMixer(){
  const jam=jams[jamId],lead=layers.find(l=>l.role==='Lead'),undo=removed.get(jamId)?.length;
  const sleeves=Object.entries(jams).map(([key,j])=>{
    const selected=key===jamId,playing=selected&&running;
    const tempo=selected?bpm:sessions.get(key)?.bpm||j.tempo;
    return '<button data-jam="'+key+'" style="--cover:'+j.color+'" aria-pressed="'+selected+'">'+
      '<span class="art">'+cover(key)+'<i>'+icon(playing?'pause':key==='mine'&&(!selected||!beat&&!layers.length)?'wave':'play')+'</i></span>'+
      '<b>'+j.title+'</b><small>'+j.feel+(tempo?' · '+tempo:'')+'</small></button>';
  }).join('');
  const name=jam.title+'<small>'+NAMES[root%12]+' '+scales[scale][0]+' · '+bpm+' BPM</small>';
  const title='<div class="mixHead"><button class="icon" id="mixPlay" title="'+(running?'Pause':'Play')+'" '+(!beat&&!layers.length?'disabled':'')+'>'+icon(running?'pause':'play')+'</button>'+
    '<div>'+name+'</div>'+(undo?'<button id="restore">'+icon('undo')+'Restore</button>':'')+'</div>';
  const active=beat||layers.length;
  const rows=layers.map(layerRow).join('')+layerRow(null,-1);
  const empty='<p class="emptyJam">Pick a cover above to play with a band, or use <b>Record loop</b> to build your own.</p>';
  const leadButton=lead?'<button class="action" id="takeLead">'+(lead.muted?'Bring back lead':'Take the lead')+'</button>':'';
  const footer='<div class="mixFoot"><small id="storageInfo"></small><button class="ghost" id="jamDone">'+(active?'Done':'Back to playing')+'</button>'+leadButton+'</div>';
  panel.classList.add('mixer');
  panelOpen('Jams','<div class="sleeves">'+sleeves+'</div>'+title+sectionStrip()+(active?'<div class="channels">'+rows+'</div>':empty)+footer);
  saveStatus();bindForm();
  opts.querySelectorAll('[data-scope]').forEach(el=>el.onchange=()=>{
    const l=layers[+el.dataset.scope];l.only=el.value;mixLayer(l);
    updateTransport();rememberJam();el.blur();
  });
  const end=()=>{panel.close();stage.focus({preventScroll:true})};
  $('jamDone').onclick=end;
  $('mixPlay').onclick=()=>switchJam(jamId);
  if(undo)$('restore').onclick=restoreLayer;
  if(leadButton){
    $('takeLead').title=lead.muted?'Unmute '+layerName(lead):'Mute '+layerName(lead)+' and play your own melody';
    $('takeLead').onclick=()=>{
      lead.muted=!lead.muted;if(!lead.muted&&!lead.level)lead.level=100;mixLayer(lead);
      if(!running)$('play').click();
      updateTransport();rememberJam();end();
      say(layerName(lead)+(lead.muted?' muted. Follow the glowing notes.':' is back.'),1700);
    };
  }
  opts.querySelectorAll('[data-jam]').forEach(el=>el.onclick=()=>switchJam(el.dataset.jam));
  opts.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{removeLayer(+el.dataset.remove);drawMixer()});
  opts.querySelectorAll('[data-mute]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.mute,l=layers[i];
    if(l){l.muted=!l.muted;mixLayer(l)}
    else{beat=!beat;if(!beat&&!layers.length)running=false}
    updateTransport();rememberJam();drawMixer();
    opts.querySelector('[data-mute="'+i+'"]')?.focus({preventScroll:true});
  });
  opts.querySelectorAll('[data-level]').forEach(el=>el.oninput=()=>{
    const l=layers[+el.dataset.level],value=+el.value;
    if(l){const silent=!layerLevel(l);l.level=value;mixLayer(l);if(silent!==!layerLevel(l))updateTransport()}
    else setBeatLevel(value/100);
    fill(el);el.nextElementSibling.textContent=value+'%';
    rememberJam();
  });
}
$('jams').onclick=$('status').onclick=()=>{if(!take&&!armed&&!learning)drawMixer()};
// Keep performance preferences separate from the five scores. Switching
// songs leaves these alone. Opening the file never starts media capture.
function rememberSetup(){
  const setup={instruments,handParts,separate,mode,slides,keyLevel,width,wideKeys,whole,nodAction,reachAmount,reverb,echo};
  try{localStorage.setItem(storeKey+'setup',JSON.stringify(setup))}catch{}
}
function loadSetup(){
  let s;
  try{s=JSON.parse(localStorage.getItem(storeKey+'setup'))}catch{}
  if(!s)return;
  for(const p of Object.keys(instruments)){
    const sound=s.instruments?.[p];
    if(typeof sound==='string'&&Object.hasOwn(sounds,sound))instruments[p]=sound;
  }
  for(const p of sides){
    const h=s.handParts?.[p];
    if(h&&Object.hasOwn(handStyles,h.style)&&Number.isFinite(h.level))handParts[p]={style:h.style,level:clamp(h.level,0,100)};
  }
  if(Object.hasOwn(modes,s.mode))mode=s.mode;
  if(['auto','glide','step'].includes(s.slides))slides=s.slides;
  if(['strike','0','1','2','3'].includes(s.nodAction))nodAction=s.nodAction;
  if(Number.isInteger(s.width))width=clamp(s.width,1,4);
  if(Number.isFinite(s.reverb))reverb=clamp(s.reverb);
  if(Number.isFinite(s.echo))echo=clamp(s.echo);
  if(Number.isFinite(s.reachAmount))reachAmount=clamp(s.reachAmount);
  if(Number.isFinite(s.keyLevel))setKeyLevel(s.keyLevel);
  separate=s.separate===true;wideKeys=s.wideKeys!==false;whole=s.whole===true;
  layout();
}
opts.addEventListener('click',e=>{if(e.target.closest('.choice,#swapParts'))rememberSetup()});
opts.addEventListener('change',e=>{
  if(e.target.matches('#handStyle,#handLevel,#nodAction,#verb,#echo,#sense,#keyTrim,#width,#point,#slides'))rememberSetup();
});
for(const id of ['apart','together'])$(id).addEventListener('click',rememberSetup);
$('backingLevel').addEventListener('change',rememberSetup);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&panel.open&&$('mixPlay'))drawMixer()});
loadSetup();loadLastJam();

startOnOpen();
