import * as T from 'three'
import {profile} from '../config/profile'
import {fx} from '../audio/sound'
import type {Level} from '../physics/level'
import type {Motion} from '../player/motion'
import type {Obstacle} from '../world/island'
import {heightAt,roadDistance} from '../world/terrain'
import {specs,vehicleModel,type Kind} from './models'

type Vehicle = ReturnType<typeof vehicleModel> & {
  kind:Kind, yaw:number, fuel:number, health:number, unpark?:()=>void
}
const sites:[Kind,number,number,number][]=[
  ['suv',2.5,6,0],['bike',-2.35,-24,0],['boat',0,-68,0],
  ['car',211,-145,0],['buggy',-152,179,0],['bike',-227,-129,0],
  ['suv',65,-282,Math.PI],['buggy',208,170,0],['car',28,316,Math.PI],
  ['boat',111,55,-Math.PI/2],['bike',-311,71,0],['buggy',-2,40,Math.PI]
]
const {damp,clamp}=T.MathUtils
const forward=new T.Vector3(),up=new T.Vector3(0,1,0)

// 분리축 정리로 회전한 차량의 네 면과 상대 물체의 네 면을 각각 투영한다.
function overlaps(x:number,z:number,w:number,d:number,yaw:number,
  ox:number,oz:number,ow:number,od:number,angle=0){
  const dx=Math.abs(ox-x),dz=Math.abs(oz-z)
  if(dx>(w+d+ow+od)/2||dz>(w+d+ow+od)/2)return false
  const c=Math.abs(Math.cos(yaw-angle)),s=Math.abs(Math.sin(yaw-angle))
  const u=ox-x,v=oz-z
  const co=Math.cos(yaw),si=Math.sin(yaw),a=Math.cos(angle),b=Math.sin(angle)
  return 2*Math.abs(co*u-si*v)<w+c*ow+s*od && 2*Math.abs(si*u+co*v)<d+s*ow+c*od
      && 2*Math.abs(a*u-b*v)<ow+c*w+s*d && 2*Math.abs(b*u+a*v)<od+s*w+c*d
}

class Engine{
  private context?:AudioContext
  private osc?:OscillatorNode
  private amp?:GainNode
  run(v:Vehicle,speed:number){
    if(!profile.sound||!profile.volume||v.health<=0||!v.fuel||typeof AudioContext==='undefined'){
      this.stop()
      return
    }
    const c=this.context??=new AudioContext()
    if(!this.osc){
      const osc=this.osc=c.createOscillator(),gain=this.amp=c.createGain()
      const filter=c.createBiquadFilter()
      filter.frequency.value=v.kind==='bike'?460:230
      osc.type=v.kind==='boat'?'triangle':'sawtooth'
      gain.gain.value=0
      osc.connect(filter).connect(gain).connect(c.destination)
      osc.start()
    }
    const spec=specs[v.kind],rpm=Math.abs(speed)/spec.speed
    this.osc.frequency.setTargetAtTime(spec.hz*(1+rpm*2.3),c.currentTime,.07)
    this.amp!.gain.setTargetAtTime(profile.volume*.001*(.52+rpm),c.currentTime,.04)
  }
  stop(){
    if(!this.osc)return
    this.osc.stop();this.osc.disconnect();this.amp?.disconnect()
    this.osc=undefined;this.amp=undefined
  }
  dispose(){this.stop();void this.context?.close()}
}

