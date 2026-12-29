import * as T from 'three'
import {createRifle} from '../player/equipment'
import {equipVariant} from '../player/variants'
import {profile} from '../config/profile'
import {dispose} from './preview'

export function gallery(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.005,10)
  const sun=new T.DirectionalLight(0xfff2df,2.7),rim=new T.DirectionalLight(0xff8127,4)
  sun.position.set(1,3,2);rim.position.set(-1,.75,-2)
  const parent=new T.Group(),rig=createRifle(profile.accent)
  scene.add(sun,rim,new T.HemisphereLight(0xe5f2ff,0x91b0d0,1.75),parent)
  parent.add(rig.gun)
  let yaw=1.26,last=0,span=1
  function resize(){
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    camera.position.z=span*1.9/Math.min(1.87,camera.aspect)
    camera.updateProjectionMatrix()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw+=(e.clientX-last)*.013;last=e.clientX}}
  renderer.setAnimationLoop(t=>{
    parent.rotation.set(.19,yaw+Math.sin(t*.0007)*.17,-.08,'XYZ')
    renderer.render(scene,camera)
  })
  return {
    select(i:number){
      equipVariant(rig,i,profile.accent)
      rig.gun.position.set(0,0,0);parent.rotation.set(0,0,0)
      parent.updateMatrixWorld(true)
      const box=new T.Box3().setFromObject(rig.gun)
      box.getCenter(rig.gun.position).negate()
      span=Math.max(.68,box.max.z-box.min.z)
      yaw=1.26;resize()
    },
    stop(){observer.disconnect();renderer.setAnimationLoop(null);dispose(scene);renderer.dispose();renderer.forceContextLoss()}
  }
}
