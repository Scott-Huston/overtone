'use strict';
// A small family of parametric curves is re-plotted as a luminous ribbon.
const canvas=$('field'),ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const glow=document.createElement('canvas'),fog=glow.getContext('2d'),particles=[],ripples=[];
let spectrum,lights=[],seed=831,lastPaint=-1000,lastStep=0;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const dust=Array.from({length:390},()=>({x:rand(),y:rand(),speed:rand(),sz:rand()}));
function resize(){
  const pane=$('surface');
  const sw=stage.clientWidth,sh=stage.clientHeight;
  W=sw;H=sh;
  if(stream&&video.videoWidth&&video.videoHeight){
    const css=getComputedStyle(stage);
    const available=Math.max(1,sh-parseFloat(css.getPropertyValue('--toolbar'))-parseFloat(css.getPropertyValue('--footer')));
    const ratio=Math.min(sw/video.videoWidth,available/video.videoHeight);
    W=video.videoWidth*ratio;H=video.videoHeight*ratio;
  }
  pane.style.width=W+'px';pane.style.height=H+'px';
  if(!W||!H)return;
  const d=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  glow.width=Math.ceil(W/5);glow.height=Math.ceil(H/5);
  spectrum=ctx.createLinearGradient(0,0,W,0);
  for(let i=0;i<7;i++)spectrum.addColorStop(i/6,tint(i/6));
  lights=Array.from({length:5},(_,i)=>{
    const x=i/4,g=ctx.createRadialGradient(x*W,H*.48,0,x*W,H*.48,Math.max(170,H*.62));
    g.addColorStop(0,tint(x,.094));g.addColorStop(1,tint(x,0));return g;
  });
  layout();
}
new ResizeObserver(resize).observe(stage);
function burst(x,y,r,ghost=false){
  const t=performance.now();
  if(!reduce.matches){
    ripples.push({x,y,t,r,ghost});
    for(let k=0;k<(ghost?4:14);k++){
      const theta=Math.random()*Math.PI*2,mag=(.5+Math.random())*(.4+r);
      particles.push({x,y,t,vx:Math.cos(theta)*mag,vy:Math.sin(theta)*mag,sz:.7+Math.random()*1.6});
    }
  }
  if(particles.length>360)particles.splice(0,particles.length-360);
}
function waveField(t,inputs){
  const c=ctx;
  const time=reduce.matches?0:t*.00032,si=Math.sin,co=Math.cos;
  const count=Math.min(340,Math.max(112,Math.ceil(W/4.5))),lines=stream?18:42;
  const data=[],strength=learning?.20:stream?.55:1, kick=ac?Math.exp(-Math.abs(ac.currentTime-kickTime)*10):0;
  const h=H*(W<700?.27:.34)*(.94+.14*kick),mid=H*(W<700?.52:.492);
  const sine1=si(time),sine2=co(time*.63),sine3=si(time*.77+1);
  for(let j=0;j<=count;j++){
    const x=j/count,x2=x*6.28318;
    const envelope=.37+.64*si(Math.PI*x)**.64;
    const spine=.27*co(2*x2+1+sine2*.8)+.25*si(1.1*x2+2+time*.28);
    const a=h*envelope*(.68*co(2.22*x2+.76+sine1*.96)+spine+.28*si(3.3*x2+.3+time*.38));
    const b=h*envelope*(.67*si(2.05*x2-.83-sine2*1.05)+.4*co(x2+.28+time*.48)+.14*si(3*x2+time));
    const orbit=h*envelope*(.44*si(2.8*x2+1.8+sine3)+.31*co(1.8*x2+sine2));
    let bend=0,weight=0,flutter=0;
    for(const u of inputs){
      const d=x-u.x,w=Math.exp(-d*d*79);
      bend+=w*(u.y*H-mid);weight+=w;
      flutter+=w*si(37*d+time*9)*(.022+u.r*.063)*H;
    }
    const pressure=clamp(weight*.91),center=mid+bend*.93/Math.max(1,weight)+flutter;
    data.push([x*W,center,a*(1-pressure*.7),b*(1-pressure*.72),orbit*(1-pressure*.42)]);
  }
  c.save();c.globalCompositeOperation='lighter';c.strokeStyle=spectrum;
  function strand(f,thick,alpha,back){
    c.beginPath();const w=si(Math.PI*f);
    for(let j=0;j<=count;j++){
      const [x,y,a,b,o]=data[j],py=y+(back?-.57*a*(1-f)-.32*o*f+b*.51:a*(1-f)+b*f+o*w);
      if(!j)c.moveTo(x,py);else c.lineTo(x,py);
    }
    c.globalAlpha=alpha*strength;c.lineWidth=thick;c.stroke();
  }
  for(let n=0;n<16;n++)strand(n/15,.65,.14,true);
  for(let n=0;n<lines;n++){
    const f=n/(lines-1),p=.5-.5*co(Math.PI*f);
    strand(p,.85,.3+.16*si(f*Math.PI),false);
  }
  strand(.02,1.1,.62,false);strand(.997,1.4,.62,false);
  // Downsample the light to produce a soft bloom without per-path shadows.
  if(!stream&&!learning){
    fog.clearRect(0,0,glow.width,glow.height);fog.drawImage(canvas,0,0,glow.width,glow.height);
    c.globalAlpha=.48;c.filter='blur(10px)';c.drawImage(glow,0,0,W,H);c.filter='none';
  }
  c.restore();
  if(learning||stream)return;
  c.save();c.globalCompositeOperation='lighter';
  for(const p of dust){
    const [x,y,a,b,o]=data[Math.round(p.x*count)],f=p.speed;
    const py=y+(1-f)*a+b*f+o*si(Math.PI*f)+(p.y-.5)*H*(.20+p.sz*.32)+si(time*2+p.y*70)*6;
    c.fillStyle=tint(p.x,.15+.62*(si(time*4+f*84)+1)*.5);
    c.beginPath();c.arc(p.x*W,py,.36+p.sz**3*1.02,0,6.29);c.fill();
  }
  c.restore();
}
function dot(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function ring(x,y,r,w,color){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
}
function drawHand(h,j,t){
  if(t-h.at>115)return;
  const point=i=>[h.pts[i][0]*W,h.pts[i][1]*H],color=j?'#84f3e2':'#ff9d86';
  const [cx,cy]=point(9),[wx,wy]=point(0);
  ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#ffffffdd';ctx.shadowColor='#000a';ctx.shadowBlur=3;
  for(const bone of bones){
    ctx.beginPath();for(const i of bone)ctx.lineTo(...point(i));ctx.stroke();
  }
  for(let i=0;i<21;i++)dot(...point(i),2.7,color);
  if(gesturesActive()){
    const reading=h.counter;
    if(reading?.count>=0){
      for(const tip of reading.fingers){dot(...point(tip),6,color);ring(...point(tip),8,1.5,'#fff')}
    }
    const x=clamp(wx,15,W-15),y=clamp(wy+16,15,H-15);
    dot(x,y,13,'#101014ef');ring(x,y,13,1.6,color);
    ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillStyle=color;
    ctx.fillText(reading?.count>=0?reading.count:'?',x,y+5);
    ctx.restore();return;
  }
  const split=splitActive(),depth=split?h.expression:h.depth;
  ring((cx+wx)/2,(cy+wy)/2,10+depth*23,1.8,t-h.pushed<240?'#fff':color);
  if(split){
    const x=clamp(wx,14,W-14),y=clamp(wy+15,14,H-14);
    dot(x,y,12,'#101014e8');ring(x,y,12,1.4,color);
    ctx.fillStyle=color;ctx.font='bold 13px system-ui';ctx.textAlign='center';
    ctx.fillText(j?'R':'L',x,y+4.6);
  }
  // Highlight the side where a fingertip or wrist is about to leave the frame.
  ctx.fillStyle='#ffbe73';ctx.shadowBlur=7;ctx.shadowColor='#ff9c5a';
  for(const i of [0,...TIPS]){
    const [x,y]=point(i),a=clamp(x,16,W-16),b=clamp(y,16,H-16);
    if(x<.016*W||x>.984*W)ctx.fillRect(x<W/2?0:W-4,b-16,4,32);
    if(y<.016*H||y>.984*H)ctx.fillRect(a-16,y<H/2?0:H-4,32,4);
  }
  ctx.restore();
}
function drawPulse(t){
  for(let i=ripples.length-1;i>=0;i--){
    const p=ripples[i],a=Math.max(0,t-p.t)/780;if(a>1){ripples.splice(i,1);continue}
    ring(p.x*W,p.y*H,12+(1-(1-a)**2)*(28+52*p.r),1.4,tint(p.x,(1-a)**2*(p.ghost?.4:.8)));
  }
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i],a=Math.max(0,t-p.t)/830;if(a>1){particles.splice(i,1);continue}
    const z=(1-(1-a)**3)*58;
    dot(p.x*W+p.vx*z,p.y*H+p.vy*z-15*a,p.sz*(1-a),tint(p.x,1-a));
  }
}
function displayedNotes(u){
  return glideInput(u)&&scale!=='smooth'?[notes[u.i]]:u.sounds||[u.m];
}
function drawInput(u,t){
  const x=u.x*W,y=u.y*H,c=tint(u.x),r=11+u.r*13;
  u.trail=u.trail.filter(p=>t-p.t<340);
  if(!reduce.matches)u.trail.push({x,y,t});
  for(const p of u.trail){const a=1-(t-p.t)/340;dot(p.x,p.y,6*a,tint(u.x,a*.39))}
  const g=ctx.createRadialGradient(x,y,0,x,y,r*4);g.addColorStop(0,tint(u.x,.52));g.addColorStop(1,tint(u.x,0));
  dot(x,y,r*4,g);dot(x,y,5,'white');ring(x,y,r,1.75,c);
  if(learning)return;
  ctx.save();ctx.font='600 14px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.shadowColor='black';ctx.shadowBlur=5;ctx.fillText(name(displayedNotes(u)[0]),clamp(x,17,W-17),y<r+23?y+r+20:y-r-10);ctx.restore();
}
function updateHint(inputs,t){
  let msg='';
  const nearEdge=!!stream&&hands.some(h=>t-h.at<125&&h.pts.some(([x,y])=>x<.016||x>.984||y<.016||y>.984));
  $('hint').classList.toggle('warn',nearEdge&&!learning);
  if(game)msg=game.t<3?'Get ready · '+Math.ceil(3-game.t):'Play '+(game.sequence.find(n=>n.b>game.t)?name(game.sequence.find(n=>n.b>game.t).p):'✓');
  else if(learning)msg=W<600?'Play each note as it lands':'Play one note at a time as it reaches the line';
  else if(loading)msg=stream?'Preparing hand tracking…':'Allow camera access or choose Keyboard';
  else if(gesturesActive())msg=gestureHint();
  else if(nearEdge)msg='Move back to fit your hand';
  else if(inputs.length>=3&&inputs.every(fromKeys)&&
          inputs.filter(u=>u.degree>=homeKeys.length).length===1){
    // An upper note can double a chord tone without changing the chord name.
    const low=inputs.filter(u=>u.degree<homeKeys.length).flatMap(displayedNotes);
    const high=inputs.find(u=>u.degree>=homeKeys.length);
    msg=(stream?icon('keyboard')+' ':'')+(chordName(low)||low.slice(0,3).map(name).join(' '))+' · '+name(high.m);
  }
  else if(splitActive()&&inputs.length){
    const parts=[];
    for(const part of ['left','right','keys']){
      const ns=[...new Set(inputs.filter(u=>u.part===part).flatMap(displayedNotes))].sort((a,b)=>a-b);
      if(!ns.length)continue;
      const tag=part==='keys'?icon('keyboard'):'<span class="'+part+'Tag">'+part[0].toUpperCase()+'</span>';
      parts.push(tag+' '+(chordName(ns)||ns.slice(0,2).map(name).join(' ')));
    }
    msg=parts.join(' &nbsp; ');
  }
  else if(backing()&&inputs.some(fromKeys)){
    const describe=part=>{
      const ns=[...new Set(part.flatMap(displayedNotes))].sort((a,b)=>a-b);
      return chordName(ns)||ns.slice(0,3).map(name).join(' ');
    };
    const harmony=describe(inputs.filter(fromKeys)),melody=describe(inputs.filter(u=>!fromKeys(u)));
    msg=icon('keyboard')+' '+harmony+(melody?'  ·  '+melody:'');
  }
  else if(inputs.length){
    const all=[...new Set(inputs.flatMap(displayedNotes))].sort((a,b)=>a-b);
    msg=chordName(all)||all.slice(0,W<700?3:6).map(name).join(' · ');
  }else if(splitActive())msg=hands.some(h=>t-h.at<125)?'Open a hand to play':'Show one or both hands';
  else if(stream)msg=hands.some(h=>t-h.at<125)?'Open your hand to play':'Show your whole hand';
  else if(running&&jamId!=='mine'){
    const i=Math.floor((ac.currentTime-origin)/cycle()*4)%4;
    const chart=charts[playingSection()],pitches=chart.guide[i];
    const hotkeys=notes.map((m,n)=>pitches.includes(m%12)?n+firstDegree:null).filter(n=>n!==null&&n>=0&&n<homeKeys.length);
    const start=hotkeys.filter(d=>d>=Math.min(5,notes.length/2)).length>=2?Math.min(5,notes.length/2):0;
    const suggested=hotkeys.filter(d=>d>=start).slice(0,3).map(n=>'<kbd>'+labelForDegree(n)+'</kbd>');
    msg='<span class="accentChord">'+chart.chords[i]+'</span> · '+(suggested.length&&matchMedia('(pointer:fine)').matches?'Try '+suggested.join(' '):'Play the glowing notes');
  }
  else if(matchMedia('(pointer:coarse)').matches)msg='Touch and slide to play';
  else msg=icon('mouse')+(W<560?'Drag to play':'Drag to play or use the keys below');
  if(centerHint!==msg){$('hint').innerHTML=msg;centerHint=msg}
  $('hint').classList.toggle('played',!!inputs.length&&!learning&&!nearEdge);
  $('nod').classList.toggle('flash',t-nodAt<245);
}
function paint(t){
  requestAnimationFrame(paint);if(!W||document.hidden)return;
  if(stream&&tracker&&t-camTime>15){
    detect(t);if(t-camTime>280)releaseHands();
  }
  if(game)gameTick();playIndicator();
  const active=stream||running||playable.size||ripples.length||game||hover;
  if(t-lastPaint<(active?11:reduce.matches?280:32))return;
  lastPaint=t;
  const inputs=[...playable.values()],playing=new Set(inputs.map(u=>u.i)),c=ctx;
  c.clearRect(0,0,W,H);
  if(!stream)for(const g of lights){c.fillStyle=g;c.fillRect(0,0,W,H)}
  const step=W/notes.length,bottom=hitY(),guideTop=stream?0:68;
  const bar=running?Math.floor((ac.currentTime-origin)/cycle()*4)%4:-1;
  syncForm();
  const landing=charts[playingSection()]?.guide[bar];
  const chords=$('chordLine');
  if(chords&&chords.dataset.bar!==String(bar)){
    chords.dataset.bar=bar;
    [...chords.children].forEach((el,i)=>el.classList.toggle('currentChord',i===bar));
  }
  if(!gesturesActive())for(let i=0;i<notes.length;i++){
    const x=xAt(i)*W,on=playing.has(i),over=!inputs.length&&hover&&Math.round(colAt(crossX))===i;
    const tonic=!learning&&notes[i]%12===root%12;
    $('lanes').children[i]?.classList.toggle('on',on);
    if(landing?.includes(notes[i]%12)){
      const w=Math.min(22,step*.55);
      c.save();c.fillStyle=tint(x/W);c.shadowColor=c.fillStyle;c.shadowBlur=10;
      c.beginPath();c.roundRect(x-w/2,bottom-12,w,4,2);c.fill();c.restore();
    }
    if(tonic&&!on){
      const line=c.createLinearGradient(0,0,0,bottom);
      line.addColorStop(0,tint(x/W,0));line.addColorStop(1,tint(x/W,.28));
      c.fillStyle=line;c.fillRect(x-.65,guideTop,1.3,bottom-guideTop);
    }
    if(on||over){
      const grad=c.createLinearGradient(0,0,0,H);
      grad.addColorStop(0,tint(x/W,0));grad.addColorStop(1,tint(x/W,on?.18:.059));
      c.fillStyle=grad;c.fillRect(x-step/2,0,step,H);
    }
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#ffffff00');g.addColorStop(.28,'#ffffff14');g.addColorStop(.74,'#ffffff19');g.addColorStop(1,'#ffffff00');
    c.fillStyle=on?tint(x/W,.63):g;
    c.fillRect(x-.5,guideTop,tonic?1.45:1,bottom-guideTop);
    if(tonic||on){const r=on?3.6:2.7;dot(x,bottom,r,tint(x/W,on?1:.92))}
    else c.fillRect(x-.5,bottom-7,1,7);
  }
  if(!stream)waveField(t,inputs);
  if(ac&&!learning)for(let i=0;i<4;i++){
    const a=(ac.currentTime-flashes[i])*3.8;
    if(a>=0&&a<=1){
      c.save();c.fillStyle=kitColor[i];c.globalAlpha=(1-a)*.9;
      const x=(.2+i*.2)*W;c.beginPath();c.roundRect(x-17,H-5,34,4,2);c.fill();c.restore()
    }
  }
  if(learning)drawSong(c);
  if(stream)hands.forEach((h,i)=>drawHand(h,i,t));
  drawPulse(t);for(const u of inputs)if(!u.gesture&&(!stream||!fromKeys(u)))drawInput(u,t);
  if(hover&&!inputs.length&&!stream){ring(crossX*W,crossY*H,10,1.5,'#fffd');dot(crossX*W,crossY*H,2.5,'#fff')}
  updateHint(inputs,t);
  if(running||lastStep!==-1){
    const phase=running?(ac.currentTime-origin)%cycle()/cycle()*16:-1;
    for(let i=0;i<16;i++){
      const el=$('track').children[i];el.classList.toggle('now',Math.floor(phase)===i);el.style.setProperty('--prog',clamp(phase-i));
    }
    lastStep=phase;
    if(take){
      $('status').textContent='Bar '+Math.min(4,Math.floor((ac.currentTime-take.start)*4/cycle())+1)+' / 4';
      const level=Math.max(0,...inputs.map(u=>u.v),...flashes.map(f=>ac.currentTime-f<.08?.85:0));
      const marker=$('track').children[Math.floor(phase)]?.firstChild;
      if(marker&&level)marker.style.setProperty('--h',clamp(level*110,18,96)+'%');
    }
  }
}
