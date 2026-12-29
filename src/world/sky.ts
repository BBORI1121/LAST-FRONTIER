import * as T from 'three'
import {randomSeed} from './terrain'

// 저주파는 구름과 잔물결, 고주파는 풍화 표면에 사용하는 반복 가능한 잡음이다.
export function noiseMap(){
  const n=256,rand=randomSeed(17382),rgb=new Uint8Array(n*n*4),values=Float32Array.from({length:n*n},()=>rand())
  const mix=(a:number,b:number,t:number)=>a+(b-a)*t
  const ease=(x:number)=>x*x*(3-2*x)
  function octave(x:number,z:number,h:number){
    const i=Math.floor(x/h),j=Math.floor(z/h),u=ease(x/h-i),v=ease(z/h-j)
    const sample=(a:number,b:number)=>values[(a%(n/h))+(b%(n/h))*n]
    return mix(mix(sample(i,j),sample(i+1,j),u),mix(sample(i,j+1),sample(i+1,j+1),u),v)
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=(j*n+i)*4
    rgb[k]=rgb[k+1]=rgb[k+2]=Math.min(255,137+octave(i,j,32)*35+octave(i,j,8)*45+octave(i,j,2)*33+rand()*73)
    rgb[k+3]=255*(octave(i,j,64)*.43+octave(i,j,32)*.25+octave(i,j,16)*.15+octave(i,j,8)*.1+octave(i,j,4)*.05+rand()*.02)
  }
  const texture=new T.DataTexture(rgb,n,n)
  texture.generateMipmaps=true
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.needsUpdate=true
  texture.repeat.set(104,104)
  return texture
}

export function atmosphere(scene:T.Scene,noise:T.Texture){
  scene.background=new T.Color(0xd7e5eb)
  scene.fog=new T.FogExp2(0xb4cbd5,.00435)
  const hemi=new T.HemisphereLight(0xe1efff,0xd5af8e,1.66)
  const sun=new T.DirectionalLight(0xffe0ac,2.84)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-45,right:45,bottom:-45,top:45,near:8,far:220})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.042
  sun.shadow.bias=-.00017
  const direction=new T.Vector3(-.65,.59,-.58).normalize()
  const uniforms={grit:{value:noise},t:{value:0},lightDir:{value:direction}}
  const sky=new T.Mesh(new T.SphereGeometry(1050,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;}`,
    fragmentShader:`
    uniform float t;
    uniform vec3 lightDir;
    uniform sampler2D grit;
    varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float sun=max(0.,dot(d,lightDir));
      float y=max(.0,d.y);
      vec3 horizon=vec3(.64,.78,.86)+vec3(.54,.27,.09)*pow(sun,5.);
      vec3 col=mix(horizon,vec3(.055,.20,.38),pow(y,.46));
      vec2 uv=d.xz*.22/(y+.14)+vec2(t*.001,0.);
      float f=texture2D(grit,uv).a+.18*texture2D(grit,uv*vec2(2.,3.)-t*.002).a;
      float cloud=smoothstep(.54,.73,f)*smoothstep(0.,.1,y);
      col=mix(col,mix(vec3(.55,.61,.65),vec3(1.55,1.53,1.42),smoothstep(.57,.7,f)),cloud*.85);
      col+=vec3(1.,.73,.43)*(.42*pow(sun,8.)+2.2*pow(sun,60.)+30.*pow(sun,5800.));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }))
  sky.renderOrder=100
  sky.frustumCulled=false
  const sea=new T.Mesh(new T.PlaneGeometry(2200,2200),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`varying vec3 wp;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform float t;
    uniform sampler2D grit;
    uniform vec3 lightDir;
    varying vec3 wp;
    void main(){
      vec2 uv=wp.xz;
      vec3 a=texture2D(grit,uv*vec2(.03,.13)+t*.009).rag;
      vec3 b=texture2D(grit,uv*vec2(.11,.31)-t*.013).arb;
      vec3 n=normalize(vec3((a.x+b.x-1.3)*.21,1.,(a.y+b.y-1.3)*.41));
      vec3 v=normalize(cameraPosition-wp);
      vec3 r=reflect(-v,n);
      float f=pow(1.-abs(dot(n,v)),3.);
      vec3 col=mix(vec3(.016,.135,.16)*(.65+a.y),vec3(.43,.62,.69),f);
      col+=vec3(1.,.83,.55)*pow(max(0.,dot(r,lightDir)),180.)*7.;
      col=mix(col,vec3(.63,.78,.83),smoothstep(70.,470.,distance(cameraPosition,wp)));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }))
  sea.rotation.x=-Math.PI/2
  scene.add(sun,sun.target,sky,hemi,sea)
  return (x:number,z:number,time:number)=>{
    const sx=Math.round(x),sz=Math.round(z)
    sun.target.position.set(sx,12,sz)
    sun.position.copy(sun.target.position).addScaledVector(direction,129)
    uniforms.t.value=time
    sky.position.set(x,0,z)
  }
}
