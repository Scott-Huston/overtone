'use strict';
const $=id=>document.getElementById(id), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const icons={
jams:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M14.4 12a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 1 1 4.8 0M6.5 12a5.5 5.5 0 0 1 5.5-5.5M17.5 12a5.5 5.5 0 0 1-5.5 5.5',
keyboard:'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1zM6 9h.2M10 9h.2M14 9h.2M18 9h.2M6 12h.2M10 12h.2M14 12h.2M18 12h.2M8 15h8',
wave:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
music:'M9 17V5l12-3v13M9 9l12-3M9 17a3.5 2.8 0 1 1-7 0 3.5 2.8 0 0 1 7 0M21 15a3.5 2.8 0 1 1-7 0 3.5 2.8 0 0 1 7 0',
vol:'M11 4 6 8H3v8h3l5 4zM15 8q4 4 0 8m3-11q7 7 0 14',mute:'M11 4 6 8H3v8h3l5 4zM16 9l6 6m0-6-6 6',
help:'M8 8a4 4 0 1 1 6 3.4q-2 1.1-2 3.1M12 19v.1',
camera:'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM16 10l6-4v12l-6-4',
target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M22 12h-5M7 12H2M12 2v5m0 10v5',
fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
down:'M6 9l6 6 6-6',record:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
play:'M6 4v16l13-8z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',stop:'M5 5h14v14H5z',
undo:'M3 11l5-5M3 11l5 5M3 11h11q7 0 7 8',save:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
drum:'M2 12q10 4 20 0v7q-10 4-20 0zM2 12Q12 8 22 12M4 3l7 6m9-6-6 5M6 14l3 6 4-6 4 6 3-6',
close:'M5 5l14 14m0-14L5 19',mouse:'M4 3l16 7-7 2 6 7-2 2-6-7-2 7z',plus:'M4 12h16M12 4v16'};
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[n]+'" fill="'+(['play','pause','stop'].includes(n)?'currentColor':'none')+'"/>'+(n==='record'?'<circle cx="12" cy="12" r="4" fill="currentColor"/>':'')+'</svg>';
document.querySelectorAll('s-icon').forEach(el=>el.outerHTML=icon(el.getAttribute('n')));
$('logo').innerHTML=Array.from({length:12},(_,i)=>'<ellipse cx="20" cy="20" rx="8.1" ry="18" transform="rotate('+i*15+' 20 20)"/>').join('');
$('toneIcon').innerHTML=Array.from({length:6},(_,i)=>'<path d="M2 '+(22+i*2)+' Q11 '+(-13+i*6)+' 22 19 T42 '+(15-i*2)+'"/>').join('');
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',!!v);
const label=(id,t)=>{$(id).title=t;$(id).setAttribute('aria-label',t)};
let toastId;
function hideMessage(){clearTimeout(toastId);$('notice').hidden=$('toast').hidden=true}
function say(s,ms=2750){
  hideMessage();
  const el=stream?$('notice'):$('toast');
  el.textContent=s;el.hidden=false;
  toastId=setTimeout(hideMessage,ms);
}
const NAMES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const name=m=>NAMES[(Math.round(m)+120)%12]+(Math.floor(Math.round(m)/12)-1),hz=m=>440*2**((m-69)/12);
const scales={penta:['major pent.',0,2,4,7,9],mpenta:['minor pent.',0,3,5,7,10],major:['major',0,2,4,5,7,9,11],minor:['minor',0,2,3,5,7,8,10],blues:['blues',0,3,5,6,7,10],chrom:['chromatic',0,1,2,3,4,5,6,7,8,9,10,11],smooth:['continuous',0,1,2,3,4,5,6,7,8,9,10,11]};
const sounds={velvet:'Velvet keys',cloud:'Cloud pad',theremin:'Theremin',guitar:'Guitar',piano:'Piano',organ:'Organ',flute:'Flute',voice:'Voice',trumpet:'Trumpet',violin:'Violin',sax:'Tenor sax'};
const modes={fingers:['Every finger','One note per extended finger. Curl to mute.'],duet:['Two voices','One melody per hand. Make a fist to mute.'],gesture:['Finger count','Raise 1–10 fingers on camera to choose a chord. Close all fingers to mute.'],chords:['Point chords','Point at a note to play a chord rooted there.'],arp:['Arpeggio','Hold a note for a rippling pattern in time with the beat.'],classic:['Classic theremin','Right hand sets pitch, left hand controls volume.']};
// Degrees relative to A. The drums keep Z X C V. Use physical codes so
// Shift chords and punctuation keys work independently of typed characters.
const homeKeys="ASDFGHJKL;'",highKeys="QWERTYUIOP[]",lowKeys="BNM,./";
const pianoKeys=homeKeys+highKeys+lowKeys;
const punctuation={';':'Semicolon',"'":'Quote','[':'BracketLeft',']':'BracketRight',',':'Comma','.':'Period','/':'Slash'};
const keyCodes=Array.from(pianoKeys,key=>punctuation[key]||'Key'+key);
const keyDegree=k=>k<homeKeys.length+highKeys.length?k:k-pianoKeys.length;
const labelForDegree=d=>d>=-lowKeys.length&&d<homeKeys.length+highKeys.length?pianoKeys.at(d):'';
let wideKeys=true,firstDegree=0;
function keyboardView(){return !learning&&!stream&&W>=720&&matchMedia('(pointer:fine)').matches}
function degreePitch(degree){
  const intervals=scales[scale],n=intervals.length-1;
  return root+12*Math.floor(degree/n)+intervals[1+(degree%n+n)%n];
}
const instruments={keys:'piano',camera:'violin',left:'piano',right:'violin'};
const sides=['left','right'],handStyles={chords:'Chords',melody:'Melody',fingers:'Every finger',arp:'Arpeggio'};
const handParts={left:{style:'chords',level:46},right:{style:'melody',level:100}};
let separate=false;
function splitActive(){return separate&&backing()}
function cameraPart(j){return splitActive()?sides[j]:'camera'}
const sourceOf=id=>id.startsWith('f')?cameraPart(+id[1]):'keys';
function styleFor(part){return handParts[part]?.style??(splitActive()||(mode==='gesture'&&part==='keys')?'fingers':mode)}
function handName(part){return part==='left'?'Left hand':'Right hand'}
let scale='penta',root=48,width=2,mode='fingers',bpm=96,volume=.56,muted=false,reverb=.32,echo=.22,reachAmount=1,whole=false;
let notes=[],W=0,H=0,learning=false,game=null,stream=null,tracker=null;
const plucked=s=>s==='piano'||s==='guitar';
const playable=new Map(),keys=new Set(),pointers=new Map();
let space=false,centerHint='',crossX=.5,crossY=.46,hover=false;
const xAt=i=>(i+.5)/notes.length, colAt=x=>clamp(x*notes.length-.5,0,notes.length-1);
const colorStops=[[255,141,69],[255,98,92],[239,91,164],[178,116,255],[105,132,255],[76,204,251],[89,233,207]];
function rgb(x){const f=clamp(x)*5.9999,i=Math.floor(f);return colorStops[i].map((v,k)=>Math.round(v+(colorStops[i+1][k]-v)*(f-i))).join(',')}
const tint=(x,a=1)=>'rgba('+rgb(x)+','+a+')';
function layout(){
  layoutGestures();
  const wide=keyboardView()&&wideKeys;
  firstDegree=wide?-lowKeys.length:0;
  if(!learning){
    const count=wide?pianoKeys.length:width*(scales[scale].length-1)+1;
    notes=Array.from({length:count},(_,i)=>degreePitch(i+firstDegree));
    // A held physical key keeps its pitch when the camera or window changes.
    for(const u of playable.values())if(fromKeys(u)&&u.degree!=null){
      u.i=u.degree-firstDegree;u.x=clamp(xAt(u.i));
    }
  }
  $('scaleLabel').textContent=gesturesActive()?'Chord key':'Scale';
  $('scaleName').textContent=learning?'Song notes':NAMES[root%12]+' '+(gesturesActive()?chordKey(scale):scales[scale][0]);
  $('modeName').textContent=learning?'Melody':modes[stream?mode:styleFor('keys')][0];
  $('soundName').textContent=sounds[instruments.keys];
  $('camSoundName').textContent=sounds[instruments.camera];
  $('sound').hidden=!!stream&&learning;
  const split=splitActive(),tools=$('sound').parentElement;
  $('distribution').hidden=!backing();
  const chords=mode==='gesture'||mode==='chords';
  pressed('notesMode',!split&&!chords);
  pressed('chordsMode',!split&&chords);
  pressed('apart',split);
  tools.classList.toggle('independent',split);
  $('mode').hidden=split;
  $('camSound').hidden=!stream||split;
  for(const part of sides){
    const btn=$(part+'Sound'),role=handStyles[handParts[part].style],sound=sounds[instruments[part]];
    btn.hidden=!split;
    $(part+'Style').textContent=role;
    $(part+'Name').textContent=sound;
    label(btn.id,handName(part)+', '+sound+', '+role+', '+handParts[part].level+'%');
  }
  $('sourceName').textContent=stream?'Keyboard':'Keyboard instrument';
  $('sound').setAttribute('aria-label','Keyboard instrument, '+sounds[instruments.keys]);
  $('camSound').setAttribute('aria-label','Camera instrument, '+sounds[instruments.camera]);
  const plucks=sides.map((_,j)=>plucked(instruments[cameraPart(j)]));
  $('depthLabel').textContent=plucks[0]!==plucks[1]?'Depth':plucks[0]?'Reach':'Vibrato';
  $('sound').parentElement.classList.toggle('split',backing());
  $('keyboardMix').hidden=!backing();
  $('fxName').textContent=reverb&&echo?'Reverb & echo':reverb?'Reverb':echo?'Echo':'Dry';
  const dense=W/notes.length<37,thin=!wide&&W/notes.length<27;
  const showKeys=!stream&&!thin&&matchMedia('(pointer:fine)').matches;
  $('lanes').className=(dense?'dense ':'')+(wide?'wideKeys':'');
  $('lanes').innerHTML=notes.map((m,i)=>{
    const n=name(m),show=!thin||i%Math.ceil(28*notes.length/W)===0;
    const d=i+firstDegree,key=labelForDegree(d);
    const group=d<0?'low':d<homeKeys.length?'home':'high';
    const kbd=showKeys?'<kbd style="visibility:'+(key?'visible':'hidden')+'">'+key+'</kbd>':'';
    return '<div class="lane '+group+'" style="left:'+xAt(i)*100+'%;--tint:'+tint(xAt(i))+'"><span>'+(show?n.slice(0,-1)+'<i>'+n.slice(-1)+'</i>':'&nbsp;')+'</span>'+kbd+'</div>';
  }).join('');
}
