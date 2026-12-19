'use strict';
// First notes use the small recorded sound set. Full banks are swapped
// atomically. Notes already sounding keep the bank they started with.
const bankJobs=new Map(),bankRetry=new Map(),fullBanks=new Set();
const decoders=new Map();
function requestBank(name){
  if(!Object.hasOwn(soundBanks,name)||fullBanks.has(name)||Date.now()<(bankRetry.get(name)||0))return;
  if(bankJobs.has(name))return bankJobs.get(name);
  const job=upgradeBank(name).then(()=>fullBanks.add(name)).catch(()=>{
    // A slow or offline connection must never interrupt a performance.
    bankRetry.set(name,Date.now()+30000);
  }).finally(()=>bankJobs.delete(name));
  bankJobs.set(name,job);
  return job;
}
function originalBank(name){
  // File URLs cannot fetch the FLAC files. Original PCM also supports
  // browsers without a native FLAC decoder.
  return new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.onload=()=>{el.remove();resolve()};
    el.onerror=()=>{el.remove();reject(new Error('Instrument unavailable'))};
    el.src='sounds/'+name+'.js';
    document.head.append(el);
  });
}
async function upgradeBank(name){
  if(location.protocol==='file:')return originalBank(name);
  const {rate,rows}=soundBanks[name];
  const abort=new AbortController();
  const limit=setTimeout(()=>abort.abort(),25000);
  let data;
  try{
    const res=await fetch('audio/'+name+'.flac',{signal:abort.signal,priority:'low'});
    if(!res.ok)throw new Error('Instrument unavailable');
    data=await res.arrayBuffer();
  }finally{clearTimeout(limit)}
  let decoded;
  try{
    if(!decoders.has(rate))decoders.set(rate,new OfflineAudioContext(1,1,rate));
    decoded=await decoders.get(rate).decodeAudioData(data);
    if(decoded.sampleRate!==rate||decoded.length!==rows.reduce((n,r)=>n+r.length,0))throw new Error('Wrong length');
  }catch{return originalBank(name)}
  // Keep one buffer per bank. Materialize individual notes only as needed.
  const pcm=decoded.getChannelData(0);
  let offset=0;
  samples[name]=rows.map(row=>{
    const values=pcm.subarray(offset,offset+row.length);
    offset+=row.length;
    return {...row,values};
  });
}
function bankFor(s,m,v){
  const hard=soundBanks[s+'Hard']?.rows;
  return hard&&v>=articulation[s][4]&&m>=hard[0].n-3&&m<=hard.at(-1).n+3?s+'Hard':s;
}
function warmBacking(){
  if(beat){requestBank('kit');if(bass)requestBank('bass')}
  for(const l of layers)if(layerLevel(l)){
    const needed=new Set();
    for(const e of l.events){
      if(e.op==='drum')needed.add('kit');
      if(e.op==='start')needed.add(bankFor(e.s,e.m,e.v));
    }
    for(const name of needed)requestBank(name);
  }
}
