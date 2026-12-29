import {Vector3,Ray,Sphere} from 'three'
import type {Level} from '../physics/level'
import {guns} from './data'
export interface Loadout {
  weapons:number[]
  magazines:number[]
  slot:number
  ammo:number
  armor:number
  helmet:number
  meds:number
  scope:number
  grip:number
}
export function actor(id:number,pos:Vector3,kit:Loadout){
  return {id,pos,kit,hp:100,yaw:0,air:false,eye:1.67,aim:false,speed:0,meds:kit.meds,kills:0,damage:0,hits:0,shots:0,
    kick:0,hit:0,reload:0,healing:0,death:0,cooldown:0,pickup:0,auto:true}
}
export type Fighter=ReturnType<typeof actor>
export type Shot={origin:Vector3,dir:Vector3,owner:Fighter,weapon:number,distance:number,registered:{hit:boolean}}
type Listener={
  shot:(a:Fighter,dir:Vector3)=>void
  impact:(pos:Vector3,hit:boolean)=>void
  damaged:(a:Fighter,attacker?:Fighter,head?:boolean)=>void
  death:(a:Fighter,attacker?:Fighter)=>void
}
export function current(a:Fighter){return guns[a.kit.weapons[a.kit.slot]]}
export function eye(a:Fighter){const p=a.pos.clone();p.y+=a.eye;return p}
export class Combat{
  shots:Shot[]=[]
  constructor(public actors:Fighter[],private level:Level,private events:Listener){}
  reload(a:Fighter){
    const k=a.kit
    if(a.reload||!k.ammo||k.magazines[k.slot]>=current(a).capacity)return false
    a.healing=0;a.reload=current(a).reload;return true
  }
  heal(a:Fighter){
    if(a.hp>=100||a.healing||a.kit.meds<=0)return false
    a.reload=0;a.healing=3;return true
  }
  switch(a:Fighter,slot:number){
    if(a.kit.weapons[slot]===undefined||slot===a.kit.slot)return
    a.kit.slot=slot;a.reload=0;a.auto=true;a.cooldown=.2
  }
  shoot(a:Fighter,direction:Vector3,origin=eye(a)){
    if(a.cooldown>0||a.reload>0||a.hp<=0||a.air)return false
    const k=a.kit,idx=k.weapons[k.slot],w=guns[idx]
    if(k.magazines[k.slot]<=0){this.reload(a);return false}
    k.magazines[k.slot]--;a.healing=0;a.cooldown=60/w.rpm
    a.kick=1;a.shots++
    const registered={hit:false}
    const spread=w.spread*(idx===4?1:a.id!==0?.2:a.aim?.093:1)*(1+.05*a.speed)*(1-.09*k.grip)
    for(let i=0;i<(idx===4?8:1);i++){
      const jitter=()=>spread*(Math.random()-.5)
      const dir=direction.clone().add(new Vector3(jitter(),jitter(),jitter())).normalize()
      this.shots.push({origin:origin.clone(),dir,owner:a,weapon:idx,distance:0,registered})
    }
    this.events.shot(a,direction)
    return true
  }
  hurt(a:Fighter,amount:number,source?:Fighter,head=false){
    if(a.hp<=0||amount<=0)return
    if(source){
      const part=head?'helmet':'armor'
      const blocked=Math.min(amount*.48,a.kit[part])
      a.kit[part]-=blocked;amount-=blocked
      source.damage+=Math.min(a.hp,amount)
      a.hit=1;a.healing=0
    }
    a.hp=Math.max(0,a.hp-amount)
    this.events.damaged(a,source,head)
    if(a.hp===0){
      if(source)source.kills++
      this.events.death(a,source)
    }
  }
  tick(dt:number){
    for(const a of this.actors){
      a.hit=Math.max(0,a.hit-dt*4)
      a.kick=Math.max(0,a.kick-dt*8)
      a.pickup=Math.max(0,a.pickup-dt)
      a.cooldown=Math.max(0,a.cooldown-dt)
      if(a.hp<=0){a.death=Math.min(1,a.death+dt*1.8);continue}
      const k=a.kit
      if(a.reload>0&&(a.reload=Math.max(0,a.reload-dt))===0){
        const n=Math.min(k.ammo,Math.max(0,current(a).capacity-k.magazines[k.slot]))
        k.magazines[k.slot]+=n;k.ammo-=n
      }
      if(a.healing>0&&(a.healing=Math.max(0,a.healing-dt))===0&&k.meds>0){
        k.meds--;a.hp=Math.min(100,a.hp+55)
      }
    }
    for(let i=this.shots.length-1;i>=0;i--)if(this.trace(this.shots[i],dt))this.shots.splice(i,1)
  }
  // 한 프레임에 진행한 선분 내에서 엄폐물과 가장 가까운 신체 피격점만 비교한다.
  private trace(b:Shot,dt:number){
    const w=guns[b.weapon],len=w.velocity*dt
    const ray=new Ray(b.origin,b.dir)
    let near=this.level.ray(b.origin,b.dir,len),victim:Fighter|undefined,head=false
    const point=new Vector3(),sphere=new Sphere()
    for(const target of this.actors){
      if(target.hp<=0||target===b.owner||target.pos.distanceToSquared(b.origin)>(len+2.5)**2)continue
      for(let i=0;i<4;i++){
        sphere.radius=i===0?.215:.34
        sphere.center.copy(target.pos);sphere.center.y+=Math.max(.23,target.eye*(1-i*.27))
        if(ray.intersectSphere(sphere,point)){
          const range=point.distanceTo(b.origin)
          if(range<near){near=range;victim=target;head=i===0}
        }
      }
    }
    b.distance+=near;b.origin.addScaledVector(b.dir,near)
    if(near<len){
      if(victim){
        if(!b.registered.hit){b.registered.hit=true;b.owner.hits++}
        this.hurt(victim,w.damage*(head?1.75:1)*(b.owner.id===0?1:.76)*Math.max(.38,1-b.distance/(w.range*2.4)),b.owner,head)
      }
      this.events.impact(b.origin,!!victim)
      return true
    }
    b.dir.y-=4*dt/w.velocity;b.dir.normalize()
    return b.distance>w.range*1.45
  }
}
