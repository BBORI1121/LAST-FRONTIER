import { Scenery } from './scenery'
import { heightAt } from './terrain'

const steel=0x36434a,ink=0x1a2c32,wood=0x906443,ivory=0xd6c9b0,rust=0xc0522b,amber=0xe4a137
const walls=[0x979e97,0xb7ab8f,0x85928b,0xa89b87,0x9f775e]
const accents=[0x3f585f,0x8c422d,0x365461,0x607059,0x65584f]

// 건물 좌표계에서 벽을 잘게 나눠 창문과 출입구의 보이는 틈과 실제 충돌 영역을 일치시킨다.
export function house(s:Scenery,cx:number,cz:number,turn:number,kind:number,floors=1){
  const base=heightAt(cx,cz),angle=turn*Math.PI/2, co=Math.round(Math.cos(angle)),si=Math.round(Math.sin(angle))
  const X=(x:number,z:number)=>cx+co*x+si*z, Z=(x:number,z:number)=>cz+co*z-si*x
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,solid=false)=>{
    s.box(X(x,z),base+y,Z(x,z),co?w:d,h,co?d:w,c,solid)
  }
  const wall=walls[kind%5], trim=accents[kind%5], h=3.6*floors
  box(0,-.34,0,12.44,.68,9.4,0x706e64)
  box(0,h+.08,0,12.72,.24,9.8,steel,true)
  const slit=(x:number,y:number,z:number,side=false)=>{
    const pane=(dx:number,dy:number,w:number,d:number,c:number)=>{
      const depth=w<.08?.065:.38
      box(x+(side?0:dx),y+dy,z+(side?dx:0),side?depth:w,d,side?w:depth,c)
    }
    for(const sign of [-1,1]){
      pane(1.16*sign,0,.09,1.65,steel)
      pane(0,.81*sign,2.43,.11,ivory)
    }
    pane(0,0,.048,1.58,ink)
  }
  for(let f=0;f<floors;f++){
    const b=f*3.6
    if(f>0){
      box(0,b,0,12.38,.2,9.38,trim,true)
      box(0,b+1.8,4.5,12.2,3.6,.26,wall,true)
      for(const x of [-4,0,4]){
        box(x,b+1.8,4.65,2.32,1.65,.05,0x45606c)
        s.range=152
        box(x,b+1.8,4.685,.09,1.65,.12,ivory)
        box(x,b+2.15,4.685,2.32,.08,.11,ivory)
        box(x,b+1,4.69,2.44,.09,.25,ivory)
        box(x,b+2.66,4.69,2.44,.11,.23,trim)
        s.range=465
      }
    } else {
      for(const sign of [-1,1]){
        box(sign*1.91,1.8,4.5,1.82,3.6,.26,wall,true)
        box(sign*5.63,1.8,4.5,.94,3.6,.26,wall,true)
        box(sign*4,.52,4.5,2.34,1.04,.26,trim,true)
        box(sign*4,3.09,4.5,2.34,1.02,.26,wall,true)
        box(sign,1.26,4.5,.1,2.52,.35,steel)
      }
      s.sliding(X(0,4.5),base,Z(0,4.5),angle)
      box(0,3.05,4.5,2,1.1,.26,trim,true)
      box(0,2.51,4.5,2.02,.14,.36,steel)
    }
    box(0,b+1.8,-4.5,12.12,3.6,.26,wall,true)
    for(const x of [-3.6,0,3.6]){
      box(x,b+1.86,-4.65,2.32,1.59,.05,0x344853)
      s.range=152
      box(x,b+1.86,-4.71,.075,1.64,.12,steel)
      box(x,b+1.08,-4.71,2.41,.12,.23,trim)
      s.range=465
    }
    for(const sign of [-1,1]){
      box(6*sign,b+.52,0,.26,1.04,9,trim,true)
      box(6*sign,b+3.09,0,.26,1.02,9,wall,true)
      box(6*sign,b+1.81,0,.26,1.55,2.5,wall,true)
      for(const dir of [-1,1])box(6*sign,b+1.81,3.98*dir,.26,1.56,1.05,wall,true)
    }
    s.range=152
    for(const sign of [-1,1]){
      slit(sign*4,b+1.81,4.5)
      for(const dir of [-1,1]){
        slit(sign*6,b+1.81,dir*2.36,true)
        box(sign*6.05,b+1.8,dir*4.51,.35,3.62,.36,trim)
      }
    }
    s.range=465
  }
  if(kind===3){
    // 과수원 경사 지붕
    for(const dir of [-1,1]){
      s.put(s.cube,s.mat.stone,X(0,dir*2.54),base+h+.94,Z(0,dir*2.54),13, .2,5.55,rust,dir*.31,angle)
    }
    box(4,h+1.15,-2,.8,2.4,.8,steel)
  }else{
    box(3,h+.72,-1.4,2.6,1.1,2,trim,true)
    box(3,h+1.34,-1.4,2.9,.14,2.14,ivory)
    box(-4,h+1.68,-3,.09,3.36,.09,ink)
    box(-4,h+2.74,-3,1.5,.08,.08,ink)
  }
  if(floors===1 && kind!==3 && kind!==4){
    for(let i=0;i<16;i++){
      const top=(i+1)*3.8/16
      box(-7.28,top*.5,3.85-.465*i,1.8,top,.465,trim,true)
      box(-7.28,top,3.85-.465*i,1.8,.025,.47,0xb1aca1)
    }
    for(let i=0;i<5;i++)box(-8.1,1.1+i*.83,3.85-i*1.67,.058,1.83,.058,steel)
    s.beam(X(-8.1,4),base+1.71,Z(-8.1,4),X(-8.1,-3.15),base+5.28,Z(-8.1,-3.15),.077,steel)
  }
  s.range=152
  box(0,3.23,5.13,3.8,.13,1.3,kind%2===0?rust:steel)
  box(0,3.11,5.8,3.8,.2,.08,kind%2===0?rust:steel)
  for(const sign of [-1,1]){
    box(5.97*sign,.22,0,.47,.44,9.4,trim)
    box(3.56*sign,.22,4.55,4.96,.44,.27,trim)
    box(sign*1.81,2.86,4.74,.09,.69,.12,steel)
  }
  s.sign(X(0,4.664),base+2.884,Z(0,4.664),1.86,.48,['VALE • 01','DEPOT','SECTOR 7','B-04','CARGO'][kind%5],'#2b4145',angle)
  // 작업대, 철제 캐비닛과 침상
  box(-3.8,.82,-2.9,3.1,.16,1.1,wood,true)
  for(const dir of [-1,1])box(-3.8+dir*1.34,.4,-2.9,.14,.8,1,steel)
  box(4.97,1.05,-3.59,1.55,2.1,1,trim,true)
  box(5,1.06,-3.06,.05,2,.06,ink)
  box(4,.28,.06,2.7,.56,1.42,wood,true)
  box(4,.62,.06,2.66,.16,1.4,ivory)
  box(4.96,.78,.06,.63,.14,1.09,0xc1b8a3)
  box(0,3.38,0,2.2,.15,.3,0xe2deca)
  s.ao(cx,cz,24,18)
  for(const x of [-2,2]){
    s.lootSpots.push({x:X(x,.25),z:Z(x,.25)})
  }
  s.range=465
}

