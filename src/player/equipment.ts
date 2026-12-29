import * as T from 'three'

type Tone = number | string
type Ring = [y: number, width: number, depth: number, z?: number, x?: number]
const dark = 0x171c20, edge = 0x41494c, steel = 0x60696b

// 평면, 모서리, 꼭짓점의 법선을 한 번만 계산한다. 장식마다 새 박스를 생성하지 않는다.
function boxTemplate(n:number) {
  const template=new T.BoxGeometry(1,1,1,n,n,n)
  const {position,normal}=template.attributes
  const points=Array.from({length:position.count},(_,i)=>{
    const point=new T.Vector3().fromBufferAttribute(position,i)
    const direction=new T.Vector3().fromBufferAttribute(normal,i)
    if(n===3){
      const edge=(v:number)=>Math.abs(v)>.4?Math.sign(v):0
      direction.set(edge(point.x),edge(point.y),edge(point.z)).normalize()
    }
    return {x:Math.sign(point.x),y:Math.sign(point.y),z:Math.sign(point.z),direction}
  })
  return Array.from(template.index!.array,i=>points[i])
}
const sharp=boxTemplate(1), rounded=boxTemplate(3)

/** 관절마다 하나의 정점 색상 메시로 합쳐서 재질 전환과 드로 콜을 줄인다. */
export class Shell {
  private readonly positions: number[] = []
  private readonly normals: number[] = []
  private readonly colors: number[] = []

  constructor(public readonly simple: boolean) {}

  private add(g: T.BufferGeometry, tone: Tone, x: number, y: number, z: number, rx=0, ry=0, rz=0) {
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x,y,z))
    const {position, normal} = g.attributes
    const color = new T.Color(tone)
    const index = g.index
    for (let i=0, n=index?.count ?? position.count; i<n; i++) {
      const j=index ? index.getX(i) : i
      this.positions.push(position.getX(j), position.getY(j), position.getZ(j))
      this.normals.push(normal.getX(j), normal.getY(j), normal.getZ(j))
      this.colors.push(color.r, color.g, color.b)
    }
    g.dispose()
  }

  box(tone: Tone,x:number,y:number,z:number,w:number,h:number,d:number,r=0,rx=0,ry=0,rz=0) {
    const radius=this.simple ? 0 : Math.min(r,w*.5,h*.5,d*.5)
    const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    const point=new T.Vector3(),normal=new T.Vector3(),color=new T.Color(tone)
    for (const p of radius ? rounded : sharp) {
      point.set(p.x*(w*.5-radius),p.y*(h*.5-radius),p.z*(d*.5-radius))
      point.addScaledVector(p.direction,radius).applyQuaternion(rot)
      normal.copy(p.direction).applyQuaternion(rot)
      this.positions.push(point.x+x,point.y+y,point.z+z)
      this.normals.push(normal.x,normal.y,normal.z)
      this.colors.push(color.r,color.g,color.b)
    }
  }
  tube(tone: Tone,x:number,y:number,z:number,r:number,h:number,rx=0,rz=0) {
    this.add(new T.CylinderGeometry(r,r,h,this.simple ? 6 : 12),tone,x,y,z,rx,0,rz)
  }

  /** 수평 단면들을 잇는다. 반지름을 달리해 옷 주름과 장갑의 곡면을 만든다. */
  shape(tone: Tone,rings: Ring[],sides=this.simple ? 6 : 12, power=.82) {
    const verts: number[] = [], idx: number[] = []
    for (const [j, [y,w,d,z=0,x=0]] of rings.entries()) {
      for (let i=0;i<sides;i++) {
        const a=(i+.5)*2*Math.PI/sides
        const curve=(v:number)=>Math.sign(v)*Math.abs(v)**power
        verts.push(x+w*curve(Math.cos(a)),y,z+d*curve(Math.sin(a)))
        if (j>0) {
          const k=j*sides+i, l=j*sides+(i+1)%sides
          idx.push(k-sides,k,l,l,l-sides,k-sides)
        }
      }
    }
    const end = (rings.length-1)*sides
    for (let i=1;i<sides-1;i++) idx.push(0,i,i+1,end,end+i+1,end+i)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    this.add(g,tone,0,0,0)
  }

  build(parent:T.Object3D, material:T.Material) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=true
    mesh.receiveShadow=!this.simple
    parent.add(mesh)
    return mesh
  }
}

export function createRifle(accent:string, simple=false) {
  const gun=new T.Group(), muzzle=new T.Object3D(), grip=new T.Object3D()
  const frame=new Shell(simple)
  const perpendicular=Math.PI/2
  // 개머리판, 노리쇠집, 탄창 및 총열
  frame.box(dark,0,.105,.203,.047,.041,.196,.009)
  frame.box(edge,0,.09,.249,.053,.07,.122,.01,-.13)
  frame.box(dark,0,.087,.305,.06,.106,.022,.008,-.13)
  frame.box(edge,0,.088,-.038,.068,.095,.311,.012)
  frame.box(dark,0,.101,-.29,.063,.071,.236,.009)
  frame.box(dark,0,.004,.007,.042,.119,.044,.007,-.24)
  frame.box(dark,0,-.028,-.117,.043,.166,.079,.006,.185)
  frame.box(edge,0,-.108,-.135,.049,.023,.086,.004,.185)
  frame.box(dark,0,.032,-.262,.039,.101,.044,.011,-.21)
  frame.tube(edge,0,.1,-.493,.015,.18,perpendicular)
  frame.tube(dark,0,.1,-.627,.028,.16,perpendicular)
  frame.box(dark,0,.143,-.095,.038,.016,.467,.002)
  frame.box(dark,0,.16,-.016,.047,.03,.061,.004)
  frame.tube(dark,0,.188,-.017,.036,.079,perpendicular)
  frame.tube(accent,0,.188,-.017,.028,.081,perpendicular)
  frame.box(accent,0,.101,-.355,.065,.073,.014)
  if (!simple) {
    frame.tube(steel,0,.1,-.425,.023,.041,perpendicular)
    frame.tube(steel,0,.1,-.707,.022,.004,perpendicular)
    frame.tube(0x07090c,0,.1,-.71,.016,.004,perpendicular)
    frame.box(0x1a2025,0,.013,-.046,.017,.01,.082)
    frame.box(dark,0,.029,-.051,.01,.031,.011,0,.2)
    for (let i=0;i<21;i++) frame.box(steel,0,.154,.11-i*.021,.04,.005,.012)
    for (let i=0;i<8;i++) {
      frame.box(steel,0,.095,-.195-i*.017,.067,.041,.005)
      frame.box(0x0e1418,0,.11,-.204-i*.017,.069,.014,.009)
    }
    for (let i=0;i<5;i++) frame.box(edge,0,-.033,-.091-i*.014,.046,.103,.005,0,.185)
    frame.box(dark,0,.102,.002,.072,.029,.143,.004)
    frame.box(steel,0,.102,-.026,.073,.02,.07)
    frame.box(accent,0,.066,.04,.071,.009,.027)
    frame.box(steel,0,.174,-.382,.012,.06,.013)
    for(const z of [.06,-.068,-.16]) frame.tube(0x1b1d21,0,.069,z,.006,.071,0,perpendicular)
    frame.tube(0x903b0c,0,.188,-.056,.023,.005,perpendicular)
  }
  frame.build(gun,new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.4}))
  muzzle.position.set(0,.1,-.714)
  grip.position.set(0,.032,-.265)
  gun.add(muzzle,grip)
  return {gun,muzzle,grip}
}
