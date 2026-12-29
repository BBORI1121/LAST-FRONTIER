import * as T from 'three'
import {createOperator} from '../player/operator'
import {profile} from '../config/profile'
export function dispose(root:T.Object3D){
  root.traverse(child=>{
    if(child instanceof T.Mesh || child instanceof T.Points || child instanceof T.Line){
      child.geometry.dispose()
      for(const m of [child.material].flat())m.dispose()
    }
  })
}
export function preview(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.01,20)
  const sun=new T.DirectionalLight(0xffe8d1,3.5),rim=new T.DirectionalLight(0xff9445,6)
  sun.position.set(2,4,3);rim.position.set(-2,1,-2)
  scene.add(sun,rim,new T.HemisphereLight(0xe5f2ff,0xb8d6ff,2))
  camera.position.set(0,1.1,3.85);camera.lookAt(0,.96,0)
  let player=createOperator(profile.accent),angle=Math.PI+.44,last=0
  scene.add(player.root)
  canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-last)*.014;last=e.clientX}}
  const observer=new ResizeObserver(()=>{
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix()
  })
  observer.observe(canvas)
  renderer.setAnimationLoop(t=>{
    player.root.rotation.y=angle+Math.sin(t*.0006)*.12
    player.update({time:t*.001,speed:0,stance:'stand',air:false,aim:false,kick:0,reload:0,lean:0,pitch:0,dead:0})
    renderer.render(scene,camera)
  })
  return {
    stop(){observer.disconnect();renderer.setAnimationLoop(null);dispose(scene);renderer.dispose();renderer.forceContextLoss()},
    paint(){scene.remove(player.root);dispose(player.root);player=createOperator(profile.accent);scene.add(player.root)}
  }
}
