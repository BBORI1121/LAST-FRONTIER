import type {Door, Obstacle} from '../world/island'
import {heightAt} from '../world/terrain'

export type Point={x:number,z:number}
const side=1001
const index=(x:number,z:number)=>(z+500)*side+x+500
const extent=43, n=extent*2+1
const clamp=(x:number)=>Math.min(497,Math.max(-497,x))

// 장애물의 수평 단면에 캐릭터 반경을 더한다. 열 수 있는 문은 경로에서 제외하지 않고
// 문에 접근했을 때 실제 물리 엔진을 통해 연다.
export class Navigation {
  private cells=new Uint8Array(side*side)
  constructor(obstacles:Iterable<Obstacle>,doors:Door[]){
    const portals=new Set(doors.map(d=>d.obstacle))
    for(const o of obstacles){
      const floor=heightAt(o.x,o.z)
      if(portals.has(o)||o.y+o.h/2<floor+.31||o.y-o.h/2>floor+1.77)continue
      const dx=o.w*.5+.41,dz=o.d*.5+.41
      for(let z=Math.ceil(o.z-dz);z<=o.z+dz;z++)
        for(let x=Math.ceil(o.x-dx);x<=o.x+dx;x++)this.cells[index(x,z)]=1
    }
  }
  clear(x:number,z:number){
    return Math.abs(x)<=498 && Math.abs(z)<=498 && this.cells[index(Math.round(x),Math.round(z))]===0
  }

  // A*는 전장 전체가 아닌 주변 87 m만 다룬다. 길이 멀면 다음 구간을 도착 직전 다시 계산한다.
  // 모든 봇이 같은 탐색 버퍼와 최소 힙을 순서대로 재사용한다.
  private cost=new Float32Array(n*n)
  private parent=new Int16Array(n*n)
  private priority=new Float32Array(n*n)
  private heap=new Int16Array(n*n)
  private location=new Int16Array(n*n)
  private count=0
  private visit(node:number,score:number){
    let i=this.location[node]
    if(i===0)i=++this.count
    this.priority[node]=score
    while(i>1){
      const j=i>>1,up=this.heap[j]
      if(this.priority[up]<=score)break
      this.heap[i]=up;this.location[up]=i;i=j
    }
    this.heap[i]=node;this.location[node]=i
  }
  private pop(){
    const head=this.heap[1],tail=this.heap[this.count--]
    this.location[head]=-1
    if(!this.count)return head
    let i=1
    while(i*2<=this.count){
      let j=i*2
      if(j<this.count && this.priority[this.heap[j+1]]<this.priority[this.heap[j]])j++
      const down=this.heap[j]
      if(this.priority[down]>=this.priority[tail])break
      this.heap[i]=down;this.location[down]=i;i=j
    }
    this.heap[i]=tail;this.location[tail]=i
    return head
  }

  route(start:Point,goal:Point):Point[]{
    const sx=Math.round(start.x),sz=Math.round(start.z)
    const dx=goal.x-sx,dz=goal.z-sz
    const k=Math.min(1,(extent-2)/Math.max(1,Math.abs(dx),Math.abs(dz)))
    const gx=clamp(Math.round(sx+dx*k)),gz=clamp(Math.round(sz+dz*k))
    const ox=sx-extent,oz=sz-extent
    const root=extent*n+extent
    this.count=0
    this.location.fill(0)
    this.cost[root]=0
    this.visit(root,0)
    let best=root,closest=(gx-sx)**2+(gz-sz)**2
    for(let budget=0;this.count>0 && budget<1200;budget++){
      const cell=this.pop(),u=cell%n,v=Math.floor(cell/n)
      const x=u+ox,z=v+oz,dist=(gx-x)**2+(gz-z)**2
      if(dist<closest){best=cell;closest=dist}
      if(!dist)break
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        if((!i&&!j)||u+i<0||u+i>=n||v+j<0||v+j>=n)continue
        const next=cell+i+j*n
        if(this.location[next]===-1||!this.clear(x+i,z+j))continue
        // 대각선으로 벽의 모서리를 통과하는 경로를 허용하지 않는다.
        if(i&&j && (!this.clear(x+i,z)||!this.clear(x,z+j)))continue
        const cost=this.cost[cell]+(i&&j?1.414:1)
        if(this.location[next] && this.cost[next]<=cost)continue
        this.parent[next]=cell
        this.cost[next]=cost
        const a=Math.abs(x+i-gx),b=Math.abs(z+j-gz)
        this.visit(next,cost+1.12*(Math.max(a,b)+.414*Math.min(a,b)))
      }
    }
    // 같은 방향의 칸은 하나의 경유점으로 압축한다. 배열 끝부터 따라간다.
    const path:Point[]=[]
    let last=0
    for(let node=best;node!==root;node=this.parent[node]){
      const step=node-this.parent[node]
      if(last!==step)path.push({x:node%n+ox,z:Math.floor(node/n)+oz})
      last=step
    }
    return path
  }
}
