import {profile as p} from '../config/profile'
const music=typeof Audio==="undefined"?undefined:new Audio()
if(music){
music.loop=true
music.preload='none'
music.src=import.meta.env.BASE_URL+'assets/sounds/vale.mp3'
}
let ctx:AudioContext|undefined, noise:AudioBuffer
let lobby=true
export function soundSettings(inLobby=lobby){
  lobby=inLobby
  if(!music)return
  music.volume=p.music*.006
  if(lobby && p.sound && p.music)void music.play().catch(()=>{})
  else music.pause()
}
export function unlock(){
  if(!ctx && window.AudioContext){
    ctx=new AudioContext()
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(ctx?.state==='suspended')void ctx.resume()
  soundSettings()
}
// 짧은 잡음과 피치 변화를 겹쳐 공간감 있는 효과음을 만든다.
export function fx(type:'click'|'step'|'shot'|'warning'|'loot'|'hit'|'reload'|'jump'|'grass'|'water',pan=0,level=1,pitch=1){
  if(!ctx||!p.sound||!p.volume)return
  const c=ctx, t=c.currentTime, dest=c.createStereoPanner()
  dest.pan.value=Math.max(-1,Math.min(1,pan));dest.connect(c.destination)
  const layer=(hz:number,end:number,d:number,volume:number,noisy=false)=>{
    const gain=c.createGain(),filter=c.createBiquadFilter()
    const src=noisy?c.createBufferSource():c.createOscillator()
    if(src instanceof AudioBufferSourceNode)src.buffer=noise
    const f=src instanceof OscillatorNode?src.frequency:filter.frequency
    filter.frequency.value=7500
    f.setValueAtTime(hz*pitch,t); f.exponentialRampToValueAtTime(end*pitch,t+d)
    gain.gain.value=volume*p.volume/100*level
    gain.gain.exponentialRampToValueAtTime(.00001,t+d)
    src.connect(filter).connect(gain).connect(dest);src.start();src.stop(t+d)
    src.onended=()=>{gain.disconnect();filter.disconnect();src.disconnect()}
  }
  switch(type){
    case 'click':layer(700,450,.09,.25);layer(4000,200,.06,.12,true);break
    case 'water':layer(3300,430,.35,.44,true);layer(450,210,.19,.27,true);break
    case 'grass':layer(1900,280,.27,.33,true);layer(180,80,.2,.43,true);break
    case 'step':layer(550+Math.random()*250,100,.2,.65,true);layer(102,52,.12,.18);break
    case 'shot':layer(4700,100,.55,1.5,true);layer(180,42,.36,.95);layer(500,100,.8,.67,true);break
    case 'warning':layer(700,470,.55,.4);break
    case 'jump':layer(800,100,.4,.45,true);break
    case 'loot':layer(480,1180,.18,.34);break
    case 'hit':layer(2000,220,.19,.65,true);layer(230,80,.2,.45);break
    case 'reload':layer(2100,850,.26,.67,true);break
  }
}

// 재생 중인 루프 한 개의 필터와 볼륨만 바꾼다. 멈출 때는 즉시 연결을 해제한다.
let wind:{source:AudioBufferSourceNode,filter:BiquadFilterNode,gain:GainNode}|undefined
export function ambience(active:boolean,air=false,water=false,t=0){
  if(!active||!ctx||!p.volume||!p.sound){
    if(wind){wind.source.stop();wind.source.disconnect();wind.filter.disconnect();wind.gain.disconnect();wind=undefined}
    return
  }
  if(!wind){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    gain.gain.value=0
    filter.type='lowpass'
    source.buffer=noise;source.loop=true;source.playbackRate.value=.67
    source.connect(filter).connect(gain).connect(ctx.destination);source.start()
    wind={source,filter,gain}
  }
  const gust=1+.2*Math.sin(t*1.02)+.12*Math.sin(t*.325)
  wind.filter.frequency.setTargetAtTime(gust*(air?750:water?960:355),ctx.currentTime,.25)
  wind.gain.gain.setTargetAtTime(p.volume*.001*gust*(air?3:water?1.4:.69),ctx.currentTime,.25)
}
