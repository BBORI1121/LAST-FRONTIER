import * as T from 'three'
import { randomSeed, heightAt } from './terrain'

export type Obstacle={x:number,y:number,z:number,w:number,h:number,d:number}
export type Door={x:number,z:number,obstacle:Obstacle,open:boolean,toggle:()=>void}
export type Spot={x:number,z:number}
type Item={matrix:T.Matrix4,color:T.Color}
type Batch={items:Item[],gx:number,gz:number,range:number,geometry:T.BufferGeometry,material:T.Material}

function surfaces(noise:T.Texture){
  const stone=new T.MeshStandardMaterial({roughness:.85,metalness:.12})
  // 전역 좌표에 재질을 고정해 서로 크기가 다른 모듈에도 같은 밀도의 오염 무늬를 준다.
  stone.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:noise}
    shader.vertexShader='varying vec2 surf;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 wn=abs(normalize(mat3(instanceMatrix)*normal));
      surf = wn.y>.65 ? wp.xz : (wn.x>.65?wp.zy:wp.xy);
    `)
    shader.fragmentShader='uniform sampler2D grit; varying vec2 surf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec4 detail=texture2D(grit,surf*.207);
      float streak=texture2D(grit,surf*vec2(.42,.047)).a;
      diffuseColor.rgb*=max(.5,detail.r*.86+.28*streak+.23*detail.a);
    `)
  }
  const rubber=new T.MeshStandardMaterial({roughness:.94,vertexColors:true})
  const glow=new T.MeshBasicMaterial({toneMapped:false})
  const wind={value:0}
  const grass=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  grass.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 site=instanceMatrix[3].xyz;
      transformed.x+=.11*position.y*sin(site.x+wind*2.+site.z*.3);
    `)
  }
  const n=32, data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    data[(y*n+x)*4+3]=100*Math.max(0,1-Math.hypot(x-15.5,y-15.5)/15.5)**1.4
  }
  const spots=new T.DataTexture(data,n,n)
  spots.magFilter=T.LinearFilter
  spots.needsUpdate=true
  const ao=new T.MeshBasicMaterial({map:spots,transparent:true,depthWrite:false})
  return {stone,rubber,glow,grass,wind,ao}
}

export class Scenery {
  readonly obstacles:Obstacle[]=[]
  readonly lootSpots:Spot[]=[]
  readonly doors:Door[]=[]
  private panels:{group:T.Group,door:Door,co:number,si:number,alpha:number}[]=[]
  private readonly doorMat=new T.MeshStandardMaterial({color:0x754828,metalness:.25})
  private readonly frame=new T.MeshStandardMaterial({color:0x36464e,metalness:.45})
  private readonly strip=new T.MeshLambertMaterial({color:0xc1a16b})
  readonly rng=randomSeed(13011)
  readonly mat:ReturnType<typeof surfaces>
  readonly cube=new T.BoxGeometry(1,1,1)
  readonly cylinder=new T.CylinderGeometry(.5,.5,1,12)
  readonly pipe=new T.CylinderGeometry(.5,.5,1,6)
  readonly plane=new T.PlaneGeometry(1,1)
  private readonly batches=new Map<string,Batch>()
  private readonly cells:{mesh:T.Mesh,x:number,z:number,range:number}[]=[]
  private readonly obj=new T.Object3D()
  private readonly signs=new Map<string,T.Material>()
  range=465
  constructor(noise:T.Texture){this.mat=surfaces(noise)}
  // 같은 셀·형태·재질만 묶어 큰 섬 전체를 한 번에 그리지 않는다.
  put(geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number,
      w:number,h:number,d:number,color:number,rx=0,ry=0,rz=0,range=this.range){
    const cell=range>260?164:82
    const gx=Math.round(x/cell)*cell,gz=Math.round(z/cell)*cell
    const key=[geometry.id,material.uuid,gx,gz,range].join(':')
    let batch=this.batches.get(key)
    if(!batch){
      batch={items:[],geometry,material,gx,gz,range:range+cell*.66}
      this.batches.set(key,batch)
    }
    this.obj.position.set(x,y,z)
    this.obj.scale.set(w,h,d)
    this.obj.rotation.set(rx,ry,rz,'YXZ')
    this.obj.updateMatrix()
    batch.items.push({matrix:this.obj.matrix.clone(),color:new T.Color(color)})
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,solid=false,ry=0,rz=0){
    this.put(this.cube,this.mat.stone,x,y,z,w,h,d,color,0,ry,rz)
    if(solid)this.solid(x,y,z,w,h,d)
  }
  solid(x:number,y:number,z:number,w:number,h:number,d:number){this.obstacles.push({x,y,z,w,h,d})}
  ao(x:number,z:number,w:number,d:number,y=heightAt(x,z)+.036){
    this.put(this.plane,this.mat.ao,x,y,z,w,d,1,0,-Math.PI/2,0,0,117)
  }
  post(x:number,y:number,z:number,diameter:number,height:number,color:number){
    this.put(this.cylinder,this.mat.stone,x,y,z,diameter,height,diameter,color)
  }
  beam(x:number,y:number,z:number,bx:number,by:number,bz:number,side:number,color:number){
    const v=new T.Vector3(bx-x,by-y,bz-z)
    const len=v.length()
    const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()),'YXZ')
    this.put(this.cube,this.mat.stone,(x+bx)/2,(y+by)/2,(z+bz)/2,side,len,side,color,e.x,e.y,e.z)
  }
  sign(x:number,y:number,z:number,w:number,h:number,label:string,back:string,rot=0){
    const key=label+back
    if(!this.signs.has(key)){
      const canvas=document.createElement('canvas')
      canvas.width=512; canvas.height=128
      const ctx=canvas.getContext('2d')!
      ctx.fillStyle=back;ctx.fillRect(0,0,512,128)
      ctx.lineWidth=3;ctx.strokeStyle='#c4baa6';ctx.strokeRect(9,9,494,110)
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillStyle='#fcf0d2';ctx.font='900 77px sans-serif';ctx.fillText(label,256,68,455)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace
      this.signs.set(key,new T.MeshLambertMaterial({map}))
    }
    this.put(this.plane,this.signs.get(key)!,x,y,z,w,h,1,0xffffff,0,rot,0,150)
  }
  sliding(x:number,base:number,z:number,angle:number){
    const co=Math.round(Math.cos(angle)),si=Math.round(Math.sin(angle))
    const group=new T.Group()
    group.position.set(x,base,z)
    group.rotation.y=angle
    const panel=(a:number,b:number,w:number,h:number,d:number,m:T.Material)=>{
      const mesh=new T.Mesh(this.cube,m)
      mesh.position.set(a,b,0)
      mesh.scale.set(w,h,d)
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    panel(0,1.22,1.93,2.44,.105,this.doorMat)
    for(const side of [-1,1]){
      panel(side*.91,1.22,.095,2.44,.134,this.frame)
      panel(0,1.2+side*.85,1.81,.088,.12,this.frame)
    }
    panel(-.68,1.24,.08,.44,.24,this.strip)
    panel(0,1.86,1.81,.15,.128,this.strip)
    const obstacle={x,y:base+1.22,z,w:co?1.93:.13,h:2.44,d:co?.13:1.93}
    const door:Door={x,z,open:false,obstacle,toggle:()=>{door.open=!door.open}}
    this.doors.push(door)
    this.obstacles.push(obstacle)
    this.panels.push({group,door,co,si,alpha:0})
  }
  finish(scene:T.Scene){
    for(const p of this.panels)scene.add(p.group)
    let last=0
    for(const {items,geometry,material,gx,gz,range} of this.batches.values()){
      const mesh=new T.InstancedMesh(geometry,material,items.length)
      items.forEach((it,i)=>{mesh.setMatrixAt(i,it.matrix);mesh.setColorAt(i,it.color)})
      mesh.receiveShadow=material!==this.mat.ao
      mesh.computeBoundingSphere()
      scene.add(mesh)
      this.cells.push({mesh,x:gx,z:gz,range})
    }
    this.batches.clear()
    return (x:number,z:number,t:number)=>{
      this.mat.wind.value=t
      // 문짝은 벽 속으로 들어가므로 열린 상태에서 통로를 가로막지 않는다.
      const delta=Math.max(0,t-last)
      last=t
      for(const p of this.panels){
        const near=(x-p.door.x)**2+(z-p.door.z)**2<112**2
        p.group.visible=near
        if(!near) continue
        p.alpha+=(Number(p.door.open)-p.alpha)*(1-Math.exp(-delta*16))
        p.group.position.x=p.door.x+p.co*2.04*p.alpha
        p.group.position.z=p.door.z-p.si*2.04*p.alpha
      }
      for(const cell of this.cells){
        const r=(x-cell.x)**2+(z-cell.z)**2
        cell.mesh.visible=r<=cell.range**2
        cell.mesh.castShadow=r<140**2 && (cell.mesh.material===this.mat.stone || cell.mesh.material===this.mat.rubber)
      }
    }
  }
}