export function cargo(s:Scenery,x:number,z:number,color:number,across=false,stack=0){
  const w=across?6:2.5,d=across?2.5:6, y=heightAt(x,z)+1.3+stack*2.6
  s.box(x,y,z,w,2.6,d,color,true)
  s.range=152
  for(let i=-1;i<=1;i+=2){
    for(const j of [-1,1]){
      s.box(x+i*(w/2-.05),y,z+j*(d/2-.05),.18,2.59,.18,steel)
      s.box(x,y+1.23*i,z+j*d/2,w,.11,.09,steel)
      s.box(x+i*w/2,y+1.23*j,z,.08,.11,d,steel)
    }
    for(let j=-2.7;j<2.97;j+=.36){
      s.box(x+(across?j:1.27*i),y,z+(across?1.27*i:j),across?.11:.075,2.37,across?.075:.11,color)
    }
  }
  for(const i of [-.91,-.2,.2,.91]){
    s.box(x+(across?3.05:i),y,z+(across?i:3.05),.056,2.34,.056,ivory)
  }
  if(!across)s.sign(x,y+.37,z+3.025,1.72,.46,'V • 047','#213337')
  if(!stack)s.ao(x,z,w*2.1,d*2)
  s.range=465
}

export function crane(s:Scenery,x:number,z:number,dir:number){
  const b=heightAt(x,z), col=0xbd5025
  for(const side of [-1,1]){
    for(const f of [-1,1]){
      const px=x+side*4,pz=z+f*3.26
      s.box(px,b+.38,pz,1.55,.76,2.1,steel,true)
      s.beam(px,b+.5,pz,x+side*1.98,b+10,z+f*2,.89,col)
      s.solid(px,b+2,pz,1.12,4,1.16)
    }
    s.beam(x+side*4,b+1,z+3.2,x+side*4,b+1,z-3.2,.64,rust)
    s.beam(x+side*3,b+9.3,z+3.2,x+side*3,b+9.3,z-3.2,.65,rust)
    s.beam(x-2.7,b+9,z+side*2,x+2.7,b+9,z+side*2,.69,rust)
  }
  s.box(x,b+10,z,7,1.32,6.5,col)
  s.post(x,b+11,z,4.1,1.62,steel)
  s.box(x,b+12,z,8.2,.92,4.6,col)
  s.box(x-dir*2.4,b+14,z,3.17,3,4.2,ivory)
  s.box(x+dir*2.57,b+13.53,z+1.5,2.8,2,1.9,col)
  s.box(x+dir*2.57,b+13.88,z+1.52,2.68,.96,2.06,0x1d373c)
  for(const side of [-1,1]){
    s.beam(x-2,b+14,z+side*1.51,x,b+23,z+side*1.1,.29,col)
    s.beam(x+3,b+14,z+side*1.51,x,b+23,z+side*1.1,.29,col)
    s.beam(x,b+23,z+side*1.1,x+dir*20,b+17.58,z+side*.6,.076,ink)
    s.beam(x+dir*2,b+13,z+side*.6,x+dir*24,b+18.5,z+side*.6,.32,col)
    s.beam(x+dir*2,b+14.5,z+side*.6,x+dir*24,b+20,z+side*.6,.31,col)
    for(let i=0;i<16;i++){
      s.beam(x+dir*(2+i*1.375),b+13+i*.34375+1.5*(i%2),z+side*.6,
        x+dir*(3.375+i*1.375),b+13+(i+1)*.34375+1.5*((i+1)%2),z+side*.6,.14,rust)
    }
  }
  s.box(x,b+23,z,1.24,.6,3.2,ivory)
  for(const i of [-.3,.3])s.box(x+dir*22+i,b+13.46,z,.054,10.3,.054,ink)
  s.box(x+dir*22,b+8.4,z,1.12,1.24,1,amber)
  s.sign(x-dir*2.4,b+14,z+2.125,3,.83,'VALE  04','#93391f')
}

