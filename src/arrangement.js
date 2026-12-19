'use strict';
// Each section spans the same four bars as a live take. The second verse
// and the last two refrains have their own phrasing over familiar changes.
const songForm=['Verse','Chorus','Verse','Chorus','Bridge','Chorus'];
const chartBook={
  pocket:{
    chorus:[
      ['Fmaj9',41,[53,57,60,64,67]],['C/E',40,[52,55,60,64]],
      ['Am7',33,[52,55,60,69]],['G6sus4',31,[50,55,60,64]]
    ],
    bridge:[
      ['Dm7',38,[50,53,57,60]],['Em7',40,[52,55,59,62]],
      ['Fmaj7',41,[53,57,60,64]],['G9sus4',31,[50,53,57,60]]
    ]
  },
  blue:{
    chorus:[
      ['B♭maj9',34,[53,57,60,62]],['C6',36,[52,55,57,60]],
      ['Dm7',38,[53,57,60,65]],['Fmaj7/A',33,[53,57,60,64]]
    ],
    bridge:[
      ['Gm9',31,[50,53,57,58]],['Dm7/F',41,[53,57,60,62]],
      ['B♭maj7',34,[53,57,58,62]],['A7sus4',33,[52,55,57,62]]
    ]
  },
  sun:{
    chorus:[
      ['Cmaj9',36,[48,55,59,62,64]],['Bm7',35,[47,54,57,62,66]],
      ['Am9',33,[45,55,59,60,64]],['D13',38,[50,54,60,64,71]]
    ],
    bridge:[
      ['Em9',40,[52,55,59,62,66]],['Bm7',35,[47,54,57,62,66]],
      ['Cmaj9',36,[48,55,59,62,64]],['D9sus4',38,[50,55,60,64,69]]
    ]
  },
  orbit:{
    chorus:[
      ['Cmaj7',36,[48,55,59,64]],['Dadd9',38,[50,57,64,66]],
      ['Em7',40,[52,59,62,67]],['Gadd9',31,[55,59,62,69]]
    ],
    bridge:[
      ['Am7',33,[45,52,55,60]],['Em/G',31,[43,52,59,64]],
      ['Cmaj9',36,[48,55,59,62,64]],['Dsus4',38,[50,57,62,67]]
    ]
  }
};
function chartFor(id,n){
  const j=jams[id],kind=songForm[n];
  if(kind==='Verse')return {chords:j.chords,low:j.low,walk:j.walk,guide:guideNotes[id]};
  const rows=chartBook[id][kind.toLowerCase()];
  return {
    chords:rows.map(r=>r[0]),low:rows.map(r=>r[1]),voicings:rows.map(r=>r[2]),
    guide:rows.map(([,m,ns])=>[m,...ns].map(x=>x%12)),
    walk:rows.map((r,i)=>i===3?(n===5?j.low[0]:chartBook[id].chorus[0][1])-1:rows[i+1][1]-1)
  };
}
// Melodies are in sixteenths. Space at the ends of phrases leaves room
// for a response, especially in the second verse and the bridge.
const hooks={
  pocket:{
    chorus:[[0,76,3],[3,79,1.6,.85],[5,81,4],[11,79,2],[14,76,1.7],[16,74,2],[19,72,5],[27,67,1.6,.80],[30,69,1.7],[32,76,3],[35,79,1.6,.86],[37,81,4],[43,79,1],[45,76,2]],
    answer:[[48,74,3],[53,72,3],[57,69,1.7],[60,67,3]],
    repeat:[[48,74,3],[51,76,2],[54,74,1],[56,72,3.5],[62,67,1.6]],
    finale:[[48,86,2.8],[51,84,4],[57,79,1.6],[59,76,1.7],[61,74,2.6]],
    verse:[[2,67,2],[5,69,1,.8],[7,72,3],[12,74,1.8],[15,76,3],[21,72,1.5,.8],[24,69,5],[37,64,2],[40,67,1.5],[43,69,2],[46,72,2],[50,74,4],[57,69,1.5],[60,72,3]],
    bridge:[[2,65,4],[8,69,3],[13,72,2],[16,71,5],[29,67,2],[32,69,6],[39,72,2],[43,76,3],[48,74,6],[58,67,1.6],[60,69,1.4],[62,72,1.7]]
  },
  blue:{
    chorus:[[.1,69,4.5],[5.1,72,2.4,.87],[8,74,6.6,1.04],[16.1,72,2.5],[19,69,2,.90],[22,67,5.1,.81],[30,65,1.68,.72],[32.1,69,4.5],[37.1,72,2.4,.91],[40,74,5.4,1.06]],
    answer:[[46,72,1.6],[48,69,5.2],[55,67,1.77,.82],[57,65,4.3,.82]],
    repeat:[[46,69,1.6,.85],[48,72,5.8],[55,69,1.9,.8],[57,65,4.5,.85]],
    finale:[[46,76,1.62,.85],[48,77,5.5,1.03],[54,76,1.58,.87],[56,72,3.72],[61,69,2.4,.76]],
    verse:[[4.2,57,1.1,.76],[6,60,1.78,.85],[8,62,4.5],[13,65,1.9],[15,67,2.6],[18,69,4.3,.87],[24,65,2.1,.78],[34,60,1.4,.79],[36,65,5.45],[43,67,1.78,.78],[45,69,2.67],[48,67,3.84,.9],[54,64,2.6,.84],[58,60,2.76,.76]],
    bridge:[[7,62,4.9,.85],[14,60,1.67,.77],[16,57,5.3,.78],[31,57,1,.67],[32,62,4.7],[38,65,2.6,.9],[42,69,3.7],[48,67,6.9,.84],[58,62,2,.72],[61,65,2.8,.83]]
  },
  sun:{
    chorus:[[0,76,2.6],[3,79,1.8,.84],[6,81,4.8],[12,79,2.2,.87],[15,78,3.5],[20,74,2.2],[23,71,3.8,.88],[29,74,1.7,.8],[32,76,2.6],[35,79,1.8,.84],[38,81,5],[44,79,2.1,.87]],
    answer:[[47,78,2.7],[51,76,2.7],[55,74,4.1],[62,69,1.6,.78]],
    repeat:[[47,74,2.5],[51,76,2.3],[54,78,2.8,.91],[58,81,3.6]],
    finale:[[47,83,3.1],[51,81,2.8],[55,78,2.5],[58,76,1.5,.87],[60,74,3.3]],
    verse:[[2,71,1.9],[5,74,2.65],[8,76,3.8],[14,79,2.6],[18,78,2.5,.86],[21,74,1.8],[23,71,3.8],[31,69,3.7],[36,71,2.65,.84],[39,72,2.7],[42,76,2.68],[47,74,3.6],[54,69,3],[59,66,2.6,.84]],
    bridge:[[4,67,3.5],[9,71,2.8],[13,74,2.67],[16,78,5.5],[24,74,2.4,.81],[27,71,3.6],[34,72,3.5],[39,76,3.7],[45,79,2.6],[48,76,5.74],[55,74,3.51]]
  },
  orbit:{
    chorus:[[.08,76,3.6],[4,79,1.73,.85],[6,83,5.4],[12,79,3.5,.88],[16,81,6.6],[24,76,3.6,.89],[28,74,3.5],[32,76,3.6],[36,79,1.7,.83],[38,83,5.5],[44,79,3.5,.88]],
    answer:[[48,81,6.7],[56,79,3.5,.93],[60,74,3.6,.8]],
    repeat:[[48,74,5.6],[54,79,3.25,.9],[58,81,5.5]],
    finale:[[48,86,5.5],[54,83,3.5,.91],[58,79,1.75,.83],[60,76,3.6]],
    verse:[[.05,71,5.4],[6,74,1.78,.85],[8,76,6.65],[16,79,5.8],[22,76,1.8,.88],[24,74,2.4],[27,71,3.6,.82],[34,69,3.6],[38,71,5.5],[44,67,3.54,.83],[48,69,6.7],[56,74,5.45]],
    bridge:[[.12,69,11.4,.83],[14,71,1.75,.75],[16,67,10.7,.83],[30,71,1.7,.78],[32,72,7.5],[40,76,6.5,.87],[48,74,8.62],[58,69,1.65,.85],[60,71,3.5,.9]]
  }
};
// The chorus opens up the register. In the bridge the instruments take
// turns, and the rhythm section builds back up in the fourth bar.
function playChanges(id,n,part,strum,melody){
  const isBridge=n===4,last=n===5,ns=chartFor(id,n).voicings;
  const b=hooks[id],hook=isBridge?b.bridge:[...b.chorus,...(last?b.finale:n===3?b.repeat:b.answer)];
  if(id==='pocket'){
    const pad=part('cloud','Pad'),keys=part('velvet','Chords');
    ns.forEach((ch,i)=>{
      const t=i*16;
      if(!isBridge||i>=2)strum(pad,ch.slice(-3).map(m=>m+(m<60?12:0)),t+.05,14.6,last?.231:.188);
      if(isBridge){
        ch.forEach((m,k)=>keys(m,t+2*k,7,.315-k*.022));
        keys(ch[2]+12,t+10,4.9,.215);
      }else{
        strum(keys,ch,t,3.7,.328);
        strum(keys,ch.slice(1),t+5.13,1.4,.238);
        strum(keys,ch,t+8,3.43,.301);
        if((i+n)%2||last)strum(keys,ch.slice(1),t+11.11,1.6,.25);
        keys(ch[1]+12,t+14,1.9,.236);
      }
    });
    melody('guitar',hook,isBridge?.357:.453,.1);
  }
  if(id==='blue'){
    const keys=part('velvet','Chords'),g=part('guitar','Answer');
    ns.forEach((ch,i)=>{
      const t=i*16;
      if(isBridge){
        strum(keys,ch,t+.07,11.8,.21,.14);
        [0,1,3,2,1].forEach((k,j)=>g(ch[k]+(k===0?0:12),t+[0,3.05,6,10,12][j],4,.291));
      }else{
        strum(keys,ch,t,5.7,.303);
        strum(keys,ch.slice(1),t+7.09,1.74,.217);
        strum(keys,[ch[1],ch[2],ch[3],ch[0]+12],t+10.08,4.75,.258);
        g(ch[0],t+.21,5,.317);g(ch[2],t+3.15,2.77,.236);
        if(i%2||n>1)strum(g,ch.slice(1),t+6,2.51,.218,.12);
        g(ch[1]+12,t+12.12,2.5,.244);
        g(ch[2]+12,t+14.09,1.74,.224);
      }
    });
    melody('sax',hook,isBridge?.333:.358,.017);
  }
  if(id==='sun'){
    const g=part('guitar','Rhythm'),p=part('piano','Fills');
    ns.forEach((ch,i)=>{
      const t=i*16;
      if(isBridge){
        [0,1,2,3,4,2].forEach((k,j)=>g(ch[k],t+[0,3,6,8,11,14][j],4.2,.31));
        strum(p,ch.slice(1),t+(i%2?5:0),6,.187,.115);
      }else{
        g(ch[0],t,4.2,.388);g(ch[0]+7,t+8,4.7,.334);
        for(const k of i%2?[1,4,7,10,14]:[0,3,6,9,12])strum(g,ch.slice(1),t+k+.04,1.65,k%2?.217:.273,.044);
        strum(p,ch.slice(1,4),t+2.06,3.56,.253);
        strum(p,[ch[2],ch[4],ch[1]+12],t+8.04,2.4,.239);
        [4,3,2].forEach((k,j)=>p(ch[k]+(last?12:0),t+11+j*2,1.95,n===1?.178:.228));
      }
    });
    melody('flute',hook,isBridge?.385:.437);
  }
  if(id==='orbit'){
    const pad=part('cloud','Strings'),p=part('piano','Pulse');
    ns.forEach((ch,i)=>{
      const t=i*16;
      strum(pad,ch,t,14.85,isBridge?.183:.267,.023);
      if(isBridge){
        [1,2,3].forEach((k,j)=>p(ch[k],t+j*4,5.5,.256));
        if(i>=2)[1,2,3,2].forEach((k,j)=>p(ch[k]+12,t+8+j*2,1.9,.223));
      }else{
        for(const k of [2,6,10,14])strum(p,ch.slice(1),t+k,1.41,.271,.018);
        const up=n===3?[1,0,1,2]:[0,2,1,2];
        up.forEach((k,j)=>p(ch[k]+12,t+j*4,2.18,.301));
        if(last)[7,15].forEach(k=>p(ch[2]+12,t+k,1,.25));
      }
    });
    melody('violin',hook,isBridge?.342:.41);
  }
}
function attachScore(){
  if(jamId==='mine')return;
  const parts=songForm.map((_,n)=>n===0?layers:arrange(jamId,n));
  for(const l of layers)if(l.role){
    l.sections=parts.map(seq=>seq.find(p=>p.role===l.role)?.events||l.events);
  }
}
const notesFor=(l,n)=>l.sections?.[n]||l.events;
// Only embellish the built-in drum patterns. A custom step sequence always
// plays literally, including any rests the player made.
function bandHit(i,k,n){
  const j=k%16,bar=k>>4;
  if(n===4&&bar<3){
    if(jamId==='orbit'&&bar<2)return i===2&&j%8===2?.45:0;
    if(i===0&&j>0||i===1||i===2&&j%4!==2||i===3&&bar===0)return 0;
  }
  if(bar===3&&k>=60){
    if(n===4&&i===1)return [.56,.69,.82,.98][j-12];
    if(n===2&&j>=14)return 0;
    if(n===3&&k>60)return 0;
    if(n===5&&i===1&&j>=14)return j===14?.66:.87;
    if(n===0&&i===1&&j===15)return .58;
  }
  if(songForm[n]==='Chorus'){
    if(i===0&&(jamId==='pocket'&&j===8||jamId==='blue'&&j===6))return .83;
    if(i===1&&jamId==='blue'&&(j===4||j===12))return .72;
    if(i===2&&j%4===3&&(n===5||jamId==='orbit'))return .44;
    if(i===3&&jamId==='sun'&&j===15)return .59;
  }
  return null;
}
