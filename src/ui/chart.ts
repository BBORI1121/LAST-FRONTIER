import {heightAt,terrainColor,pois,roads} from '../world/terrain'
import type {Obstacle} from '../world/island'
import type {Zone} from '../systems/zone'
import {$,click,clamp,icon} from './tools'
import {panel} from './lobby'
type XY={x:number,z:number}
type Route={ax:number,az:number,bx:number,bz:number}

export class Chart{
  private base=document.createElement('canvas')
  private center={x:0,z:0}
  private zoom=1
  private last=-1
  marker?:XY
  constructor(obstacles:Obstacle[]){
    const b=this.base
    b.width=b.height=1000
    const c=b.getContext('2d')!
    c.translate(500,500)
    for(let x=-500;x<500;x+=3)for(let z=-500;z<500;z+=3){
      c.fillStyle=terrainColor(x,z);c.fillRect(x,z,3,3)
      const y=heightAt(x,z)
      if(y<0)continue
      const slope=heightAt(x+4,z+4)-y
      c.fillStyle=slope>0?'white':'black';c.globalAlpha=Math.min(.26,Math.abs(slope)*.06)
      c.fillRect(x,z,3,3);c.globalAlpha=1
    }
    c.lineWidth=4;c.strokeStyle='#998f7a'
    for(const r of roads){c.beginPath();c.moveTo(r.ax,r.az);c.lineTo(r.bx,r.bz);c.stroke()}
    c.fillStyle='#bec2ba'
    for(const o of obstacles)if(o.w+o.d>2&&o.h>.12)c.fillRect(o.x-o.w/2,o.z-o.d/2,Math.max(1.5,o.w),Math.max(1.5,o.d))
    c.strokeStyle='#b6deea4d';c.lineWidth=1
    for(let i=-500;i<500;i+=100){c.beginPath();c.moveTo(-500,i);c.lineTo(500,i);c.moveTo(i,-500);c.lineTo(i,500);c.stroke()}
  }
  reset(){this.marker=undefined;this.last=-1}
  private draw(canvas:HTMLCanvasElement,p:XY,yaw:number,mini:boolean,zone?:Zone,route?:Route){
    const c=canvas.getContext('2d')!,size=canvas.width,s=size/1000*(mini?3.6:this.zoom)
    const center=mini?p:this.center
    c.save()
    c.fillStyle='#132d39';c.fillRect(0,0,size,size)
    c.translate(size/2-center.x*s,size/2-center.z*s);c.scale(s,s)
    c.drawImage(this.base,-500,-500)
    if(zone){
      const {x,z,r}=zone.current
      c.beginPath();c.rect(-1200,-1200,2400,2400);c.arc(x,z,r,0,Math.PI*2,true)
      c.fillStyle='#1782eb5c';c.fill('evenodd')
      for(const ring of [zone.current,zone.next]){
        c.beginPath();c.arc(ring.x,ring.z,Math.max(2,ring.r),0,Math.PI*2)
        c.lineWidth=3/s;c.strokeStyle=ring===zone.current?'#40caff':'#fff';c.stroke()
      }
    }
    if(route){
      c.strokeStyle='#ff953e';c.lineWidth=4/s;c.setLineDash([12/s,9/s]);c.beginPath()
      c.moveTo(route.ax,route.az);c.lineTo(route.bx,route.bz);c.stroke();c.setLineDash([])
    }
    c.lineWidth=4/s;c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='#101a22'
    c.font=`bold ${(mini?20:24)/s}px "Noto Sans KR Variable",sans-serif`
    for(const item of pois){
      if(mini&&Math.hypot(p.x-item.x,p.z-item.z)<32)continue
      c.strokeText(item.name,item.x,item.z-13);c.fillText(item.name,item.x,item.z-13)
    }
    if(this.marker){
      const m=this.marker
      c.fillStyle='#ff7c25'
      c.beginPath();c.arc(m.x,m.z,10/s,0,Math.PI*2);c.stroke();c.fill()
      const dist=Math.round(Math.hypot(m.x-p.x,m.z-p.z))+' m'
      c.strokeText(dist,m.x,m.z-17/s);c.fillText(dist,m.x,m.z-17/s)
    }
    c.translate(p.x,p.z);c.rotate(-yaw);c.scale(1/s,1/s)
    c.beginPath();c.moveTo(0,-19);c.lineTo(13,13);c.lineTo(0,7);c.lineTo(-13,13);c.closePath()
    c.lineWidth=5;c.strokeStyle='#112739';c.fillStyle='#ffbc4a';c.stroke();c.fill()
    c.restore()
  }
  mini(t:number,p:XY,yaw:number,zone?:Zone,route?:Route){
    if(t-this.last<.08)return
    this.last=t
    this.draw($<HTMLCanvasElement>('mini'),p,yaw,true,zone,route)
    const m=this.marker
    if(m){
      const deg=Math.atan2(m.x-p.x,p.z-m.z)+yaw
      $('waypoint').textContent=`◆ ${Math.round(Math.hypot(m.x-p.x,m.z-p.z))} m`
      $('waypoint').style.left=clamp(50+Math.atan2(Math.sin(deg),Math.cos(deg))*66,10,90)+'%'
    }else $('waypoint').textContent=''
  }
  show(p:XY,yaw:number,exit:()=>void,zone?:Zone,route?:Route){
    panel('VALE  /  1 km²','전술 지도',`<canvas id="chart" width="1000" height="1000"></canvas><div class="mapbar"><button id="out" aria-label="축소">${icon('zoom-out')}</button><button id="in" aria-label="확대">${icon('zoom-in')}</button><button id="unpin">마커 지우기</button></div><p>클릭으로 목적지 표시 · 휠로 확대 · 드래그로 이동<br>주황색 점선은 비행 경로, 파란 원은 현재 구역, 흰 원은 다음 구역입니다.</p>`,exit,true)
    const canvas=$<HTMLCanvasElement>('chart')
    const draw=()=>this.draw(canvas,p,yaw,false,zone,route)
    const zoom=(factor:number)=>{
      this.zoom=clamp(this.zoom*factor,1,5)
      if(this.zoom===1)this.center={x:0,z:0}
      else this.center={x:p.x,z:p.z}
      draw()
    }
    zoom(0)
    click('out',()=>zoom(.625));click('in',()=>zoom(1.6))
    click('unpin',()=>{this.marker=undefined;draw()})
    canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.8:1.25)}
    let dragged=0
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);dragged=0}
    canvas.onpointermove=e=>{
      if(!canvas.hasPointerCapture(e.pointerId))return
      dragged+=Math.hypot(e.movementX,e.movementY)
      const k=1000/canvas.clientWidth/this.zoom
      this.center.x=clamp(this.center.x-e.movementX*k,-500,500)
      this.center.z=clamp(this.center.z-e.movementY*k,-500,500)
      draw()
    }
    canvas.onpointerup=e=>{
      if(dragged>5)return
      const rel=(n:number)=>(n/canvas.clientWidth-.5)*1000/this.zoom
      this.marker={x:clamp(this.center.x+rel(e.offsetX),-500,500),z:clamp(this.center.z+rel(e.offsetY),-500,500)}
      draw()
    }
  }
}
