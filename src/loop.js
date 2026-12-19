'use strict';
// A layer starts on its first note, even midway through a running backing bar.
// Record synthesis gestures, never microphone or video data.
let armed=false,take=null,running=false,beat=false,origin=0,nextTick=0,layers=[],saving=false,kickTime=-1;
const cycle=()=>960/bpm;
$('track').innerHTML='<i><b></b></i>'.repeat(16);
function layerLevel(l,n){
  if(l.muted||n!=null&&l.only&&songForm[n]!==l.only)return 0;
  return (l.level??100)/100;
}
function layerBus(parent,l,n=playingSection()){
  const {c,hits}=parent,level=layerLevel(l,n);
  return {c,hits,layer:l,input:gain(c,level,parent.input),width:gain(c,level,parent.width),drums:gain(c,level,parent.drums)};
}
function channel(l){
  if(l.mix?.c!==ac)l.mix=layerBus(bus,l);
  return l.mix;
}
function setChannel(out,l,n,at,boundary=false){
  const target=layerLevel(l,n);
  for(const path of ['input','drums','width']){
    const param=out[path].gain;
    // Finish the fade before the next downbeat. A fade starting on the
    // beat would let the first transient of an excluded take slip through.
    if(boundary&&!target){
      const start=Math.max(out.c.currentTime,at-.021);
      if(start<at)param.setTargetAtTime(0,start,.003);
      param.setValueAtTime(0,at);
    }else param.setTargetAtTime(target,at,boundary?.002:.009);
  }
}
function mixLayer(l){
  if(!l.mix||l.mix.c!==ac)return;
  const now=ac.currentTime;
  for(const path of ['input','drums','width'])l.mix[path].gain.cancelScheduledValues(now);
  setChannel(l.mix,l,playingSection(),now);
  const next=turnAt(now)+1;
  if(running&&route[next]!=null)setChannel(l.mix,l,route[next],origin+next*cycle(),true);
}
// Preserve the playhead and pitch while changing the duration of each beat.
function setTempo(value){
  if(armed||take||value===bpm)return;
  const ratio=bpm/value,now=ac?.currentTime||0;
  if(running)origin=now+(origin-now)*ratio;
  for(const l of layers){
    if(running)l.at=now+(l.at-now)*ratio;
    l.offset*=ratio;
    for(const phrase of new Set(l.sections||[l.events]))for(const e of phrase)e.t*=ratio;
  }
  for(const u of playable.values())if(u.style==='arp')u.next=now+(u.next-now)*ratio;
  bpm=value;$('tempo').firstElementChild.textContent=bpm;
  bus?.delay.delayTime.setTargetAtTime(45/bpm,now,.048);
}
function beginTransport(t){
  if(running)return;
  warmBacking();
  running=true;origin=t;nextTick=0;
  for(const l of layers){
    l.at=origin+l.offset;l.idx=0;l.turn=0;
    if(l.offset>0){
      l.at-=cycle();l.idx=l.events.findIndex(e=>e.t>=cycle()-l.offset);
      if(l.idx<0){l.idx=0;l.at+=cycle()}
      else{
        // Resume sustained notes that straddle the downbeat.
        const active=new Map();
        for(let n=0;n<l.idx;n++){
          const e=l.events[n];
          if(e.op==='end')active.delete(e.id);
          else if(e.op!=='drum'&&!plucked(e.s))active.set(e.id,e);
        }
        for(const e of active.values())applyEvent(channel(l),l.voices,{...e,op:'start'},t);
      }
    }
  }
}
function beginLayer(t){
  beginTransport(t);take={events:[],start:t,offset:(t-origin)%cycle(),idx:0,voices:new Map()};
  armed=false;
  for(const u of playable.values())if(u.count)for(let j=0;j<u.count;j++){
    if(plucked(u.s)&&performance.now()-u.lastStrike>500)continue;
    take.events.push({...voiceEvent(u,j,'start'),t:0});
  }
  updateTransport();
}
function finishLayer(){
  const l=take;if(!l)return;take=null;
  const len=clamp(ac.currentTime-l.start,.02,cycle()-.001),held=new Set();
  for(const e of l.events){if(e.op==='start')held.add(e.id);if(e.op==='end')held.delete(e.id)}
  for(const id of held)l.events.push({op:'end',id,t:Math.max(len,l.events.at(-1).t)});
  if(l.events.some(e=>e.op==='start'||e.op==='drum')){
    l.at=l.start+cycle();layers.push(l);rememberJam();
    say('Layer '+layers.length+' looping',1550);
  }else if(!layers.length&&!beat)running=false;
  updateTransport();
}
function silenceLayer(l){
  for(const obj of l.voices.values())obj.end(ac.currentTime+.09,true);
  l.voices.clear();
  if(l.mix?.c===ac&&ac)for(const route of ['input','drums','width']){
    const node=l.mix[route];
    node.gain.setTargetAtTime(0,ac.currentTime,.009);
    setTimeout(()=>node.disconnect(),130);
  }
  l.mix=null;
}
function pauseLoop(){
  if(take)finishLayer();rewindSong();armed=false;take=null;running=false;
  layers.forEach(silenceLayer);updateTransport();
}
function updateTransport(){
  $('rec').innerHTML=take?icon('stop')+'Finish layer':armed?icon('stop')+'Cancel':layers.length?icon('plus')+'Add layer':icon('record')+'Record loop';
  $('rec').classList.toggle('active',!!take||armed);
  $('play').innerHTML=icon(running?'pause':'play');label('play',running?'Pause':'Play loop');
  $('play').disabled=!!take||armed||(!layers.length&&!beat);
  $('undo').disabled=!!take||armed||!layers.length||!!layers.at(-1)?.role;
  label('undo',layers.at(-1)?.role?'Mute backing parts in Jams':'Undo last recording');
  $('tempo').disabled=!!take||armed;$('tempo').title=$('tempo').disabled?'Finish recording to change tempo':'Change tempo';
  $('jams').disabled=$('status').disabled=!!take||armed;
  $('jams').classList.toggle('active',!!(layers.length||beat));
  pressed('beat',beat&&running);updateKit();$('status').textContent=armed?'Ready':take?'Recording':layers.length?layers.length+' layer'+(layers.length===1?'':'s'):'4 bars';
  for(const el of $('track').querySelectorAll('i'))el.firstChild.style.setProperty('--h','0%');
  chordGuide();if(jamId==='mine')exportLabel();
  const peaks=Array(16).fill(0);
  for(const l of layers)if(layerLevel(l))for(const e of l.events)if(e.op!=='end'){
    const i=Math.floor((l.offset+e.t)%cycle()/cycle()*16);peaks[i]=Math.max(peaks[i],e.v)
  }
  peaks.forEach((v,i)=>{if(v)$('track').children[i].firstChild.style.setProperty('--h',clamp(v*110,18,96)+'%')});
}
$('rec').onclick=()=>{
  ensure();
  if(armed){armed=false;updateTransport();hideMessage();return}
  if(take){finishLayer();return}
  if(!running&&layers.length)beginTransport(ac.currentTime);
  if(playable.size){beginLayer(ac.currentTime);return}
  armed=true;updateTransport();say('Play a note to start four bars. Press again to cancel.');
};
$('play').onclick=()=>{ensure();if(running)pauseLoop();else{beginTransport(ac.currentTime);updateTransport()}};
$('undo').onclick=()=>{
  removeLayer(layers.length-1);say('Layer removed · Restore in Jams',1800);
};
$('beat').onclick=()=>{
  ensure();beat=running?!beat:true;if(beat)beginTransport(ac.currentTime);
  else if(!layers.length&&!take)running=false;
  updateTransport();
};
function clockTick(){
  if(!ac||ac.state!=='running')return;
  if(gestureState)tickGesture(performance.now());
  const t=ac.currentTime;
  if(!learning)for(const u of playable.values())if(u.bow)settleBow(u,t);
  if(!learning)for(const u of playable.values())if(u.style==='arp'&&u.next<=t){
    const at=u.next;playInput(u,true);
    if(t-at<30/bpm)u.next=at+30/bpm;
  }
  if(!running)return;
  const len=cycle(),step=len/64;
  if(take&&t>=take.start+len-.012)finishLayer();
  if(origin+nextTick*step<t-.12)nextTick=Math.ceil((t-origin)/step);
  const horizon=t+.075;
  commitSong(turnAt(horizon));
  while(origin+nextTick*step<horizon){
    const n=route[Math.floor(nextTick/64)]??0,at=origin+nextTick*step,k=nextTick++%64;
    if(k===0)for(const l of layers)if(l.only)setChannel(channel(l),l,n,Math.max(t,at),true);
    if(beat)drum(bus,k,Math.max(t,at),n);
  }
  for(const l of layers){
    while(l.at<horizon){
      const n=l.sections?route[l.turn]:undefined;
      const events=notesFor(l,n),at=l.at+events[l.idx].t;
      if(at>=horizon)break;
      const e=events[l.idx++];
      if(at>t-.12||e.op==='end'){
        applyEvent(channel(l),l.voices,e,Math.max(at,t));
        if(layerLevel(l,n??route[turnAt(at)])&&e.op==='start'&&!(backing()&&e.id.startsWith('k')))burst(e.x,e.y,.38,true);
      }
      if(l.idx===events.length){l.idx=0;if(l.sections){l.turn++;l.at=origin+l.turn*len}else l.at+=len}
    }
  }
}
setInterval(clockTick,18);
async function saveLoop(){
  if((!layers.length&&!beat)||saving)return;
  const order=exportOrder();
  saving=true;updateTransport();say('Rendering '+order.length*4+' bars…',120000);
  try{
    const title=jamId==='mine'?'Overtone':'Overtone-'+jams[jamId].title.replace(' ','-')+(order.length===1?'-'+songForm[order[0]]:'');
    // Warm up with the last phrase only. Its sustained tails cross the
    // downbeat, so the exported file can loop seamlessly.
    const sr=44100,len=cycle(),frames=Math.round(len*sr*order.length),pre=Math.round(len*sr);
    const ctx=new OfflineAudioContext(2,pre+frames,sr),b=graph(ctx,ctx.destination);
    const channels=layers.filter(l=>order.some(n=>layerLevel(l,n))).map(l=>[l,layerBus(b,l,order.at(-1))]);
    [order.at(-1),...order].forEach((n,i)=>{
      const start=i*len;
      if(beat)for(let k=0;k<64;k++)drum(b,k,start+k*len/64,n);
      for(const [l,out] of channels){
        if(l.only)setChannel(out,l,n,start,true);
        const vs=new Map();
        for(const e of notesFor(l,n))applyEvent(out,vs,e,start+l.offset+e.t);
      }
    });
    const data=await ctx.startRendering(),file=new ArrayBuffer(44+frames*4),d=new DataView(file);
    const put=(i,s)=>Array.from(s).forEach((x,n)=>d.setUint8(i+n,x.charCodeAt(0)));
    put(0,'RIFF');d.setUint32(4,file.byteLength-8,true);put(8,'WAVEfmt ');d.setUint32(16,16,true);
    d.setUint16(20,1,true);d.setUint16(22,2,true);d.setUint32(24,sr,true);d.setUint32(28,sr*4,true);d.setUint16(32,4,true);d.setUint16(34,16,true);put(36,'data');d.setUint32(40,frames*4,true);
    let peak=.1;const chans=[0,1].map(c=>data.getChannelData(c).subarray(pre));
    for(const ch of chans)for(const x of ch)peak=Math.max(peak,Math.abs(x));
    chans.forEach((ch,c)=>ch.forEach((x,i)=>d.setInt16(44+i*4+c*2,Math.round(30000*x/peak),true)));
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([file],{type:'audio/wav'}));a.download=title+'-'+Math.round(960/len)+'bpm.wav';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),15000);say(order.length>1?'Full jam saved as stereo WAV':'Loop rendered as stereo WAV');
  }catch(err){say('Could not export this loop. Try Chrome.');console.error(err)}
  finally{saving=false;updateTransport()}
}
$('save').onclick=saveLoop;
