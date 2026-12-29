import * as T from 'three'
import type {Level} from '../physics/level'
import {Supplies} from './supplies'
import {showInventory} from './view'
export {Kit} from './kit'
export type {Cache} from './supplies'

const limit=100
export class Loot extends Supplies {
  private cases=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({metalness:.3,roughness:.65}),limit*5)
  private tags=new T.InstancedMesh(new T.OctahedronGeometry(.12),new T.MeshBasicMaterial({toneMapped:false}),limit)
  private matrix=new T.Matrix4()
  private tint=new T.Color()
  constructor(scene:T.Scene,spots:{x:number,z:number}[],level?:Pick<Level,'ray'>){
    super(spots,level)
    // 멀리 있는 소품은 직접 제외하고 두 인스턴스 버퍼를 매 프레임 재사용한다.
    for(const mesh of [this.cases,this.tags]){
      mesh.frustumCulled=false
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(mesh)
    }
  }
  dispose(){
    for(const mesh of [this.cases,this.tags]){
      mesh.removeFromParent()
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.remaining.length=0
  }
  inventory(pos:T.Vector3,exit:()=>void){showInventory(this,pos,exit)}
  frame(pos:T.Vector3,time:number){
    let n=0,t=0
    for(const c of this.remaining){
      const {x,y,z}=c
      const d=(pos.x-x)**2+(pos.z-z)**2
      if(d>64*64||n>=limit*5)continue
      const color=c.fallen?0xff8e38:0x57edd7
      const part=(dx:number,h:number,w:number,l:number,b:number,tint:number)=>{
        this.cases.setMatrixAt(n,this.matrix.makeScale(w,l,b).setPosition(x+dx,y+h,z))
        this.cases.setColorAt(n++,this.tint.setHex(tint))
      }
      part(0,.22,.75,.32,.46,0x303f42)
      part(0,.38,.78,.09,.5,c.fallen?0x8d573f:0x749497)
      part(0,.32,.74,.048,.48,color)
      for(const dx of [-.25,.25])part(dx,.245,.082,.394,.51,0x1b2228)
      if(d<34*34){
        this.tags.setMatrixAt(t,this.matrix.makeRotationY(time*1.8).setPosition(x,y+.82+.063*Math.sin(3*time+x),z))
        this.tags.setColorAt(t++,this.tint.setHex(color))
      }
    }
    this.cases.count=n;this.tags.count=t
    for(const mesh of [this.cases,this.tags]){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
}
