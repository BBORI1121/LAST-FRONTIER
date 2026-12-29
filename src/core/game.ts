import * as T from 'three'
import {Level,initRapier} from '../physics/level'
import {createIsland} from '../world/island'
import {Motion} from '../player/motion'
import {createOperator} from '../player/operator'
import {equipVariant} from '../player/variants'
import {Rig} from '../camera/rig'
import {Input} from './input'
import {profile} from '../config/profile'
import {fx,soundSettings,ambience} from '../audio/sound'
import {$,click,clamp} from '../ui/tools'
import {panel,settings,controls,close} from '../ui/lobby'
import {dispose} from '../ui/preview'
import {actor,Combat,current,eye,type Fighter} from '../weapons/combat'
import {Fleet} from '../vehicles/fleet'
import {Bots} from '../ai/bots'
import {Loot,Kit} from '../inventory/loot'
import {Zone} from '../systems/zone'
import {Flight} from '../systems/flight'
import {Effects} from '../effects/pool'
import {Chart} from '../ui/chart'
import {Hud,result} from '../ui/hud'
import {destinations} from '../systems/deployment'
import '../ui/battle.css'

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
  chart=new Chart(this.island.obstacles)
  effects=new Effects(this.scene)
  player=new Motion()
  rig!:Rig
  models:ReturnType<typeof createOperator>[]=[]
  input=new Input(this.canvas,()=>this.player,c=>this.key(c),()=>this.escape())
  actors:Fighter[]=[]
  combat!:Combat
  loot!:Loot
  fleet!:Fleet
  bots?:Bots
  zone?:Zone
  flight?:Flight
  hud!:Hud
  time=0
  last=0
  stamp=0
  frames=0
  running=false
  finished=false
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
  private clear(){
    this.fleet?.dispose()
    this.flight?.dispose();this.zone?.dispose();this.loot?.dispose()
    this.flight=undefined;this.zone=undefined;this.bots=undefined
    this.chart.reset();this.effects.reset()
    for(const model of this.models){
      model.root.removeFromParent();dispose(model.root)
    }
    if(this.rig){this.rig.camera.removeFromParent();dispose(this.rig.camera)}
    for(const d of this.island.doors)if(d.open)this.level.toggle(d)
  }
  start(){
    this.clear()
    this.running=true;this.finished=false;this.time=0
    this.player=new Motion()
    this.hud=new Hud()
    this.fleet=new Fleet(this.scene,this.level,this.island.obstacles)
    this.loot=new Loot(this.scene,this.island.lootSpots,this.level)
    this.rig=new Rig(profile.accent)
    this.scene.add(this.rig.camera)
    this.actors=[actor(0,this.player.pos,this.loot.kit)]
    if(profile.battle){
      for(let i=1;i<20;i++){
        const kit=new Kit()
        const bot=actor(i,new T.Vector3(),kit)
        Object.defineProperty(bot,'meds',{get:()=>kit.meds,set:(n:number)=>kit.meds=n})
        this.actors.push(bot)
      }
      this.bots=new Bots(this.level,this.island.doors,profile.difficulty)
      this.bots.obscured=(a,b)=>this.effects.obscured(a,b)
      this.zone=new Zone(this.scene,this.island.obstacles)
      const targets=destinations(20,this.island.obstacles)
      this.flight=new Flight(this.scene,this.actors,targets,this.island.obstacles)
      this.player.yaw=this.actors[0].yaw
    }
    this.models=this.actors.map(a=>{
      const model=createOperator(a.id?['#c3b18b','#81a586','#cf6931'][a.id%3]:profile.accent,a.id>0)
      this.scene.add(model.root)
      return model
    })
    this.combat=new Combat(this.actors,this.level,{
      shot:(a,dir)=>this.shot(a,dir),
      impact:(pos,hit)=>this.effects.burst(pos,hit?'hit':'stone'),
      damaged:(a,source,head)=>{
        if(source?.id===0){fx('hit');this.hud.hit(this.time,!!head)}
        if(a.id===0&&source)this.hud.damaged(this.time,this.player.yaw,a,source)
      },
      death:(a,source)=>{
        this.hud.killed(this.time,a,source)
        this.loot.drop(a.pos,a.kit as Kit)
      }
    })
    this.resume()
  }
  private shot(a:Fighter,dir:T.Vector3){
    const p=this.player,dist=a.pos.distanceTo(p.pos)
    if(!a.id){
      this.bots?.hear(p.pos,0,120)
      p.pitch=clamp(p.pitch+current(a).recoil*(1-.14*a.kit.grip)*(p.aiming?.72:1),-1.36,1.36)
      p.yaw+=(Math.random()-.5)*.012
    }
    if(dist>210)return
    const d=a.pos.clone().sub(p.pos).normalize()
    const pan=d.x*Math.cos(p.yaw)-d.z*Math.sin(p.yaw)
    fx('shot',pan,1/(1+.055*dist),.76+current(a).rpm*.00066)
    const muzzle=(a.id===0&&p.first?this.rig.weapon:this.models[a.id]).muzzle.getWorldPosition(new T.Vector3())
    if(muzzle.distanceTo(a.pos)>3)muzzle.copy(eye(a)).addScaledVector(dir,.65)
    this.effects.burst(muzzle,'flash')
    this.effects.burst(muzzle.addScaledVector(dir,-.4),'shell')
  }
  resume(){
    close();this.resize();this.hud.bindings()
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
  private freeze(key=''){
    ambience(false);this.fleet.stopSound()
    this.input.pause();this.input.modalKey=key
    this.renderer.setAnimationLoop(null)
  }
  pause(){
    this.freeze()
    panel('PAUSED','일시정지',`<button class="primary" id="resume">계속하기</button><button class="secondary" id="setup">설정</button><button class="secondary" id="guide">조작법</button><button class="secondary" id="back">로비로 돌아가기</button>`,()=>this.resume())
    click('resume',()=>this.resume())
    click('setup',()=>settings(()=>this.pause()))
    click('guide',()=>controls(()=>this.pause()))
    click('back',()=>this.home())
  }
  home(){
    this.running=false;this.freeze()
    close();$('game').hidden=true;$('home').hidden=false
    soundSettings(true)
  }
  door(){
    const p=this.player.pos
    return this.island.doors.find(d=>Math.hypot(d.x-p.x,d.z-p.z)<2.6&&Math.abs(p.y+1-d.obstacle.y)<2)
  }
  key(c:string){
    const p=this.player,a=this.actors[0],k=this.loot.kit
    if(c==='KeyM'){
      this.freeze(c);this.chart.show(p.pos,p.yaw,()=>this.resume(),this.zone,this.flight?.route);return
    }
    if(a.air){this.flight?.key(c);return}
    if(c==='KeyF'&&this.fleet.interact(p)){
      a.reload=a.healing=0
      this.input.firing=this.input.pressed=false
      return
    }
    if(this.fleet.driving)return
    p.action(c)
    if(c==='Tab'){
      this.freeze(c);a.reload=0
      this.loot.inventory(p.pos,()=>this.resume())
    }else if(c==='KeyF'){
      const door=this.door()
      if(door){
        const o=door.obstacle
        if(door.open&&Math.abs(p.pos.x-o.x)<o.w/2+.34&&Math.abs(p.pos.z-o.z)<o.d/2+.34){
          this.hud.say(this.time,'출입구에서 한 걸음 떨어지세요');return
        }
        this.level.toggle(door);fx('reload')
      }else{
        const got=this.loot.pickup(p.pos,k)
        if(got){a.reload=0;a.pickup=1;this.hud.say(this.time,got);fx('loot')}
      }
    }else if(c==='KeyR'){
      if(this.combat.reload(a))fx('reload')
    }else if(c==='KeyH'){
      if(this.combat.heal(a))fx('loot')
      else this.hud.say(this.time,a.hp===100?'이미 체력이 가득 찼습니다':'구급상자를 확인하세요')
    }else if(c==='KeyB'&&current(a).auto){a.auto=!a.auto;fx('click')}
    else if(c==='KeyG'){
      if(k.smoke){
        k.smoke--;this.effects.puff(eye(a),p.facing,this.time,this.level);fx('jump')
      }else this.hud.say(this.time,'연막이 없습니다')
    }else if(/^Digit[123]$/.test(c)){
      this.combat.switch(a,+c[5]-1);fx('reload')
    }
  }
  get alive(){return this.actors.reduce((n,a)=>n+Number(a.hp>0),0)}
  private fire(a:Fighter){
    // 시점에서 조준 지점을 먼저 찾고, 실제 발사 위치에서 해당 지점을 향한다.
    const cam=this.rig.camera,dir=cam.getWorldDirection(new T.Vector3())
    const origin=eye(a)
    const side=new T.Vector3(Math.cos(a.yaw),0,-Math.sin(a.yaw)).multiplyScalar(Math.sign(this.player.lean))
    const lean=Math.abs(this.player.lean)*.34
    if(lean>.01)origin.addScaledVector(side,Math.max(0,this.level.ray(origin,side,lean)-.02))
    let dist=this.level.ray(cam.position,dir,350)
    const ray=new T.Ray(cam.position,dir)
    for(const b of this.actors){
      if(!b.id||b.hp<=0)continue
      const point=eye(b);point.y-=.56
      if(ray.distanceToPoint(point)<1.05)dist=Math.min(dist,cam.position.distanceTo(point))
    }
    const aim=ray.at(dist,new T.Vector3()).sub(origin)
    if(aim.dot(dir)<.1)aim.copy(dir)
    this.combat.shoot(a,aim.normalize(),origin)
  }
  update(dt:number){
    this.time+=dt
    const p=this.player,a=this.actors[0],input=this.input
    a.yaw=p.yaw
    const falling=a.air
    if(this.flight&&this.time<90)this.flight.step(dt,input.keys)
    if(falling&&!a.air){p.landing=1;fx('step',0,1.5)}
    if(this.fleet.driving){
      this.fleet.step(dt,input.keys,p)
      a.aim=p.aiming=false;a.speed=0
      input.firing=input.pressed=false
    }else if(!a.air){
      p.step(dt,input.keys,this.level)
      a.speed=p.speed;a.aim=p.aiming;a.eye=p.eye
      if(input.pressed||input.firing&&current(a).auto&&a.auto){
        if(a.cooldown<=0&&!a.reload){this.fire(a);input.pressed=false}
      }
    }
    // 교체 도중 눌린 단발 입력은 발사 가능한 다음 스텝까지 잠시 보존한다.
    if(a.air||a.cooldown<=0||a.cooldown>.23||a.reload>0)input.pressed=false
    const z=this.zone
    if(z){
      z.step(dt)
      this.bots!.step(dt,this.time,this.actors,{...z.next,r:z.next.r+(z.current.r-z.next.r)*.35},this.loot.remaining,
        (bot,dir)=>{this.combat.shoot(this.actors[bot.id],dir)},
        bot=>{
          const b=this.actors[bot.id]
          const got=this.loot.pickup(b.pos,b.kit as Kit)
          if(got){b.pickup=1;b.reload=0}
          return !!got
        })
      for(const u of this.actors){
        if(!u.air&&(z.current.r<=0||Math.hypot(u.pos.x-z.current.x,u.pos.z-z.current.z)>z.current.r)){
          this.combat.hurt(u,z.damage*dt)
        }
      }
    }
    this.combat.tick(dt)
    if(z&&(a.hp<=0||this.alive<=1))this.finished=true
  }
  private render(dt:number){
    const p=this.player,a=this.actors[0]
    ambience(true,a.air,p.pos.y<.5,this.time)
    this.island.update(p.pos.x,p.pos.z,this.time)
    equipVariant(this.rig.weapon,a.kit.weapons[a.kit.slot],profile.accent)
    let visible=true
    this.fleet.frame(p,this.time,dt,this.rig.camera)
    if(this.fleet.driving){
      this.rig.weapon.gun.visible=false
      visible=false
    }else if(a.air){
      this.rig.weapon.gun.visible=false
      this.flight!.frame(this.rig.camera,p.pitch)
    }else{
      visible=this.rig.frame(dt,p,this.level,a.kick,Math.sin(Math.PI*a.reload/current(a).reload),Math.max(15,40-a.kit.scope*7))
    }
    for(const u of this.actors){
      const m=this.models[u.id]
      m.root.visible=(u.id!==0||visible)&&!this.flight?.onPlane(u.id)&&u.pos.distanceToSquared(p.pos)<195**2&&u.death<1
      if(!m.root.visible)continue
      const accent=u.id?['#c3b18b','#81a586','#cf6931'][u.id%3]:profile.accent
      const weapon=u.kit.weapons[u.kit.slot]
      equipVariant(m,weapon,accent,u.id>0)
      m.gun.visible=!u.air
      m.root.position.copy(u.pos);m.root.rotation.y=u.yaw
      m.update({time:this.time,speed:u.speed,stance:u.id?'stand':p.stance,air:u.air||(!u.id&&!p.grounded),
        aim:u.aim,kick:u.kick,reload:u.reload/current(u).reload,lean:u.id?0:p.lean,pitch:u.id?0:p.pitch,
        dead:u.death,hit:u.hit,pickup:u.pickup})
    }
    this.loot.frame(p.pos,this.time)
    this.effects.frame(dt,this.time,this.combat.shots)
    this.renderer.render(this.scene,this.rig.camera)
    const door=this.door()
    const vehicle=this.fleet.hint(p)
    const hint=a.air?this.flight!.hint:vehicle|| (door?'[ F ]  문 '+(door.open?'닫기':'열기'):this.loot.hint(p.pos))
    this.hud.show(this.time,p,a,this.alive,this.zone,hint)
    $('hint').classList.toggle('ride',this.fleet.driving)
    if(this.fleet.driving)$('weapon').hidden=$('aim').hidden=true
    this.chart.mini(this.time,p.pos,p.yaw,this.zone,a.air?this.flight?.route:undefined)
  }
  frame=(now:number)=>{
    const elapsed=Math.min(.2,Math.max(.001,(now-this.last)/1000))
    this.last=now
    // 느린 장치에서도 벽을 건너뛰지 않도록 한 물리 스텝은 1/60초 이하로 제한한다.
    const steps=Math.ceil(elapsed*60)
    for(let i=0;i<steps&&!this.finished;i++)this.update(elapsed/steps)
    this.render(elapsed)
    if(this.finished){
      this.freeze()
      const a=this.actors[0],rank=a.hp>0?1:Math.max(2,this.alive+1)
      result(a,this.time,rank,this.player.distance,()=>this.start(),()=>this.home())
      return
    }
    this.frames++
    if(now-this.stamp>=700){
      const heap=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory
      $('perf').textContent=`${(1000*this.frames/(now-this.stamp)).toFixed(1)} FPS · JS ${heap?Math.round(heap.usedJSHeapSize/1048576)+' MB':'측정 불가'} · ${this.renderer.info.render.calls} draws`
      this.stamp=now;this.frames=0
    }
  }
}
