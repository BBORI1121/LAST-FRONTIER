import {Vector3,MathUtils} from 'three'
import {heightAt,roadDistance} from '../world/terrain'
import type {Level} from '../physics/level'
import type {OperatorPose} from './operator'
import {fx} from '../audio/sound'
export class Motion{
  pos=new Vector3(0,heightAt(0,0),0)
  velocity=new Vector3()
  yaw=0
  pitch=-.085
  grounded=true
  first=false
  aiming=false
  lean=0
  stance:OperatorPose['stance']='stand'
  distance=0
  steps=0
  landing=0
  get speed(){return Math.hypot(this.velocity.x,this.velocity.z)}
  get eye(){return this.stance==='stand'?1.67:this.stance==='crouch'?1.29:.43}
  get facing(){return new Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw))}
  action(code:string){
    if(code==='KeyV')this.first=!this.first
    if(code==='KeyC')this.stance=this.stance==='crouch'?'stand':'crouch'
    if(code==='KeyZ')this.stance=this.stance==='prone'?'stand':'prone'
    if(code==='Space'&&this.grounded){
      if(this.stance!=='stand'){this.stance='stand';return}
      this.velocity.y=6.85;this.grounded=false;fx('jump')
    }
  }
  step(dt:number,keys:Set<string>,world:Level){
    const key=(c:string)=>Number(keys.has(c))
    const speed=this.stance==='prone'?1.55:this.stance==='crouch'?2.55:this.aiming?3.05:key('ShiftLeft')||key('ShiftRight')?8.6:4.9
    const dir=new Vector3(key('KeyD')-key('KeyA'),0,key('KeyS')-key('KeyW')).normalize().applyAxisAngle(new Vector3(0,1,0),this.yaw)
    const v=this.velocity
    for(const k of ['x','z'] as const)v[k]=MathUtils.damp(v[k],dir[k]*speed,this.grounded?14:4,dt)
    this.lean=MathUtils.damp(this.lean,key('KeyE')-key('KeyQ'),14,dt)
    const x=this.pos.x,z=this.pos.z
    v.y=Math.max(-35,v.y-19.5*dt)
    const ground=world.move(this.pos,v.x*dt,v.y*dt,v.z*dt,this.stance==='prone'?.66:this.eye+.11)
    this.landing=Math.max(0,this.landing-dt*4)
    if(ground&&v.y<=0){
      if(!this.grounded&&v.y<-3){this.landing=1;fx('step',0,1.5)}
      v.y=0
    }
    this.grounded=ground&&v.y<=0
    const travel=Math.hypot(this.pos.x-x,this.pos.z-z)
    this.distance+=travel
    if(ground)this.steps+=travel
    if(this.steps>2.1){
      this.steps=0
      const surface=heightAt(x,z)<=0?'water':roadDistance(x,z)<4||Math.hypot(x,z)<52?'step':'grass'
      fx(surface,0,.65)
    }
  }
}
