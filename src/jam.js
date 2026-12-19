'use strict';
// The band plays the same note events as a recorded take. Times in these
// arrangements are sixteenths, with little offsets for picking and swing.
const jams={
  mine:{title:'My loop',feel:'Free play',color:'#b7b7c5'},
  pocket:{title:'Pocket',feel:'Soul',color:'#ff9879',tempo:96,root:48,scale:'penta',kit:'pocket',level:.52,
    chords:['C','Am7','Dm9','G6sus4'],low:[36,33,38,31],walk:[35,36,33,35]},
  blue:{title:'Blue hour',feel:'Half time',color:'#aa9bff',tempo:78,root:50,scale:'mpenta',kit:'midnight',level:.48,
    chords:['Dm9','B♭maj7','Fmaj9','C6/9'],low:[38,34,41,36],walk:[36,40,38,37]},
  sun:{title:'Sunroom',feel:'Bossa',color:'#ffca70',tempo:110,root:55,scale:'penta',kit:'latin',level:.41,
    chords:['Gmaj9','Em9','Am9','D13'],low:[31,40,33,38],walk:[42,35,36,33]},
  orbit:{title:'Orbit',feel:'House',color:'#6bdec8',tempo:122,root:52,scale:'mpenta',kit:'house',level:.61,
    chords:['Em7','Cmaj7','Gadd9','D6sus4'],low:[40,36,31,38],walk:[38,35,36,38]}
};
let jamId='mine';
// Stable landing notes per bar. Intersect them with the player's scale.
const guideNotes={
  pocket:[[0,4,7],[9,0,4],[2,5,9],[7,0,2]],
  blue:[[2,5,9],[10,2,5],[5,9,0],[0,4,7]],
  sun:[[7,11,2],[4,7,11],[9,0,4],[2,6,9]],
  orbit:[[4,7,11],[0,4,7],[7,11,2],[2,7,9]]
};
function chordGuide(){
  const on=jamId!=='mine';
  const track=$('track');
  track.classList.toggle('withChords',on);
  $('chordLine')?.remove();
  if(on)track.insertAdjacentHTML('beforeend','<div id="chordLine">'+jams[jamId].chords.map(n=>'<span>'+n+'</span>').join('')+'</div>');
  $('subbrand').textContent=jamId==='mine'?'Hand theremin':jams[jamId].title;
  label('jams',jams[jamId].title+' · Jams and layer mixer');
  $('status').classList.toggle('hasParts',!!layers.length);
  $('status').classList.toggle('sectionBadge',on&&!take&&!armed);
  if(on)syncForm(true);
  else label('status','Open the layer mixer');
}
function bandBass(b,k,t,n){
  const j=charts[n],bar=Math.floor(k/16),step=k%16,m=j.low[bar];
  const notes={
    pocket:[[0,0,3.5,1],[7,7,1.4,.68],[10,12,2.2,.69],[14,null,1,.61]],
    blue:[[0,0,5.7,1],[7,7,1.5,.64],[11,12,2,.75],[14,null,1.4,.6]],
    sun:[[0,0,4.8,.95],[6,0,1,.53],[8,m>36?-5:7,4.7,.82],[14,null,1,.6]],
    orbit:[[2,0,1.6,1],[6,0,1.3,.86],[10,0,1.7,.98],[14,12,1.1,.69]]
  }[jamId];
  let line=notes;
  if(n===4)line=bar<3?[[0,0,7,.85],[10,7,3.7,.55]]:[[0,0,3,1],[6,7,2,.64],[8,12,1.5,.71],[11,7,2,.57]];
  else if(n===2)line=notes.slice(0,bar===3?2:3);
  else if(n!==0){
    if(jamId==='orbit')line=[[0,0,1.2,.69],[2,12,1.5,.81],[6,0,1.1,.92],[10,0,1.6,1],[14,7,1.1,.77]];
    if(jamId==='blue')line=[[0,0,3.6,1],[6,7,1.5,.74],[8,12,2.45,.8],[11,7,1.5,.69],[14,null,1.1,.56]];
    if(jamId==='pocket')line=[[0,0,3,1],[5,7,1.1,.66],[7,12,1,.81],[10,0,2.2,.94],[14,null,1,.63]];
  }
  const hit=line.find(h=>h[0]===step);
  if(hit)drumHit(b,4,t,hit[3],false,hit[1]===null?j.walk[bar]:m+hit[1],hit[2]*15/bpm);
}
function arrange(id,n=0){
  const parts=[],unit=15/bpm;
  function part(s,role){
    const events=[];
    parts.push({role,events,offset:0,voices:new Map()});
    return (m,step,length,v,vib=.25)=>{
      const id='band'+events.length,x=clamp((m-root+2)/28,.035,.965),y=.81-v;
      events.push({id,op:'start',s,m,v,r:.46,vib,x,y,t:step*unit},{id,op:'end',t:Math.min(63.997,step+length)*unit});
    };
  }
  function strum(play,ns,t,len,v,spread=.075){
    ns.forEach((m,i)=>play(m,t+spread*i,len,v*(i===0?.91:i===ns.length-1?1:.86)));
  }
  function melody(s,line,volume,swing=0){
    const play=part(s,'Lead');
    if(n===2)line=hooks[id].verse;
    for(const [t,m,d,v=1] of line)play(m,t+(t%2?swing:0),d,volume*v,d>=3?(s==='sax'?.34:.53):.16);
  }
  if(n!==0&&n!==2)playChanges(id,n,part,strum,melody);
  else if(id==='pocket'){
    const strings=part('cloud','Pad'),keys=part('velvet','Chords');
    [[48,55,64],[45,52,60,67],[50,57,60,65],[43,52,60,62]].forEach((chord,i)=>{
      const a=i*16;
      if(n===0||i%2)strum(strings,chord.slice(0,3).map(m=>m+12),a+.05,12,.129,.05);
      if(n===2)[2,1,2].forEach((k,j)=>keys(chord[k]+12,a+5.11+2*j,2.25,.211));
      strum(keys,i===2?[50,57,60,64,65]:chord,a,5.2,.32,.09);
      strum(keys,chord.slice(1),a+7.12,2.6,.25);
      if(i%2===0)strum(keys,chord,a+12,2.1,.19);
    });
    melody('guitar',[[2,67,2],[5,69,1,.87],[7,72,3],[11,76,2],[14,74,1,.82],[16,72,4],[22,69,1],[24,67,3],[30,64,2,.85],[34,62,2],[37,64,1],[39,67,2],[42,69,1,.83],[45,72,3],[50,69,2],[53,67,2,.92],[55,64,2],[58,62,1,.82],[60,60,3]],.43,.105);
  }
  else if(id==='blue'){
    const keys=part('velvet','Chords'),guitar=part('guitar','Answer');
    [[50,57,60,64,65],[46,53,57,62],[53,57,60,64,67],[48,55,57,62,64]].forEach((chord,i)=>{
      const a=i*16;
      strum(keys,chord,a+(n===2?.42:.09),i%2?8.1:6.9,.285,.045);
      strum(keys,chord.slice(1),a+(i%2?11.14:10.1),2.9,.21,.09);
    });
    for(const [t,m] of n===2?[[0,50],[2,57],[6,64],[12,60],[17,53],[24,57],[27,62],[29,65],[31,69],[40,60],[44,64],[49,55],[54,60],[57,64],[62,67]]:[[1,69],[3.1,72],[11,64],[15,65],[23,62],[25.1,65],[27,69],[30,72],[35,69],[39,64],[45,67],[47,69],[55,64],[57,62],[59,60],[62,55]])guitar(m,t,3.6,.26);
    melody('sax',[[4.2,57,1.1,.76],[6,60,1.78,.85],[8,62,5.45],[14.09,65,1.6,.91],[16.1,64,1.75,.75],[18.1,62,4.6,.81],[31,60,.86,.68],[32.09,65,4.5],[37.1,67,1.23,.77],[39,69,5.68,1.06],[46,67,1.72,.89],[48.15,64,2.1,.88],[51.09,62,1.24,.86],[53,60,4.78,.82]],.36,.02);
  }
  else if(id==='sun'){
    const g=part('guitar','Rhythm'),p=part('piano','Fills');
    [[55,59,62,66,69],[52,55,59,62,66],[57,60,64,67,71],[50,54,60,64,71]].forEach((chord,i)=>{
      const a=i*16;
      g(chord[0],a,5.9,.44);g(chord[0]+(i===2?-5:7),a+8,4.45,.36);
      for(const t of n===2?[0,3,7,10,14]:i%2?[2,5,9,12,15]:[0,3,6,10,12])strum(g,chord.slice(1),a+t+.04,t===15?.68:t===12?2.6:1.53,t%2?.245:.28,.055);
      if(i%2)strum(p,chord.slice(1,4),a+6,3.5,.22);
      else strum(p,chord.slice(1,4),a+.2,5.5,.205);
    });
    for(const [t,m] of [[11,71],[13,69],[14,66],[15,62],[23,67],[26,66],[28,62],[41,71],[43,72],[45,76],[46,74],[56,69],[58,66],[60,64],[62,62]])p(m,t+.1,2.2,.236);
    melody('flute',[[1.95,71,2],[5,74,2.75],[8,76,3.8,1.05],[15,74,1.82,.84],[17,71,2.45],[20,69,1.7,.8],[22,67,4.25,.92],[30,64,1.8,.76],[32,69,2.45],[35,71,1.7,.83],[37,72,4.75],[47,76,2],[49,74,2.5],[52,71,1.75,.85],[54,69,5,.95]],.436);
  }
  else if(id==='orbit'){
    const pad=part('cloud','Strings'),p=part('piano','Pulse');
    [[52,59,62,67],[48,55,59,64],[43,50,57,59],[50,57,59,67]].forEach((chord,i)=>{
      const a=i*16;
      strum(pad,chord,a,14.4,.235,.03);
      (n===2?[0,2,1,3,2,1,2,1]:[0,1,2,3,1,2,3,2]).forEach((idx,n)=>p(chord[idx]+(n===6&&i%2?12:0),a+n*2,1.66,n%2?.32:.234));
    });
    melody('violin',[[.1,71,5],[6,74,1.74,.85],[8,76,6.8],[16,79,4.9],[22,76,2.6,.9],[25,74,4.72,.81],[32,71,4.78],[38,69,1.82,.82],[40,67,5.67,.9],[46,69,1.82,.81],[48,74,6.76],[56,71,2.4,.85],[60,69,3.4,.89]],.416);
  }
  for(const l of parts)l.events.sort((a,b)=>a.t-b.t);
  return parts;
}
