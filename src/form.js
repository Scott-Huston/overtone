'use strict';
// The audio clock runs in four-bar turns. Commit the next turn just before
// its first beat so notes, bass and fills agree even on a late button tap.
// The display always follows audible time, independent of that lookahead.
let charts=[],route=[0],pendingPart=null,repeatPart=false;
function prepareSong(){
  route=[0];pendingPart=null;repeatPart=false;
  charts=jamId==='mine'?[]:songForm.map((_,i)=>chartFor(jamId,i));
  attachScore();
}
function turnAt(t){return Math.max(0,Math.floor((t-origin)/cycle()))}
function playingSection(){
  if(jamId==='mine')return 0;
  return route[running?turnAt(ac.currentTime):0]??route.at(-1);
}
function nextSection(){
  return pendingPart??(repeatPart?route.at(-1):(route.at(-1)+1)%songForm.length);
}
function commitSong(turn){
  if(jamId==='mine')return;
  while(route.length<=turn){
    route.push(nextSection());pendingPart=null;
  }
}
function rewindSong(){
  const start=repeatPart?playingSection():0;
  route=[start];pendingPart=null;
}
function exportOrder(){
  if(jamId==='mine')return [0];
  return repeatPart?[playingSection()]:songForm.map((_,i)=>i);
}
function exportLabel(){
  const order=exportOrder(),n=order.length;
  $('save').disabled=!!take||armed||saving||(!layers.some(l=>order.some(i=>layerLevel(l,i)))&&!(beat&&kitVolume));
  label('save',n===1?'Save four bars as WAV':'Save the full '+(n*4)+'-bar jam as WAV');
}
icons.repeat='M4 10V8a3 3 0 0 1 3-3h13m-3-3 3 3-3 3M20 14v2a3 3 0 0 1-3 3H4m3-3-3 3 3 3';
function sectionStrip(){
  if(!charts.length)return '';
  return '<div class="songParts"><div id="partButtons" role="group" aria-label="Song sections">'+
    songForm.map((title,n)=>'<button data-section="'+n+'" title="'+(running?'Queue ':'Start at ')+title+' · bars '+(4*n+1)+'–'+(4*n+4)+'">'+title+'</button>').join('')+
    '</div><div class="formLine"><small id="formHint"></small><button id="repeatPart" title="Repeat the current four bars">'+icon('repeat')+'Loop section</button></div></div>';
}
function bindForm(){
  if(!$('partButtons'))return;
  $('repeatPart').onclick=()=>{
    repeatPart=!repeatPart;
    updateTransport();
  };
  for(const btn of $('partButtons').children)btn.onclick=()=>{
    const chosen=+btn.dataset.section;
    if(!running)route=[chosen];
    else pendingPart=chosen===pendingPart||chosen===playingSection()?null:chosen;
    updateTransport();
  };
  syncForm(true);
}
function syncForm(force=false){
  if(!charts.length)return;
  const current=playingSection(),next=running?route[turnAt(ac.currentTime)+1]??nextSection():nextSection();
  const line=$('chordLine'),stripEl=$('partButtons');
  const key=[current,next,pendingPart,repeatPart,running].join('.');
  const phase=running?(ac.currentTime-origin)/cycle()%1:0;
  if(stripEl)stripEl.style.setProperty('--progress',phase*100+'%');
  if(!force&&line?.dataset.state===key&&(!stripEl||stripEl.dataset.state===key))return;
  exportLabel();
  if(line){
    line.dataset.state=key;
    charts[current].chords.forEach((ch,i)=>line.children[i].textContent=ch);
  }
  const now=songForm[current],queued=songForm[next],same=repeatPart&&current===next;
  if(!take&&!armed){
    $('status').innerHTML='<b>'+now+'</b><small>'+(same?'↻ Loop':'→ '+queued)+'</small>';
    label('status',now+(same?' looping':', next '+queued)+' · Open Jams and layer mixer');
  }
  if(!stripEl)return;
  stripEl.dataset.state=key;
  pressed('repeatPart',repeatPart);
  [...stripEl.children].forEach((el,i)=>{
    el.setAttribute('aria-pressed',i===current);
    el.classList.toggle('queued',i===pendingPart);
  });
  $('formHint').textContent=!running?'Choose a starting section':pendingPart!=null?'Up next · '+songForm[pendingPart]:same?'Repeating bars '+(current*4+1)+'–'+(current*4+4):'Tap a section to play it next';
  opts.querySelectorAll('.channel').forEach((el,i)=>{
    const l=layers[i];
    if(!l)return;
    el.classList.toggle('waiting',!!l.only&&l.only!==now);
    if(l.sections)el.querySelector('.scoreStrip').outerHTML=strip(l,current);
  });
}
function partLabel(l,i,role){
  if(!l||l.role||!charts.length)return '<small>'+role+'</small>';
  return '<select class="partScope" data-scope="'+i+'" aria-label="Play '+role+' during">'+
    ['','Verse','Chorus','Bridge'].map(s=>'<option value="'+s+'" '+(s===l.only?'selected':'')+'>'+(s||'All sections')+'</option>').join('')+'</select>';
}