export class Fleet{
  private all:Vehicle[]=[]
  private current?:Vehicle
  private speed=0
  private turn=0
  private bump=0
  private engine=new Engine()
  get driving(){return !!this.current}
  constructor(scene:T.Scene,private level:Level,private obstacles:Obstacle[]){
    for(const [kind,x,z,yaw] of sites){
      if(!this.clear(kind,x,z,yaw))continue
      const v:Vehicle={...vehicleModel(kind),kind,yaw,fuel:100,health:100}
      v.root.position.set(x,kind==='boat'?0:heightAt(x,z),z)
      v.root.rotation.set(0,yaw,0,'YXZ')
      this.all.push(v);scene.add(v.root);this.park(v)
    }
  }
  private park(v:Vehicle){
    const {w,h,d}=specs[v.kind],{x,y,z}=v.root.position
    v.unpark=this.level.park({x,y:y+h/2,z,w,h,d},v.yaw)
  }
  private clear(kind:Kind,x:number,z:number,yaw:number,self?:Vehicle){
    const {w,h,d}=specs[kind]
    const y=heightAt(x,z),boat=kind==='boat'
    if(Math.abs(x)>496||Math.abs(z)>496||boat!==(y<0))return false
    const c=Math.cos(yaw),s=Math.sin(yaw)
    for(const i of [-.45,.45])for(const j of [-.45,.45]){
      const floor=heightAt(x+i*w*c+j*d*s,z-i*w*s+j*d*c)
      if(boat?floor>.04:floor<-.05||Math.abs(floor-y)>.66*Math.hypot(i*w,j*d))return false
    }
    for(const o of this.obstacles){
      if(o.y-o.h/2>=y+h||o.y+o.h/2<=y+.19)continue
      if(overlaps(x,z,w,d,yaw,o.x,o.z,o.w,o.d))return false
    }
    for(const other of this.all){
      if(self===other)continue
      const b=other.root.position,spec=specs[other.kind]
      if(overlaps(x,z,w,d,yaw,b.x,b.z,spec.w,spec.d,other.yaw))return false
    }
    return true
  }
  private nearby(p:Motion){
    return this.all.find(v=>{
      const {x,y,z}=v.root.position
      if(Math.abs(p.pos.y-y)>1.6)return false
      const {w,d}=specs[v.kind],dx=p.pos.x-x,dz=p.pos.z-z
      const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
      const u=dx*c-dz*s,t=dx*s+dz*c
      const a=clamp(u,-w/2,w/2)-u,b=clamp(t,-d/2,d/2)-t
      const len=Math.hypot(a,b)
      if(len>=1.65)return false
      if(len<.02)return true
      // 차체 가장자리까지를 검사해 반대쪽 벽을 통과한 탑승을 막는다.
      const dir=new T.Vector3(a*c+b*s,0,-a*s+b*c).normalize()
      const origin=p.pos.clone().addScaledVector(up,.79)
      return this.level.ray(origin,dir,len,false)>=len-.018
    })
  }
  hint(p:Motion){
    const v=this.current??this.nearby(p)
    if(!v)return ''
    const name=specs[v.kind].name
    if(this.driving)return '[ F ] 하차　'+Math.round(Math.abs(this.speed)*3.6)+' km/h　연료 '+Math.ceil(v.fuel)+'%　내구도 '+Math.ceil(v.health)+'%'
    return !v.health?name+' 파손':!v.fuel?name+' 연료 소진':'[ F ] '+name+' 탑승'
  }
  interact(p:Motion){
    const v=this.current??this.nearby(p)
    if(!v)return false
    if(this.current){
      const {w,d}=specs[v.kind]
      const at=v.root.position
      // 양옆이 막히면 앞뒤로 내린다. 벽 속 순간이동과 지형 밖 하차를 막는다.
      for(const [a,b] of [[-w/2-.82,0],[w/2+.82,0],[0,d/2+.82],[0,-d/2-.82]]){
        const delta=new T.Vector3(a,0,b).applyAxisAngle(up,v.yaw)
        const q=at.clone().add(delta)
        q.y=heightAt(q.x,q.z)
        if(Math.abs(q.y-at.y)>1.55||Math.abs(q.x)>498||Math.abs(q.z)>498)continue
        if(this.obstacles.some(o=>Math.abs(o.x-q.x)<o.w/2+.37&&Math.abs(o.z-q.z)<o.d/2+.37&&o.y-o.h/2<q.y+1.8&&o.y+o.h/2>q.y))continue
        const len=delta.length()+.34
        if(this.level.ray(at.clone().addScaledVector(up,.74),delta.normalize(),len,false)<len)continue
        p.pos.copy(q)
        this.park(v);this.stopSound()
        v.rider.visible=false;this.current=undefined
        this.speed=this.turn=this.bump=0
        p.pitch=-.085
        fx('reload');return true
      }
      return true
    }
    if(!v.health||!v.fuel)return false
    v.unpark?.();v.unpark=undefined;v.rider.visible=true
    p.velocity.set(0,0,0);p.pos.copy(v.root.position)
    p.stance='stand';p.grounded=true;p.aiming=false
    p.yaw=v.yaw;p.pitch=-.12
    this.current=v;this.engine.run(v,0);fx('reload')
    return true
  }
  step(dt:number,keys:Set<string>,p:Motion){
    const v=this.current
    if(!v)return
    const s=specs[v.kind],at=v.root.position,boat=v.kind==='boat'
    const key=(k:string)=>Number(keys.has(k))
    const accel=(v.fuel&&v.health)?key('KeyW')-key('KeyS'):0
    this.turn=damp(this.turn,key('KeyA')-key('KeyD'),7,dt)
    const offroad=!boat&&roadDistance(at.x,at.z)>4
    const limit=s.speed*(offroad&&v.kind==='car'?.61:offroad?.85:1)
    const stopping=key('Space')||accel*this.speed<0
    if(stopping||!accel){
      const decel=(stopping?16:boat?2.5:2)*dt
      this.speed=Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-decel)
    }else this.speed=clamp(this.speed+accel*s.thrust*dt,-limit*.43,limit)
    const rotation=s.yaw*this.turn*dt*clamp(this.speed/5,-1,1)
    const yaw=v.yaw+rotation,distance=this.speed*dt
    const x=at.x-Math.sin(yaw)*distance,z=at.z-Math.cos(yaw)*distance
    this.bump=damp(this.bump,0,9,dt)
    if(distance&&this.clear(v.kind,x,z,yaw,v)){
      v.yaw=yaw;p.yaw+=rotation
      at.set(x,boat?0:heightAt(x,z),z)
      p.distance+=Math.abs(distance)
      for(const {mesh} of v.wheels)mesh.rotation.x-=distance/s.radius
    }else if(distance){
      if(Math.abs(this.speed)>2){
        fx('hit',0,1.1,.6)
        this.bump=clamp(this.speed/20,-1,1)
        v.health=Math.max(0,v.health-this.speed**2*.095)
      }
      this.speed=0
    }
    v.fuel=Math.max(0,v.fuel-dt*(.055+Math.abs(this.speed)*.024))
    p.pos.copy(at)
  }
  frame(p:Motion,time:number,dt:number,camera:T.PerspectiveCamera){
    for(const v of this.all){
      const at=v.root.position
      v.root.visible=at.distanceToSquared(p.pos)<190**2
      if(v.kind==='boat')at.y=.057*Math.sin(time*2.9+at.x)
      if(v!==this.current)continue
      const s=specs[v.kind],c=Math.cos(v.yaw),sn=Math.sin(v.yaw)
      // 차축별 지면 높이로 차체의 경사와 각 바퀴의 서스펜션 변위를 독립적으로 계산한다.
      const sample=(x:number,z:number)=>heightAt(at.x+c*x+sn*z,at.z-sn*x+c*z)-at.y
      const pitch=v.kind==='boat'?Math.sin(time*2.9)*.028:Math.atan2(sample(0,-s.d*.33)-sample(0,s.d*.33),s.d*.66)
      const roll=v.kind==='boat'?Math.sin(time*2)*.044:Math.atan2(sample(s.w*.4,0)-sample(-s.w*.4,0),s.w*.8)
      const rot=v.root.rotation
      rot.y=v.yaw
      rot.x=damp(rot.x,pitch-this.bump*.24,14,dt)
      rot.z=damp(rot.z,roll+this.turn*this.speed*(v.kind==='bike'?.014:-.002),13,dt)
      for(const {pivot} of v.wheels){
        const {x,z}=pivot.position
        const offset=sample(x,z)+z*Math.sin(rot.x)-x*Math.sin(rot.z)
        pivot.position.y=damp(pivot.position.y,s.radius+clamp(offset,-.16,.16),20,dt)
        if(z<0)pivot.rotation.y=this.turn*.52
      }
      this.engine.run(v,this.speed)
      const origin=at.clone().addScaledVector(up,s.h+.58)
      camera.rotation.set(clamp(p.pitch-.16,-1.25,.2),p.yaw,this.bump*.065,'YXZ')
      forward.set(0,0,1).applyQuaternion(camera.quaternion)
      const reach=5+s.d*.5
      const free=this.level.ray(origin,forward,reach+.24)
      camera.position.copy(origin).addScaledVector(forward,Math.max(.05,free-.24))
      camera.fov=damp(camera.fov,68+Math.abs(this.speed)*.37,7,dt)
      camera.updateProjectionMatrix()
    }
  }
  stopSound(){this.engine.stop()}
  dispose(){
    this.engine.dispose()
    for(const v of this.all){
      v.unpark?.()
      v.root.removeFromParent()
      const resources=new Set<T.BufferGeometry|T.Material>()
      v.root.traverse(o=>{
        if(o instanceof T.Mesh){
          resources.add(o.geometry)
          resources.add(o.material)
        }
      })
      for(const r of resources)r.dispose()
    }
    this.all=[];this.current=undefined
  }
}
