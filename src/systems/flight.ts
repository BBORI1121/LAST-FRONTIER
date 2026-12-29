import * as T from 'three'
import {heightAt} from '../world/terrain'
import type {Obstacle,Spot} from '../world/scenery'
import {parachute,transport} from './aircraft'

type Flyer={pos:T.Vector3,yaw:number,air:boolean}
type Drop={
  stage:'plane'|'fall'|'chute'|'landed'
  release:number
  start:T.Vector3
  began:number
  open:number
  travel:number
  canopy:T.Group
}

const {lerp,clamp,damp,smoothstep}=T.MathUtils
const altitude=172,span=790,duration=31
const up=new T.Vector3(0,1,0)

export class Flight {
  private craft=transport()
  private drops:Drop[]
  private time=0
  private velocity=new T.Vector3()
  private desired=new T.Vector3()
  private fog?:T.FogExp2
  private density=0
  private group=new T.Group()
  private direction=new T.Vector3()
  readonly route:{ax:number,az:number,bx:number,bz:number}
  constructor(scene:T.Scene,private actors:Flyer[],private targets:Spot[],private obstacles:Obstacle[]=[]){
    // 초기 좌표 객체가 캐릭터와 공유되더라도 착륙점은 움직이지 않게 고정한다.
    this.targets=targets.map(({x,z})=>({x,z}))
    const a=Math.random()*2*Math.PI,offset=(Math.random()-.5)*145
    const x=Math.cos(a),z=Math.sin(a)
    this.direction.set(x,0,z)
    const yaw=Math.atan2(-x,-z)
    const ax=-x*span*.5-z*offset,az=-z*span*.5+x*offset
    this.route={ax,az,bx:ax+x*span,bz:az+z*span}
    const {plane}=this.craft
    plane.position.set(ax,altitude,az)
    plane.rotation.order='YXZ'
    plane.rotation.y=yaw
    this.group.add(plane)
    const chute=parachute()
    this.drops=actors.map((actor,i)=>{
      const canopy=i===0?chute:chute.clone()
      canopy.visible=false
      this.group.add(canopy)
      actor.pos.copy(plane.position)
      actor.yaw=yaw
      actor.air=true
      // 목표와 가장 가까운 경로의 시점에 약간의 편차를 주어 봇별 강하 시간을 정한다.
      const target=this.targets[i]
      const closest=((target.x-ax)*x+(target.z-az)*z)/span
      const release=i===0?duration:clamp(duration*closest+Math.random()*3-1.5,.6,duration-.7)
      return {stage:'plane',release,canopy,start:new T.Vector3(),began:0,open:0,travel:0}
    })
    if(scene.fog instanceof T.FogExp2){
      this.fog=scene.fog
      this.density=scene.fog.density
      this.fog.density=.00196
    }
    scene.add(this.group)
  }
  onPlane(index:number){return this.drops[index]?.stage==='plane'}
  get hint(){
    const stage=this.drops[0].stage
    if(stage==='landed')return ''
    if(stage==='plane')return '[ F ] 강하　·　[ M ] 지도　·　자동 강하 '+Math.max(0,Math.ceil(duration-this.time))+'초'
    const p=this.actors[0].pos
    const h=Math.max(0,Math.round(p.y-heightAt(p.x,p.z)))
    return (stage==='fall'?'[ Space ] 낙하산 전개　·　':'')+'[ WASD ] 이동　·　고도 '+h+' m'
  }
  key(code:string){
    if(code==='KeyF'&&this.onPlane(0))this.release(0)
    if(code==='Space'&&this.drops[0].stage==='fall')this.deploy(this.drops[0])
  }
  private release(i:number) {
    const drop=this.drops[i],actor=this.actors[i],target=this.targets[i]
    drop.stage='fall'
    drop.began=this.time
    actor.pos.y-=7
    drop.start.copy(actor.pos)
    if(i===0){
      this.velocity.copy(this.direction).multiplyScalar(span/duration)
      this.velocity.y=-4
    }else{
      const x=target.x-actor.pos.x,z=target.z-actor.pos.z
      drop.travel=Math.max(5.8,Math.hypot(x,z)/28)
      actor.yaw=Math.atan2(-x,-z)
    }
  }
  private deploy(drop:Drop){
    drop.stage='chute'
    drop.open=this.time
    drop.canopy.visible=true
  }
  private land(i:number,height:number){
    this.actors[i].pos.y=height
    this.actors[i].air=false
    this.drops[i].stage='landed'
    this.drops[i].canopy.visible=false
    if(i===0&&this.fog)this.fog.density=this.density
  }
  private floor(x:number,z:number){
    let h=heightAt(x,z)
    for(const o of this.obstacles){
      if(Math.abs(x-o.x)<o.w*.5+.32&&Math.abs(z-o.z)<o.d*.5+.32)h=Math.max(h,o.y+o.h*.5+.018)
    }
    return h
  }
  private steer(dt:number,keys:Set<string>){
    const drop=this.drops[0],actor=this.actors[0],p=actor.pos
    const ground=this.floor(p.x,p.z)
    if(drop.stage==='fall'&&p.y-ground<48)this.deploy(drop)
    const chute=drop.stage==='chute',v=this.velocity
    const key=(code:string)=>Number(keys.has(code))
    this.desired.set(key('KeyD')-key('KeyA'),0,key('KeyS')-key('KeyW'))
      .normalize().applyAxisAngle(up,actor.yaw).multiplyScalar(chute?14.5:24)
    v.x=damp(v.x,this.desired.x,chute?2.9:1.75,dt)
    v.z=damp(v.z,this.desired.z,chute?2.9:1.75,dt)
    v.y=chute?damp(v.y,-5.25,4.8,dt):Math.max(-35,v.y-17.5*dt)
    // 수평으로 건물에 부딪히면 막힌 축만 멈춘다. 위에서 내려올 때는 지붕에 착지한다.
    const x=clamp(p.x+dt*v.x,-497,497),z=clamp(p.z+dt*v.z,-497,497)
    if(this.floor(x,p.z)<=p.y+.06)p.x=x
    if(this.floor(p.x,z)<=p.y+.06)p.z=z
    p.y+=dt*v.y
    const floor=this.floor(p.x,p.z)
    if(this.fog)this.fog.density=lerp(this.density,.00196,smoothstep(p.y-floor,0,altitude-14))
    if(p.y<=floor)this.land(0,floor)
  }
  private glide(i:number) {
    const d=this.drops[i],p=this.actors[i].pos,target=this.targets[i]
    const since=this.time-d.began
    if(d.stage==='fall'&&since>=2.7)this.deploy(d)
    const t=Math.min(1,since/d.travel)
    p.x=lerp(d.start.x,target.x,t)
    p.z=lerp(d.start.z,target.z,t)
    // 먼저 접근한 뒤 마지막 5초간 목표점 위로 수직 하강한다.
    const y=heightAt(target.x,target.z)
    p.y=lerp(d.start.y,y+38,t)-7.6*Math.max(0,since-d.travel)
    if(p.y<=y)this.land(i,y)
  }
  step(dt:number,keys:Set<string>){
    this.time+=dt
    const {plane,rotors}=this.craft
    const {ax,az,bx,bz}=this.route
    const t=this.time/duration
    plane.visible=this.time<duration+9
    if(plane.visible){
      plane.position.set(lerp(ax,bx,t),altitude+.32*Math.sin(this.time),lerp(az,bz,t))
      plane.rotation.z=Math.sin(this.time*.52)*.034
      for(const prop of rotors)prop.rotation.z=this.time*39
    }
    for(let i=0;i<this.actors.length;i++){
      const actor=this.actors[i],d=this.drops[i]
      if(d.stage==='landed')continue
      if(d.stage==='plane'){
        actor.pos.copy(plane.position)
        if(this.time>=d.release)this.release(i)
        continue
      }
      if(i===0)this.steer(dt,keys)
      else this.glide(i)
      if(d.stage==='chute'){
        const scale=smoothstep(this.time-d.open,0,.51)
        d.canopy.position.copy(actor.pos)
        d.canopy.scale.setScalar(Math.max(.001,scale))
        d.canopy.rotation.set(.026*Math.sin(5*this.time+i),actor.yaw,.038*Math.cos(3*this.time+i),'YXZ')
      }
    }
  }
  frame(camera:T.PerspectiveCamera,pitch:number){
    const actor=this.actors[0],stage=this.drops[0].stage
    if(stage==='landed')return
    const plane=stage==='plane',chute=stage==='chute'
    const bank=plane?.24+.11*Math.sin(this.time*.27):0
    const angle=clamp(pitch-(plane?.46:chute?.37:.54),-1.41,.24)
    const open=chute?smoothstep(this.time-this.drops[0].open,0,.5):0
    camera.rotation.set(angle,actor.yaw+bank,0,'YXZ')
    const pivot=new T.Vector3().copy(actor.pos)
    pivot.y+=plane?0:1.15+open*2.47
    const back=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion)
    let len=plane?Math.max(33,37/camera.aspect):lerp(5.3,Math.max(8.9,8/camera.aspect),open)
    if(!plane&&actor.pos.y<95){
      const ray=new T.Ray(pivot,back),hit=new T.Vector3(),box=new T.Box3()
      for(const o of this.obstacles){
        if(Math.abs(o.x-pivot.x)>o.w*.5+len||Math.abs(o.z-pivot.z)>o.d*.5+len)continue
        box.min.set(o.x-o.w/2,o.y-o.h/2,o.z-o.d/2)
        box.max.set(o.x+o.w/2,o.y+o.h/2,o.z+o.d/2)
        if(ray.intersectBox(box,hit))len=Math.min(len,Math.max(.12,pivot.distanceTo(hit)-.16))
      }
    }
    camera.position.copy(pivot).addScaledVector(back,len)
    camera.position.y=Math.max(camera.position.y,heightAt(camera.position.x,camera.position.z)+.2)
    camera.fov=plane?57:chute?68:76
    camera.updateProjectionMatrix()
  }
  dispose(){
    if(this.fog)this.fog.density=this.density
    this.group.removeFromParent()
    const resources=new Set<T.Material|T.BufferGeometry>()
    this.group.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.LineSegments){
        resources.add(o.geometry)
        resources.add(o.material)
      }
    })
    for(const resource of resources)resource.dispose()
  }
}
