import * as T from 'three'
import { heightAt, makeTerrain, bridge } from './terrain'
import { atmosphere, noiseMap } from './sky'
import { Scenery } from './scenery'
import { cargo, house, crane, mast, wreck, fence } from './structures'
import { forest } from './foliage'
export {heightAt,pois,roads,landAt,terrainColor,waterLevel} from './terrain'
export type {Obstacle,Door} from './scenery'

const ink=0x263037,steel=0x414e55,ivory=0xd7ceb9,rust=0xc45125,gold=0xe4a039,blue=0x3c6170

function street(s:Scenery,x:number,z:number,side:number){
  const y=heightAt(x,z)
  s.post(x,y+3.4,z,.19,6.85,steel)
  s.post(x,y+.45,z,.36,.92,ink)
  s.solid(x,y+3.4,z,.28,6.85,.28)
  s.beam(x,y+6.78,z,x+side*1.26,y+7.25,z,.13,steel)
  s.box(x+1.5*side,y+7.26,z,.95,.19,.42,ink)
  s.put(s.cube,s.mat.glow,x+1.5*side,y+7.15,z,.84,.055,.37,0xffe1b7)
  s.ao(x,z,2.4,2.4)
}

function port(s:Scenery){
  const y=heightAt(0,0)
  s.box(0,y+.013,0,7,.02,84,0x555656)
  s.box(0,y+.025,-32,82,.02,7,0x545458)
  for(const k of [-1,1]){
    s.box(k*3.23,y+.03,0,.095,.014,84,0xbfbba8)
    for(let i=-7;i<8;i++){
      if(i===-6||i===-7)continue
      s.box(k*.14,y+.036,i*5,.065,.013,2.15,gold)
    }
  }
  for(const i of [-7,-5,-3,-1,1,3,5,7])s.box(i*.39,y+.06,-27,.42,.023,1.65,0xb4ad9a)
  for(const z of [0,-22,-42])street(s,4.6,z,-1)
  for(let i=-1;i<=3;i++){
    const x=-5.31,z=1-i*15,h=heightAt(x,z)
    s.post(x,h+4.3,z,.21,8.8,0x70503a)
    s.solid(x,h+4.3,z,.23,8.8,.23)
    s.box(x,h+7.83,z,2.58,.15,.13,ink)
    for(const k of [-1,1]){
      s.box(x+k,h+8.02,z,.13,.39,.17,steel)
      if(i<3){
        for(let j=0;j<6;j++)s.beam(x+k,h+8.21-.1*j*(6-j),z-j*2.5,x+k,h+8.21-.1*(j+1)*(5-j),z-(j+1)*2.5,.038,ink)
      }
    }
  }
  house(s,-12,-8,1,0)
  house(s,13,-12,-1,1,2)
  house(s,12,15,-1,2)
  house(s,-14,18,1,3)
  house(s,-31,-23,0,2,2)
  house(s,31,-13,0,0)
  house(s,-30,-42,0,1)
  for(const [x,z,c,stack] of [[-8,-21,rust,0],[-11,-21,blue,0],[-11,-21,0xa36b2f,1],
      [9,-24,blue,0],[12,-24,rust,0],[12,-24,0x9d9b8a,1],
      [-11,-43,rust,0],[-8,-43,steel,0],[7,3,rust,0]]){
    cargo(s,x,z,c,false,stack)
    if(!stack)s.lootSpots.push({x,z:z+(z===-43?5.3:3.85)})
  }
  for(let i=0;i<6;i++)cargo(s,32,-37-i*2.67,i%2?rust:blue,true)
  crane(s,12,-48,-1)
  mast(s,-22,-14)
  for(const x of [-16,34])mast(s,x,-54)
  // 항만 작업 구역과 방파제
  for(const x of [-16,14]){
    s.box(x,1.91,-64,9,.85,32,0x736b5c,true)
    for(let i=0;i<5;i++)for(const k of [-1,1]){
      s.post(x+k*3.9,.21,-52-i*6,.7,4.15,ink)
    }
  }
  s.box(-4.65,y+1.51,-11,.105,3.04,.1,steel)
  s.sign(-4.65,y+2.44,-10.9,3.4,.88,'←  DOCKS','#215052')
  s.sign(-4.65,y+1.59,-10.9,3.4,.65,'TERMINAL  →','#8d432b')
  s.solid(-4.65,y+1.5,-11,.1,3,.1)
  for(let i=0;i<8;i++){
    const x=-4.18-i*2.12,z=-39
    s.box(x,y+.48,z,1.97,.96,.51,0x878179,true)
    s.box(x,y+.68,z+.27,1.94,.38,.06,0xd59837)
    for(const d of [-.66,0,.66])s.box(x+d,y+.68,z+.309,.32,.4,.036,ink,false,0,-.46)
  }
  for(const [x,z] of [[4.86,-6],[-6.2,-16],[5.2,-18],[-7.3,-15],[-9,-14]]){
    s.box(x,y+.58,z,1.38,1.16,1.38,0x916841,true)
    for(const k of [-1,1]){
      s.box(x,y+.58+k*.48,z,1.44,.13,1.44,0x66482f)
      s.box(x+k*.44,y+.58,z,.09,1.22,1.47,steel)
    }
    s.ao(x,z,3.4,3.4)
  }
  s.lootSpots.push({x:-3.75,z:-4},{x:3.8,z:-7.5},{x:-4.1,z:-17})
}
function districts(s:Scenery){
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const x=212+i*21,z=-154+j*19
    if(i===0||j===0)continue
    house(s,x,z,j<0?0:2,Math.abs(i+j+3)%5,2+Math.floor(s.rng()*4))
    street(s,x-8.1,z,1)
  }
  for(const [x,z] of [[-152,181],[65,-285],[-227,-133],[208,170],[28,316]]){
    for(const k of [-1,1]){
      house(s,x+11*k,z-13,0,x===208?3:1)
      house(s,x+11*k,z+13,2,x===-152?3:4,x===65?2:1)
    }
    street(s,x+6,z,1)
    if(x===65||x===-227)mast(s,x,z-12)
  }
  mast(s,-315,76)
  wreck(s,5.43,-30)
  wreck(s,-4.69,9.44)
  wreck(s,206,-141)
  wreck(s,-157,177)
  fence(s,190,187,15)
  fence(s,190,205,15)
  fence(s,-176,187,3)
  fence(s,-145,187,5)
  house(s,-306,64,2,1)
  for(let i=0;i<3;i++){
    const x=3,z=303+9*i,b=heightAt(x,z)
    s.post(x,b+7,z,5.2,14,0x8f9993)
    s.post(x,b+12,z,5.26,.9,rust)
    s.post(x,b+5,z,5.26,.3,steel)
    s.solid(x,b+7,z,4.4,14,4.4)
    s.post(x-6,b+15,z,2.15,30,steel)
    s.solid(x-6,b+15,z,2.1,30,2.1)
    for(let j=0;j<3;j++)s.post(x-6,b+29-4*j,z,2.24,1.8,rust)
  }
  for(const x of [179,236]){
    const z=147,y=heightAt(x,z)
    s.post(x,y+11,z,.97,22,ivory)
    s.solid(x,y+11,z,1,22,1)
    s.box(x,y+22,z,1.72,1.57,3.84,steel)
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3+.3
      s.box(x-5*Math.sin(a),y+22+5*Math.cos(a),z+2,.55,10,.3,ivory,false,0,a)
    }
  }
  for(let i=0;i<12;i++)s.box(207,heightAt(207,196)+.18,190+i*1.19,33,.36,.57,0xae853b)
  const b=bridge
  s.box(b.x,b.y-.2,b.z,b.w,.4,b.d,0x5d6062)
  for(const sign of [-1,1]){
    s.box(b.x,b.y+.4,b.z+sign*3.92,b.w,.8,.21,ivory,true)
    for(let i=-2;i<=2;i++)s.post(b.x+10*i,b.y-5,b.z+3*sign,1.18,10,steel)
  }
}

export function createIsland(scene:T.Scene){
  const noise=noiseMap()
  const sky=atmosphere(scene,noise)
  const terrain=makeTerrain(scene,noise)
  const s=new Scenery(noise)
  port(s)
  districts(s)
  forest(s)
  const chunks=s.finish(scene)
  function update(x:number,z:number,time:number){
    sky(x,z,time)
    terrain(x,z)
    chunks(x,z,time)
  }
  update(0,0,0)
  return {obstacles:s.obstacles,doors:s.doors,lootSpots:s.lootSpots,update}
}
