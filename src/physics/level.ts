import R from '@dimforge/rapier3d-compat'
import type {Door,Obstacle} from '../world/island'
import { heightAt } from '../world/terrain'
import type {Vector3} from 'three'
let loading:Promise<void>|undefined
export const initRapier=()=>loading??=R.init()

export class Level {
  private world=new R.World({x:0,y:-20,z:0})
  private motor=this.world.createCharacterController(.025)
  private body=this.world.createCollider(R.ColliderDesc.capsule(.58,.31).setSensor(true))
  private size=1.78
  readonly walls=new Map<Obstacle,R.Collider>()
  constructor(obstacles:Obstacle[]){
    for(const block of obstacles){
      const {w,h,d,x,y,z}=block
      this.walls.set(block,this.world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z)))
    }
    this.motor.enableAutostep(.34,.15,false)
    this.motor.enableSnapToGround(.25)
    this.world.step()
  }
  toggle(d:Door){
    d.toggle()
    this.walls.get(d.obstacle)!.setEnabled(!d.open)
    this.world.step()
  }
  // 섬의 높이장과 건물 내부 Rapier 충돌체를 분리해 지형 삼각형 전체를 검사하지 않는다.
  move(pos:Vector3,dx:number,dy:number,dz:number,h:number){
    if(h!==this.size){
      this.body.setShape(new R.Capsule(h/2-.31,.31))
      this.size=h
    }
    this.body.setTranslation({x:pos.x,y:pos.y+h/2+.015,z:pos.z})
    this.motor.computeColliderMovement(this.body,{x:dx,y:dy,z:dz},R.QueryFilterFlags.EXCLUDE_SENSORS)
    const move=this.motor.computedMovement()
    pos.x=Math.max(-498,Math.min(498,pos.x+move.x))
    pos.z=Math.max(-498,Math.min(498,pos.z+move.z))
    pos.y+=move.y
    const floor=heightAt(pos.x,pos.z)
    const grounded=pos.y<=floor+.035 || this.motor.computedGrounded()
    pos.y=Math.max(floor,pos.y)
    return grounded
  }
  ray(origin:Vector3,dir:Vector3,len:number,terrain=true){
    const obstacle=this.world.castRay(new R.Ray(origin,dir),len,true,R.QueryFilterFlags.EXCLUDE_SENSORS)
    let limit=obstacle?.timeOfImpact??len
    if(terrain)for(let t=.09;t<limit;t+=Math.min(.8,.09+t*.04)){
      if(origin.y+dir.y*t<heightAt(origin.x+dir.x*t,origin.z+dir.z*t)+.04){limit=t;break}
    }
    return limit
  }
  park(o:Obstacle,yaw:number){
    const desc=R.ColliderDesc.cuboid(o.w/2,o.h/2,o.d/2).setTranslation(o.x,o.y,o.z)
    desc.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)})
    const collider=this.world.createCollider(desc)
    this.world.step()
    return ()=>{this.world.removeCollider(collider,true);this.world.step()}
  }
  dispose(){this.world.free()}
}
