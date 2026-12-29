import * as T from 'three'
import {Level,initRapier} from '../physics/level'
import {createIsland} from '../world/island'
import {Motion} from '../player/motion'
import {createOperator} from '../player/operator'
import {Rig} from '../camera/rig'
import {Input} from './input'
import {profile} from '../config/profile'
import {fx,soundSettings} from '../audio/sound'
import {$,click,icons,icon} from '../ui/tools'
import {panel,settings,controls,close} from '../ui/lobby'
import {dispose} from '../ui/preview'

export async function createGame(){
  await initRapier()
  return new Game()
}
export class Game{
  canvas=$<HTMLCanvasElement>('view')
  renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,powerPreference:'high-performance'})
  scene=new T.Scene()
  island=createIsland(this.scene)
  level=new Level(this.island.obstacles)
  player=new Motion()
  rig=new Rig(profile.accent)
  model=createOperator(profile.accent)
  input=new Input(this.canvas,()=>this.player,c=>this.key(c),()=>this.escape())
  time=0
  last=0
  stamp=0
  frames=0
  running=false
  constructor(){
    this.renderer.toneMapping=T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure=1.1
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    window.addEventListener('resize',()=>{if(this.running)this.resize()})
    if(import.meta.env.DEV)Object.assign(window,{frontier:this})
  }
  resize(){
    this.renderer.shadowMap.enabled=profile.quality>=2
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,[.55,.75,1,1.3,1.75][profile.quality]))
    this.renderer.setSize(innerWidth,innerHeight,false)
    this.rig.camera.aspect=innerWidth/innerHeight
    this.rig.camera.updateProjectionMatrix()
    $('perf').hidden=!profile.monitor
  }
  start(){
    this.running=true
    for(const d of this.island.doors)if(d.open)this.level.toggle(d)
    for(const obj of [this.model.root,this.rig.camera]){this.scene.remove(obj);dispose(obj)}
    this.model=createOperator(profile.accent)
    this.rig=new Rig(profile.accent)
    this.scene.add(this.model.root,this.rig.camera)
    this.player=new Motion()
    this.time=0
    $('hud').innerHTML=`<div id="compass"></div><div id="alive">자유 탐색</div>
    <div id="aim"><i></i></div><div id="hint"></div>
    <div id="health">${icon('heart-pulse')} <b>100</b><span></span></div>
    <div id="weapon">VX-4</div><div id="help"><kbd>V</kbd> 시점 전환　<kbd>Esc</kbd> 메뉴</div>`
    icons();this.resume()
  }
  resume(){
    close();this.resize()
    this.last=this.stamp=performance.now();this.frames=0
    this.input.play()
    this.renderer.setAnimationLoop(this.frame)
  }
  escape(){
    if(!this.running)return
    if(!this.input.active){
      if($('close'))$('close').click()
      return
    }
    this.pause()
  }
  pause(){
    this.input.pause()
    this.renderer.setAnimationLoop(null)
    panel('PAUSED','일시정지',`<button class="primary" id="resume">계속하기</button><button class="secondary" id="setup">설정</button><button class="secondary" id="guide">조작법</button><button class="secondary" id="back">로비로 돌아가기</button>`,()=>this.resume())
    click('resume',()=>this.resume())
    click('setup',()=>settings(()=>this.pause()))
    click('guide',()=>controls(()=>this.pause()))
    click('back',()=>this.home())
  }
  home(){
    this.running=false;this.input.pause()
    this.renderer.setAnimationLoop(null)
    close();$('game').hidden=true;$('home').hidden=false
    soundSettings(true)
  }
  door(){
    const p=this.player.pos
    return this.island.doors.find(d=>Math.hypot(d.x-p.x,d.z-p.z)<2.6&&Math.abs(p.y+1-d.obstacle.y)<2)
  }
  key(c:string){
    this.player.action(c)
    if(c==='KeyF'){
      const d=this.door()
      if(d){this.level.toggle(d);fx('reload')}
    }
  }
  update(dt:number){
    this.time+=dt
    this.player.step(dt,this.input.keys,this.level)
  }
  frame=(now:number)=>{
    const elapsed=Math.min(.18,Math.max(.001,(now-this.last)/1000))
    this.last=now
    // 느린 장치에서도 벽을 건너뛰지 않도록 한 물리 스텝은 1/60초 이하로 제한한다.
    const steps=Math.ceil(elapsed*60)
    for(let i=0;i<steps;i++)this.update(elapsed/steps)
    const p=this.player
    this.island.update(p.pos.x,p.pos.z,this.time)
    this.model.root.visible=this.rig.frame(elapsed,p,this.level)
    this.model.root.position.copy(p.pos);this.model.root.rotation.y=p.yaw
    this.model.update({time:this.time,speed:p.speed,stance:p.stance,air:!p.grounded,aim:p.aiming,kick:0,reload:0,lean:p.lean,pitch:p.pitch,dead:0})
    this.renderer.render(this.scene,this.rig.camera)
    const dir=(Math.round(-p.yaw*180/Math.PI)%360+360)%360
    $('compass').textContent=`${['N','NE','E','SE','S','SW','W','NW'][Math.round(dir/45)%8]}   ${String(dir).padStart(3,'0')}°`
    const door=this.door()
    $('hint').textContent=door?'[ F ]  문 '+(door.open?'닫기':'열기'):''
    this.frames++
    if(now-this.stamp>=700){
      const heap=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory
      $('perf').textContent=`${Math.round(1000*this.frames/(now-this.stamp))} FPS · JS ${heap?Math.round(heap.usedJSHeapSize/1048576)+' MB':'측정 불가'} · ${this.renderer.info.render.calls} draws`
      this.stamp=now;this.frames=0
    }
  }
}
