'use strict';
// Perspective cue: compare the size of the rigid palm, never the span of the fingers.
const TIPS=[4,8,12,16,20],PIPS=[3,6,10,14,18],bones=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
class Stroke{
  constructor(delta,up,cool){this.delta=delta;this.up=up;this.cool=cool;this.last=-1e4}
  feed(value,t){
    if(this.prev==null||t-this.prev>350){
      this.peak=this.low=this.x=value;this.prev=t;this.ready=true;this.hist=[];return false;
    }
    this.x+=(value-this.x)*(1-Math.exp(-(t-this.prev)/38));this.prev=t;
    this.hist.push({x:this.x,t});while(this.hist[0].t<t-310)this.hist.shift();
    if(!this.ready){
      this.peak=Math.max(this.peak,this.x);
      if(this.x<this.peak-this.up&&t-this.last>this.cool){this.ready=true;this.hist=[{x:this.x,t}]}
      return false;
    }
    this.low=Math.min(...this.hist.map(a=>a.x));
    if(this.x-this.low>=this.delta&&t-this.last>this.cool){
      this.last=t;this.ready=false;this.peak=this.x;return true;
    }
    return false;
  }
}
function palmSize(h,aspect){
  const len=(i,j)=>Math.hypot((h[i].x-h[j].x)*aspect,h[i].y-h[j].y);
  // Long axes are less sensitive to finger curl and palm rotation.
  return (Math.max(len(0,5),len(0,9),len(0,13))+len(5,17)*.55+len(0,9)*.6)/2.15;
}
function newHand(){return {at:-1e4,x:0,y:0,vx:0,vy:0,against:0,base:0,stroke:new Stroke(.125,.076,145),depth:.34,pts:[],open:[],pushed:-1e4}}
let hands=[newHand(),newHand()],nodStroke=new Stroke(.052,.035,285),nodAt=-1e4,faces=null,vision,visionFiles,cameraToken=0,nodToken=0,camTime=0,lastFace=0,lastDetection=-1,loading=false;
const video=$('video'),cam=$('cam');
// The video, canvas and note lanes share the exact uncropped camera rectangle.
function projection(h){return h.map(p=>[1-p.x,p.y])}
function dist(a,b){return Math.hypot((a[0]-b[0])*W,(a[1]-b[1])*H)}
// The input to the landmarker is the raw camera frame. Only the displayed
// video and x positions are mirrored. Slot 0 is the player's left hand.
function routeHands(raw,labels,t){
  const arr=raw.slice(0,2).map((h,i)=>{
    const tag=labels?.[i]?.[0],side=sides.indexOf((tag?.categoryName||tag?.displayName||'').toLowerCase());
    return {h,p:projection(h),side,trust:side<0?0:clamp(((tag.score??1)-.51)/.32)};
  }).sort((a,b)=>a.p[9][0]-b.p[9][0]);
  if(!arr.length)return [];
  const cost=(a,j)=>{
    const h=hands[j],dt=t-h.at,[x,y]=a.p[9];
    if(!splitActive())return dt>600?.65:Math.hypot(x-h.x,y-h.y);
    const lead=Math.min(65,dt);
    const d=Math.hypot(x-h.x-h.vx*lead,y-h.y-h.vy*lead);
    const stale=clamp((dt-135)/390);
    // Use the expected palm position for a short dropout. If it is a new
    // track, trust handedness first and screen position only as a fallback.
    const place=.20+.18*Math.abs(x-(j?.76:.24));
    const miss=a.side===j?0:a.trust;
    const near=dt<150&&d<.145&&h.against<3;
    return (1-stale)*Math.min(.47,d)+stale*place+miss*(near?.105:.56);
  };
  if(arr.length===2){
    if(cost(arr[0],1)+cost(arr[1],0)<cost(arr[0],0)+cost(arr[1],1))arr.reverse();
  }else if(cost(arr[0],1)<cost(arr[0],0))arr.unshift(null);
  return arr;
}
// Both hands contribute to one chord. Apply dwell and beat snap to the total.
let gestureState=null,snapChords=false,repeatChords=true;
function gesturesActive(){return mode==='gesture'&&backing()&&!splitActive()}
function resetGesture(){
  if(!gestureState)return;
  release('f0-gesture');
  for(const h of hands)h.counter=null;
  gestureState=null;
}
function tickGesture(now,push=false){
  if(!gestureState)return;
  const {gate,x,y}=gestureState;
  if(!gesturesActive()||gate.lost(now)){resetGesture();return}
  const canPlay=ac?.state==='running';
  const beatPosition=canPlay&&snapChords&&running?(ac.currentTime-origin)*bpm/60:null;
  gate.tick(now,beatPosition);
  if(!gate.current||!canPlay){release('f0-gesture');return}
  const u=playGesture(gate.current,x,y);
  if(!plucked(u.s))return;
  u.rhythm??=new ChordRhythm();
  const step=u.rhythm.advance(ac.currentTime,bpm,running?origin:null);
  // Stop repeating immediately during a fist, dropout or pending change.
  // One strike per push even when both hands move toward the camera.
  if(gate.reading!==u.gesture||now-u.lastStrike<140||now-gate.seen>105)return;
  const stroke=push&&reachAmount>0?1:repeatChords&&step!==null?chordPatterns[u.s][step]:0;
  if(stroke)playInput(u,true,stroke);
}
function followGesture(visible,t,aspect){
  if(gestureState?.gate.lost(t))resetGesture();
  if(!gestureState&&!visible.length)return;
  gestureState??={gate:new ChordGesture()};
  const counts=visible.map(({state,raw})=>{
    if(!state.counter||t-state.counter.time>170)state.counter={};
    const counter=state.counter;
    counter.time=t;
    counter.count=readGesture(raw,aspect,counter);
    return counter.count;
  });
  if(visible.length){
    // The midpoint only positions the flash. Neither hand controls pitch.
    gestureState.x=visible.reduce((x,h)=>x+h.state.x,0)/visible.length;
    gestureState.y=visible.reduce((y,h)=>y+h.state.y,0)/visible.length;
  }
  gestureState.gate.observeHands(counts,t);
  tickGesture(t,visible.some(h=>h.forward&&h.state.counter.count>0));
}
function processHands(raw,t,aspect,labels){
  const arr=routeHands(raw,labels,t);
  const active=new Set(), visible=[];
  let largest=0;
  for(let j=0;j<2;j++){
    const a=arr[j];let state=hands[j];
    if(!a)continue;
    if(t-state.at>(splitActive()?525:1200))state=hands[j]=newHand();
    const part=cameraPart(j),struck=plucked(instruments[part]),style=styleFor(part);
    state.against=a.trust>.45&&a.side!==j?state.against+1:0;
    state.expression=0;
    const S=palmSize(a.h,aspect),p=a.p;if(S<.022)continue;
    if(!state.base)state.base=S;
    const forward=state.stroke.feed(Math.log(S/state.base),t);
    state.depth=clamp(.34+state.stroke.x*1.55);
    if(struck)largest=Math.max(largest,state.depth);
    if(forward)state.pushed=t;
    const prior=state.pts;
    state.pts=p.map((point,k)=>{
      if(!prior[k]||t-state.at>150)return point;
      const w=clamp(.25+dist(point,prior[k])/66,.25,.94);
      return point.map((x,i)=>prior[k][i]+w*(x-prior[k][i]));
    });
    const elapsed=t-state.at;
    if(elapsed>0&&elapsed<120){
      state.vx=.55*state.vx+.45*clamp((p[9][0]-state.x)/elapsed,-.0035,.0035);
      state.vy=.55*state.vy+.45*clamp((p[9][1]-state.y)/elapsed,-.0035,.0035);
    }else state.vx=state.vy=0;
    state.at=t;state.x=p[9][0];state.y=p[9][1];
    const L=(i,k)=>dist(p[i],p[k]);
    state.fist=[8,12,16,20].every(i=>L(i,0)<1.09*L(9,0));
    state.open=TIPS.map((tip,k)=>!state.fist&&(k?L(tip,0)>L(PIPS[k],0)*(state.open[k]?1.067:1.135):L(4,17)>L(3,17)*(state.open[0]?1.04:1.10)&&L(4,5)>L(0,9)*.46));
    visible.push({state,j,forward,struck,style,raw:a.h,size:S,point:state.pts[whole&&!learning&&!splitActive()?9:8]});
  }
  visible.sort((a,b)=>a.state.x-b.state.x);
  if(gesturesActive()){followGesture(visible,t,aspect);return}
  function send(h,i,pt){
    if(ac?.state!=='running')return;
    const {state,j,forward,struck}=h,id='f'+j+'-'+i,prev=playable.get(id);
    if(pt[0]<-.08||pt[0]>1.08)return;
    const push=(struck||learning)&&reachAmount>0&&forward&&prev&&t-prev.lastStrike>130;
    // The image expands radially as a hand approaches. Preserve a held pitch
    // while the fingertip follows that expansion, but let a sideways sweep through.
    const z=state.stroke.x,anchor=prev?.anchor,delta=anchor?z-anchor.z:0;
    const predicted=anchor?.x==null?pt[0]:.5+(anchor.x-.5)*Math.exp(delta);
    const hold=reachAmount>0&&anchor&&Math.abs(delta)>.035&&Math.abs(predicted-pt[0])*notes.length<.49;
    const old=prev?.i;
    // Combine the stable apparent size of the palm with the fingertip's
    // motion relative to its knuckle. Fall back to the palm for 2D trackers.
    const tip=h.style==='fingers'&&!learning?TIPS[i]:whole&&!learning&&!splitActive()?9:8;
    const relZ=(h.raw[tip].z-h.raw[tip===9?9:tip-3].z)*aspect/h.size;
    const baseline=prev?.tipRest??(Number.isFinite(relZ)?relZ:null);
    const bend=baseline!=null&&Number.isFinite(relZ)?clamp(baseline-relZ-.045,0,.72):0;
    const fingerReach=struck?0:bend*.77;
    const depth=clamp(state.depth+fingerReach);
    active.add(id);input(id,pt[0],pt[1],depth,push,hold?prev.m:null);
    const current=playable.get(id);
    current.tipRest=baseline;
    state.expression=Math.max(state.expression,struck?state.depth:vibratoOf(current.r));
    largest=Math.max(largest,state.expression);
    if(!anchor||current.i!==old)current.anchor={z,x:pt[0]};
  }
  visible.forEach((h,k)=>{
    if(h.state.fist)return;
    if(learning){if(k===0)send(h,0,h.point)}
    else if(h.style==='fingers')h.state.open.forEach((on,i)=>{if(on)send(h,i,h.state.pts[TIPS[i]])});
    else if(h.style==='classic'){
      if(k===visible.length-1&&!visible[0].state.fist)send(h,0,[h.point[0],visible[0].point[1]])
    }else send(h,0,h.point);
  });
  for(const [id,u] of playable)if(id.startsWith('f')&&!active.has(id)){
    const h=hands[Number(id[1])];
    if(t-h.at>110||t===h.at&&(h.fist||t-u.seen>55))release(id);
  }
  $('reach').style.width=(largest*100)+'%';
}
function headPoint(p,aspect){
  const a=p[33],b=p[263],nose=p[1],dx=(b.x-a.x)*aspect,dy=b.y-a.y;
  return ((nose.y-(a.y+b.y)/2)*dx-(nose.x-(a.x+b.x)/2)*aspect*dy)/(dx*dx+dy*dy);
}
function processFace(p,t,aspect){
  if(!p)return;
  const x=headPoint(p,aspect);if(!Number.isFinite(x))return;
  if(!nodStroke.feed(x,t))return;
  nodAt=t;if(nodAction!=='strike'){tapDrum(+nodAction);return}
  for(const u of playable.values())if(u.id.startsWith('f')&&t-u.lastStrike>110){
    const saved=u.r;if(plucked(u.s))u.r=1;playInput(u,true);u.r=saved;
  }
}
function resetDepth(){
  hands.forEach(h=>{h.base=0;h.stroke=new Stroke(.125,.076,145)});
  for(const u of playable.values())if(u.id.startsWith('f')){u.tipRest=null;u.anchor=null}
  say('Hold your hands at a comfortable distance to reset reach.');
}
$('calibrate').onclick=resetDepth;
function detect(t){
  if(!stream||!tracker||video.readyState<2||video.currentTime===lastDetection)return;
  lastDetection=video.currentTime;camTime=t;
  const aspect=video.videoWidth/video.videoHeight;
  try{
    const res=tracker.detectForVideo(video,t);
    processHands(res.landmarks||[],t,aspect,res.handedness||res.handednesses);
    if(faces&&t-lastFace>55){
      lastFace=t;
      try{processFace(faces.detectForVideo(video,t).faceLandmarks?.[0],t,aspect)}
      catch(e){disableNod();say('Nod tracking paused. Hand tracking is still on.')}
    }
  }catch(e){console.error(e);stopCamera();say('Camera tracking stopped. You can restart it or play by touch.')}
}
const modelUrl=(name)=>'https://storage.googleapis.com/mediapipe-models/'+name+'/'+name+'/float16/1/'+name+'.task';
async function loadModel(isFace,bytes){
  const opts={baseOptions:{...(bytes?{modelAssetBuffer:bytes}:{modelAssetPath:modelUrl('face_landmarker')}),delegate:'GPU'},runningMode:'VIDEO',...(isFace?{numFaces:1,minFaceDetectionConfidence:.5}:{numHands:2,minHandDetectionConfidence:.48,minHandPresenceConfidence:.45,minTrackingConfidence:.45})};
  const type=isFace?vision.FaceLandmarker:vision.HandLandmarker;
  try{return await type.createFromOptions(visionFiles,opts)}catch(e){opts.baseOptions.delegate='CPU';return await type.createFromOptions(visionFiles,opts)}
}
function disableNod(){
  nodToken++;faces?.close();faces=null;pressed('nod',false);$('nod').disabled=false;nodLabel();
}
async function toggleNod(){
  if(faces){disableNod();say('Nod control off');return}
  const token=++nodToken;$('nod').disabled=true;$('nod').textContent='Loading…';
  try{
    const f=await loadModel(true);
    if(token!==nodToken){f.close();return}
    faces=f;nodStroke=new Stroke(.052,.035,285);pressed('nod',true);
    nodLabel();
    say(nodAction==='strike'?'Nod down to strike all held hand notes together.':'Nod down to play '+kit[+nodAction]+'.',3600);
  }catch(e){if(token===nodToken){disableNod();say('Could not load nod control. Hand tracking is still on.')}}finally{if(token===nodToken)$('nod').disabled=false}
}
// Keyboard releases the video stream immediately. Keep the recognizers warm
// briefly so a player can change inputs in the middle of a loop.
let spareHand=null,spareFace=null,retireTimer=null,pendingStream=null;
function retire(){
  clearTimeout(retireTimer);spareHand?.close();spareFace?.close();spareHand=spareFace=null;
}
// Let the browser ask for video immediately. Only fetch tracking assets
// after permission, and keep the live picture visible during that work.
let modelDownload;
function cameraPrompt(){
  const waiting=!!stream&&ac?.state!=='running';
  $('camPrompt').hidden=!loading&&!waiting;
  $('enableSound').hidden=!waiting;
  $('camState').hidden=!loading;
  $('camState').textContent=loading?(stream?'Preparing hand tracking…':'Allow camera access or choose Keyboard'):'';
}
function unlockCameraSound(){
  if(stream&&ac?.state!=='running'){ensure();cameraPrompt()}
}
$('enableSound').onclick=unlockCameraSound;
document.addEventListener('click',unlockCameraSound);
function cameraUI(){
  const active=!!stream||loading;
  document.body.classList.toggle('camera',!!stream);
  cam.setAttribute('aria-busy',String(loading));pressed('cam',active);pressed('keyboard',!active);
  for(const id of ['depth','calibrate','nodPair'])$(id).hidden=!stream||!tracker;
  if(!stream)$('reach').style.width='0%';
  hover=false;centerHint='';updatePartMix();resize();cameraPrompt();
}
function stopCamera(warm=false){
  cameraToken++;nodToken++;loading=false;
  modelDownload?.abort();modelDownload=null;
  for(const s of [stream,pendingStream])s?.getTracks().forEach(t=>{t.onended=null;t.stop()});
  stream=pendingStream=null;video.srcObject=null;
  if(!warm||!tracker)retire();
  if(warm&&tracker){
    retire();spareHand=tracker;spareFace=faces;faces=null;
    retireTimer=setTimeout(retire,120000);
  }else tracker?.close();
  tracker=null;disableNod();releaseHands();hands=[newHand(),newHand()];lastDetection=-1;camTime=0;lastFace=0;
  hideMessage();cameraUI();
}
function useKeys(){if(stream||loading)stopCamera(true)}
$('keyboard').onclick=useKeys;
async function handModel(signal){
  if(spareHand){
    clearTimeout(retireTimer);
    const hand=spareHand;spareHand=null;
    return hand;
  }
  const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/';
  const library=async()=>{
    vision ||= await import(base+'vision_bundle.mjs');
    visionFiles ||= await vision.FilesetResolver.forVisionTasks(base+'wasm');
  };
  const bytes=fetch(modelUrl('hand_landmarker'),{signal}).then(r=>{
    if(!r.ok)throw new Error('Could not load hand model');
    return r.arrayBuffer();
  });
  const [model]=await Promise.all([bytes,library()]);
  if(signal.aborted)return null;
  return loadModel(false,new Uint8Array(model));
}
async function startCamera(automatic=false){
  if(stream||loading)return;
  if(!automatic)ensure();
  if(learning)quiet();
  else{
    for(const id of pointers.keys())release('p'+id);
    pointers.clear();
  }
  const token=++cameraToken;loading=true;cameraUI();
  let hand=null,s=null,timer;
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new DOMException('Camera unavailable','NotFoundError');
    s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',resizeMode:{ideal:'none'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}},audio:false});
    if(token!==cameraToken){s.getTracks().forEach(t=>t.stop());return}
    s.getVideoTracks()[0].onended=()=>{if(token===cameraToken)stopCamera()};
    pendingStream=s;video.srcObject=s;await video.play();
    if(token!==cameraToken){s.getTracks().forEach(t=>t.stop());return}
    pendingStream=null;stream=s;hideMessage();cameraUI();
    // Some browsers allow audio once capturing. Others need a tap.
    ensure();cameraPrompt();
    modelDownload=new AbortController();
    timer=setTimeout(()=>{
      if(token===cameraToken&&loading){stopCamera();say('Hand tracking timed out. Play by touch or try Camera again.',4000)}
    },45000);
    hand=await handModel(modelDownload.signal);
    if(token!==cameraToken){hand?.close();return}
    modelDownload=null;tracker=hand;loading=false;
    for(const part of new Set([cameraPart(0),cameraPart(1)]))requestBank(instruments[part]);
    if(spareFace){faces=spareFace;spareFace=null;nodStroke=new Stroke(.052,.035,285);pressed('nod',true);nodLabel()}
    cameraUI();
  }catch(e){
    if(hand&&hand!==tracker)hand.close();s?.getTracks().forEach(t=>t.stop());
    if(token!==cameraToken)return;
    stopCamera();
    if(e.name==='NotAllowedError'||e.name==='NotFoundError'||e.name==='NotReadableError'){
      say(automatic?'Play by touch or keyboard. Choose Camera to try again.':'Camera unavailable. Check your browser permissions.',2900);
    }else say('Could not start tracking. Try Keyboard or tap Camera to retry.',4100);
  }finally{clearTimeout(timer)}
}
cam.onclick=()=>startCamera(false);
function startOnOpen(){
  if(document.hidden){
    const visible=()=>{
      if(document.hidden)return;
      document.removeEventListener('visibilitychange',visible);startCamera(true);
    };
    document.addEventListener('visibilitychange',visible);
  }else startCamera(true);
}
video.addEventListener('resize',()=>{if(stream)resize()});
icons.nod='M6 8a6 6 0 1 1 12 0v2a6 6 0 0 1-12 0zM9 20l3 2 3-2M10 8h.1M14 8h.1';
$('nod').onclick=toggleNod;disableNod();
