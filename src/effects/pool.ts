import * as T from 'three'
import {heightAt} from '../world/terrain'
import type {Shot} from '../weapons/combat'
import type {Level} from '../physics/level'

// 탄피, 섬광, 탄적은 고정 크기 인스턴스 버퍼를 재사용한다.
export class Effects{
  private mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),320)
  private pose=new T.Object3D()
  private particles=Array.from({length:160},()=>({pos:new T.Vector3(),v:new T.Vector3(),life:0,size:.03,color:0xffffff}))
  private index=0
  private smoke=new T.Group()
  private start=-1
  private goal=new T.Vector3()
  constructor(scene:T.Scene){
    this.mesh.frustumCulled=false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.count=0
    scene.add(this.mesh,this.smoke)
    const geo=new T.IcosahedronGeometry(1,1)
    const mat=new T.MeshStandardMaterial({color:0xbac5cd,transparent:true,opacity:.22,depthWrite:false,roughness:1})
    for(let i=0;i<36;i++){
      const obj=new T.Mesh(geo,mat)
      obj.position.set((Math.random()-.5)*5,Math.random()*2.5,(Math.random()-.5)*5)
      obj.scale.setScalar(1+Math.random()*1.4)
      this.smoke.add(obj)
    }
    this.smoke.visible=false
  }
  reset(){for(const v of this.particles)v.life=0;this.mesh.count=0;this.smoke.visible=false;this.start=-1}
  puff(pos:T.Vector3,dir:T.Vector3,time:number,level:Level){
    this.start=time
    const d=level.ray(pos,dir,17)
    this.goal.copy(pos).addScaledVector(dir,Math.max(0,d-.5))
    this.goal.y=heightAt(this.goal.x,this.goal.z)+.4
    this.smoke.position.copy(this.goal)
    this.smoke.visible=true
  }
  obscured(a:T.Vector3,b:T.Vector3){
    if(!this.smoke.visible)return false
    return new T.Line3(a,b).closestPointToPoint(this.goal,true,new T.Vector3()).distanceTo(this.goal)<4.2
  }
  burst(pos:T.Vector3,type:'flash'|'hit'|'stone'|'shell'){
    for(let i=0;i<(type==='shell'?1:9);i++){
      const p=this.particles[this.index++%this.particles.length]
      p.pos.copy(pos);p.v.set(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(type==='flash'?2:4)
      p.color=type==='hit'?0x55f5ff:type==='shell'?0xd18a36:i%2?0xffbd33:0xfff6cc
      p.life=type==='flash'?.075:type==='shell'?.62:.29;p.size=type==='flash'?.092:.033
    }
  }
  frame(dt:number,time:number,shots:Shot[]){
    const t=time-this.start
    if(this.smoke.visible){
      this.smoke.visible=t<14;this.smoke.scale.setScalar(Math.min(1,t,Math.max(0,14-t)))
      this.smoke.rotation.y+=dt*.1
    }
    let n=0
    const obj=this.pose,color=new T.Color()
    const add=(tint:number)=>{
      obj.updateMatrix();this.mesh.setMatrixAt(n,obj.matrix);this.mesh.setColorAt(n++,color.setHex(tint))
    }
    for(const p of this.particles)if(p.life>0){
      obj.position.copy(p.pos);obj.rotation.set(p.life,p.life*18,1);obj.scale.set(p.size,p.size,p.size*1.7)
      add(p.color);p.pos.addScaledVector(p.v,dt);p.life-=dt;p.v.y-=10*dt
    }
    for(const b of shots){
      if(n>=320)break
      obj.position.copy(b.origin)
      obj.lookAt(b.origin.clone().add(b.dir));obj.scale.set(.025,.025,Math.min(b.distance,2.6));add(0xffdf73)
    }
    this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true
  }
}
