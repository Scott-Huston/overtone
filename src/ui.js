'use strict';
const panel=$('panel'),opts=$('options');
panel.addEventListener('close',()=>{if(!panel.open){panel.classList.remove('drums','leftPart','rightPart','mixer');opts.innerHTML=''}});
function panelOpen(title,html){
  $('panelTitle').textContent=title;opts.innerHTML=html;
  if(!panel.open)panel.showModal();
  opts.querySelectorAll('input[type=range]').forEach(fill);
}
function fill(el){el.style.setProperty('--val',(el.value-el.min)/(el.max-el.min)*100+'%')}
$('close').onclick=()=>panel.close();
panel.addEventListener('click',e=>{const r=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()});
function choices(obj,selected,onSelect,grid){
  const html=Object.entries(obj).map(([id,o])=>{
    const [title,sub]=Array.isArray(o)?o:[o];
    return '<button data-id="'+id+'" class="choice" aria-pressed="'+(selected===id)+'">'+title+(sub?'<small>'+sub+'</small>':'')+'</button>';
  }).join('');
  opts.insertAdjacentHTML('beforeend',grid?'<div class="grid">'+html+'</div>':html);
  opts.querySelectorAll('.choice').forEach(el=>el.onclick=()=>onSelect(el.dataset.id));
}
function slider(id,title,val,min=0,max=100,suffix='%'){
  return '<label for="'+id+'"><span>'+title+' <small id="'+id+'Out">'+val+suffix+'</small></span><input type="range" value="'+val+'" min="'+min+'" max="'+max+'" id="'+id+'"></label>';
}
function wire(id,update,suffix='%'){
  $(id).oninput=()=>{const el=$(id);fill(el);$(id+'Out').textContent=el.value+suffix;update(+el.value)};
}
function selectBox(id,title,labels,value){
  return '<label>'+title+'<select id="'+id+'">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(String(value)===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
}
// Changing camera modes should leave held keys and the backing track alone.
function setCameraMode(next){
  if(!backing()||next===(separate?'split':mode))return;
  releaseHands();hands=[newHand(),newHand()];
  separate=next==='split';
  if(!separate)mode=next;
  hideMessage();layout();
  if(separate)say('Left and right hands have separate sounds and styles.',2000);
}
$('notesMode').onclick=()=>setCameraMode('fingers');
$('chordsMode').onclick=()=>setCameraMode('gesture');
$('apart').onclick=()=>setCameraMode('split');
icons.swap='M3 7h17m-5-5 5 5-5 5m6 5H4m5-5-5 5 5 5';
function handPanel(part){
  const settings=handParts[part];
  panelOpen(handName(part),'<div class="handSettings">'+selectBox('handStyle','Play style',handStyles,settings.style)+
    slider('handLevel','Level',settings.level)+'</div>');
  panel.classList.add(part+'Part');
  const explain=()=>{
    const violin=instruments[part]==='violin'&&slides==='auto'&&['melody','fingers'].includes(settings.style);
    const gesture=violin?'Move quickly for a new bow, slowly for a slide, and closer for vibrato.':plucked(instruments[part])?'Push forward to strike again.':'Move closer for vibrato.';
    const intro={melody:'Point to play a single note.',chords:'Point to play a chord in your scale.',arp:'Point and hold for a repeating pattern.',fingers:'Each extended finger plays a note.'};
    $('handTip').textContent=intro[settings.style]+' '+gesture+' Make a fist to mute.';
  };
  choices(sounds,instruments[part],s=>{
    ensure();chooseInstrument(part,s);layout();panel.close();
    if(!take&&![...playable.values()].some(u=>u.part===part)){
      const t=ac.currentTime;
      tone(bus,{s,m:notes[Math.floor(notes.length*(part==='left'?.26:.7))],r:.34,v:.43*settings.level/100,vib:.22},t).end(t+.44);
    }
  },true);
  opts.insertAdjacentHTML('beforeend','<p id="handTip"></p><div class="handActions"><button type="button" class="ghost" id="swapParts">'+icon('swap')+'Swap parts</button><button class="action" id="done">Done</button></div>');
  explain();
  $('handStyle').onchange=()=>{
    releaseHands(part);settings.style=$('handStyle').value;layout();explain();
  };
  wire('handLevel',v=>{settings.level=v;updatePartMix(part);layout()});
  $('swapParts').onclick=()=>{
    releaseHands();
    [instruments.left,instruments.right]=[instruments.right,instruments.left];
    [handParts.left,handParts.right]=[handParts.right,handParts.left];
    layout();panel.close();say('Left · '+sounds[instruments.left]+'    Right · '+sounds[instruments.right]);
  };
  $('done').onclick=()=>panel.close();
}
for(const part of sides)$(part+'Sound').onclick=()=>handPanel(part);

