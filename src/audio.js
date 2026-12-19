'use strict';
// Each performance event can run on the live clock or be rendered to a WAV.
let ac,bus,master;
function gain(c,v,to){let n=c.createGain();n.gain.value=v;if(to)n.connect(to);return n}
function graph(c,dest){
  const limiter=c.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.18;limiter.connect(dest);
  const input=gain(c,.83,limiter), send=gain(c,reverb,limiter),delay=c.createDelay(1), repeats=gain(c,.32,delay), echoOut=gain(c,echo,limiter);
  const dark=c.createBiquadFilter();dark.frequency.value=3100;
  delay.delayTime.value=45/bpm;input.connect(delay).connect(dark).connect(repeats);dark.connect(echoOut);
  const ir=c.createBuffer(2,Math.round(c.sampleRate*2.7),c.sampleRate),conv=c.createConvolver();
  for(let j=0;j<2;j++){let a=ir.getChannelData(j);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**3*Math.min(1,i/450)}
  conv.buffer=ir;input.connect(conv).connect(send);
  // All layers share one stereo ensemble effect. Each feeds it through
  // its own fader so muting a part also silences its stereo reflections.
  const width=gain(c,1);
  for(const side of [-1,1]){
    const pan=c.createStereoPanner(),d=c.createDelay(.05),mod=c.createOscillator();
    mod.frequency.value=side<0?.41:.31;
    mod.connect(gain(c,.00132,d.delayTime));mod.start(0);
    pan.pan.value=side;d.delayTime.value=side<0?.0143:.0237;
    width.connect(d).connect(pan).connect(input);
  }
  // The backing beat has its own level. Recorded pad hits follow their
  // layer fader and live taps keep their strength when the band is muted.
  const kitBus={c,drums:gain(c,kitVolume,limiter),hits:[0,0,0,0]};
  return {c,input,width,send,delay,echoOut,kitBus,drums:gain(c,.61,limiter),hits:[0,0,0,0]};
}
function ensure(){
  if(!ac){ac=new AudioContext({latencyHint:'interactive'});master=gain(ac,muted?0:volume,ac.destination);bus=graph(ac,master);ac.addEventListener('statechange',cameraPrompt)}
  if(ac.state==='suspended'||ac.state==='interrupted')ac.resume();
}
function tone(b,e,t){
  return e.s==='theremin'?etherVoice(b,e,t):sampledVoice(b,e,t);
}
// The four spectra come from different registers of a real theremin glide.
// Phase alignment lets us continuously interpolate them, even during vibrato.
function etherVoice(b,e,t){
  const c=b.c,out=gain(c,0,b.input),env=gain(c,0,out),lfo=c.createOscillator(),depth=gain(c,0);
  lfo.frequency.value=5.15;lfo.connect(depth);lfo.start(t);
  b.ether ||= etherFrames.map(([,real,imag])=>c.createPeriodicWave(real,imag,{disableNormalization:true}));
  const voices=b.ether.map(wave=>{
    const osc=c.createOscillator(),a=gain(c,0,env);
    osc.setPeriodicWave(wave);depth.connect(osc.detune);osc.connect(a);osc.start(t);
    return [osc,a];
  });
  env.gain.setTargetAtTime(.238,t,.009);
  let ended=false;
  function set(x,at,first=false){
    if(ended)return;
    const {m}=x;
    const update=(param,val,tau)=>first?param.setValueAtTime(val,at):param.setTargetAtTime(val,at,tau);
    voices.forEach(([o,a],i)=>{
      const key=etherFrames[i][0],adj=etherFrames[i+(m<key?-1:1)];
      const weight=adj?clamp(1-(m-key)/(adj[0]-key)):1;
      update(o.frequency,hz(m),x.glide?.024:.008);
      update(a.gain,weight,.014);
    });
    update(out.gain,x.v,.018);
    depth.gain.setTargetAtTime(38*clamp(x.vib??0),at,.045);
  }
  function end(at,fast=false){
    if(ended)return;ended=true;
    at=Math.max(t+.001,at);
    const fade=fast?.007:.021;
    env.gain.setTargetAtTime(0,at,fade);
    for(const [osc] of voices)osc.stop(at+fade*9);
    lfo.stop(at+fade*9);
  }
  set(e,t,true);
  return {set,end};
}
function drumHit(b,index,t,power=1,open=false,bassPitch,bassLength){
  requestBank(index===4?'bass':'kit');
  const c=b.c,src=c.createBufferSource();
  let row,rate=1,level=power;
  if(index===4){
    const m=bassPitch??(36+root%12+(open?7:0));
    row=closestNote(samples.bass,m);rate=2**((m-row.n)/12);level*=open?.56:.86;
  }else{
    const alt=b.hits[index]++%2;
    // Alternate recorded takes for consecutive hits, including ghost notes.
    const which=[alt,power<.75?4:2+alt,open?8:power<.55?7:5+alt,9+alt][index];
    row=samples.kit[which];
    if(index===0){rate=alt?.716:.71;level*=.86}
    if(index===1){rate=.91;level*=1.06}
    if(index===3)rate=.77;
  }
  src.buffer=sampleBuffer(c,row);src.playbackRate.value=rate;
  const a=gain(c,level*row.g,b.drums);
  if(index===2&&open)a.gain.setTargetAtTime(0,t+Math.min(.24,12/bpm),.038);
  if(index===4)a.gain.setTargetAtTime(0,t+(bassLength??(open?.11:.27)),open?.04:.09);
  src.connect(a);src.start(t);
  src.onended=()=>{src.disconnect();a.disconnect()};
}
