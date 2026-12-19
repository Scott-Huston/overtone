'use strict';
// Count in a seven-note key even when the melody lanes use fewer or more
// notes. Stack scale thirds without folding upper chords down an octave.
function chordKey(family){return ['minor','mpenta','blues'].includes(family)?'minor':'major'}
function gestureChord(count,tonic=root,family=scale){
  if(!Number.isInteger(count)||count<1||count>10)return null;
  const key=chordKey(family),intervals=scales[key];
  const pitch=i=>tonic+12*Math.floor(i/7)+intervals[1+i%7];
  const i=count-1,notes=[pitch(i),pitch(i+2),pitch(i+4)];
  // Retain the major dominant for minor-key accompaniment.
  if(key==='minor'&&count===5)notes[1]++;
  const suffix=notes[2]-notes[0]===6?'°':notes[1]-notes[0]===3?'m':'';
  const name=NAMES[notes[0]%12]+suffix;
  return {name,label:name+(count>=8?'↑':''),notes};
}

// Count every extended finger. Keep the thumb's dead band local to its own
// hand so, for example, a thumb and forefinger count the same as a V sign.
function readGesture(h,aspect,memory={}){
  const len=(i,j)=>Math.hypot((h[i].x-h[j].x)*aspect,h[i].y-h[j].y);
  const width=len(5,17),palm=len(0,9);
  if(palm<.035||width<palm*.36||h.some(p=>!(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)))return -1;
  const fingers=[];
  for(const tip of [8,12,16,20]){
    const pip=tip-2,base=tip-3;
    const reach=len(tip,0)/len(pip,0);
    const straight=len(tip,base)/(len(tip,pip)+len(pip,base));
    if(reach>1.13&&straight>.88)fingers.push(tip);
    else if(reach>1.055&&straight>.74)return -1;
  }
  const spread=((h[4].x-h[5].x)*(h[5].x-h[17].x)*aspect**2+
    (h[4].y-h[5].y)*(h[5].y-h[17].y))/(width*width);
  if(spread>.42)memory.thumb=true;
  else if(spread<.22)memory.thumb=false;
  // A first pointing pose often has a slightly relaxed thumb. It only
  // adds a second finger once it clearly extends beyond the palm.
  if(memory.thumb==null&&fingers.length===1)memory.thumb=false;
  if(memory.thumb==null)return -1;
  if(memory.thumb)fingers.push(4);
  memory.fingers=fingers;
  return fingers.length;
}

// The camera qualifies a shape. The audio clock can then change chords
// between video frames. Beat numbers survive tempo changes.
class ChordGesture{
  constructor(){
    this.current=null;this.reading=null;this.due=null;
    this.seen=-Infinity;this.confirmed=-Infinity;this.lastPair=-Infinity;
  }
  lost(now){return now-this.seen>170}
  missing(){
    // A short dropout can keep a sounding chord, never start a new one.
    this.reading=this.due=null;
  }
  observeHands(counts,now){
    if(counts.length===2)this.lastPair=now;
    // When one hand flickers out, don't turn e.g. 5 + 3 into 3, or a
    // remaining closed hand into an immediate mute. Allow it to reappear.
    if(!counts.length||(counts.length===1&&now-this.lastPair<90)){
      this.missing();return;
    }
    const total=counts.some(n=>n<0)?-1:counts.reduce((sum,n)=>sum+n,0);
    this.observe(total,now);
  }
  observe(count,now){
    this.seen=now;
    if(count!==this.reading){
      this.reading=count;this.since=now;this.due=null;
    }
    if(count===this.current)this.confirmed=now;
  }
  tick(now,beatPosition){
    if(this.lost(now)){
      this.current=this.reading=this.due=null;
      return;
    }
    const n=this.reading,stable=this.seen-this.since;
    if(n===null)return;
    if(n===0){
      if(stable>=28){this.current=0;this.confirmed=now}
      return;
    }
    if(this.current!==null&&now-this.confirmed>380&&this.due===null)this.current=null;
    if(!Number.isInteger(n)||n<1||n>10||stable<120||n===this.current)return;
    if(beatPosition!==null){
      this.due??=Math.floor(beatPosition)+1;
      if(beatPosition<this.due)return;
    }
    this.current=n;this.confirmed=now;this.due=null;
  }
}

// One bar of eighth notes. Positive strokes brush from low to high,
// negative ones return more softly. Piano strikes the notes together.
const chordPatterns={
  guitar:[1,0,.82,-.51,0,-.63,.86,-.52],
  piano:[1,0,.54,0,.78,0,.53,0]
};
class ChordRhythm{
  constructor(){this.phase=0}
  advance(time,tempo,start){
    const linked=start!=null;
    const previous=Math.floor(this.phase);
    if(linked)this.phase=Math.max(0,time-start)*tempo/30;
    else if(this.linked===false)this.phase+=(time-this.time)*tempo/30;
    else this.phase=0;
    const step=Math.floor(this.phase);
    // The first attack is the chord itself. Never replay missed strokes
    // on a slow frame or fire twice when the transport changes state.
    const hit=this.linked===linked&&step>previous&&(this.phase-step)*30/tempo<.08;
    this.time=time;this.linked=linked;
    return hit?step%8:null;
  }
}
