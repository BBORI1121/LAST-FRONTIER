import {heightAt,pois} from '../world/terrain'
import type {Obstacle} from '../world/island'

// 건물 위로 겹쳐 떨어지지 않도록 인구가 분산된 지면에서 착지점을 뽑는다.
export function destinations(count:number,obstacles:Obstacle[]){
  const points:{x:number,z:number}[]=[]
  const shift=Math.floor(Math.random()*pois.length)
  for(let i=0;i<count;i++){
    const home=pois[(i+shift)%pois.length]
    for(let j=0;j<300;j++){
      const angle=Math.random()*Math.PI*2
      const radius=14+Math.random()*(j<80?66:120)
      const x=home.x+Math.cos(angle)*radius,z=home.z+Math.sin(angle)*radius
      if(heightAt(x,z)<1||points.some(p=>Math.hypot(p.x-x,p.z-z)<35))continue
      if(obstacles.some(o=>Math.abs(o.x-x)<o.w/2+1&&Math.abs(o.z-z)<o.d/2+1))continue
      points.push({x,z});break
    }
    if(points.length<=i)points.push({x:0,z:0})
  }
  return points
}
