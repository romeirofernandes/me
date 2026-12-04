// Island-wide voice. The island socket carries the WebRTC handshake and the
// audio itself flows directly between explorers who have joined voice.
// Everyone in voice hears everyone else at full volume, wherever they stand.
// Until the island hands over its relay servers, try direct routes only.
const direct=[{urls:["stun:stun.cloudflare.com:3478","stun:stun.l.google.com:19302"]}];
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
  let mic=null,joined=false,joinedAt=0,ice=direct,relayed=false,others=0;
  const peers=new Map(),listeners=new Set(),retryAt=new Map(),muted=new Set();
  const linked=()=>[...peers.values()].filter(p=>p.pc.connectionState==="connected").length;
  const changed=()=>listeners.forEach(f=>f({joined,talking:!!mic,linked:linked(),others}));
  // Browsers can refuse to start audio before the page has been touched; the
  // next tap or key press starts any voice that was held back.
  function resume(){for(const element of muted)element.play().then(()=>muted.delete(element),()=>{})}
  for(const event of ["pointerdown","keydown","touchend"])window.addEventListener(event,resume,{capture:true,passive:true});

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
      const element=peer.element??=document.body.appendChild(Object.assign(document.createElement("audio"),{autoplay:true,hidden:true}));
      element.playsInline=true;
      element.srcObject=e.streams[0]??new MediaStream([e.track]);
      element.play().catch(()=>muted.add(element));
    };
    pc.onconnectionstatechange=()=>{
      const state=pc.connectionState;
      if(state==="connected"){raise(peer);retryAt.delete(id)}
      // A broken link is torn down and placed again a moment later.
      if(state==="failed")fail(id);
      if(state==="disconnected")setTimeout(()=>{if(peers.get(id)===peer&&pc.connectionState==="disconnected")fail(id)},5000);
      changed();
    };
    peers.set(id,peer);
    return peer;
  }
  function close(id){
    const peer=peers.get(id);if(!peer)return;
    peers.delete(id);
    try{peer.pc.close()}catch{/* already closed */}
    if(peer.element){peer.element.pause();peer.element.srcObject=null;peer.element.remove();muted.delete(peer.element)}
    changed();
  }
  function fail(id){close(id);retryAt.set(id,performance.now()+2500)}
  async function call(id){
    const peer=open(id,true);
    await peer.pc.setLocalDescription(tune(await peer.pc.createOffer()));
    send({type:"rtc",to:id,data:{sdp:peer.pc.localDescription.toJSON()}});
  }
  async function signal(from,data){
    if(!joined||!data)return;
    if(data.sdp){
      // A fresh offer replaces whatever was left of an earlier attempt.
      if(data.sdp.type==="offer")close(from);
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
    if(present.size!==others){others=present.size;changed()}
    // Give the relay servers a moment to arrive before the first calls.
    if(!relayed&&performance.now()-joinedAt<2000)return;
    // The explorer with the smaller id places the call, so two offers never cross.
    const now=performance.now();
    for(const peerId of [...present].sort().slice(0,maxPeers))
      if(!peers.has(peerId)&&id<peerId&&!(retryAt.get(peerId)>now))call(peerId).catch(()=>fail(peerId));
  }
  // The island's relay servers, sent each time voice is switched on.
  function relays(servers){
    if(!Array.isArray(servers)||!servers.length)return;
    ice=servers;relayed=true;
  }
  function join(){
    if(joined)return;
    joined=true;joinedAt=performance.now();send({type:"voice",on:true});changed();
  }
  function leave(){
    if(!joined)return;
    setMic(false);
    for(const id of [...peers.keys()])close(id);
    joined=false;others=0;retryAt.clear();send({type:"voice",on:false});changed();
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
  return {join,leave,setMic,sync,signal,relays,update(){},reconnected,lost,
    get joined(){return joined},get talking(){return !!mic},onChange(f){listeners.add(f)}};
}
