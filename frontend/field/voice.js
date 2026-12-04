import {course} from "./places.js";

// Proximity voice. The island socket carries the WebRTC handshake and the
// audio itself flows directly between explorers who have both joined voice.
// Each voice is placed around the listener and fades out with distance.
const ice=[{urls:["stun:stun.cloudflare.com:3478","stun:stun.l.google.com:19302"]}];
const connectWithin=45,dropBeyond=60,maxPeers=10;

export function voiceChat(s,send){
  let ctx,out,mic=null,joined=false,me=null;
  const peers=new Map(),listeners=new Set();
  const changed=()=>listeners.forEach(f=>f({joined,talking:!!mic}));

  function audio(){
    if(!ctx){
      ctx=new AudioContext();
      out=ctx.createGain();out.gain.value=1.15;out.connect(ctx.destination);
    }
    ctx.resume?.();
    return ctx;
  }
  // One audio lane each way. The caller opens it; the answerer adopts it from the
  // offer. The microphone is swapped in later without renegotiating.
  function lane(peer,transceiver){
    transceiver.direction="sendrecv";peer.sender=transceiver.sender;
    if(mic)peer.sender.replaceTrack(mic.getAudioTracks()[0]).catch(()=>{});
  }
  function open(id,caller=false){
    if(peers.has(id))return peers.get(id);
    const pc=new RTCPeerConnection({iceServers:ice});
    const peer={pc,id,queue:[],ready:false,sender:null};
    if(caller)lane(peer,pc.addTransceiver("audio",{direction:"sendrecv"}));
    pc.onicecandidate=e=>{if(e.candidate)send({type:"rtc",to:id,data:{candidate:e.candidate.toJSON()}})};
    pc.ontrack=e=>{
      const stream=e.streams[0]??new MediaStream([e.track]);
      // Chrome only feeds a remote stream to Web Audio while a media element plays it.
      peer.element=new Audio();peer.element.muted=true;peer.element.srcObject=stream;peer.element.play().catch(()=>{});
      const c=audio(),source=c.createMediaStreamSource(stream);
      peer.panner=new PannerNode(c,{panningModel:"HRTF",distanceModel:"linear",refDistance:2.5,maxDistance:38,rolloffFactor:1});
      source.connect(peer.panner).connect(out);
    };
    pc.onconnectionstatechange=()=>{if(["failed","closed"].includes(pc.connectionState))close(id)};
    peers.set(id,peer);
    return peer;
  }
  function close(id){
    const peer=peers.get(id);if(!peer)return;
    peers.delete(id);
    try{peer.pc.close()}catch{/* already closed */}
    peer.panner?.disconnect();
    if(peer.element){peer.element.srcObject=null}
  }
  async function call(id){
    const peer=open(id,true);
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    send({type:"rtc",to:id,data:{sdp:peer.pc.localDescription.toJSON()}});
  }
  async function signal(from,data){
    if(!joined||!data)return;
    if(data.sdp){
      const peer=data.sdp.type==="offer"?open(from):peers.get(from);
      if(!peer)return;
      await peer.pc.setRemoteDescription(data.sdp);
      peer.ready=true;
      for(const candidate of peer.queue.splice(0))await peer.pc.addIceCandidate(candidate).catch(()=>{});
      if(data.sdp.type==="offer"){
        const transceiver=peer.pc.getTransceivers().find(t=>t.receiver.track.kind==="audio");
        if(transceiver&&!peer.sender)lane(peer,transceiver);
        await peer.pc.setLocalDescription(await peer.pc.createAnswer());
        send({type:"rtc",to:from,data:{sdp:peer.pc.localDescription.toJSON()}});
      }
    }else if(data.candidate){
      const peer=peers.get(from);if(!peer)return;
      if(peer.ready)await peer.pc.addIceCandidate(data.candidate).catch(()=>{});
      else peer.queue.push(data.candidate);
    }
  }
  // Called with each room snapshot: connect to nearby voices, let distant ones go.
  function sync(players,id){
    me=id;
    if(!joined)return;
    const present=new Map(players.filter(p=>p.id!==id&&p.voice).map(p=>[p.id,p]));
    for(const peerId of [...peers.keys()]){
      const p=present.get(peerId);
      if(!p||course(s,p).distance>dropBeyond)close(peerId);
    }
    const nearby=[...present.values()].map(p=>({p,d:course(s,p).distance}))
      .filter(({d})=>d<connectWithin).sort((a,b)=>a.d-b.d).slice(0,maxPeers);
    // The explorer with the smaller id places the call, so two offers never cross.
    for(const {p} of nearby)if(!peers.has(p.id)&&id<p.id)call(p.id).catch(()=>close(p.id));
  }
  // Place every voice where its explorer stands, relative to the camera.
  function update(){
    if(!ctx||!peers.size)return;
    for(const peer of peers.values()){
      const p=s.visitors.get(peer.id);
      if(!peer.panner||!p)continue;
      const path=course(s,p),angle=path.bearing-s.yaw,d=Math.max(.1,path.distance);
      peer.panner.positionX.value=Math.sin(angle)*d;
      peer.panner.positionY.value=(p.y??0)-(s.y??0);
      peer.panner.positionZ.value=-Math.cos(angle)*d;
    }
  }
  function join(){
    if(joined)return;
    audio();joined=true;send({type:"voice",on:true});changed();
  }
  function leave(){
    if(!joined)return;
    setMic(false);
    for(const id of [...peers.keys()])close(id);
    joined=false;send({type:"voice",on:false});changed();
  }
  async function setMic(on){
    if(!on){
      if(mic){mic.getTracks().forEach(t=>t.stop());mic=null}
      for(const peer of peers.values())peer.sender?.replaceTrack(null).catch(()=>{});
      changed();return true;
    }
    if(mic)return true;
    join();
    try{
      mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    }catch{changed();return false}
    for(const peer of peers.values())peer.sender?.replaceTrack(mic.getAudioTracks()[0]).catch(()=>{});
    changed();return true;
  }
  // A dropped island connection ends every call; joining again re-announces voice.
  function reconnected(){if(joined)send({type:"voice",on:true})}
  function lost(){for(const id of [...peers.keys()])close(id)}
  return {join,leave,setMic,sync,signal,update,reconnected,lost,
    get joined(){return joined},get talking(){return !!mic},onChange(f){listeners.add(f)}};
}
