'use strict';
const CHORDS=[['',[0,4,7]],['m',[0,3,7]],['dim',[0,3,6]],['aug',[0,4,8]],['sus2',[0,2,7]],['sus4',[0,5,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['m7♭5',[0,3,6,10]],['6',[0,4,7,9]],['m6',[0,3,7,9]],['add9',[0,2,4,7]],['5',[0,7]]];
function chordName(ms){const pcs=[...new Set(ms.map(m=>((Math.round(m)%12)+12)%12))].sort((a,b)=>a-b);if(pcs.length<2)return null;
  for(const r of pcs){const set=pcs.map(p=>(p-r+12)%12).sort((a,b)=>a-b).join();for(const [n,iv] of CHORDS)if(iv.join()===set)return NAMES[r]+n}return null}
const SONGS=[
 {n:'Ode to Joy',bpm:100,s:'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2'},
 {n:'Twinkle Twinkle',bpm:100,s:'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2'},
 {n:'Mary Had a Little Lamb',bpm:110,s:'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4'},
 {n:'Frère Jacques',bpm:110,s:'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2'},
 {n:'Jingle Bells',bpm:150,s:'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 E4 D4 D4 E4 D4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4 F4 F4 E4 E4 E4:.5 E4:.5 G4 G4 F4 D4 C4:4'},
 {n:'Silent Night',bpm:100,s:'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:6'},
 {n:'Greensleeves',bpm:120,s:'A3 C4:2 D4 E4:1.5 F4:.5 E4 D4:2 B3 G3:1.5 A3:.5 B3 C4:2 A3 A3:1.5 G#3:.5 A3 B3:2 G#3 E3:2 A3 C4:2 D4 E4:1.5 F4:.5 E4 D4:2 B3 G3:1.5 A3:.5 B3 C4:1.5 B3:.5 A3 G#3:1.5 F#3:.5 G#3 A3:3'},
 {n:'Amazing Grace',bpm:90,s:'G3 C4:2 E4:.5 C4:.5 E4:2 D4 C4:2 A3 G3:2 G3 C4:2 E4:.5 C4:.5 E4:2 D4 G4:5 E4 G4:1.5 E4:.5 G4:.5 E4:.5 C4:2 G3 A3:1.5 C4:.5 C4:.5 A3:.5 G3:2 G3 C4:2 E4:.5 C4:.5 E4:2 D4 C4:5'},
 {n:'Für Elise',bpm:70,s:'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4 R:.5 C4:.5 E4:.5 A4:.5 B4 R:.5 E4:.5 G#4:.5 B4:.5 C5 R:.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4 R:.5 C4:.5 E4:.5 A4:.5 B4 R:.5 E4:.5 C5:.5 B4:.5 A4:2'},
 {n:'Hall of the Mountain King',bpm:120,s:'A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4 D#4:.5 B3:.5 D#4 D4:.5 A#3:.5 D4 A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 G4:.5 E4:.5 C4:.5 E4:.5 G4:2 A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4 D#4:.5 B3:.5 D#4 D4:.5 A#3:.5 D4 A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 G4:.5 E4:.5 C4:.5 E4:.5 A4:2'}
];
const midiOf=s=>{const x=s.match(/^([A-G])(#|b)?(\d)$/);return 12*(+x[3]+1)+{C:0,D:2,E:4,F:5,G:7,A:9,B:11}[x[1]]+(x[2]==='#'?1:x[2]==='b'?-1:0)};
const parseSong=S=>{let b=0;const spb=60/S.bpm;return S.s.trim().split(/\s+/).map(tk=>{const [p,d]=tk.split(':'),dur=d?+d:1,st=b;b+=dur;return p==='R'?null:{p:midiOf(p),t0:st*spb,t1:(st+dur)*spb-.04,got:0}}).filter(Boolean)};
const difficulty=()=> $('diff').value;
$('song').innerHTML=SONGS.map((s,i)=>'<option value="'+i+'">'+s.n+'</option>').join('');
function bestKey(){return 'overtone-1-'+$('song').value+'-'+difficulty()}
function showBest(){
  let best=0;try{best=Number(localStorage.getItem(bestKey()))}catch{}
  $('score').textContent=best?'Best '+best+'%':'';
}
function chooseSong(){
  quiet();const melody=parseSong(SONGS[+$('song').value]);notes=[...new Set(melody.map(n=>n.p))].sort((a,b)=>a-b);
  layout();showBest();
}
function setTab(go){
  if(go===learning)return;
  endSong(true);quiet();pauseLoop();learning=go;
  if(stream&&separate)hands=[newHand(),newHand()];
  pressed('learn',go);pressed('free',!go);
  $('loop').hidden=go;$('songbar').hidden=!go;
  $('jams').hidden=go;
  $('scale').disabled=$('mode').disabled=go;
  if(go)chooseSong();else layout();
}
$('learn').onclick=()=>setTab(true);$('free').onclick=()=>setTab(false);
$('song').onchange=chooseSong;$('diff').onchange=showBest;
function startSong(){
  if(game){endSong(true);return}
  ensure();quiet();
  const tune=SONGS[+$('song').value],speed={easy:.74,normal:1,hard:1.12}[difficulty()];
  const sequence=parseSong(tune).map(n=>({...n,a:n.t0/speed+3,b:n.t1/speed+3,i:notes.indexOf(n.p)}));
  game={sequence,window:{easy:.34,normal:.215,hard:.138}[difficulty()],start:ac.currentTime,total:0,points:0,streak:0,best:0,used:new Set(),t:0};
  $('score').textContent='Get ready';$('start').textContent='Stop song';$('song').disabled=$('diff').disabled=true;
}
function endSong(abort){
  if(!game)return;
  if(!abort){
    const result=Math.round(game.points*100/game.sequence.length);
    say(result+'%  ·  Best streak '+game.best,5000);
    try{if(result>Number(localStorage.getItem(bestKey())))localStorage.setItem(bestKey(),result)}catch{}
    $('score').textContent=result+'%';
  }else showBest();
  game=null;$('start').textContent='Start song';$('song').disabled=$('diff').disabled=false;
}
$('start').onclick=startSong;
function gameTick(){
  if(!game)return;
  const g=game,t=ac.currentTime-g.start,players=[...playable.values()];
  for(const n of g.sequence){
    if(n.done)continue;
    const w=Math.min(g.window,Math.max(.11,(n.b-n.a)*.64));
    if(t<n.a-w)break;
    if(!n.played&&t>=n.a-.036){
      n.played=true;if($('guide').checked&&t<n.b){
        const at=Math.max(ac.currentTime,g.start+n.a);
        tone(bus,{s:'piano',v:.225,m:n.p,r:.25},at).end(at+.22);
      }
    }
    if(t>=n.a-w&&t<=n.a+w&&!n.hit&&players.length===1){
      const u=players[0],moment=u.strikeId;
      if(u.m===n.p&&Math.abs(u.songTime-n.a)<=w+.001&&!g.used.has(moment)){
        n.hit=true;g.used.add(moment);burst(xAt(n.i),hitY()/H,1);
      }
    }
    if(n.hit&&players.length===1&&players[0].m===n.p)n.got+=Math.max(0,Math.min(t,n.b)-Math.max(g.t,n.a));
    if(t>=n.b){
      n.done=true;g.total++;
      const ratio=clamp(n.got/(n.b-n.a));
      g.points+=n.hit?.68+.32*Math.min(1,ratio*1.55):0;
      g.streak=n.hit?g.streak+1:0;g.best=Math.max(g.best,g.streak);
      $('score').textContent=Math.round(g.points/g.total*100)+'% · '+g.streak+' streak';
    }
  }
  g.t=t;if(t>g.sequence.at(-1).b+.55)endSong(false);
}
function hitY(){if(stream)return learning?H*.83:H-5;return H-(matchMedia('(pointer:fine)').matches?102:75)}
function drawSong(c){
  const bottom=hitY(),look=2.45;
  c.fillStyle='#ff987f';c.fillRect(0,bottom-1,W,2);
  if(!game)return;
  c.save();c.beginPath();c.rect(0,0,W,bottom+12);c.clip();
  for(const n of game.sequence){
    const dt=n.a-game.t;if(dt>look)break;
    if(n.b<game.t-.12)continue;
    const x=xAt(n.i)*W,w=Math.min(74,W/notes.length*.64),y=bottom*(1-dt/look),h=Math.max(14,bottom*(n.b-n.a)/look-4);
    c.fillStyle=n.hit?'#80edd2':dt<=0?'#ffa38d':tint(x/W);
    c.beginPath();c.roundRect(x-w/2,y-h,w,h,Math.min(9,w/3));c.fill();
    c.fillStyle='#121219';c.font='600 13px system-ui';c.textAlign='center';c.fillText(name(n.p),x,y-Math.min(h/2-4,11),w-4);
  }
  c.restore();
}