function instrumentPanel(part){
  const camera=part==='camera';
  panelOpen(camera?'Camera instrument':'Keyboard instrument','');
  choices(sounds,instruments[part],s=>{
    ensure();chooseInstrument(part,s);panel.close();layout();
    if(!game&&!take&&![...playable.values()].some(u=>sourceOf(u.id)===part)){
      const t=ac.currentTime;
      tone(bus,{s,m:notes[Math.floor(notes.length/2)],v:backing()&&!camera?.55*keyLevel/100:.45,r:.34,vib:camera?.32:0},t).end(t+.39);
    }
    if(camera&&!gesturesActive())say(s==='violin'&&slides==='auto'?'Move quickly for a new bow or slowly for a slide.':plucked(s)?'Push forward to pluck again.':'Move a fingertip closer for vibrato.');
  },true);
  const note=camera&&gesturesActive()?'Hold a finger count to keep Guitar strumming or Piano playing the beat. Turn off Strum or Repeat to play once. Push closer to strike again.':camera?'For two instruments, choose Split in Free play. Move closer for vibrato. Start higher for a stronger attack on Piano, Flute, Trumpet or Tenor sax. Push to pluck Piano or Guitar again.':backing()?'Hold Shift and press a key to play a chord. The camera keeps its own instrument.':'Play by keyboard or touch. In Camera, choose Split to play chords and melody with your hands.';
  opts.insertAdjacentHTML('beforeend','<p>'+note+'</p>');
}
$('sound').onclick=()=>instrumentPanel('keys');
$('camSound').onclick=()=>instrumentPanel('camera');
$('mode').onclick=()=>{
  panelOpen('Play style','');
  choices(modes,stream?mode:styleFor('keys'),m=>{
    if(backing())setCameraMode(m);
    else{
      quiet();mode=m;
      if(m==='gesture')separate=false;
      layout();
      if(m==='gesture'&&!loading)startCamera();
    }
    panel.close();
  });
  opts.insertAdjacentHTML('beforeend',selectBox('point','Track each hand with',{tip:'Index fingertip',palm:'Whole hand'},whole?'palm':'tip')+'<p>Every finger uses individual fingertips. Point chords and Arpeggio also work by touch and keyboard. Finger count uses both hands on camera.</p>');
  $('point').onchange=e=>{releaseHands();whole=e.target.value==='palm'};
};
$('scale').onclick=()=>{
  const canExpand=keyboardView(),counting=gesturesActive();
  const spans={1:'1 octave',2:'2 octaves',3:'3 octaves',4:'4 octaves'};
  if(canExpand)spans.keys='All 29 keys';
  panelOpen(counting?'Chord key':'Scale & range',selectBox('key','Root note',NAMES,root%12)+
    selectBox('family','Scale',Object.fromEntries(Object.entries(scales).map(([k,v])=>[k,({penta:'Major pentatonic',mpenta:'Minor pentatonic',smooth:'Continuous pitch'})[k]||v[0][0].toUpperCase()+v[0].slice(1)])),scale)+
    selectBox('oct',canExpand?'A key octave':'First octave',{1:'1',2:'2',3:'3',4:'4'},Math.floor(root/12)-1)+selectBox('width','Range',spans,canExpand&&wideKeys?'keys':width)+
    selectBox('slides','Note transitions',{auto:'Automatic',glide:'Always slide',step:'Separate notes'},slides)+
    '<p id="glideTip"></p><p id="noteList"></p><p>Colored dots mark the root. A wider range makes the same hand span cover larger intervals.</p><button id="done" class="action">Done</button>');
  if(counting){
    $('width').closest('label').hidden=$('slides').closest('label').hidden=true;
    $('noteList').nextElementSibling.textContent='The keyboard follows the selected scale. Finger counts use all seven degrees of its key. Counts 8–10 repeat the first three chords an octave higher.';
  }
  function update(){
    quiet();root=(+$('oct').value+1)*12+ +$('key').value;scale=$('family').value;
    if(canExpand)wideKeys=$('width').value==='keys';
    if($('width').value!=='keys')width=+$('width').value;
    layout();
    slides=$('slides').value;
    if(counting){
      $('glideTip').textContent='Chords in '+$('scaleName').textContent;
      $('noteList').textContent=Array.from({length:7},(_,i)=>gestureChord(i+1).name).join(' · ');
      return;
    }
    $('glideTip').textContent=({
      auto:'Violin starts a new bow on quick moves. Slide slowly to bend the pitch. Trumpet always plays separate notes.',
      glide:'Violin, flute, sax, voice, theremin and Cloud pad follow every slide. Trumpet keeps a separate attack.',
      step:'Moving to another lane starts a fresh note. Move closer to add vibrato on held notes.'
    })[slides];
    $('noteList').textContent=name(notes[0])+' – '+name(notes.at(-1))+'   ·   '+scales[scale].slice(1).map(k=>NAMES[(root+k)%12]).join('   ');
  }
  for(const id of ['key','family','oct','width','slides'])$(id).onchange=update;
  update();$('done').onclick=()=>panel.close();
};
function setKeyLevel(value){
  keyLevel=clamp(Math.round(value),0,100);
  $('backingLevel').value=keyLevel;fill($('backingLevel'));
  $('backingValue').textContent=keyLevel+'%';
  updatePartMix();
}
$('backingLevel').oninput=e=>setKeyLevel(+e.target.value);
setKeyLevel(keyLevel);
$('effects').onclick=()=>{
  panelOpen('Effects & movement',(backing()?slider('keyTrim','Keyboard level',keyLevel)+'<p>Play backing notes on the keys while your hand plays the melody. Hold Shift and press a key for a chord.</p>':'')+slider('verb','Reverb',Math.round(reverb*100))+slider('echo','Echo',Math.round(echo*100))+slider('sense','Reach',Math.round(reachAmount*100))+
    '<p>Reach controls how much vibrato you add by moving closer. Piano and Guitar use forward pushes to pluck again. Set Reach to zero to disable both gestures. The target button resets your neutral distance.</p><button class="action" id="done">Done</button>');
  if(backing())wire('keyTrim',setKeyLevel);
  wire('verb',v=>{reverb=v/100;bus?.send.gain.setTargetAtTime(reverb,ac.currentTime,.03);layout()});
  wire('echo',v=>{echo=v/100;bus?.echoOut.gain.setTargetAtTime(echo,ac.currentTime,.03);layout()});
  wire('sense',v=>reachAmount=v/100);$('done').onclick=()=>panel.close();
};
$('tempo').onclick=()=>{
  panelOpen('Tempo',slider('bpm','Tempo',bpm,60,160,' BPM')+'<p>Slow down to practice or speed up the whole band. The band and your recordings stay in sync and keep their pitch.</p><button class="action" id="done">Done</button>');
  wire('bpm',setTempo,' BPM');$('done').onclick=()=>panel.close();
};
$('help').onclick=()=>panelOpen('How to play',`
  <h3>Try a first riff</h3>
  <p>Drag left and right for pitch and up for volume. Or play <kbd>A</kbd> <kbd>D</kbd> <kbd>F</kbd> <kbd>H</kbd> and back. Switch Play style to Arpeggio, turn on Beat, then hold a key.</p>
  <h3>Play with a band</h3>
  <p>In Free play, open Jams and tap a cover to start a 24-bar song. The band changes every four bars while your scale stays the same. Choose Take the lead to mute the melody and play your own. Follow the glowing notes as the chords change.</p>
  <p>Tap the section name to open the mixer. Pick a section to play next, or pause and choose where to start. Loop section repeats those four bars. Save exports the full song, or just those bars while Loop section is on.</p>
  <p>Your recordings repeat every four bars. Under a take’s instrument name, change All sections to Verse, Chorus or Bridge to hear it only there. Use Restore to bring back a removed take. Change BPM to practice at any speed. Each jam keeps its own layers, beat, scale and tempo. Your instrument and effects settings carry across jams. My loop is your separate space to start from scratch.</p>
  <h3>Play all 29 notes</h3>
  <p>In Free play, use <kbd>B</kbd> through <kbd>/</kbd> for the six bass notes, <kbd>A</kbd> through <kbd>'</kbd> for the middle eleven and <kbd>Q</kbd> through <kbd>]</kbd> for twelve higher notes. Each row goes up from left to right. Z X C V still play drums.</p>
  <p>If some keys go silent over a chord, tap <kbd>1</kbd> or choose Hold chord. Play <kbd>A</kbd> <kbd>D</kbd> <kbd>G</kbd> together, then let go. Play a melody over the held chord. Tap <kbd>1</kbd> to release it. You can also hold a chord you’re already playing.</p>
  <p>Choose Scale &amp; range to change the starting octave of the home row. All 29 physical keys work with the camera on, even when the camera shows a smaller range.</p>
  <h3>Choose a camera mode</h3>
  <p>Tap Notes to play a separate note with each fingertip, Chords to count your raised fingers, or Split for a different instrument in each hand. To choose chords by position, open Play style and select Point chords.</p>
  <h3>Sing over gesture chords</h3>
  <p>In Free play, choose Camera and tap Chords. Raise 1–10 fingers across either or both hands, including outstretched thumbs. Each wrist shows its count. Hold the total briefly to play one chord. Close all visible fingers to mute.</p>
  <p>Choose a key under Scale &amp; range. In C major, counts 1–7 play C, Dm, Em, F, G, Am and B diminished. Counts 8–10 repeat the first three chords an octave higher (↑). Five fingers plus four plays the same high Dm as four plus five.</p>
  <p>The chords use the seven notes of the key even with pentatonic melody lanes. Minor, minor pentatonic and blues use minor harmony with a major V. Snap waits for the next beat during playback. Muting is immediate. Hold the count to keep Guitar strumming or Piano playing on the beat. Set the tempo with BPM, even with drums off. Turn off Strum or Repeat for a single strike. Push your hand toward the camera, press Space or use Nod to play the chord again.</p>
  <h3>Play in the air</h3>
  <p>Allow camera access to play in the air. If you see Tap for sound, tap it once. Keyboard turns off the camera and keeps your loop going. Use the expand button for a larger view.</p>
  <p>Show an open hand, including the wrist. Curl a finger to mute it or close your fist to mute the hand. Move a fingertip toward the camera for more vibrato. Pull it back for a steady pitch. For Guitar and Piano, push forward to pluck again and pull back to reset.</p>
  <p>Tap the target icon to reset hand distance. Turn on Nod and dip your chin to strike all held hand notes. On a keyboard use <kbd>Space</kbd> to add vibrato or re-pluck a held note.</p>
  <h3>Play both parts by hand</h3>
  <p>In Free play, choose Camera and then Split. Point your left index finger at a note for a softer piano chord. Play a violin melody with your right index finger. Push the left hand forward to repeat a chord. Move the right finger closer for vibrato. A fist mutes just that hand.</p>
  <p>Open L or R to set each hand’s instrument, level and play style. Swap parts exchanges both setups. Tap Notes or Chords to return to one sound for both hands.</p>
  <p>On violin, move quickly for a new bow or slide slowly to connect notes. Under Scale &amp; range, use Note transitions to choose Always slide or Separate notes. Trumpet always starts a new note at each lane, even in Continuous pitch.</p>
  <h3>Back up a melody</h3>
  <p>In Camera mode during Free play, choose the Camera and Keyboard instruments separately. With the default violin and piano, hold <kbd>A</kbd> <kbd>D</kbd> <kbd>F</kbd> together or press <kbd>Shift</kbd> + <kbd>A</kbd> for a chord. Trace the melody with one finger. Adjust Keyboard level to balance the parts.</p>
  <h3>Play the drums</h3>
  <p>Open the arrow by Beat for grooves and a step sequencer. Use Z X C V for kick, snare, hat and rim. The arrow by Nod lets you trigger a drum with your head instead of striking all the held notes.</p>
  <h3>Layer a loop</h3>
  <p>Record loop waits for your first note. Play for four bars and it repeats. Add a layer with another instrument. Undo removes the newest recording. In Jams, use Restore to bring it back before you close the tab. Save downloads a WAV with your beat and effects.</p>
  <h3>Learn a tune</h3>
  <p>In Play along, play each note as it reaches the line. Use one hand and move your index finger, tap the columns, or press the keys. Start each repeated note again. Easy gives you more time.</p>
  <p><kbd>Esc</kbd> stops playback and camera control. Camera mode downloads tracking software and models. Video is processed on your device. No microphone is used.</p>
  <h3>Overtone</h3>
  <p>A browser instrument by <a href="https://www.scotthuston.com/projects/overtone/">Scott Huston</a>. <a href="https://github.com/Scott-Huston/overtone" target="_blank" rel="noopener noreferrer">View the source on GitHub</a>.</p>
  <h3>Recorded instruments</h3>
  <p>A small set of recordings plays immediately. Full recordings load as you play. The recordings were trimmed, tuned and mixed for Overtone. Held sounds use loops or waveforms extracted from the recordings.</p>
  <p>Violin, trumpet, flute, the strings in Cloud pad and plucked double bass come from <a href="https://versilian-studios.com/vsco-community/" rel="noopener noreferrer" target="_blank">VSCO 2 Community Edition</a>. The Steinway B grand, pipe organ, TX81Z electric piano, tenor sax and percussion come from the <a href="https://versilian-studios.com/vcsl/" rel="noopener noreferrer" target="_blank">Versilian Community Sample Library</a>. Both libraries are by Versilian Studios and released under CC0.</p>
  <p>Guitar uses the nylon strings of the <a href="https://freepats.zenvoid.org/Guitar/acoustic-guitar.html" rel="noopener noreferrer" target="_blank">Spanish classical guitar</a> recorded by Roberto for FreePats (CC0).</p>
  <p>Voice layers sustained vowels from <a href="https://zenodo.org/records/1442513" rel="noopener noreferrer" target="_blank">VocalSet</a> by J. Wilkins, P. Seetharaman, A. Wahl and B. Pardo (2018), via <a href="https://github.com/mblackman/vocalset-vowel-voicebanks" rel="noopener noreferrer" target="_blank">VocalSet Vowel Voicebanks</a>. Edited and layered under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer" target="_blank">CC BY 4.0</a>.</p>
  <p>Theremin interpolates waveforms extracted from “Plain” in <a href="https://ccmixter.org/files/Kirkoid/10782" rel="noopener noreferrer" target="_blank">Theremin Sample Pack</a> by Kirkoid (2007), <a href="https://creativecommons.org/licenses/by/3.0/" rel="noopener noreferrer" target="_blank">CC BY 3.0</a>.</p>`);
