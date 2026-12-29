import {mapKey} from '../config/bindings'
import {profile} from '../config/profile'
import type {Motion} from '../player/motion'
import {clamp} from '../ui/tools'
export class Input{
  keys=new Set<string>()
  active=false
  firing=false
  pressed=false
  modalKey=""
  constructor(private canvas:HTMLCanvasElement,private actor:()=>Motion,action:(code:string)=>void,escape:()=>void){
    canvas.oncontextmenu=e=>e.preventDefault()
    canvas.onmousedown=e=>{
      if(!this.active)return
      if(!document.pointerLockElement)this.capture()
      if(e.button===2)this.actor().aiming=true
      if(e.button===0)this.firing=this.pressed=true
    }
    window.addEventListener('mouseup',e=>{
      if(!this.active)return
      if(e.button===2)this.actor().aiming=false
      if(e.button===0)this.firing=false
    })
    document.addEventListener('mousemove',e=>{
      if(!this.active||(!document.pointerLockElement&&!e.buttons))return
      const p=this.actor(),k=(.00045+.000044*profile.sense)*(p.aiming?.55:1)
      p.yaw-=e.movementX*k
      p.pitch=clamp(p.pitch-e.movementY*k*(profile.invert?-1:1),-1.37,1.37)
    })
    window.addEventListener('keydown',e=>{
      const code=mapKey(e.code)
      if((code==='Escape'||code===this.modalKey)&&!e.repeat){if(e.code!=='Escape')e.preventDefault();escape();return}
      if(!this.active||e.ctrlKey||e.altKey||e.metaKey)return
      e.preventDefault()
      this.keys.add(code)
      if(!e.repeat)action(code)
    })
    window.addEventListener('keyup',e=>this.keys.delete(mapKey(e.code)))
    window.addEventListener('blur',()=>{if(this.active)escape()})
    document.addEventListener('pointerlockchange',()=>{
      if(!document.pointerLockElement&&this.active)escape()
    })
  }
  capture(){
    try{this.canvas.requestPointerLock?.()?.catch(()=>{})}catch{/* 임베디드 환경은 드래그 사용 */}
  }
  play(lock=true){
    this.modalKey='';this.active=true;this.canvas.focus()
    if(lock)this.capture()
  }
  pause(){
    this.actor().aiming=false;this.keys.clear();this.firing=this.pressed=false;this.active=false
    if(document.pointerLockElement)document.exitPointerLock()
  }
}
