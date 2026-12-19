'use strict';
// Run with node --test tests/gestures.test.cjs. No camera or audio device needed.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const script=fs.readFileSync(require.resolve('../src/gestures.js'),'utf8');
const {ChordGesture,readGesture,gestureChord,ChordRhythm,chordPatterns}=vm.runInNewContext(
  script+'\n;({ChordGesture,readGesture,gestureChord,ChordRhythm,chordPatterns})',
  {scales:{major:['major',0,2,4,5,7,9,11],minor:['minor',0,2,3,5,7,8,10]},
   NAMES:'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')}
);

function hand(count,aspect=1,angle=0,mirror=1,size=.2,spread=count===5?.76:-.3){
  const points=[[0,1],[-.3,.8],[-.5,.6],[-.55,.5],[-.39-.78*spread,.3]];
  for(let k=0;k<4;k++){
    const x=(k-1.5)*.26,length=[1,1.1,1,.75][k];
    points.push([x,0]);
    for(const y of k<count?[-.45,-.75,-1]:[-.16,.08,.32])points.push([x*(1-y*.25),y*length]);
  }
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return points.map(([x,y])=>({x:.5+mirror*size*(x*cos-y*sin)/aspect,y:.5+size*(y*cos+x*sin)}));
}

test('shape is independent of tilt, mirror, camera aspect and hand size',()=>{
  for(const aspect of [9/16,1,16/9])for(const mirror of [-1,1])for(const size of [.08,.17]){
    for(const angle of [0,.72,1.45,Math.PI,4.2])for(const n of [0,1,2,3,4,5]){
      assert.equal(readGesture(hand(n,aspect,angle,mirror,size),aspect),n);
    }
  }
});
test('any subset of five fingers counts, including the thumb by itself',()=>{
  for(let mask=0;mask<32;mask++){
    const h=hand(0),open=hand(5);
    let count=0;
    for(let i=0;i<5;i++)if(mask&(1<<i)){
      count++;
      for(let j=1;j<=4;j++)h[i*4+j]=open[i*4+j];
    }
    assert.equal(readGesture(h,1),count);
  }
});
test('thumb hysteresis is independent per hand and works for a partial count',()=>{
  const a={},b={},uncertain=hand(2,1,0,1,.2,.32);
  assert.equal(readGesture(uncertain,1),-1);
  assert.equal(readGesture(hand(5),1,a),5);
  assert.equal(readGesture(hand(4),1,b),4);
  assert.equal(readGesture(uncertain,1,a),3);
  assert.equal(readGesture(uncertain,1,b),2);
  uncertain[8].x=1.02;
  assert.equal(readGesture(uncertain,1,a),-1);
});
test('a relaxed thumb does not block the first one-finger chord',()=>{
  const memory={},point=hand(1,1,0,1,.2,.32);
  assert.equal(readGesture(point,1,memory),1);
  assert.equal(readGesture(hand(1,1,0,1,.2,.75),1,memory),2);
  assert.equal(readGesture(point,1,memory),2);
  assert.equal(readGesture(hand(1),1,memory),1);
  assert.equal(readGesture(hand(2,1,0,1,.2,.32),1,{}),-1);
});
test('all seven degrees follow the key, then repeat one octave higher',()=>{
  const chords=(key,family)=>Array.from({length:10},(_,i)=>gestureChord(i+1,key,family));
  const C=chords(48,'penta');
  assert.deepEqual(C.map(c=>c.label),['C','Dm','Em','F','G','Am','B°','C↑','Dm↑','Em↑']);
  assert.deepEqual(C.map(c=>Array.from(c.notes)),[
    [48,52,55],[50,53,57],[52,55,59],[53,57,60],[55,59,62],[57,60,64],[59,62,65],
    [60,64,67],[62,65,69],[64,67,71]
  ]);
  for(const family of ['penta','major','chrom','smooth','minor','mpenta','blues']){
    for(let root=24;root<=71;root++){
      const chart=chords(root,family);
      for(let i=0;i<3;i++){
        assert.deepEqual(Array.from(chart[i+7].notes),Array.from(chart[i].notes,m=>m+12));
      }
    }
  }
  assert.deepEqual(chords(50,'mpenta').map(c=>c.name),['Dm','E°','F','Gm','A','A♯','C','Dm','E°','F']);
  for(const invalid of [-1,0,11,1.5])assert.equal(gestureChord(invalid,48,'major'),null);
});
test('all 36 pairs of hand counts select one chord based on their sum',()=>{
  for(let a=0;a<=5;a++)for(let b=0;b<=5;b++){
    const g=new ChordGesture();
    g.observeHands([a,b],0);g.tick(0,null);
    g.observeHands([b,a],121);g.tick(121,null);
    assert.equal(g.current,a+b);
  }
});
test('brief loss of the raised hand does not leave a false fist or cause an attack',()=>{
  const g=new ChordGesture();
  const step=(counts,t)=>{g.observeHands(counts,t);g.tick(t,null);return g.current};
  step([5,0],0);assert.equal(step([5,0],125),5);
  assert.equal(step([0],160),5);assert.equal(step([0],200),5);
  assert.equal(step([5,0],230),5);
  assert.equal(step([4,4],260),5);assert.equal(step([3,5],390),8);
  assert.equal(step([3],480),8);assert.equal(step([3],605),3);
  assert.equal(step([3,-1],655),3);
  assert.equal(step([0,0],690),3);assert.equal(step([0,0],726),0);
});
function frame(g,n,ms,beat=null){
  g.observe(n,ms);g.tick(ms,beat);return g.current;
}
test('only consecutive frames count toward dwell, with faster fist release',()=>{
  for(const fps of [10,15,24,30,60]){
    const g=new ChordGesture(),dt=1000/fps;
    let ms=0;
    const pose=(n,dwell)=>{
      const start=ms,before=g.current;
      while(ms-start<dwell){
        assert.equal(frame(g,n,ms),before);
        ms+=dt;
      }
      assert.equal(frame(g,n,ms),n);
      ms+=dt;
    };
    pose(1,120);
    assert.equal(frame(g,4,ms),1);ms+=dt;
    pose(5,120);pose(4,120);pose(0,28);
  }
});
test('uncertain readings time out and missing frames cannot create a chord',()=>{
  const g=new ChordGesture();
  frame(g,1,0);g.tick(125,null);assert.equal(g.current,null);
  assert.equal(frame(g,1,130),1);
  for(const t of [170,260,360,460])assert.equal(frame(g,-1,t),1);
  assert.equal(frame(g,-1,540),null);
  frame(g,5,600);frame(g,5,730);g.tick(901,null);
  assert.equal(g.current,null);
});
test('beat snapping waits for playback and cancels on fist or lost tracking',()=>{
  const g=new ChordGesture();
  frame(g,1,0);frame(g,1,125);
  assert.equal(frame(g,9,150,2.55),1);
  assert.equal(frame(g,9,280,2.82),1);
  assert.equal(g.due,3);
  g.tick(358,3.001);assert.equal(g.current,9);
  frame(g,5,400,3.33);frame(g,5,525,3.66);
  frame(g,0,570,3.8);assert.equal(frame(g,0,610,3.9),0);
  g.tick(650,4);assert.equal(g.current,0);
  frame(g,1,695,4.25);frame(g,1,825,4.75);
  g.missing();g.tick(870,5);assert.equal(g.current,0);
  frame(g,4,905,5.2);frame(g,4,1030,5.5);
  g.tick(1040,null);assert.equal(g.current,4);
});
test('held chords repeat on the eighth-note grid without a second initial attack',()=>{
  const r=new ChordRhythm(),guitar=[],piano=[];
  assert.equal(r.advance(0,120,null),null);
  for(let i=1;i<=8;i++){
    const step=r.advance(i*.25,120,null);
    guitar.push(chordPatterns.guitar[step]);
    piano.push(chordPatterns.piano[step]);
    assert.equal(r.advance(i*.25,120,null),null);
  }
  assert.deepEqual(guitar,[0,.82,-.51,0,-.63,.86,-.52,1]);
  assert.deepEqual(piano,[0,.54,0,.78,0,.53,0,1]);
});
test('keep time across tempo and transport changes and skip late strokes',()=>{
  const r=new ChordRhythm();
  assert.equal(r.advance(0,120,null),null);
  assert.equal(r.advance(.125,120,null),null);
  assert.equal(r.advance(.375,60,null),1);
  assert.equal(r.advance(1,60,null),null); // 125 ms past the intended beat
  assert.equal(r.advance(1.38,60,null),3);
  assert.equal(r.advance(1.5,120,0),null); // join an existing beat
  assert.equal(r.advance(1.755,120,0),7);
  assert.equal(r.advance(2,120,0),0);
  assert.equal(r.advance(2.1,120,null),null);
  assert.equal(r.advance(2.36,120,null),1);
});
