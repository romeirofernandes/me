// Island-wide voice. The island socket carries the WebRTC handshake and the
// audio itself flows directly between explorers who have joined voice.
// Everyone in voice hears everyone else at full volume, wherever they stand.
const ice=[{urls:["stun:stun.cloudflare.com:3478","stun:stun.l.google.com:19302"]}];
const maxPeers=16,bitrate=64000;

// Ask for wideband speech: a higher Opus bitrate, mono, forward error
// correction for lost packets and no silence gating that clips word starts.
function tune(description){
  const sdp=description.sdp,pt=sdp.match(/a=rtpmap:(\d+) opus\/48000/)?.[1];
  if(!pt)return description;
  const extra="maxaveragebitrate="+bitrate+";stereo=0;sprop-stereo=0;useinbandfec=1;usedtx=0;maxplaybackrate=48000";
  const line=new RegExp("a=fmtp:"+pt+" ([^\\r\\n]*)");
  const tuned=line.test(sdp)
    ?sdp.replace(line,(_,params)=>"a=fmtp:"+pt+" "+params.split(";").filter(p=>!/^(maxaveragebitrate|stereo|sprop-stereo|useinbandfec|usedtx|maxplaybackrate)=/.test(p)).concat(extra).join(";"))
    :sdp.replace(new RegExp("(a=rtpmap:"+pt+" opus/48000/2\\r?\\n)"),"$1a=fmtp:"+pt+" "+extra+"\r\n");
  return {type:description.type,sdp:tuned};
}

export function voiceChat(s,send){
  let mic=null,joined=false;
  const peers=new Map(),listeners=new Set();
  const changed=()=>listeners.forEach(f=>f({joined,talking:!!mic}));

  // One audio lane each way. The caller opens it; the answerer adopts it from the
  // offer. The microphone is swapped in later without renegotiating.
  function lane(peer,transceiver){
    transceiver.direction="sendrecv";peer.sender=transceiver.sender;
    if(mic)peer.sender.replaceTrack(mic.getAudioTracks()[0]).catch(()=>{});
  }
  async function raise(peer){
    // Let the encoder use the full speech budget once the lane is negotiated.
    try{
      const parameters=peer.sender.getParameters();
      if(!parameters.encodings?.length)return;
      parameters.encodings[0].maxBitrate=bitrate;parameters.encodings[0].priority="high";
      await peer.sender.setParameters(parameters);
    }catch{/* older browsers keep their default */}
  }
  function open(id,caller=false){
    if(peers.has(id))return peers.get(id);
    const pc=new RTCPeerConnection({iceServers:ice});
    const peer={pc,id,queue:[],ready:false,sender:null};
    if(caller)lane(peer,pc.addTransceiver("audio",{direction:"sendrecv"}));
    pc.onicecandidate=e=>{if(e.candidate)send({type:"rtc",to:id,data:{candidate:e.candidate.toJSON()}})};
    pc.ontrack=e=>{
      // Play the voice straight from the stream: no filters between it and the speakers.
      const element=peer.element??=new Audio();
      element.autoplay=true;element.playsInline=true;
      element.srcObject=e.streams[0]??new MediaStream([e.track]);
      element.play().catch(()=>{});
    };
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==="connected")raise(peer);
      if(["failed","closed"].includes(pc.connectionState))close(id);
    };
    peers.set(id,peer);
    return peer;
  }
  function close(id){
    const peer=peers.get(id);if(!peer)return;
    peers.delete(id);
    try{peer.pc.close()}catch{/* already closed */}
    if(peer.element){peer.element.pause();peer.element.srcObject=null}
  }
  async function call(id){
    const peer=open(id,true);
    await peer.pc.setLocalDescription(tune(await peer.pc.createOffer()));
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
        await peer.pc.setLocalDescription(tune(await peer.pc.createAnswer()));
        send({type:"rtc",to:from,data:{sdp:peer.pc.localDescription.toJSON()}});
      }
    }else if(data.candidate){
      const peer=peers.get(from);if(!peer)return;
      if(peer.ready)await peer.pc.addIceCandidate(data.candidate).catch(()=>{});
      else peer.queue.push(data.candidate);
    }
  }
  // Called with each room snapshot: connect to everyone in voice, drop who left.
  function sync(players,id){
    if(!joined)return;
    const present=new Set(players.filter(p=>p.id!==id&&p.voice).map(p=>p.id));
    for(const peerId of [...peers.keys()])if(!present.has(peerId))close(peerId);
    // The explorer with the smaller id places the call, so two offers never cross.
    for(const peerId of [...present].sort().slice(0,maxPeers))
      if(!peers.has(peerId)&&id<peerId)call(peerId).catch(()=>close(peerId));
  }
  function join(){
    if(joined)return;
    joined=true;send({type:"voice",on:true});changed();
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
      mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,sampleRate:48000,
        echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    }catch{changed();return false}
    const track=mic.getAudioTracks()[0];
    if("contentHint" in track)track.contentHint="speech";
    for(const peer of peers.values())peer.sender?.replaceTrack(track).catch(()=>{});
    changed();return true;
  }
  // A dropped island connection ends every call; joining again re-announces voice.
  function reconnected(){if(joined)send({type:"voice",on:true})}
  function lost(){for(const id of [...peers.keys()])close(id)}
  return {join,leave,setMic,sync,signal,update(){},reconnected,lost,
    get joined(){return joined},get talking(){return !!mic},onChange(f){listeners.add(f)}};
}
