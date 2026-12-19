'use strict';
// Decode the tiny IMA ADPCM attacks synchronously on first use. This
// sample path works even if all the optional audio downloads fail.
const imaSteps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
const imaIndex=[-1,-1,-1,-1,2,4,6,8];
function sampleBuffer(c,row){
  if(row.buffer)return row.buffer;
  const bytes=row.values?null:atob(row.ima||row.pcm);
  const size=row.values?.length??(row.ima?bytes.length*2:bytes.length/2);
  const buffer=c.createBuffer(1,size,row.rate||32000),floats=buffer.getChannelData(0);
  if(row.values){
    floats.set(row.values);
  }else if(row.ima){
    let p=0,index=0;
    for(let i=0;i<size;i++){
      const byte=bytes.charCodeAt(i>>1),code=i%2?byte&15:byte>>4,step=imaSteps[index];
      const diff=(step>>3)+(code&4?step:0)+(code&2?step>>1:0)+(code&1?step>>2:0);
      p=clamp(p+(code&8?-diff:diff),-32768,32767);
      index=clamp(index+imaIndex[code&7],0,88);
      floats[i]=p/32768;
    }
  }else for(let i=0;i<size;i++){
    const v=bytes.charCodeAt(i*2)+bytes.charCodeAt(i*2+1)*256;
    floats[i]=(v>=32768?v-65536:v)/32768;
  }
  return row.buffer=buffer;
}
const closestNote=(bank,m)=>bank.reduce((a,r)=>Math.abs(r.n-m)<Math.abs(a.n-m)?r:a);
// Level, release in seconds, vibrato rate, peak cents, and attack threshold.
// Attack selection uses the strike level before any later gain changes.
const articulation={
  piano:   [1.10,.265,0,0,.315],
  guitar:  [1.03,.245,0,0],
  velvet:  [1.00,.30,4.85,25],
  organ:   [ .93,.16,5.45,22],
  cloud:   [ .97,.68,4.65,27],
  voice:   [1.02,.38,5.25,34],
  flute:   [1.00,.205,5.40,31,.42],
  sax:     [ .96,.145,5.05,31,.295],
  trumpet: [ .76,.145,5.35,24,.315],
  violin:  [1.03,.24,5.70,38]
};
// A bow's vibrato speeds up and relaxes within a phrase. These four-second
// control curves come from the original player's C5, A4 and E5 takes.
function violinVibrato(b,m){
  const c=b.c,index=m<65?1:m<75?0:2;
  b.bowMotion??=[];
  if(!b.bowMotion[index]){
    const data=bowCurves[index],buf=c.createBuffer(1,data.length*80,8000),a=buf.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const start=data[i],end=data[(i+1)%data.length];
      for(let j=0;j<80;j++)a[i*80+j]=(start+(end-start)*j/80)/118;
    }
    b.bowMotion[index]=buf;
  }
  const src=c.createBufferSource();
  src.buffer=b.bowMotion[index];src.loop=true;
  return src;
}
// Where each recorded bow has caught the string. Use a small amount of
// the leading motion for connected notes and the full attack after a rest.
const caught={55:.084,57:.025,60:.166,64:.031,67:.072,69:.072,72:.132,76:.089,79:.012,81:.012,84:.037,88:.018};
const bowCurves=[[-60,-11,41,77,97,105,107,102,88,63,22,-27,-68,-93,-105,-108,-105,-95,-76,-47,-13,21,50,73,89,101,108,110,107,97,74,36,-14,-56,-83,-96,-101,-101,-97,-92,-85,-75,-60,-34,3,48,86,109,119,122,119,108,83,41,-9,-49,-72,-83,-88,-91,-92,-93,-92,-88,-75,-49,-6,45,85,106,115,116,110,94,64,22,-19,-49,-66,-74,-77,-77,-77,-74,-68,-57,-36,-4,34,68,90,101,103,96,77,44,1,-37,-63,-76,-81,-81,-78,-74,-68,-59,-42,-15,24,65,95,111,117,116,106,80,33,-24,-66,-88,-96,-96,-91,-84,-77,-71,-64,-52,-32,0,41,79,102,114,117,114,102,77,36,-11,-48,-71,-83,-89,-90,-90,-88,-84,-75,-60,-34,3,44,78,100,110,114,111,101,78,40,-7,-49,-77,-92,-98,-99,-95,-87,-74,-56,-30,3,40,73,96,109,114,113,104,82,41,-13,-60,-87,-99,-103,-101,-95,-85,-71,-52,-26,7,44,77,99,111,115,113,101,76,34,-14,-51,-72,-81,-84,-84,-84,-85,-85,-83,-73,-50,-9,44,87,110,120,121,116,102,71,23,-25,-60,-80,-90,-95,-97,-96,-92,-83,-65,-35,9,54,86,104,111,111,103,86,58,20,-16,-45,-64,-75,-82,-87,-88,-87,-81,-67,-41,-1,45,83,105,115,117,111,95,60,7,-45,-77,-93,-98,-96,-89,-80,-68,-53,-33,-5,31,68,94,108,112,106,84,37,-24,-69,-87,-85,-65,-26,17,43,43,19,-23,-62,-82,-82,-62,-14,45,87,104,106,96,68,23,-27,-62,-82,-91,-94,-92,-82,-60,-20,37,86,113,123,124,116,88,21,-58,-99,-113,-113,-102,-76,-37,0,18,17,4,-10,-17,-10,9,35,59,74,81,82,78,73,66,58,45,21,-15,-58,-92,-111,-118,-119,-114,-96,-56,8,64,96,110,115,115,112,105,92,70,33,-15,-60,-89,-102,-106,-100,-85,-58,-24,3,17,20,18,18,26,45,67,85,93,90,72,31,-26,-73,-98,-106,-104,-90],[-71,-81,-84,-82,-79,-77,-77,-79,-81,-77,-63,-32,20,73,106,119,124,123,117,97,48,-22,-76,-100,-109,-110,-105,-93,-72,-46,-18,4,16,18,12,1,-7,-6,9,37,71,96,109,112,105,80,23,-49,-93,-108,-110,-100,-77,-41,-8,7,3,-11,-25,-27,-15,10,36,52,54,41,18,-3,-9,6,40,74,94,99,88,51,-19,-81,-108,-117,-116,-107,-84,-47,-7,23,43,57,71,84,94,100,98,85,56,8,-42,-74,-88,-89,-82,-70,-59,-53,-54,-54,-48,-26,16,65,99,115,119,116,102,61,-10,-71,-100,-109,-109,-102,-86,-64,-40,-19,-4,7,16,27,39,53,66,78,88,93,93,86,68,33,-19,-67,-96,-109,-113,-109,-96,-72,-38,-7,13,23,29,38,53,75,94,107,111,108,92,52,-12,-69,-97,-107,-107,-100,-87,-73,-61,-54,-48,-36,-9,33,77,105,118,121,117,103,62,-9,-69,-97,-106,-104,-93,-75,-55,-39,-31,-28,-26,-17,3,31,61,84,97,102,99,86,60,19,-28,-65,-86,-96,-97,-92,-81,-64,-44,-23,-5,12,30,52,74,93,105,109,106,91,50,-20,-80,-107,-116,-115,-105,-81,-42,-3,19,23,17,15,25,50,81,103,113,114,102,63,-16,-85,-112,-119,-117,-106,-76,-28,15,39,45,41,37,37,44,53,58,54,40,16,-10,-25,-25,-9,16,37,44,31,-2,-45,-78,-93,-94,-81,-54,-18,14,32,39,42,47,56,67,73,70,53,20,-20,-47,-52,-34,6,47,67,61,18,-54,-104,-121,-124,-117,-83,11,94,118,124,119,102,61,9,-22,-25,-11,5,6,-13,-48,-80,-97,-101,-91,-66,-27,11,30,32,24,20,29,54,82,101,106,97,63,-9,-77,-105,-110,-97,-52,25,79,96,88,48,-26,-84,-107,-110,-100,-69,-17,32,58,63,56,46,41,48,63,79,89,89,79,53,10,-37,-71,-90,-97,-98,-95,-89,-80,-69,-54,-34,-9,21,50,74,91,100,104,104,97,84,59,23,-17,-50],[75,9,-60,-100,-114,-117,-111,-93,-60,-16,23,48,60,66,69,72,74,73,64,42,5,-40,-78,-98,-105,-99,-77,-30,33,81,105,112,109,96,71,35,-3,-34,-57,-74,-86,-95,-100,-100,-92,-73,-35,20,72,104,118,122,119,108,85,46,-2,-44,-72,-89,-98,-103,-103,-100,-90,-70,-34,14,62,94,110,117,115,106,86,51,7,-34,-62,-79,-88,-92,-92,-90,-83,-71,-50,-17,26,67,96,111,116,114,104,80,40,-8,-48,-72,-84,-88,-89,-87,-85,-81,-75,-62,-37,2,49,87,109,118,119,113,96,63,18,-25,-54,-71,-81,-87,-92,-95,-97,-93,-78,-47,7,64,101,117,121,115,97,58,5,-39,-62,-68,-63,-54,-48,-49,-57,-66,-69,-58,-29,22,75,107,120,123,114,88,28,-46,-93,-112,-118,-116,-107,-87,-55,-12,32,67,92,107,114,115,109,94,64,18,-31,-67,-86,-94,-96,-94,-89,-84,-77,-65,-43,-7,39,81,107,119,122,117,102,69,19,-31,-63,-80,-86,-88,-88,-88,-86,-82,-68,-40,6,58,95,114,119,116,100,64,9,-43,-75,-88,-90,-85,-75,-64,-52,-39,-21,4,36,68,92,106,110,106,91,58,8,-44,-81,-101,-110,-112,-109,-99,-80,-45,5,56,93,113,121,122,117,103,70,17,-41,-81,-102,-109,-109,-101,-82,-46,3,49,77,89,86,68,33,-12,-48,-65,-63,-41,0,45,75,86,80,56,15,-29,-58,-69,-65,-48,-24,1,17,25,27,27,28,31,34,34,28,13,-7,-28,-45,-54,-56,-53,-46,-39,-34,-29,-21,-4,23,58,88,108,117,118,108,80,22,-47,-93,-112,-119,-118,-112,-98,-76,-47,-13,21,52,80,100,113,119,119,113,97,62,8,-45,-81,-100,-107,-108,-105,-98,-87,-68,-39,0,44,80,103,114,116,111,95,62,14,-34,-66,-83,-89,-88,-82,-73,-60,-42,-18,12,46,75,94,103,104,94,71,31,-19,-61,-87,-99,-104,-102,-94,-79,-53,-14,34,78,106,119,124,122,109]];
function sampledVoice(b,e,t){
  const c=b.c,s=e.s,pluck=plucked(s);
  const violin=s==='violin';
  const [level,release,rate,cents,threshold]=articulation[s];
  const key=bankFor(s,e.m,e.v),hard=key!==s;
  if(!b.layer||layerLevel(b.layer))requestBank(key);
  const bank=samples[key]||samples[s];
  const v=gain(c,0,b.input),cut=c.createBiquadFilter();
  cut.type='lowpass';cut.Q.value=-3;cut.connect(v);
  if(s==='cloud'||s==='voice'||s==='velvet'){
    v.connect(gain(c,s==='velvet'?.18:s==='voice'?.265:.37,b.width));
  }
  let lfo,amount,pitch;
  if(!pluck){
    // Share a smoothed pitch control across the outgoing and incoming
    // samples. Both stay in tune with each other during register changes.
    pitch=c.createConstantSource();
    pitch.offset.setValueAtTime(e.m*100,t);pitch.start(t);
    if(violin)lfo=violinVibrato(b,e.m);
    else{lfo=c.createOscillator();lfo.frequency.value=rate}
    amount=gain(c,0);lfo.connect(amount);lfo.start(t);
  }
  let playing,ended=false;
  function stopSample(p,time,fade){
    const at=Math.max(p.t+.001,time);
    p.level.gain.cancelAndHoldAtTime?.(at);
    p.level.gain.setTargetAtTime(0,at,fade/4.5);
    p.src.stop(at+fade*1.65+.01);
  }
  function begin(row,x,at,glide){
    const source=c.createBufferSource();
    source.buffer=sampleBuffer(c,row);
    if(row.l){
      source.loop=true;source.loopStart=row.l/source.buffer.sampleRate;source.loopEnd=source.buffer.duration;
    }
    if(pitch){
      source.detune.value=-row.n*100;
      pitch.connect(source.detune);amount.connect(source.detune);
    }else source.playbackRate.setValueAtTime(2**((x.m-row.n)/12),at);
    const amp=gain(c,0,cut);
    amp.gain.setValueAtTime(0,at);
    if(violin&&glide){
      amp.gain.linearRampToValueAtTime(row.g*.68,at+.028);
      amp.gain.linearRampToValueAtTime(row.g,at+.066);
    }else amp.gain.linearRampToValueAtTime(row.g,at+(glide?.063:pluck||s==='velvet'?.0015:.009));
    const offset=glide?source.loopStart:violin&&e.bow?(caught[row.n]||0):0;
    source.connect(amp);source.start(at,offset);
    source.onended=()=>{try{amount?.disconnect(source.detune);pitch?.disconnect(source.detune)}catch{}source.disconnect();amp.disconnect()};
    return {src:source,level:amp,n:row.n,t:at};
  }
  function set(x,at,first=false){
    if(ended)return;
    const row=closestNote(bank,x.m);
    if(!playing)playing=begin(row,x,at,false);
    else if(!pluck&&row.n!==playing.n&&Math.abs(x.m-playing.n)>
      (violin?Math.abs(x.m-row.n)+.33:Math.max(3.4,Math.abs(x.m-row.n)+.75))){
      // Long slides change register only once the new sample is a better fit.
      stopSample(playing,at,violin?.152:.103);playing=begin(row,x,at,true);
    }
    if(!first&&pitch)pitch.offset.setTargetAtTime(x.m*100,at,x.glide?.024:.007);
    if(amount)amount.gain.setTargetAtTime(cents*clamp(x.vib??0),at,.048);
    const strength=clamp(x.v);
    let cutoff=(s==='violin'?4900:hard?5100:4100)+strength*6800;
    if(pluck)cutoff=(s==='piano'?4150:3550)+strength*6100+clamp(e.r??.34)*2800;
    if(s==='velvet')cutoff=1070+strength*2380;
    if(s==='cloud')cutoff=1500+strength*3200;
    cutoff=clamp(cutoff,Math.min(12000,hz(x.m)*1.6),Math.min(c.sampleRate*.48,16000));
    if(first){
      cut.frequency.setValueAtTime(cutoff,at);v.gain.setValueAtTime(level*x.v,at);
    }else{
      cut.frequency.setTargetAtTime(cutoff,at,.045);v.gain.setTargetAtTime(level*x.v,at,.019);
    }
  }
  function end(at,fast=false){
    if(ended)return;ended=true;
    if(pluck&&!fast)at=Math.max(t+(s==='piano'?.32:.26),at);
    const fade=fast?(pluck?.044:violin&&e.glide?.172:violin?.079:.055):release;
    stopSample(playing,at,fade);
    const until=Math.max(t+.002,at)+fade*1.7+.02;
    lfo?.stop(until);pitch?.stop(until);
  }
  set(e,t,true);
  return {set,end};
}