export function mast(s:Scenery,x:number,z:number){
  const y=heightAt(x,z)
  for(let j=0;j<7;j++){
    const col=j%2?ivory:rust
    for(const k of [-1,1]){
      for(const m of [-1,1]){
        s.box(x+k,y+j*4+2,z+m,.13,4,.13,col)
        s.beam(x+k,y+j*4,z+m,x-k,y+j*4+4,z+m,.072,col)
        s.beam(x+k,y+j*4,z+m,x+k,y+j*4+4,z-m,.072,col)
      }
    }
    if(j%3===0)s.box(x,y+j*4+.1,z,3.2,.17,3.2,steel)
  }
  s.solid(x,y+14,z,2,28,2)
  s.post(x,y+29,z,.17,4,steel)
  s.put(s.cylinder,s.mat.glow,x,y+31.1,z,.43,.43,.43,0xff4924)
  s.put(s.cylinder,s.mat.stone,x+1.38,y+21,z,3.7,.6,3.7,ivory,.23,0,1.1)
}

export function wreck(s:Scenery,x:number,z:number){
  const y=heightAt(x,z),paint=0x746652
  s.solid(x,y+.65,z,2,1.3,4.4)
  s.box(x,y+.69,z,2,.62,4.52,paint)
  s.box(x,y+1.06,z+.13,1.92,.22,2.47,ink)
  s.box(x,y+1.64,z+.1,1.79,.13,1.99,paint)
  s.ao(x,z,5.48,8.08)
  s.range=152
  for(const sign of [-1,1]){
    s.box(x,y+.43,z+2.27*sign,2.08,.24,.19,steel)
    s.box(x,y+.72,z+2.29*sign,1.09,.24,.042,ink)
    s.box(x+sign*.87,y+1.34,z+.16,.093,.57,.093,steel)
    s.box(x+sign*.78,y+1.11,z-.44,.31,.32,.24,steel)
    s.box(x+sign*.48,y+1.26,z+.39,.65,.44,.22,0x554c43)
    for(const k of [-1,1]){
      s.beam(x+sign*.91,y+1.09,z+1.25*k,x+sign*.79,y+1.62,z+.92*k,.091,paint)
      s.put(s.cylinder,s.mat.stone,x+sign*.92,y+.379,z+k*1.43,.79,.29,.79,0x212326,0,0,1.57)
      s.put(s.cylinder,s.mat.stone,x+sign*1.08,y+.379,z+k*1.43,.46,.08,.46,steel,0,0,1.57)
      s.box(x+sign*.74,y+.77,z+2.26*k,.42,.22,.088,k===1?ivory:rust)
    }
  }
  s.range=465
}

export function fence(s:Scenery,x:number,z:number,n:number){
  const y=heightAt(x,z)
  s.solid(x+n*1.2,y+.53,z,2.4*n,1.06,.14)
  for(let i=0;i<=n;i++)s.box(x+i*2.4,y+.61,z,.14,1.22,.14,wood)
  for(const v of [.42,.97])s.box(x+n*1.2,y+v,z+.09,2.4*n,.16,.07,0xad9266)
}
