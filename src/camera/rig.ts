import {PerspectiveCamera, Vector3,MathUtils} from 'three'
import type {Motion} from '../player/motion'
import type {Level} from '../physics/level'
import {createRifle} from '../player/operator'
export class Rig{
  camera=new PerspectiveCamera(67,1,.045,1450)
  weapon
  eyeHeight=1.67
  constructor(color:string){
    this.weapon=createRifle(color)
    this.camera.add(this.weapon.gun)
  }
  frame(dt:number,p:Motion,world:Level,kick=0,reload=0,zoom=40){
    const c=this.camera
    c.rotation.set(p.pitch+kick*.02,p.yaw,-p.lean*.095,'YXZ')
    c.fov=MathUtils.damp(c.fov,p.aiming?zoom:67+Math.max(0,p.speed-5)*1.1,15,dt)
    c.updateProjectionMatrix()
    this.eyeHeight=MathUtils.damp(this.eyeHeight,p.eye,21,dt)
    const eye=p.pos.clone()
    eye.y+=this.eyeHeight-p.landing*.105
    const side=p.lean*.34+(p.first?0:p.aiming?.52:.77)
    const offset=new Vector3(side,p.first?0:p.aiming?.09:.28,p.first?0:p.aiming?1.55:3.6).applyQuaternion(c.quaternion)
    const len=offset.length()
    // 어깨 너머 카메라가 벽을 통과하지 않도록 목표 지점까지의 가시 거리를 제한한다.
    const free=world.ray(eye,offset.normalize(),len+.16)
    c.position.copy(eye).addScaledVector(offset,Math.min(len,Math.max(0,free-.155)))
    this.weapon.gun.visible=p.first
    this.weapon.gun.scale.setScalar(.65)
    this.weapon.gun.position.set(p.aiming?0:.16,p.aiming?-.123:-.18,-.34+kick*.06)
    this.weapon.gun.rotation.set(kick*.11-reload*.45,p.aiming?0:.052,reload*.5)
    return !p.first&&free>.72
  }
}