function updateVolume(){
  $('volume').value=Math.round(volume*100);fill($('volume'));
  $('mute').innerHTML=icon(muted||!volume?'mute':'vol');label('mute',muted||!volume?'Unmute':'Mute');
  if(master)master.gain.setTargetAtTime(muted?0:volume,ac.currentTime,.012);
}
$('mute').onclick=()=>{if(!volume){volume=.56;muted=false}else muted=!muted;updateVolume()};
$('volume').oninput=()=>{muted=false;volume=+$('volume').value/100;updateVolume()};
function fit(){
  const full=document.body.classList.toggle('focus');$('fit').innerHTML=icon(full?'shrink':'fit');label('fit',full?'Show controls':'Expand instrument');window.scrollTo(0,0);resize();
}
$('fit').onclick=fit;
function panic(){
  if(take)finishLayer();pauseLoop();quiet();endSong(true);stopCamera();
  if(ac){master.gain.value=0;ac.close();ac=bus=master=null}
  say('Stopped',950);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){quiet();if(take)finishLayer();pauseLoop();endSong(true);stopCamera()}
});
window.addEventListener('pagehide',()=>{quiet();stopCamera()});
// Keep the chart outside the video so the wrist is always visible.
const gestureShapes=[1,2,3,4,5,6,7,8,9,10,0];
function layoutGestures(){
  const on=gesturesActive();
  if(stage.classList.contains('conducting')!==on){
    stage.classList.toggle('conducting',on);
    // The chart and the note ruler reserve different amounts of video space.
    requestAnimationFrame(resize);
  }
  $('gestureGuide').hidden=!on;
  const guitar=instruments.camera==='guitar';
  $('gestureRepeat').hidden=!on||!plucked(instruments.camera);
  $('gestureRepeat').querySelector('span').textContent=guitar?'Strum':'Repeat';
  $('gestureRepeat').title=guitar?'Automatically strum a held guitar chord in time':'Repeat a held piano chord on each beat';
  $('hint').setAttribute('aria-live',on?'polite':'off');
  if(!on){
    stage.setAttribute('aria-label',stream?'Play with your hands or use the keyboard for backing notes.':'Play by dragging or using the keyboard.');
    return;
  }
  const chart=gestureShapes.slice(0,10).map(n=>{
    const chord=gestureChord(n);
    return '<div class="shape" id="shape'+n+'"><small>'+n+'</small><b>'+chord.label+'</b></div>';
  }).join('');
  if($('gestureTiles').innerHTML!==chart)$('gestureTiles').innerHTML=chart;
  stage.setAttribute('aria-label','Gesture chords. Raise one to ten fingers across both hands. Close all fingers to mute.');
}
function gestureHint(){
  const gate=gestureState?.gate,n=gate?.reading;
  const active=playable.get('f0-gesture')?.gesture??(gate?.current===0?0:null);
  for(const k of gestureShapes){
    const tile=$('shape'+k);
    tile.classList.toggle('sounding',k===active);
    tile.classList.toggle('candidate',k===n&&k!==active);
  }
  if(n==null)return 'Raise 1–10 fingers for a chord';
  if(n===0)return active===0?'0 fingers · Muted':'0 fingers';
  if(n<0)return 'Keep fingers and wrists in view';
  const shape=n+(n===1?' finger':' fingers');
  const chord=gestureChord(n).label;
  if(n===active){
    const s=instruments.camera;
    const hint=!repeatChords&&plucked(s)&&reachAmount>0?(s==='guitar'?' · Push to strum':' · Push to repeat'):'';
    return shape+' · '+chord+hint;
  }
  return shape+' → '+chord+(gate.due!=null?' on next beat':'');
}
$('gestureRepeat').onclick=()=>{
  repeatChords=!repeatChords;
  pressed('gestureRepeat',repeatChords);
  $('gestureRepeat').querySelector('b').textContent=repeatChords?'On':'Off';
};
$('gestureSnap').onclick=()=>{
  snapChords=!snapChords;
  pressed('gestureSnap',snapChords);
  $('gestureSnap').querySelector('b').textContent=snapChords?'On':'Off';
  tickGesture(performance.now());
  if(snapChords&&!running)say('Start Beat or a loop to snap chord changes.',2000);
};
updateVolume();resize();updateTransport();requestAnimationFrame(paint);
